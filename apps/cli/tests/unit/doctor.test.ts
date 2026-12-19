import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { formatDoctor } from '../../src/command/doctor-output';
import { readToolkitRelease } from '../../src/domain/ai-toolkit';
import { type DoctorCheck, summarizeDoctor } from '../../src/domain/doctor';
import { probeLocalAnki, probeRemoteAnki } from '../../src/domain/doctor-mcp';
import { diagnoseToolkit } from '../../src/domain/doctor-toolkit';
import { createDotfilesSystem } from '../../src/infra/dotfiles/system';
import { displayWidth } from '../../src/runtime/terminal-text';

test('Anki local probe reads the collection identity without synchronizing', async () => {
  const calls: string[] = [];
  const result = await probeLocalAnki(
    'http://127.0.0.1:8765/api/v1',
    async (_url, options) => {
      const message = JSON.parse(String(options?.body));
      calls.push(message.method);
      return Response.json({
        jsonrpc: '2.0',
        id: 1,
        result: { profile: 'private profile', session: 'session' },
      });
    },
  );
  expect(result).toBe('connected');
  expect(calls).toEqual(['collection.get']);
  expect(
    await probeLocalAnki('http://127.0.0.1:8765/api/v1', async () => {
      throw new TypeError('fetch failed', {
        cause: Object.assign(new Error(), { code: 'ECONNREFUSED' }),
      });
    }),
  ).toBe('offline');
});

test('remote Anki doctor verifies HTTP MCP discovery and closes the session without invoking tools', async () => {
  const methods: string[] = [];
  const status = await probeRemoteAnki(
    'https://anki.example.invalid/mcp',
    async (_url, options) => {
      if (options?.method === 'DELETE') {
        methods.push('DELETE');
        return new Response(null, { status: 200 });
      }
      const message = JSON.parse(String(options?.body));
      methods.push(message.method);
      if (message.method === 'initialize')
        return Response.json(
          {
            jsonrpc: '2.0',
            id: 1,
            result: {
              protocolVersion: '2025-06-18',
              capabilities: { tools: {} },
            },
          },
          { headers: { 'Mcp-Session-Id': 'fixture' } },
        );
      expect(new Headers(options?.headers).get('mcp-session-id')).toBe(
        'fixture',
      );
      if (message.method === 'notifications/initialized')
        return new Response(null, { status: 202 });
      if (message.method !== 'tools/list')
        throw new Error('Unexpected tool invocation');
      return new Response(
        'data: ' +
          JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            result: { tools: [{ name: 'sync' }, { name: 'get_sync_status' }] },
          }) +
          '\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    },
  );
  expect(status).toBe('connected');
  expect(methods).toEqual([
    'initialize',
    'notifications/initialized',
    'tools/list',
    'DELETE',
  ]);
  expect(
    await probeRemoteAnki(
      'https://anki.example.invalid/mcp',
      async () =>
        new Response(null, {
          status: 401,
          headers: {
            'WWW-Authenticate':
              'Bearer resource_metadata="https://anki.example.invalid/.well-known/oauth-protected-resource"',
          },
        }),
    ),
  ).toBe('oauth_required');
});

test('doctor output groups checks and preserves readable narrow terminal output', () => {
  const checks: DoctorCheck[] = [
    {
      id: 'chc.update',
      group: 'CHC',
      name: 'Update',
      status: 'update',
      message: 'New version available',
      action: 'chc update',
    },
    {
      id: 'anki.local',
      group: 'Connections',
      name: 'Local Anki',
      status: 'skipped',
      message: 'Anki Desktop offline',
    },
    {
      id: 'toolkit.claude-3p.code',
      group: 'AI Toolkit',
      name: 'Claude Desktop (Code)',
      status: 'error',
      message: 'Version could not be verified',
      action: 'chc ai-toolkit distribute --target claude-3p',
      detail: 'A detailed diagnostic explanation',
    },
  ];
  expect(summarizeDoctor(checks)).toEqual({
    ok: 0,
    update: 1,
    warning: 0,
    error: 1,
    skipped: 1,
  });
  for (const columns of [42, 100]) {
    const output = stripVTControlCharacters(
      formatDoctor(checks, { columns, color: true, details: true }),
    );
    expect(output).toContain('CHC Doctor');
    expect(output).toContain('Connections');
    expect(output).toContain('1 update');
    expect(
      output.split('\n').every((line) => displayWidth(line) <= columns),
    ).toBe(true);
  }
  expect(formatDoctor(checks, { color: false })).not.toContain(
    'A detailed diagnostic explanation',
  );
  expect(formatDoctor(checks, { color: false, details: true })).toContain(
    'A detailed diagnostic explanation',
  );
});

test('doctor reads actual local plugin manifests and distinguishes installed, outdated, and unverified surfaces', async () => {
  const home = await mkdtemp(join(tmpdir(), 'cthu-doctor-'));
  const dshHome = process.env.DSH_HOME;
  const paths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
  process.env.DSH_HOME = join(home, '.dsh');
  const put = async (path: string, value: unknown) => {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, JSON.stringify(value));
  };
  try {
    const release = await readToolkitRelease(
      join(import.meta.dir, '../../../../ai-toolkit'),
    );
    const desktopId = 'cthu-ai-toolkit-chatgpt-desktop';
    await put(join(home, '.agents', 'plugins', 'marketplace.json'), {
      plugins: [{ name: desktopId, source: { path: 'artifact' } }],
    });
    await put(join(home, 'artifact', '.codex-plugin', 'plugin.json'), {
      name: desktopId,
      version: '0.1.0',
    });
    await put(
      join(
        home,
        '.codex',
        'plugins',
        'cache',
        'personal',
        desktopId,
        '0.1.0',
        '.codex-plugin',
        'plugin.json',
      ),
      { name: desktopId, version: '0.1.0' },
    );
    await writeFile(
      join(home, '.codex', 'config.toml'),
      '[plugins."cthu-ai-toolkit-chatgpt-desktop@personal"]\nenabled = true\n',
    );
    await put(join(paths.state, 'chatgpt-publication.json'), {
      version: release.version,
      accountPluginId: 'fixture',
      releaseId: 'fixture-release',
    });
    await put(
      join(
        paths.claudeRoot,
        'cthu-ai-toolkit',
        '.claude-plugin',
        'plugin.json',
      ),
      { name: 'cthu-ai-toolkit', version: release.version },
    );
    await put(join(home, '.dsh', 'profiles', 'desktop', 'package.json'), {
      dsh: { profile: { bundles: ['cthu-ai-toolkit'] } },
    });
    await put(
      join(
        home,
        '.dsh',
        'profiles',
        'desktop',
        'node_modules',
        'cthu-ai-toolkit',
        'package.json',
      ),
      { version: release.version },
    );
    const rows = await diagnoseToolkit(
      release,
      {
        ...createDotfilesSystem(home),
        which: async () => undefined,
      },
      paths,
    );
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'toolkit.chatgpt-desktop',
          status: 'update',
        }),
        expect.objectContaining({
          id: 'toolkit.chatgpt-web',
          status: 'ok',
          message: expect.stringContaining('Published receipt'),
        }),
        expect.objectContaining({
          id: 'toolkit.claude-3p.work',
          status: 'warning',
          message: expect.stringContaining('Work sync unverified'),
        }),
        expect.objectContaining({
          id: 'toolkit.claude-3p.code',
          status: 'skipped',
        }),
        expect.objectContaining({
          id: 'toolkit.deepseek-harness',
          status: 'ok',
        }),
      ]),
    );
  } finally {
    if (dshHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = dshHome;
    await rm(home, { recursive: true, force: true });
  }
});

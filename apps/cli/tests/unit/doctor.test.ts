import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { configDashboard } from '../../src/command/config-tui';
import { formatDoctor } from '../../src/command/doctor-output';
import { doctorDashboard } from '../../src/command/doctor-tui';
import {
  readToolkitRelease,
  webToolkitPluginId,
} from '../../src/domain/ai-toolkit';
import {
  type ConfigEntry,
  type ConfigKey,
  completionKeys,
  configHints,
  configKeys,
  notionTokenKey,
} from '../../src/domain/chc-config';
import { chcConfigPath } from '../../src/domain/chc-config-store';
import {
  assessEndpoints,
  type DoctorCheck,
  diagnoseLogseq,
  diagnoseNotion,
  doctorConfiguration,
  summarizeDoctor,
} from '../../src/domain/doctor';
import { probeLocalAnki, probeRemoteAnki } from '../../src/domain/doctor-mcp';
import { diagnoseToolkit } from '../../src/domain/doctor-toolkit';
import {
  localAnkiTools,
  probeLocalGraph,
  probePanel,
  probeVault,
  toolDetail,
  verifyRead,
} from '../../src/domain/doctor-tools';
import { logseqServers } from '../../src/domain/logseq-mcp';
import { createDotfilesSystem } from '../../src/infra/dotfiles/system';
import { displayWidth } from '../../src/runtime/terminal-text';

test('Notion Doctor only checks the token identity, without a Dotfiles checkout or database reads', async () => {
  const entries = new Map<ConfigKey, ConfigEntry>([
    [
      notionTokenKey,
      {
        key: notionTokenKey,
        source: 'Environment',
        value: 'fixture-token',
        configure: configHints[notionTokenKey],
      },
    ],
  ]);
  const requests: string[] = [];
  const system = {
    ...createDotfilesSystem(),
    environment: { NOTION_TOKEN: 'fixture-token' },
    fetch: async (
      input: Parameters<typeof fetch>[0],
      options?: RequestInit,
    ) => {
      requests.push(`${options?.method} ${input}`);
      return Response.json({ id: 'fixture-id' });
    },
  };
  expect((await diagnoseNotion(entries, true, system)).status).toBe('skipped');
  expect((await diagnoseNotion(new Map(), false, system)).status).toBe(
    'warning',
  );
  const result = await diagnoseNotion(entries, false, system);
  expect(requests).toEqual(['GET https://api.notion.com/v1/users/me']);
  expect(result).toMatchObject({ status: 'ok', verified: 'GET users/me' });
  expect(JSON.stringify(result)).not.toContain('fixture-id');
  const rejected = await diagnoseNotion(entries, false, {
    ...system,
    fetch: async () => new Response(null, { status: 401 }),
  });
  expect(rejected).toMatchObject({
    status: 'warning',
    message: 'Token rejected',
  });
});

test('Doctor shows every active setting in config groups without revealing credentials', () => {
  const active = Object.keys(configHints).filter(
    (key) => !key.startsWith('completion.') || key === completionKeys[0],
  );
  const entries = new Map<ConfigKey, ConfigEntry>();
  for (const key of configKeys) {
    entries.set(key, {
      key,
      source: 'Unset',
      value: null,
      configure: configHints[key],
    });
  }
  const saved = logseqServers[0].apiKey;
  for (const key of [saved, notionTokenKey] as const) {
    entries.set(key, {
      key,
      source: key === saved ? 'Saved' : 'Environment',
      value: 'sensitive-fixture',
      configure: configHints[key],
    });
  }
  const settings = [...entries.values()].reverse();
  const groups = configDashboard(settings).sections;
  const checks = doctorConfiguration(settings);
  expect(active.sort()).toEqual(checks.map((check) => check.id).sort());
  expect(
    checks.map(({ category, key, name }) => ({ category, key, name })),
  ).toEqual(
    groups.flatMap((group) =>
      group.rows.map((row) => ({
        category: group.label,
        key: row.id,
        name: row.label,
      })),
    ),
  );
  const rows =
    doctorDashboard(checks).sections.find(
      (section) => section.id === 'Configuration',
    )?.rows ?? [];
  expect(rows.map((row) => row.heading).filter(Boolean)).toEqual(
    groups.map((group) => group.label),
  );
  expect(rows.map((row) => row.value)).toEqual(
    checks.map((check) => check.key),
  );
  expect(rows.find((row) => row.id === saved)?.valueSource).toBe('Saved');
  expect(
    rows.find((row) => row.id === logseqServers[1].apiKey)?.valueSource,
  ).toBe('Unset');
  const output = formatDoctor(checks, { color: false, columns: 100 });
  for (const key of configKeys) expect(output).toContain(key);
  for (const { label } of groups) expect(output).toContain(`  ${label}\n`);
  expect(JSON.stringify({ checks, rows, output })).not.toContain(
    'sensitive-fixture',
  );
  const narrow = formatDoctor(checks, {
    color: false,
    columns: 42,
    details: true,
  });
  for (const line of narrow.split('\n'))
    expect(displayWidth(line)).toBeLessThanOrEqual(42);
});

test('Anki local probe reads the collection identity without synchronizing', async () => {
  const calls: string[] = [];
  const result = await probeLocalAnki(
    'http://127.0.0.1:8765/api/v1',
    async (_url, options) => {
      const message = JSON.parse(String(options?.body));
      calls.push(message.method);
      if (message.method === 'decks.list') {
        expect(message.params).toEqual({ session: 'session' });
        return Response.json({ jsonrpc: '2.0', id: 2, result: { decks: [] } });
      }
      return Response.json({
        jsonrpc: '2.0',
        id: 1,
        result: { profile: 'private profile', session: 'session' },
      });
    },
  );
  expect(result).toBe('connected');
  expect(calls).toEqual(['collection.get', 'decks.list']);
  expect(
    await probeLocalAnki('http://127.0.0.1:8765/api/v1', async () => {
      throw new TypeError('fetch failed', {
        cause: Object.assign(new Error(), { code: 'ECONNREFUSED' }),
      });
    }),
  ).toBe('offline');
});

test('remote Anki doctor verifies deck access and closes the session without sync tools', async () => {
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
      if (message.method === 'tools/call') {
        expect(message.params).toEqual({
          name: 'get_deck_names',
          arguments: {},
        });
        return Response.json({
          jsonrpc: '2.0',
          id: 3,
          result: { structuredContent: { decks: ['private'] } },
        });
      }
      if (message.method !== 'tools/list')
        throw new Error('Unexpected tool invocation');
      return new Response(
        'data: ' +
          JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            result: { tools: [{ name: 'get_deck_names' }] },
          }) +
          '\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    },
    ['get_sync_status', 'sync', 'get_deck_names'],
  );
  expect(status).toEqual({
    verified: 'get_deck_names',
    tools: ['get_deck_names'],
    evidence: 'Deck list readable',
  });
  expect(methods).toEqual([
    'initialize',
    'notifications/initialized',
    'tools/list',
    'tools/call',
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
      accountPluginId: webToolkitPluginId,
      appVersion: '1.0.1',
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
          status: 'warning',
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
    const work = join(
      home,
      process.platform === 'darwin'
        ? 'Library/Application Support'
        : 'AppData/Local',
      'Claude-3p/local-agent-mode-sessions/account/profile/cowork_plugins',
    );
    const copy = join(work, 'org/org-provisioned/cthu-ai-toolkit');
    const version = release.version;
    await put(join(work, 'installed_plugins.json'), {
      plugins: {
        'cthu-ai-toolkit@org-provisioned': [{ version, installPath: copy }],
      },
    });
    await put(join(copy, '.org-plugin-version'), { version });
    await put(join(copy, '.claude-plugin/plugin.json'), {
      name: 'cthu-ai-toolkit',
      version,
    });
    const verified = await diagnoseToolkit(
      release,
      {
        ...createDotfilesSystem(home),
        which: async () => undefined,
      },
      paths,
    );
    expect(
      verified.find((row) => row.id === 'toolkit.claude-3p.work'),
    ).toMatchObject({
      status: 'ok',
      message: expect.stringContaining('Work sync verified'),
    });
  } finally {
    if (dshHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = dshHome;
    await rm(home, { recursive: true, force: true });
  }
});

test('MCP requires a real read and never tries a write fallback or exposes a payload', async () => {
  const names = ['vault_list', 'vault_read', 'search_simple', 'vault_write'];
  const result = await verifyRead('obsidian', names, async (name, args) => {
    expect(name).toBe('vault_list');
    expect(args).toEqual({});
    return {
      content: [
        { type: 'text', text: JSON.stringify({ files: ['private-note.md'] }) },
      ],
    };
  });
  expect(result.verified).toBe('vault_list');
  expect(result.issue).toBeUndefined();
  expect(toolDetail(result)).toContain('vault_write');
  expect(toolDetail(result)).not.toContain('private-note');
  for (const reply of [
    { isError: true, structuredContent: { files: [] } },
    { structuredContent: { error: 'secret', files: [] } },
    { content: [{ type: 'text', text: 'private upstream error' }] },
    { structuredContent: { files: 'invalid' } },
    { structuredContent: { success: false, files: [] } },
  ]) {
    const failed = await verifyRead('obsidian', names, async () => reply);
    expect(failed.issue).toBeTruthy();
    expect(failed.verified).toBeUndefined();
    expect(JSON.stringify(failed)).not.toContain('private');
    expect(JSON.stringify(failed)).not.toContain('secret');
  }
  let count = 0;
  const missing = await verifyRead('logseq', ['write_note'], async () => {
    count++;
  });
  expect(missing.issue).toContain('Missing');
  expect(count).toBe(0);
});

test('a paginated authenticated MCP that denies reads reports its tools and never passes', async () => {
  const calls: string[] = [];
  const server = createServer(async (req, res) => {
    if (req.method === 'DELETE') {
      res.writeHead(204).end();
      return;
    }
    const parts: Buffer[] = [];
    for await (const part of req) parts.push(part);
    const { method, id, params } = JSON.parse(Buffer.concat(parts).toString());
    calls.push(method === 'tools/call' ? params.name : method);
    if (method === 'notifications/initialized') {
      res.writeHead(202).end();
      return;
    }
    const result =
      method === 'initialize'
        ? { protocolVersion: '2025-06-18', capabilities: { tools: {} } }
        : method === 'tools/list'
          ? params.cursor
            ? { tools: [{ name: 'vault_list' }] }
            : { tools: [{ name: 'vault_write' }], nextCursor: 'page2' }
          : {
              isError: true,
              content: [{ type: 'text', text: 'secret payload' }],
            };
    res
      .writeHead(200, {
        'Content-Type': 'application/json',
        'Mcp-Session-Id': 'private',
      })
      .end(JSON.stringify({ jsonrpc: '2.0', id, result }));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address() as AddressInfo;
    const result = await probeVault(
      'obsidian',
      `http://127.0.0.1:${port}/mcp`,
      'fixture-key',
      'Obsidian',
      'chc config',
    );
    expect(calls).toEqual([
      'initialize',
      'notifications/initialized',
      'tools/list',
      'tools/list',
      'vault_list',
    ]);
    expect(result.tools).toEqual(['vault_write', 'vault_list']);
    expect(result.issue).toContain('vault_list');
    expect(result.verified).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain('secret payload');
  } finally {
    server.close();
  }
});

test('Anki connectivity requires a deck read and never falls back to sync tools', async () => {
  const calls: string[] = [];
  const tools = ['sync', 'get_sync_status'];
  const probe = (names: string[], reply: unknown) =>
    verifyRead('anki', names, async (name) => {
      calls.push(name);
      return reply;
    });
  expect((await probe(tools, {})).issue).toContain('get_deck_names');
  expect(calls).toHaveLength(0);
  tools.push('get_deck_names');
  const result = await probe(tools, {
    content: [{ type: 'text', text: '["private"]' }],
  });
  expect(result.verified).toBe('get_deck_names');
  expect(JSON.stringify(result)).not.toContain('private');
  for (const reply of [
    { structuredContent: { required: 1 } },
    { structuredContent: { decks: [false] } },
    { isError: true, content: [{ type: 'text', text: 'private' }] },
  ]) {
    const failed = await probe(tools, reply);
    expect(failed.issue).toBeTruthy();
    expect(JSON.stringify(failed)).not.toContain('private');
  }
  expect(calls).toEqual(Array(4).fill('get_deck_names'));
});

test('remote Logseq validates list_notes result arrays without exposing note names', async () => {
  const probe = (reply: unknown) =>
    verifyRead('logseq', ['list_notes'], async (name, args) => {
      expect(name).toBe('list_notes');
      expect(args).toEqual({});
      return reply;
    });
  for (const result of [[], ['private-note.md', 'private-page.md']]) {
    const check = await probe({
      isError: false,
      structuredContent: { result },
      content: result.map((text) => ({ type: 'text', text })),
    });
    expect(check.verified).toBe('list_notes');
    expect(check.issue).toBeUndefined();
    expect(check.evidence).toContain(String(result.length));
    expect(JSON.stringify(check)).not.toContain('private');
  }
  for (const reply of [
    { isError: true, structuredContent: { result: [] } },
    { structuredContent: { success: false, result: [] } },
    { structuredContent: { error: 'private failure', result: [] } },
    { structuredContent: { result: 'private-note.md' } },
    { structuredContent: { result: [false] } },
  ]) {
    const failed = await probe(reply);
    expect(failed.issue).toBeTruthy();
    expect(failed.verified).toBeUndefined();
    expect(JSON.stringify(failed)).not.toContain('private');
  }
});

test('local Logseq invokes its list tool without disclosing filenames, and fails for an unusable graph', async () => {
  const root = await mkdtemp(join(tmpdir(), 'chc-local-doctor-'));
  try {
    for (const folder of ['pages', 'journals']) await mkdir(join(root, folder));
    await writeFile(join(root, 'pages', 'private-note.md'), 'private data');
    const result = await probeLocalGraph(logseqServers[0], root);
    expect(result.tools).toContain('list_notes');
    expect(result.verified).toBe('list_notes');
    expect(result.evidence).toContain('1 ');
    expect(JSON.stringify(result)).not.toContain('private');
    await rm(join(root, 'pages'), { recursive: true });
    await expect(probeLocalGraph(logseqServers[0], root)).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('bundled MCPs expose their declared tools and load panel resources via stdio', async () => {
  const root = join(import.meta.dir, '../../../../ai-toolkit');
  const system = createDotfilesSystem();
  const release = await readToolkitRelease(root);
  const names = new Set(
    release.mcp
      .filter((server) => server.entry && server.tool)
      .map((server) => server.name),
  );
  for (const hook of release.hooks)
    for (const companion of Object.values(hook.targets)) {
      if (companion && companion !== 'markdown') names.add(companion);
    }
  expect(names.size).toBeGreaterThanOrEqual(2);
  for (const name of names) {
    const report = await probePanel(root, name, system);
    expect(report.verified).toBe('resources/read');
    expect(report.tools.length).toBe(1);
    const broken = await probePanel(root, name, {
      ...system,
      run: async (...args) => {
        const value = await system.run(...args);
        return {
          ...value,
          stdout: value.stdout
            .split('\n')
            .filter((line) => line.trim() && JSON.parse(line).id !== 3)
            .join('\n'),
        };
      },
    });
    expect(broken.issue).toBeTruthy();
  }
  expect((await localAnkiTools(root, system)).length).toBeGreaterThanOrEqual(4);
});

test('local Anki fails if collection discovery succeeds but the read is denied', async () => {
  const result = await probeLocalAnki(
    'http://127.0.0.1:8765/api/v1',
    async (_url, options) => {
      const request = JSON.parse(String(options?.body));
      return Response.json({
        jsonrpc: '2.0',
        id: request.id,
        ...(request.id === 1
          ? { result: { profile: 'private', session: 'private' } }
          : { error: { code: -32603, message: 'private' } }),
      });
    },
  );
  expect(result).toBe('failed');
});

test('narrow detail output splits evidence lines and includes tool names', () => {
  const report = {
    tools: ['vault_list', 'vault_write'],
    verified: 'vault_list',
    evidence: '1 item',
  };
  const output = stripVTControlCharacters(
    formatDoctor(
      [
        {
          id: 'obsidian',
          group: 'Connections',
          name: 'Obsidian',
          status: 'ok',
          message: 'Read passed',
          detail: toolDetail(report),
        },
      ],
      { columns: 42, details: true, color: false },
    ),
  );
  expect(output.replaceAll(/\s/g, '')).toContain('vault_write');
  expect(output).not.toContain('\\x0a');
  expect(output.split('\n').every((line) => displayWidth(line) <= 42)).toBe(
    true,
  );
});

test('Logseq checks local and remote independently, reporting a failed fallback even with a working graph', async () => {
  const home = await mkdtemp(join(tmpdir(), 'doctor-logseq-pair-'));
  const server = logseqServers[0];
  const key = server.apiKey;
  const hint = server.localKey;
  const root = join(home, 'graph');
  const config = chcConfigPath(home);
  const setLocal = async (value: string) =>
    writeFile(
      config,
      JSON.stringify({
        mcp: { logseq: { [server.profile]: { localPath: value } } },
      }),
    );
  try {
    for (const folder of ['pages', 'journals'])
      await mkdir(join(root, folder), { recursive: true });
    await mkdir(dirname(config), { recursive: true });
    await setLocal(root);
    const [local, remote] = await diagnoseLogseq(
      new Map(),
      false,
      home,
      server,
    );
    expect(local.status).toBe('ok');
    expect(local.message).toContain('Selected');
    expect(remote.message).toContain('Not selected');
    expect(local.id).toBe(`logseq.${server.profile}.local`);
    expect(remote.id).toBe(`logseq.${server.profile}.remote`);
    expect(remote.status).toBe('warning');
    expect(remote.action).toBe(`chc config set ${key}`);
    expect(remote.verified).toBeUndefined();
    expect(remote.tools).toBeUndefined();
    expect(JSON.stringify([local, remote])).not.toContain(root);
    const offline = await diagnoseLogseq(new Map(), true, home, server);
    expect(offline.map((row) => row.status)).toEqual(['ok', 'skipped']);
    await rm(join(root, 'pages'), { recursive: true });
    const failed = await diagnoseLogseq(new Map(), false, home, server);
    expect(failed.map((row) => row.status)).toEqual(['error', 'error']);
    expect(summarizeDoctor(failed).error).toBeGreaterThan(0);
    expect(failed[0].action).toContain(hint);
    expect(failed[1].action).toContain(key);
    const blocked = await diagnoseLogseq(new Map(), true, home, server);
    expect(blocked[0].status).toBe('error');
    expect(blocked[0].message).toContain('Distribution blocked');
    expect(blocked[1].status).toBe('skipped');
    expect(
      assessEndpoints(server.label, blocked[0], {
        ...remote,
        status: 'ok',
        verified: 'list_notes',
      }).map((row) => row.status),
    ).toEqual(['error', 'ok']);
    await setLocal('remote');
    const disabled = await diagnoseLogseq(new Map(), false, home, server);
    expect(disabled.map((row) => row.status)).toEqual(['skipped', 'error']);
    expect(disabled[0].detail).toContain('remote');
    expect(disabled[1].message).toContain('Remote route');
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

test('local and remote health keeps a usable fallback and fails only after both reads fail', () => {
  const endpoint = (
    id: string,
    status: DoctorCheck['status'],
  ): DoctorCheck => ({
    id,
    group: 'Connections',
    name: id,
    status,
    message: 'fixture',
    detail: 'evidence',
    action: 'repair',
  });
  expect(
    assessEndpoints(
      'Anki',
      endpoint('local', 'warning'),
      endpoint('remote', 'skipped'),
      true,
    )[0].status,
  ).toBe('warning');
  for (const [local, remote, expected] of [
    ['ok', 'ok', ['ok', 'ok']],
    ['ok', 'warning', ['ok', 'warning']],
    ['warning', 'ok', ['warning', 'ok']],
    ['warning', 'warning', ['error', 'error']],
    ['skipped', 'ok', ['skipped', 'ok']],
    ['skipped', 'warning', ['skipped', 'error']],
    ['warning', 'skipped', ['error', 'skipped']],
    ['skipped', 'skipped', ['skipped', 'skipped']],
  ] as const) {
    const results = assessEndpoints(
      'Logseq Reading',
      endpoint('local', local),
      endpoint('remote', remote),
    );
    expect(results.map((row) => row.status)).toEqual([...expected]);
    for (const result of results.filter((row) => row.status === 'error')) {
      expect(result.action).toBe('repair');
      expect(result.detail).toContain('evidence');
      expect(result.detail).toContain('Logseq Reading');
    }
  }
});

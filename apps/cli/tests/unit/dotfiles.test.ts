import { afterEach, describe, expect, test } from 'bun:test';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  cycleChoice,
  dotfilesView,
  updateSelection,
} from '../../src/command/dotfiles-tui';
import { diffPreview } from '../../src/command/file-diff';
import { readDevice, setDevice } from '../../src/domain/chc-config-store';
import { requireNotionToken } from '../../src/domain/dotfiles/auth';
import {
  applyTarget,
  type FileChange,
  type FileChoice,
  fileChanges,
  fileChoices,
  prepareDraft,
} from '../../src/domain/dotfiles/configuration';
import {
  bindDevice,
  liveLibrary,
  resolveDeviceTools,
  suggestedDevice,
  type Tool,
} from '../../src/domain/dotfiles/live';
import {
  projectPreferences,
  validatePreferences,
} from '../../src/domain/dotfiles/preferences';
import { inventory, packageCommand } from '../../src/domain/dotfiles/software';
import {
  defaults,
  executePlan,
  extensionChanges,
  type Plan,
  planChanges,
} from '../../src/domain/dotfiles/workflow';
import {
  NotionApi,
  type NotionPage,
  redactSecrets,
} from '../../src/infra/dotfiles/notion-http';
import { privateWrite } from '../../src/infra/dotfiles/private-store';
import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../../src/infra/dotfiles/system';
import type { ToolPreparationEvent } from '../../src/infra/dotfiles/tooling';

const root = resolve(import.meta.dir, '../../../..');
const dirs: string[] = [];
async function temporary() {
  const path = await mkdtemp(join(tmpdir(), 'chc-dotfiles-test-'));
  dirs.push(path);
  return path;
}
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});
async function testSystem() {
  const home = await temporary();
  const calls: { command: string; args: string[] }[] = [];
  const s: DotfilesSystem = {
    ...createDotfilesSystem(),
    home,
    environment: {
      ...process.env,
      HOME: home,
      XDG_CONFIG_HOME: join(home, '.config'),
      XDG_DATA_HOME: join(home, '.local/share'),
    },
    os: 'linux',
    wsl: false,
    arch: 'x64',
    which: async () => undefined,
    run: async (command, args) => {
      calls.push({ command, args });
      return { code: 0, stdout: '', stderr: '' };
    },
    fetch: async () => {
      throw new Error('Unexpected network');
    },
  };
  return { s, calls };
}
describe('Notion API authentication and private storage', () => {
  test('bounded retries honor Retry-After and do not reflect request secrets', async () => {
    let count = 0;
    const sleeps: number[] = [];
    const client = new NotionApi(
      'FAKE_IDENTIFIABLE_SECRET',
      async () => {
        count++;
        return new Response('FAKE_IDENTIFIABLE_SECRET', {
          status: 429,
          headers: { 'Retry-After': '1' },
        });
      },
      undefined,
      async (ms) => {
        sleeps.push(ms);
      },
    );
    await expect(client.identity()).rejects.toThrow('Notion HTTP 429');
    expect(count).toBe(4);
    expect(sleeps).toEqual([1000, 1000, 1000]);
    expect(redactSecrets('reflected FAKE_IDENTIFIABLE_SECRET')).not.toContain(
      'FAKE_IDENTIFIABLE_SECRET',
    );
    count = 0;
    const long = new NotionApi(
      'fake',
      async () => {
        count++;
        return new Response('', {
          status: 429,
          headers: { 'Retry-After': '90' },
        });
      },
      undefined,
      async () => {
        throw new Error('Must not retry early');
      },
    );
    await expect(long.identity()).rejects.toThrow('budget');
    expect(count).toBe(1);
  });
  test('query and relation pagination complete; later failures produce no partial result', async () => {
    let q = 0,
      r = 0;
    const client = new NotionApi('fake', async (url) => {
      const u = String(url);
      if (u.includes('/properties/')) expect(u).toContain('/properties/x%3Ay?');
      if (u.includes('/query'))
        return Response.json(
          q++ === 0
            ? {
                results: [
                  {
                    id: 'page',
                    properties: {
                      Tools: {
                        id: 'x%3Ay',
                        type: 'relation',
                        relation: [{ id: 'first' }],
                        has_more: true,
                      },
                    },
                  },
                ],
                has_more: true,
                next_cursor: 'next',
              }
            : { results: [], has_more: false },
        );
      r++;
      return Response.json(
        r === 1
          ? {
              results: [{ relation: { id: 'first' } }],
              has_more: true,
              next_cursor: 'second',
            }
          : { results: [{ relation: { id: 'last' } }], has_more: false },
      );
    });
    const pages = await client.pages('source');
    expect(q).toBe(2);
    expect(r).toBe(2);
    expect(pages[0].properties.Tools.relation).toEqual([
      { id: 'first' },
      { id: 'last' },
    ]);
    let n = 0;
    const failure = new NotionApi('fake', async () =>
      ++n === 1
        ? Response.json({ results: [], has_more: true, next_cursor: 'next' })
        : new Response('', { status: 403 }),
    );
    await expect(failure.pages('source')).rejects.toThrow('403');
  });
  test('private writes restrict access and reject linked storage', async () => {
    const { s } = await testSystem();
    const directory = join(s.home, '.cthutool/state/private');
    const path = join(directory, 'record.json');
    await privateWrite(path, 'old', s);
    if (process.platform !== 'win32') {
      expect((await lstat(path)).mode & 0o777).toBe(0o600);
      expect((await lstat(directory)).mode & 0o777).toBe(0o700);
    }
    await rm(path);
    await symlink(join(s.home, 'elsewhere'), path);
    await expect(privateWrite(path, 'secret', s)).rejects.toThrow('linked');
  });
});
test('Environment credential is required and is never written by live queries', async () => {
  const { s } = await testSystem();
  s.environment = { NOTION_TOKEN: ' ' };
  expect(() => requireNotionToken(s)).toThrow('NOTION_TOKEN');
  s.environment.NOTION_TOKEN = 'test-token';
  let count = 0;
  s.fetch = async (_url, init) => {
    count++;
    expect(new Headers(init?.headers).get('authorization')).toBe(
      'Bearer test-token',
    );
    return new Response('test-token', { status: 401 });
  };
  await expect(liveLibrary(s, root)).rejects.toThrow('NOTION_TOKEN');
  expect(count).toBe(1);
  expect(await readDevice(s.home)).toBeUndefined();
});
test('private write failure preserves the previous state and leaves no temporary file', async () => {
  const { s } = await testSystem();
  const path = join(s.home, '.cthutool/state/private/record.json');
  await privateWrite(path, 'old-value', s);
  await expect(
    privateWrite(path, 'new-value', s, async () => {
      throw new Error('Injected rename failure');
    }),
  ).rejects.toThrow('Injected');
  expect(await readFile(path, 'utf8')).toBe('old-value');
  const { readdir } = await import('node:fs/promises');
  expect(await readdir(join(s.home, '.cthutool/state/private'))).toEqual([
    'record.json',
  ]);
});
test('prerequisite tooling reports installation choices, detected versions and reuse without reinstalling', async () => {
  const { ensureDotfilesTools } = await import(
    '../../src/infra/dotfiles/tooling'
  );
  const { s, calls } = await testSystem();
  const messages: ToolPreparationEvent[] = [];
  const installed = new Set(['brew']);
  s.os = 'darwin';
  s.which = async (c) => (installed.has(c) ? `/fake/${c}` : undefined);
  s.run = async (command, args) => {
    calls.push({ command, args });
    if (command === 'brew') installed.add(args[1]);
    return {
      code: 0,
      stdout: args[0] === '--version' ? `${command} fixture-version\n` : '',
      stderr: '',
    };
  };
  const previous = process.env.PATH;
  try {
    const fresh = await ensureDotfilesTools(s, (message) =>
      messages.push(message),
    );
    expect(fresh.map((t) => t.status)).toEqual(['installed', 'installed']);
    expect(fresh[0]).toMatchObject({
      tool: 'chezmoi',
      version: 'chezmoi fixture-version',
      path: '/fake/chezmoi',
      installer: 'Homebrew',
    });
    expect(messages).toContainEqual({
      type: 'tool_install',
      tool: 'chezmoi',
      installer: 'Homebrew',
    });
    expect(messages).toContainEqual({
      type: 'tool_ready',
      preparation: fresh[0],
    });
    messages.length = 0;
    const reused = await ensureDotfilesTools(s, (message) =>
      messages.push(message),
    );
    expect(reused.map((t) => t.status)).toEqual(['reused', 'reused']);
    expect(messages).toContainEqual({
      type: 'tool_ready',
      preparation: reused[0],
    });
    expect(calls.filter((c) => c.command === 'brew')).toEqual([
      { command: 'brew', args: ['install', 'chezmoi'] },
      { command: 'brew', args: ['install', 'mise'] },
    ]);
  } finally {
    process.env.PATH = previous;
  }
});
test('prerequisite tooling reports the selected installer before a failed installation', async () => {
  const { ensureDotfilesTools } = await import(
    '../../src/infra/dotfiles/tooling'
  );
  const { s } = await testSystem();
  s.os = 'windows';
  const messages: ToolPreparationEvent[] = [];
  s.run = async () => ({
    code: 1,
    stdout: '',
    stderr: 'fixture installer failed',
  });
  const previous = process.env.PATH;
  try {
    await expect(
      ensureDotfilesTools(s, (m) => messages.push(m)),
    ).rejects.toThrow('fixture installer failed');
    expect(messages).toEqual([
      { type: 'tool_check', tool: 'chezmoi' },
      { type: 'tool_install', tool: 'chezmoi', installer: 'winget' },
    ]);
  } finally {
    process.env.PATH = previous;
  }
});
test('Windows ACL failure stops a private write before any new state is written', async () => {
  const { s, calls } = await testSystem();
  const path = join(s.home, '.cthutool/state/private/record.json');
  await privateWrite(path, 'previous-state', s);
  s.os = 'windows';
  s.run = async (command, args) => {
    calls.push({ command, args });
    return { code: 1, stdout: '', stderr: 'ACL denied' };
  };
  await expect(privateWrite(path, 'new-secret', s)).rejects.toThrow(
    'ACL denied',
  );
  expect(await readFile(path, 'utf8')).toBe('previous-state');
  expect(calls[0].args.join(' ')).toContain('SetAccessRuleProtection');
  expect(calls[0].args.join(' ')).not.toContain('new-secret');
});
test('Notion overload status 529 retries within the same bounded policy', async () => {
  let requests = 0;
  const delays: number[] = [];
  const client = new NotionApi(
    'fake-overload-token',
    async () =>
      ++requests < 4
        ? new Response('', { status: 529, headers: { 'Retry-After': '0' } })
        : Response.json({}),
    undefined,
    async (ms) => {
      delays.push(ms);
    },
  );
  await client.request('users/me');
  expect(requests).toBe(4);
  expect(delays).toEqual([0, 0, 0]);
});

const deviceId = '1'.repeat(32);
const toolId = '2'.repeat(32);
const device = {
  id: deviceId,
  name: 'TEST - Desktop',
  os: 'Linux',
  tools: [toolId],
};
const tool: Tool = {
  id: toolId,
  name: 'git',
  method: 'apt',
  pkg: 'git',
  selected: true,
  checks: ['git --version'],
  aliases: [],
  runtime: '',
};
const title = { id: 'name', type: 'title', title: [{ plain_text: 'git' }] };
const active = { id: 'state', type: 'select', select: { name: 'active' } };
const page: NotionPage = {
  id: toolId,
  properties: {
    Name: title,
    State: active,
    'Linux Install': { id: '1', type: 'select', select: { name: 'apt' } },
    'Linux Package': {
      id: '2',
      type: 'rich_text',
      rich_text: [{ plain_text: 'git' }],
    },
    Checks: {
      id: '3',
      type: 'rich_text',
      rich_text: [{ plain_text: 'git --version' }],
    },
  },
};
test('first use requires explicit confirmation even with a unique hostname, and stores just the page id', async () => {
  const { s } = await testSystem();
  expect(suggestedDevice([device], 'test')).toEqual(device);
  expect(suggestedDevice([device, device], 'Test')).toBeUndefined();
  expect(suggestedDevice([device], 'other')).toBeUndefined();
  expect(await bindDevice(s, [device], async () => undefined)).toBeUndefined();
  expect(await readDevice(s.home)).toBeUndefined();
  await expect(
    bindDevice(s, [device], undefined, 'a'.repeat(32)),
  ).rejects.toThrow();
  expect(await bindDevice(s, [device], undefined, deviceId)).toEqual(device);
  expect(await readDevice(s.home)).toBe(deviceId);
  await setDevice(s.home);
  expect(await readDevice(s.home)).toBeUndefined();
});
test('live plan follows the stable relation on every read, ignores Apps and never publishes files', async () => {
  const { s } = await testSystem();
  s.environment = { NOTION_TOKEN: 'fake' };
  const requests: string[] = [];
  await setDevice(s.home, deviceId);
  let n = 0;
  s.fetch = async (input, init) => {
    expect(init?.method).toBe('POST');
    requests.push(String(input));
    const result =
      ++n % 2
        ? [
            {
              id: deviceId,
              properties: {
                Name: { ...title, title: [{ plain_text: 'Renamed' }] },
                OS: { ...active, select: { name: 'Linux' } },
                'Dev Tools': {
                  type: 'relation',
                  id: 'r',
                  relation: [{ id: toolId }],
                },
                Apps: { type: 'relation', has_more: true },
              },
            },
          ]
        : [page];
    return Response.json({ results: result, has_more: false });
  };
  const first = await planChanges(s, { only: 'tools' });
  expect(first.errors).toEqual({});
  expect(first.device?.name).toBe('Renamed');
  expect(first.changes[0]?.status).toBe('missing');
  expect(defaults(first).size).toBe(1);
  s.which = async (cmd) => (cmd === 'git' ? '/git' : undefined);
  const second = await planChanges(s, { only: 'tools' });
  expect(second.changes[0]?.status).toBe('ready');
  expect(requests).toHaveLength(4);
  expect(requests.every((url) => url.endsWith('/query'))).toBe(true);
  expect(() => resolveDeviceTools(device, [], 'Linux')).toThrow();
  expect(() => resolveDeviceTools(device, [page, page], 'Linux')).toThrow();
  expect(() =>
    resolveDeviceTools(
      device,
      [{ ...page, properties: { Name: title } }],
      'Linux',
    ),
  ).toThrow();
});
test('no implicit binding or partial plan on Notion failure; config-only never contacts Notion', async () => {
  const { s, calls } = await testSystem();
  let network = 0;
  s.fetch = async () => {
    network++;
    throw new Error('unexpected');
  };
  const plan = await planChanges(s, { only: 'config' });
  expect(plan.errors.tools).toBeUndefined();
  expect(plan.errors.config).toContain('chezmoi');
  expect((await planChanges(s, { only: 'tools' })).errors.tools).toContain(
    'dotfiles.device',
  );
  expect(network).toBe(0);
  expect(calls.every((c) => c.command === 'git')).toBe(true);
});
test('manager adapters reject script text and do not execute remote health commands', async () => {
  const { s, calls } = await testSystem();
  for (const pkg of [
    '--help',
    'git;echo injected',
    'node@1 && whoami',
    'foo/bar',
    'foo\ncmd',
  ])
    expect(packageCommand({ ...tool, pkg })).toBeUndefined();
  const rows = await inventory(s, [
    { ...tool, checks: ['git;echo unsafe'] },
    { ...tool, id: 'b', name: 'unlinked', selected: false },
  ]);
  expect(rows.length).toBe(1);
  expect(calls).toHaveLength(0);
  expect(
    packageCommand({ ...tool, method: 'winget', pkg: 'Git.Git' })?.args,
  ).toContain('Git.Git');
  expect(
    packageCommand({ ...tool, method: 'brew-cask', pkg: 'ghostty' })?.args,
  ).toContain('--cask');
  expect(
    packageCommand({ ...tool, method: 'mise', pkg: 'node@26.1.0' })?.args,
  ).toContain('node@26.1.0');
});
test('failed prerequisite skips dependents, independent work verifies, changed binding rejects writes', async () => {
  const { s, calls } = await testSystem();
  await setDevice(s.home, deviceId);
  const child = {
    ...tool,
    id: 'child',
    name: 'child',
    runtime: 'git',
    checks: ['child'],
  };
  const other = {
    ...tool,
    id: 'other',
    name: 'other',
    checks: ['other'],
    pkg: 'other',
  };
  const changes = await inventory(s, [child, other, tool]);
  const plan: Plan = { source: root, errors: {}, device, changes };
  let installed = false;
  s.which = async (cmd) =>
    installed && cmd === 'other' ? '/bin/other' : undefined;
  s.run = async (command, args) => {
    calls.push({ command, args });
    installed = args.includes('other');
    return { code: installed ? 0 : 1, stdout: '', stderr: 'fixture failure' };
  };
  const result = await executePlan(s, plan, defaults(plan));
  expect(result.find((r) => r.id === toolId)?.status).toBe('failed');
  expect(result.find((r) => r.id === 'child')?.status).toBe('skipped');
  expect(result.find((r) => r.id === 'other')?.status).toBe('done');
  expect(calls).toHaveLength(2);
  await setDevice(s.home, 'b'.repeat(32));
  expect(
    (await executePlan(s, plan, defaults(plan))).every(
      (r) => r.status !== 'done',
    ),
  ).toBe(true);
  expect(calls).toHaveLength(2);
});

test('version drift, installed extras and blocked dependencies are never installed by default', async () => {
  const { s } = await testSystem();
  s.which = async (binary) =>
    ['mise', 'node', 'git'].includes(binary) ? `/bin/${binary}` : undefined;
  s.run = async (cmd) => ({
    code: 0,
    stdout:
      cmd === 'mise' ? JSON.stringify({ node: [{ version: '20.1.0' }] }) : '',
    stderr: '',
  });
  const changes = await inventory(s, [
    { ...tool, selected: false },
    {
      ...tool,
      name: 'node',
      method: 'mise',
      pkg: 'node@26.0.0',
      id: 'runtime',
      checks: ['node --version'],
    },
    {
      ...tool,
      name: 'client',
      runtime: 'absent',
      id: 'client',
      checks: ['client'],
    },
  ]);
  expect(changes.map((t) => t.status)).toEqual(['extra', 'version', 'blocked']);
  const plan: Plan = { device, source: root, changes, errors: {} };
  expect(defaults(plan).size).toBe(0);
  expect([...defaults(plan, true)]).toEqual(['runtime']);
});
test('manual tools and extra packages are visible but not selectable', async () => {
  const { s } = await testSystem();
  s.which = async (cmd) => (cmd === 'git' ? '/bin/git' : undefined);
  const changes = await inventory(s, [
    { ...tool, selected: false },
    {
      ...tool,
      id: 'manual-tool',
      name: 'manual-tool',
      method: 'official',
      checks: ['manual-tool'],
    },
  ]);
  const plan: Plan = { device, source: root, errors: {}, changes };

  const view = dotfilesView(plan, defaults(plan));
  expect(view.sections.map((section) => section.id)).toEqual([
    'tools',
    'config',
  ]);
  expect(
    view.sections[0].rows.every((row) =>
      row.actions?.every((action) => action.id !== 'toggle'),
    ),
  ).toBe(true);
  expect(view.shortcuts?.space.id).toBe('toggle');
  expect(view.shortcuts?.a.id).toBe('review');
  expect(view.shortcuts?.r.id).toBe('refresh');
  expect(view.sections[1].rows[0].label).toBe('In sync');
});

test('device suggestions stay unbound on cancel and rebind by stable id even if display names change', async () => {
  const { s } = await testSystem();
  const devices = [
    { ...device, name: 'unmatched', id: 'b'.repeat(32) },
    { ...device, name: 'unmatched', id: 'c'.repeat(32) },
  ];
  await bindDevice(s, devices, async (editor) => {
    expect(editor.current).toBe('');
    expect(editor.choices[0].value).toBe('');
    return editor.choices[2].value;
  });
  expect(await readDevice(s.home)).toEqual(devices[1].id);
  await bindDevice(
    s,
    devices.map((d) => ({ ...d, name: 'renamed' })),
    async (editor) => {
      expect(editor.current).toBe(devices[1].id);
      return undefined;
    },
  );
  expect(await readDevice(s.home)).toEqual(devices[1].id);
});
test('diff defaults only select new files even with upgrades enabled', () => {
  const sample = {
    kind: 'config' as const,
    target: '/home/test',
    name: 'sample',
    depends: [],
    detail: 'diff',
    revision: 'before',
  };
  const plan: Plan = {
    source: root,
    errors: {},
    changes: [
      { ...sample, id: 'new', status: 'create' },
      { ...sample, id: 'edit', status: 'modify' },
      { ...sample, id: 'remove', status: 'remove' },
      { ...sample, id: 'conflict', status: 'conflict' },
    ],
  };
  expect([...defaults(plan, true)]).toEqual(['new']);
});

test('a tool-free config preview reads the running checkout and ignores an obsolete chezmoi binding', async () => {
  const { s, calls } = await testSystem();
  const stale = join(s.home, '.config', 'chezmoi');
  await mkdir(stale, { recursive: true });
  const data = JSON.stringify({
    sourceDir: 'relative/old',
    data: { local: { host: 'other' } },
  });
  await writeFile(join(stale, 'chezmoi.json'), data);
  s.which = async (cmd) => (cmd === 'chezmoi' ? 'chezmoi' : undefined);
  const plan = await planChanges(s, { only: 'config' });
  expect(plan.source).toBe(root);
  expect(plan.errors).toEqual({});
  expect(calls.find((c) => c.command === 'chezmoi')?.args).toContain(root);
  expect(await readFile(join(stale, 'chezmoi.json'), 'utf8')).toBe(data);
  expect(await readDevice(s.home)).toBeUndefined();
});

const diffRow: FileChange = {
  id: 'file:test',
  kind: 'config',
  name: 'test',
  target: '/home/test',
  status: 'conflict',
  depends: [],
  detail:
    'diff --git a/file b/file\r\nindex 123..345\r\n--- a/file\r\n+++ b/file\r\n@@ -10 +10 @@\r\n-old\r\n+new\r\n',
  revision: 'digest',
  repositoryPath: 'dotfiles/home/test',
  repositoryDetail: '--- Repository\n+++ Local\n@@ -1 +1 @@\n-new\n+old\n',
};
test('checkbox controls inclusion independently of the chosen action and edited draft', () => {
  expect(cycleChoice(diffRow, 'merge', 1)).toBe('apply');
  expect(cycleChoice(diffRow, 'merge', -1)).toBe('import');
  expect(cycleChoice(diffRow, 'import', 1)).toBe('merge');
  expect(fileChoices({ ...diffRow, repositoryPath: undefined })).not.toContain(
    'import',
  );
  expect(fileChoices({ ...diffRow, revision: '' })).toEqual([]);
  expect(fileChoices({ ...diffRow, status: 'remove' })).toEqual([]);
  const row = { ...diffRow };
  const plan: Plan = { source: root, errors: {}, changes: [row] };
  const selected = defaults(plan);
  const choices = new Map<string, FileChoice>();
  const file = () =>
    dotfilesView(plan, selected, [], undefined, choices).sections[1].rows[0];
  expect(file()).toMatchObject({
    value: 'Manual merge',
    marker: '☐',
    arrows: { right: { id: 'next' }, left: { id: 'previous' } },
    diff: { added: 1, removed: 1, hunks: 1 },
  });
  const press = (action: string) =>
    updateSelection(row, action, selected, choices);
  press('next');
  expect(file()).toMatchObject({ marker: '☐', value: 'Use repo' });
  expect(
    file().lines.some((line) => line.text.includes('Repository → Local')),
  ).toBe(true);
  expect(selected.size).toBe(0);
  press('toggle');
  expect(file().marker).toBe('☑');
  press('toggle');
  expect(selected.size).toBe(0);
  expect(choices.get(row.id)).toBe('apply');
  press('toggle');
  press('previous');
  expect(selected.has(row.id)).toBe(true);
  row.draft = prepareDraft(row, 'old\r\n', 'custom\n', 'new\n');
  expect(row.draft.content).toBe('custom\r\n');
  expect(file()).toMatchObject({
    marker: '☑',
    value: 'Draft ready',
    diff: { to: 'Draft' },
  });
  expect(file().diff?.patch).toContain('+custom');
  row.draft.destination = 'repository';
  expect(file().diff).toMatchObject({ from: 'Repository', to: 'Draft' });
  expect(file().diff?.patch).toContain('-new');
  row.draft.destination = 'both';
  expect(file().diff).toMatchObject({ from: 'Local', to: 'Draft' });
  expect(file().secondDiff).toMatchObject({ from: 'Repository', to: 'Draft' });
  press('previous');
  expect(file()).toMatchObject({
    value: 'Use local',
    diff: { from: 'Repository', to: 'Local' },
  });
  expect(file().diff?.patch).toContain('-new\n+old');
  expect(
    file().lines.some((line) => line.text.includes('Local → Repository')),
  ).toBe(true);
  press('toggle');
  expect(file()).toMatchObject({ marker: '☐', value: 'Use local' });
  const template = {
    ...row,
    name: '.zshrc',
    repositoryPath: 'dotfiles/home/dot_zshrc.tmpl',
  };
  const preview = dotfilesView(
    { ...plan, changes: [template] },
    selected,
    [],
    undefined,
    choices,
  ).sections[1].rows[0];
  expect(preview.value).toBe('Use local');
  expect(preview.lines.map((line) => line.text)).toContain(
    template.repositoryPath,
  );
  expect(
    preview.lines.some((line) => line.text.includes('entire shared template')),
  ).toBe(true);
  expect(() => prepareDraft(row, 'old', '')).toThrow();
  expect(() => prepareDraft(row, 'old', 'old')).toThrow();
});
test('diff parses counts without counting headers, preserves hunk numbers and strips terminal controls', () => {
  const preview = diffPreview(diffRow.detail.replace('+new', '+new\u001b[0m'));
  expect(preview?.patch).toStartWith('--- a/file');
  expect(preview?.patch).not.toContain('\u001b');
  expect(preview?.patch).toContain('@@ -10 +10 @@');
  expect(diffPreview('Symbolic link. Review manually.')).toBeUndefined();
  expect(diffPreview('Binary files a and b differ')).toBeUndefined();
});
test('installed modules, registered fonts and versioned Windows products do not trigger duplicate installs', async () => {
  const { s } = await testSystem();
  s.os = 'windows';
  s.run = async (command) => ({
    code: 0,
    stderr: '',
    stdout:
      command === 'pwsh'
        ? 'PSScriptAnalyzer\r\nTerminal-Icons\n'
        : 'Visual Studio Build Tools 2026\r\nMiniforge3 26.1.0-0 (Python 3.13.12 64-bit)\nFiraCode Nerd Font\n',
  });
  const rows = await inventory(
    s,
    [
      ['firacode-nerd-font', 'official', 'FiraCode Nerd Font'],
      ['miniforge3', 'winget', 'CondaForge.Miniforge3'],
      [
        'visual-studio-build-tools',
        'winget',
        'Microsoft.VisualStudio.BuildTools',
      ],
      ['psscriptanalyzer', 'powershell-gallery', 'PSScriptAnalyzer'],
      ['terminal-icons', 'powershell-gallery', 'Terminal-Icons'],
    ].map(([name, method, pkg]) => ({
      ...tool,
      id: name,
      name,
      method,
      pkg,
      checks: [],
    })),
  );
  expect(rows.filter((r) => r.status === 'ready')).toHaveLength(5);
});

test('shared JSONC respects comments, unlisted fields, array identities and unrelated profiles', () => {
  const raw =
    '\uFEFF{\r\n // retain me\r\n "profiles":{"list":[{"name":"private","secret":"local"},{"source":"pwsh","font":{"face":"old","weight":"bold"},"guid":"private"}]},\r\n}';
  const template =
    '{"profiles":{"list":[{"source":"pwsh","font":{"face":"new"}}]},"extra":true}';
  const v = projectPreferences(raw, template);
  expect(v.local).not.toContain('private');
  expect(v.importable).not.toContain('private');
  expect(v.importable).toContain('old');
  validatePreferences(v.importable, template);
  expect(() => validatePreferences('{"unexpected":"x"}', template)).toThrow();
  const output = v.apply();
  expect(output).toContain('// retain me');
  expect(output).toContain('bold');
  expect(output).toContain('private');
  expect(output.startsWith('\uFEFF')).toBe(true);
  expect(projectPreferences(output, template).changed).toBe(false);
  expect(() => projectPreferences('{invalid', template)).toThrow();
  expect(() =>
    projectPreferences('[{"id":"a"},{"id":"a"}]', '[{"id":"a"}]'),
  ).toThrow();
});

test('linked terminals coexist, only shared preference paths appear, stale previews fail and reapply is clean', async () => {
  const { s } = await testSystem();
  s.os = 'windows';
  const wez = join(s.home, '.wezterm.lua');
  const unlinked = join(s.home, '.config/starship.toml');
  s.run = async (_cmd, args) => ({
    code: 0,
    stderr: '',
    stdout: args.includes('status') ? ` A ${wez}\n A ${unlinked}\n` : 'diff',
  });
  const selected = new Set([
    'wezterm',
    'windows-terminal',
    'visual-studio-code',
  ]);
  const preview = () => fileChanges(s, root, 'windows-desktop', true, selected);
  const first = await preview();
  expect(first.map((r) => r.name)).toContain('.wezterm.lua');
  expect(first).toHaveLength(4);
  for (const row of first.filter((r) =>
    r.repositoryPath?.startsWith('dotfiles/preferences/'),
  ))
    await applyTarget(s, root, 'windows-desktop', row);
  expect((await preview()).map((r) => r.name)).toEqual(['.wezterm.lua']);
  const target = first.find(
    (r) => r.repositoryPath === 'dotfiles/preferences/vscode/settings.json',
  )?.target as string;
  const baseline = await readFile(target, 'utf8');
  const raw = baseline
    .replace('One Dark Pro', 'Other')
    .replace(
      '{',
      '{\n // comment\n "remote.SSH.remotePlatform":{"secret":"private"},',
    );
  await writeFile(target, raw);
  const changed = async () =>
    (await preview()).find((r) => r.target === target) as FileChange;
  const row = await changed();
  expect(row.status).toBe('conflict');
  expect(JSON.stringify(row)).not.toContain('private');
  await writeFile(target, `${raw}\n`);
  await expect(
    applyTarget(s, root, 'windows-desktop', row, 'apply'),
  ).rejects.toThrow('changed');
  const backup = await applyTarget(
    s,
    root,
    'windows-desktop',
    await changed(),
    'apply',
  );
  expect(JSON.parse(await readFile(backup as string, 'utf8')).text).toBe(
    `${raw}\n`,
  );
  expect(await readFile(target, 'utf8')).toContain('private');
  expect(await changed()).toBeUndefined();
});

test('VS Code only proposes missing extension IDs and never uninstalls extras', async () => {
  const { s } = await testSystem();
  s.run = async () => ({
    code: 0,
    stderr: '',
    stdout: 'Golang.Go\nextra.personal\n',
  });
  const rows = await extensionChanges(s, root, true);
  expect(
    rows.some(
      (r) => r.pkg === 'golang.go' || r.pkg === 'ms-vscode-remote.remote-wsl',
    ),
  ).toBe(false);
  expect(rows.some((r) => r.pkg === 'dbaeumer.vscode-eslint')).toBe(true);
  expect(rows.every((r) => r.action?.args[0] === '--install-extension')).toBe(
    true,
  );
});

import { afterEach, beforeEach, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '../../../..');
const executable = join(root, 'apps/cli/bin/chc.mjs');
const node = execFileSync('node', ['-p', 'process.execPath'], {
  encoding: 'utf8',
}).trim();
const completionKey =
  process.platform === 'win32' ? 'completion.powershell' : 'completion.zsh';
const otherCompletionKey =
  process.platform === 'win32' ? 'completion.zsh' : 'completion.powershell';

let home: string;
let working: string;
let environment: NodeJS.ProcessEnv;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'chc-config-test-'));
  working = join(home, 'other directory');
  await mkdir(working);
  environment = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    APPDATA: join(home, 'AppData', 'Roaming'),
    XDG_CONFIG_HOME: join(home, 'config'),
    XDG_DATA_HOME: join(home, 'data'),
    CTHUTOOL_CHC_DATA_DIR: join(home, 'obsidian'),
    CHC_COMPLETION_POWERSHELL_PROFILE: join(home, 'profile.ps1'),
    CHC_COMPLETION_ZSH_PROFILE: join(home, '.zshrc'),
  };
  for (const key of Object.keys(environment)) {
    if (
      [
        'PATH',
        'ANYSUB_TOKEN',
        'NOTION_TOKEN',
        'ONEDRIVE',
        'ONEDRIVECONSUMER',
      ].includes(key.toUpperCase())
    )
      delete environment[key];
  }
  environment.PATH = home;
});
afterEach(async () => {
  await rm(home, { force: true, recursive: true });
});

async function run(...args: string[]) {
  const command = Bun.spawn([node, executable, ...args], {
    cwd: working,
    env: environment,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [code, out, err] = await Promise.all([
    command.exited,
    new Response(command.stdout).text(),
    new Response(command.stderr).text(),
  ]);
  return { code, out, err };
}

async function json(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}

test('config list displays values, sources, and unavailable settings', async () => {
  const config = join(home, 'config', 'chezmoi', 'chezmoi.json');
  await json(config, {
    sourceDir: root,
    data: { local: { host: 'windows-desktop' } },
  });
  const vaults = ['First vault', 'Second vault'].map((name) => {
    const vaultPath = join(home, name);
    return { vaultPath, sourcePath: join(vaultPath, 'Agents') };
  });
  const profiles = join(home, 'obsidian', 'obsidian-agents.json');
  await json(profiles, { version: 3, vaults });

  const listing = await run('config', 'list');
  expect(listing).toMatchObject({ code: 0, err: '' });
  for (const term of [
    'CHC configuration',
    'Effective value',
    'Source',
    'Dotfiles',
    'dotfiles.device',
    'obsidian.vaultPath',
    'mcp.anki.local.url',
    'Not set',
    'chc.source',
    completionKey,
  ])
    expect(listing.out).toContain(term);
  expect(listing.out).not.toContain(otherCompletionKey);
  expect(listing.out).not.toContain('USAGE');
  expect(listing.out).not.toContain('cli.source');
  expect(listing.out).not.toContain('Interactive configuration');
  expect(listing.out).not.toContain('obsidian.vaults');
  expect(listing.out).not.toContain('mcp.obsidian.local.caFile');
  expect(listing.out).not.toContain('mcp.obsidian.local.vault');
  expect(await run('config', 'get', 'obsidian.vault', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  expect(listing.out).not.toContain('First vault');
  expect(listing.out).not.toContain('Second vault');
  expect(listing.out).not.toContain('agent.deployment-origin');
  expect((await run('config', 'list')).out).toBe(listing.out);
  expect(
    await run('config', 'get', 'mcp.obsidian.local.vault', '--json'),
  ).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  await writeFile(profiles, '{');
  const rows = JSON.parse((await run('config', 'list', '--json')).out).result;
  expect(
    rows.find((row: { key: string }) => row.key === 'chc.source'),
  ).toMatchObject({ source: 'Unavailable', value: null });
  expect(
    rows.find((row: { key: string }) => row.key === completionKey),
  ).toMatchObject({
    source: 'System',
    value: false,
  });
  expect(
    rows.find((row: { key: string }) => row.key === otherCompletionKey),
  ).toBeUndefined();
  expect(
    rows.find((row: { key: string }) => row.key === 'dotfiles.device'),
  ).toMatchObject({ value: null });
  expect((await run('config', '--help')).out).toContain(
    'Configure CHC interactively',
  );
  const help = (await run('config', '--help')).out;
  expect(help).not.toMatch(
    /^\s+(?:dotfiles|obsidian|source|completion|menu)\s+/m,
  );
  expect((await run('__complete', 'config', 'so')).out.trim()).toBe('');
  const source = await run('config', 'get', 'chc.source', '--json');
  expect(source.code).toBe(0);
  expect(JSON.parse(source.out).result).toMatchObject({
    key: 'chc.source',
    source: 'Unavailable',
    value: null,
  });
  expect(await run('config', 'get', 'cli.source', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  expect(
    await run('config', 'set', 'cli.source', 'local', '--json'),
  ).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  expect(await run('config', 'list', 'cli', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration namespace'),
  });
  expect(
    (await run('__complete', 'config', 'get', 'mcp.')).out
      .trim()
      .split(/\r?\n/),
  ).toEqual([
    'mcp.anki.local.url',
    'mcp.logseq.reading.localPath',
    'mcp.logseq.techLearning.localPath',
  ]);
  await expect(access(join(home, '.cthutool'))).rejects.toThrow();
});

test('retired URL and key settings are rejected without persisting or printing values', async () => {
  const secret = 'obsolete-secret';
  for (const key of [
    'mcp.anki.url',
    'mcp.anki.remote.url',
    'mcp.logseq.reading.apiKey',
    'mcp.logseq.techLearning.url',
    'mcp.obsidian.remote.apiKey',
    'mcp.obsidian.remote.url',
  ]) {
    const result = await run('config', 'set', key, secret, '--json');
    expect(result.code).toBe(1);
    expect(result.out + result.err).not.toContain(secret);
  }
});
test('Local Logseq settings are independently managed by config and reported by status', async () => {
  const key = 'mcp.logseq.reading.localPath';
  const graph = join(home, 'OneDrive', '应用', 'logseq', 'reading');
  const getPath = async () =>
    JSON.parse((await run('config', 'get', key, '--json')).out).result;
  const expected =
    process.platform === 'win32'
      ? graph
      : process.platform === 'darwin'
        ? join(
            home,
            'Library',
            'CloudStorage',
            'OneDrive-Personal',
            '应用',
            'logseq',
            'reading',
          )
        : 'remote';
  expect(await getPath()).toMatchObject({ source: 'Default', value: expected });
  expect((await run('config', 'set', key, 'auto')).code).toBe(1);
  await mkdir(join(graph, 'pages'), { recursive: true });
  await mkdir(join(graph, 'journals'));
  const resolvedDefault =
    process.platform === 'darwin' || process.platform === 'win32'
      ? await realpath(graph)
      : 'remote';
  expect(await getPath()).toMatchObject({
    source: 'Default',
    value: resolvedDefault,
  });
  expect((await run('config', 'set', key, './reading')).code).toBe(1);
  expect((await run('config', 'set', key, graph)).code).toBe(0);
  expect(await getPath()).toMatchObject({ source: 'Saved', value: graph });
  expect(
    (await run('config', 'set', 'mcp.logseq.techLearning.localPath', 'remote'))
      .code,
  ).toBe(0);
  const status = await run('logseq', 'status', '--json');
  expect(JSON.parse(status.out)).toMatchObject([
    { graph: 'reading', mode: 'local' },
    { graph: 'tech-learning', mode: 'remote' },
  ]);
  expect((await run('config', 'unset', key)).code).toBe(0);
  expect(await getPath()).toMatchObject({
    source: 'Default',
    value: resolvedDefault,
  });
  expect(
    (await run('config', 'get', 'mcp.logseq.techLearning.localPath')).out,
  ).toContain('remote');
});

test('Anki configuration only allows loopback AnkiConnect and restores its default', async () => {
  const key = 'mcp.anki.local.url';
  for (const url of [
    'https://example.org/api/v1',
    'http://user@localhost:8765/',
    'http://192.168.1.1/',
  ])
    expect((await run('config', 'set', key, url)).code).toBe(1);
  expect((await run('config', 'set', key, 'http://127.0.0.1:8766/')).code).toBe(
    0,
  );
  expect((await run('config', 'get', key)).out).toContain(
    'http://127.0.0.1:8766/api/v1',
  );
  expect((await run('config', 'unset', key)).code).toBe(0);
  expect((await run('config', 'get', key)).out).toContain(
    'http://127.0.0.1:8765/api/v1',
  );
});
test('configuration menu rejects unattended execution without changing settings', async () => {
  const config = join(home, '.cthutool', 'config.json');
  await json(config, {
    mcp: { anki: { url: 'https://anki.example.invalid/mcp' } },
  });
  const before = await readFile(config, 'utf8');
  for (const flags of [[], ['--no-interactive'], ['--quiet']]) {
    const result = await run('config', ...flags);
    expect(result.code).toBe(1);
    expect(result.err).toContain('requires an interactive terminal');
    expect(result.err).toContain('chc config list');
    expect(result.out).toBe('');
  }
  const result = await run('config', '--json');
  expect(result.code).toBe(1);
  expect(JSON.parse(result.out)).toMatchObject({
    ok: false,
    error: { code: 'invalid_option' },
  });
  expect(await readFile(config, 'utf8')).toBe(before);
});

test('doctor offline reports all diagnostic groups without modifying configuration or exposing tokens', async () => {
  environment.GLM_API_KEY = 'fixture-private-glm';
  environment.DEEPSEEK_API_KEY = 'fixture-private-deepseek';
  environment.PERPLEXITY_API_KEY = 'fixture-private-perplexity';
  environment.TAVILY_API_KEY = 'fixture-private-tavily';
  environment.ZAI_CODING_CN_API_KEY = 'fixture-private-retired';
  environment.NOTION_TOKEN = 'fixture-private-notion-token';
  environment.ANYSUB_TOKEN = 'fixture-private-anysub-token';
  environment.ProgramFiles = join(home, 'program-files');
  environment.DSH_HOME = join(home, 'dsh');
  environment.HERMES_HOME = join(home, 'hermes');
  const config = join(home, '.cthutool', 'config.json');
  await json(config, {
    mcp: { anki: { remote: { url: 'https://private.example.invalid/mcp' } } },
  });
  const before = await readFile(config, 'utf8');
  const result = await run('doctor', '--offline', '--json');
  expect(result.err).toBe('');
  expect(result.out).not.toContain(environment.NOTION_TOKEN);
  expect(result.out).not.toContain(environment.ANYSUB_TOKEN);
  expect(result.out).not.toContain('https://private.example.invalid/mcp');
  const payload = JSON.parse(result.out);
  expect(payload.command).toBe('doctor');
  expect(result.out).not.toContain('fixture-private-');
  const variables = payload.result.checks.filter(
    (check: { group: string }) => check.group === 'Environment Variables',
  );
  expect(variables.map((item: { id: string }) => item.id)).toEqual([
    'env.GLM_API_KEY',
    'env.DEEPSEEK_API_KEY',
    'env.PERPLEXITY_API_KEY',
    'env.TAVILY_API_KEY',
    'env.NOTION_TOKEN',
    'env.ANYSUB_TOKEN',
    'env.HERMES_HOME',
  ]);
  expect(result.out).not.toContain('ZAI_CODING_CN_API_KEY');
  const settings = payload.result.checks.filter(
    (check: { group: string }) => check.group === 'Configuration',
  );
  for (const key of ['notion.token', 'anysub.token']) {
    expect(settings.some((item: { id: string }) => item.id === key)).toBe(
      false,
    );
  }
  for (const key of ['obsidian.vaultPath']) {
    expect(
      settings.filter((item: { key: string }) => item.key === key),
    ).toEqual([
      expect.objectContaining({
        id: key,
        category: key.includes('.logseq.') ? 'Logseq' : 'Obsidian',
        status: 'skipped',
        action:
          key === 'obsidian.vaultPath'
            ? 'chc config set obsidian.vaultPath <path>'
            : `chc config set ${key}`,
      }),
    ]);
  }
  const connections = payload.result.checks.filter(
    (check: { group: string }) => check.group === 'Connections',
  );
  expect(connections.map((check: { id: string }) => check.id)).toEqual([
    'cthu.local',
    'anki.local',
    'logseq.reading.local',
    'logseq.techLearning.local',
    'cthu',
    'notion',
  ]);
  expect(connections[0]).toMatchObject({
    status: 'ok',
    verified: 'tools/list',
  });
  expect(connections[0].tools).toHaveLength(38);
  expect(connections[1].status).toBe('skipped');
  expect(connections[1].tools).toBeUndefined();
  for (const check of connections.slice(1, 4))
    expect(check.parentId).toBe('cthu.local');
  for (const id of ['notion-review', 'language-feedback'])
    expect(payload.result.checks).toContainEqual(
      expect.objectContaining({
        id,
        group: 'CthuAgent',
        verified: 'resources/read',
      }),
    );
  // Only Windows and macOS search OneDrive for local graphs by default.
  const localGraphStatus =
    process.platform === 'win32' || process.platform === 'darwin'
      ? 'warning'
      : 'skipped';
  expect(payload.result.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'chc.update', status: 'skipped' }),
      expect.objectContaining({ id: 'cthu', status: 'skipped' }),
      expect.objectContaining({
        id: 'logseq.reading.local',
        status: localGraphStatus,
      }),
      expect.objectContaining({
        id: 'logseq.techLearning.local',
        status: localGraphStatus,
      }),
      expect.objectContaining({ id: 'notion', status: 'skipped' }),
      expect.objectContaining({ id: 'anysub.url', category: 'Anysub' }),
      expect.objectContaining({ id: 'toolkit.chatgpt-web' }),
      expect.objectContaining({ id: 'dotfiles.prerequisites' }),
      expect.objectContaining({ id: completionKey }),
    ]),
  );
  expect(result.code).toBe(payload.result.summary.error ? 1 : 0);
  expect(await readFile(config, 'utf8')).toBe(before);
  expect((await run('doctor', '--help')).out).toContain(
    'Skip network connection',
  );
});

test('configuration tables and filters keep each application separate', async () => {
  const listing = await run('config', 'list');
  expect(listing.out).not.toContain('Subtitles');
  for (const [name, keys] of [
    ['Anysub', ['anysub.token', 'anysub.url']],
    ['Anki', ['mcp.anki.local.url']],
    [
      'Logseq',
      ['mcp.logseq.reading.localPath', 'mcp.logseq.techLearning.localPath'],
    ],
  ] as const) {
    const filter = name.toLowerCase();
    const one = await run('config', 'list', filter);
    expect(one.code).toBe(0);
    expect(one.out).toContain(`│ ${name} `);
    expect(listing.out).toContain(`│ ${name} `);
    const rows = JSON.parse(
      (await run('config', 'list', filter, '--json')).out,
    ).result;
    expect(rows.map((row: { key: string }) => row.key)).toEqual([...keys]);
  }
  const mcp = await run('config', 'list', 'mcp');
  expect(mcp.out).toContain('│ Anki ');
  expect(mcp.out).toContain('│ Logseq ');
  expect(mcp.out).not.toContain('│ Anysub ');
  expect((await run('__complete', 'config', 'list', 'ank')).out.trim()).toBe(
    'anki',
  );
});

test('Anysub credentials stay in the environment and URLs are origin-only', async () => {
  const secret = 'fixture-anysub-secret';
  const read = async (key: string) =>
    JSON.parse((await run('config', 'get', key, '--json')).out).result;
  expect(await read('anysub.token')).toMatchObject({
    value: null,
    source: 'Unset',
    readOnly: true,
  });
  environment.ANYSUB_TOKEN = secret;
  expect(await read('anysub.token')).toMatchObject({
    value: 'Configured',
    source: 'Environment',
    readOnly: true,
  });
  for (const args of [
    ['set', 'anysub.token', secret],
    ['unset', 'anysub.token'],
    ['set', 'anysub.url', 'http://example.org'],
    ['set', 'anysub.url', 'https://user:password@example.org'],
    ['set', 'ollama.url', 'https://example.org'],
    ['set', 'anysub.url', 'https://example.org/api'],
  ]) {
    const result = await run('config', ...args, '--json');
    expect(result.code).toBe(1);
    expect(result.out + result.err).not.toContain(secret);
  }
  const key = 'anysub.url';
  expect((await run('config', 'set', key, 'http://127.0.0.1:8000/')).code).toBe(
    0,
  );
  expect(await read(key)).toMatchObject({
    value: 'http://127.0.0.1:8000',
    source: 'Saved',
  });
  expect((await run('config', 'unset', key)).code).toBe(0);
  expect(await read(key)).toMatchObject({ source: 'Default' });
  expect((await run('config', 'list', 'anysub', '--json')).out).not.toContain(
    secret,
  );
  expect(
    await readFile(join(home, '.cthutool', 'config.json'), 'utf8'),
  ).not.toContain(secret);
});

test('Notion token is a read-only environment presence check and never reveals the credential', async () => {
  const get = async () =>
    JSON.parse((await run('config', 'get', 'notion.token', '--json')).out)
      .result;
  expect(await get()).toMatchObject({
    key: 'notion.token',
    value: null,
    source: 'Unset',
    location: 'NOTION_TOKEN',
    readOnly: true,
  });
  const secret = 'fixture-notion-secret';
  environment.NOTION_TOKEN = `  ${secret}  `;
  expect(await get()).toMatchObject({
    value: 'Configured',
    source: 'Environment',
    readOnly: true,
  });
  expect(JSON.stringify(await get())).not.toContain(secret);
  const listing = await run('config', 'list', 'notion');
  expect(listing.out).toContain('Configured');
  expect(listing.out).not.toContain(secret);
  for (const args of [
    ['set', 'notion.token', secret],
    ['unset', 'notion.token'],
  ]) {
    const result = await run('config', ...args, '--json');
    expect(result.code).toBe(1);
    expect(result.out).toContain('read-only');
    expect(result.out + result.err).not.toContain(secret);
  }
  expect((await run('__complete', 'config', 'get', 'notion.')).out.trim()).toBe(
    'notion.token',
  );
  expect((await run('__complete', 'config', 'set', 'notion.')).out.trim()).toBe(
    '',
  );
  environment.NOTION_TOKEN = '  ';
  expect(await get()).toMatchObject({ value: null, source: 'Unset' });
  await expect(
    access(join(home, '.cthutool', 'config.json')),
  ).rejects.toThrow();
});

test('config get and set manage shell profile state without another persisted setting', async () => {
  const key = completionKey;
  const path = join(
    home,
    process.platform === 'win32' ? 'profile.ps1' : '.zshrc',
  );
  const otherPath = join(
    home,
    process.platform === 'win32' ? '.zshrc' : 'profile.ps1',
  );
  await writeFile(otherPath, '# other profile\n');
  await writeFile(path, '# user-authored profile\n');
  const get = async () =>
    JSON.parse((await run('config', 'get', key, '--json')).out).result;
  expect(await get()).toMatchObject({
    value: false,
    source: 'System',
    location: path,
  });
  expect((await run('config', 'set', key, 'true', '--json')).code).toBe(0);
  expect(await get()).toMatchObject({ value: true, source: 'System' });
  const enabled = await readFile(path, 'utf8');
  expect(enabled).toContain('# >>> cthutool chc completion >>>');
  expect((await run('config', 'set', key, 'true')).code).toBe(0);
  expect(await readFile(path, 'utf8')).toBe(enabled);
  expect((await run('config', 'set', key, 'invalid')).code).toBe(1);
  expect((await run('config', 'set', key)).code).toBe(1);
  expect(await readFile(path, 'utf8')).toBe(enabled);
  expect((await run('config', 'set', key, 'false')).code).toBe(0);
  expect(await get()).toMatchObject({ value: false, source: 'System' });
  expect(await readFile(path, 'utf8')).toBe('# user-authored profile\n');
  for (const args of [
    ['get', otherCompletionKey],
    ['set', otherCompletionKey, 'true'],
  ]) {
    const rejected = await run('config', ...args);
    expect(rejected.code).toBe(1);
    expect(rejected.err).toContain(`Use ${completionKey}`);
  }
  expect(await readFile(otherPath, 'utf8')).toBe('# other profile\n');
  await expect(
    access(join(home, '.cthutool', 'config.json')),
  ).rejects.toThrow();
});

test('local Obsidian uses a Vault directory without touching legacy settings, keys or skills', async () => {
  const vault = join(home, 'Existing Vault');
  const skill = join(vault, 'Agents', 'skills', 'coach', 'SKILL.md');
  await mkdir(dirname(skill), { recursive: true });
  await writeFile(skill, 'Existing skill.');
  const config = join(home, '.cthutool', 'config.json');
  const legacy = {
    obsidian: { vault },
    mcp: { obsidian: { local: { vault, url: 'http://127.0.0.1:27123/mcp/' } } },
  };
  await json(config, legacy);
  const listing = await run('config', 'list', '--json');
  expect(listing.out).not.toContain('mcp.obsidian.local.');
  for (const key of ['mcp.obsidian.local.url', 'mcp.obsidian.local.apiKey'])
    expect((await run('config', 'get', key)).code).toBe(1);
  expect(
    (await run('config', 'obsidian', 'auth', 'local', '--no-interactive')).code,
  ).toBe(1);
  const key = 'obsidian.vaultPath';
  expect((await run('config', 'set', key, vault)).code).toBe(1);
  await mkdir(join(vault, '.obsidian'));
  const registry =
    process.platform === 'win32'
      ? join(home, 'AppData', 'Roaming')
      : process.platform === 'darwin'
        ? join(home, 'Library', 'Application Support')
        : join(home, 'config');
  await json(join(registry, 'obsidian', 'obsidian.json'), {
    vaults: { only: { path: vault } },
  });
  expect(
    JSON.parse((await run('config', 'get', key, '--json')).out).result,
  ).toMatchObject({ source: 'System', value: await realpath(vault) });
  expect(JSON.parse(await readFile(config, 'utf8'))).toEqual(legacy);
  expect((await run('config', 'set', key, vault)).code).toBe(0);
  expect(
    JSON.parse((await run('config', 'get', key, '--json')).out).result,
  ).toMatchObject({ source: 'Saved', value: await realpath(vault) });
  expect((await run('config', 'unset', key)).code).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8'))).toEqual(legacy);
  expect(await readFile(skill, 'utf8')).toBe('Existing skill.');
});

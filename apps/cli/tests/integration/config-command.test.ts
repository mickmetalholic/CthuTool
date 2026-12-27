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
    XDG_CONFIG_HOME: join(home, 'config'),
    XDG_DATA_HOME: join(home, 'data'),
    CTHUTOOL_CHC_DATA_DIR: join(home, 'obsidian'),
    CHC_COMPLETION_POWERSHELL_PROFILE: join(home, 'profile.ps1'),
    CHC_COMPLETION_ZSH_PROFILE: join(home, '.zshrc'),
  };
  for (const key of Object.keys(environment)) {
    if (
      ['PATH', 'NOTION_TOKEN', 'ONEDRIVE', 'ONEDRIVECONSUMER'].includes(
        key.toUpperCase(),
      )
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
    'mcp.obsidian.local.url',
    'mcp.obsidian.local.apiKey',
    'mcp.anki.remote.url',
    'mcp.anki.local.url',
    'Not set',
    'https://anki.shadowsnexus.com/mcp',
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
    rows.find((row: { key: string }) => row.key === 'mcp.obsidian.local.url'),
  ).toMatchObject({ value: 'http://127.0.0.1:27123/mcp/', source: 'Default' });
  expect(
    rows.find((row: { key: string }) => row.key === 'mcp.anki.remote.url'),
  ).toMatchObject({
    value: 'https://anki.shadowsnexus.com/mcp',
    source: 'Default',
  });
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
    'mcp.anki.remote.url',
    'mcp.logseq.reading.apiKey',
    'mcp.logseq.reading.localPath',
    'mcp.logseq.reading.url',
    'mcp.logseq.techLearning.apiKey',
    'mcp.logseq.techLearning.localPath',
    'mcp.logseq.techLearning.url',
    'mcp.obsidian.local.apiKey',
    'mcp.obsidian.local.url',
    'mcp.obsidian.remote.apiKey',
    'mcp.obsidian.remote.url',
  ]);
  await expect(access(join(home, '.cthutool'))).rejects.toThrow();
});

test('Logseq endpoints have independent HTTPS defaults and never accept positional secrets', async () => {
  const reading = 'mcp.logseq.reading';
  const tech = 'mcp.logseq.techLearning';
  const list = await run('config', 'list', 'mcp.logseq', '--json');
  expect(list.code).toBe(0);
  expect(list.out).toContain('https://logseq-reading-mcp.shadowsnexus.com/mcp');
  expect(list.out).toContain(
    'https://logseq-tech-learning-mcp.shadowsnexus.com/mcp',
  );
  const invalid = await run(
    'config',
    'set',
    `${reading}.apiKey`,
    'fixture-hidden-token',
    '--json',
  );
  expect(invalid.code).toBe(1);
  expect(invalid.out + invalid.err).not.toContain('fixture-hidden-token');
  for (const url of [
    'http://localhost:1234/mcp',
    'https://user:pass@notes.invalid/mcp',
    'https://notes.invalid/mcp?key=fixture',
  ]) {
    expect((await run('config', 'set', `${reading}.url`, url)).code).toBe(1);
  }
  expect(
    (
      await run(
        'config',
        'set',
        `${tech}.url`,
        'https://test.example.invalid/mcp',
      )
    ).code,
  ).toBe(0);
  expect((await run('config', 'get', `${reading}.url`)).out).toContain(
    'logseq-reading-mcp',
  );
  expect((await run('config', 'get', `${tech}.url`)).out).toContain(
    'test.example.invalid',
  );
  expect((await run('config', 'unset', `${tech}.url`)).code).toBe(0);
  expect((await run('config', 'get', `${tech}.url`)).out).toContain(
    'logseq-tech-learning-mcp',
  );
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

test('config validates and persists the Anki address without editing an installed plugin', async () => {
  const config = join(home, '.cthutool', 'config.json');
  await json(config, {
    future: { active: true },
    mcp: {
      other: { port: 123 },
      anki: { url: 'https://previous.example.invalid/mcp' },
    },
  });
  const installed = join(home, '.codex', 'config.toml');
  await mkdir(dirname(installed));
  await writeFile(installed, '# existing Codex config\n');
  const url = `https://anki.example.invalid/${'long-segment-'.repeat(8)}mcp`;
  expect(
    JSON.parse(
      (await run('config', 'get', 'mcp.anki.remote.url', '--json')).out,
    ).result,
  ).toMatchObject({
    value: 'https://previous.example.invalid/mcp',
    source: 'Saved',
  });
  expect(
    JSON.parse((await run('config', 'get', 'mcp.anki.local.url', '--json')).out)
      .result,
  ).toMatchObject({ value: 'http://127.0.0.1:8765/api/v1', source: 'Default' });
  expect(
    (await run('config', 'set', 'mcp.anki.local.url', 'http://127.0.0.1:8766/'))
      .code,
  ).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8')).mcp.anki).toEqual({
    remote: { url: 'https://previous.example.invalid/mcp' },
    local: { url: 'http://127.0.0.1:8766/api/v1' },
  });
  const set = await run('config', 'set', 'mcp.anki.remote.url', url);
  expect(set).toMatchObject({ code: 0, err: '' });
  expect(set.out).not.toContain(url);
  const result = JSON.parse(
    (await run('config', 'list', 'mcp', '--json')).out,
  ).result;
  expect(result).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        key: 'mcp.anki.remote.url',
        source: 'Saved',
        value: url,
      }),
    ]),
  );
  const table = (await run('config', 'get', 'mcp.anki.remote.url')).out;
  expect(table).toContain('mcp.anki.remote.url');
  expect(table).toContain('● Saved');
  expect(table).toContain('Source file');
  expect(table).toContain('chc config set mcp.anki.remote.url <url>');
  expect(table).toContain('https://anki.example.invalid/');

  const before = await readFile(config, 'utf8');
  expect(
    await run('config', 'set', 'mcp.anki.remote.url', '--json'),
  ).toMatchObject({
    code: 1,
    out: expect.stringContaining('chc config set mcp.anki.remote.url'),
  });
  expect(
    await run('config', 'set', 'mcp.anki.remote.url', url, '--stdin'),
  ).toMatchObject({
    code: 1,
    err: expect.stringContaining('--stdin is available'),
  });
  for (const input of [
    'http://anki.example.invalid',
    'https://user:token@anki.example.invalid',
  ]) {
    const rejected = await run(
      'config',
      'set',
      'mcp.anki.remote.url',
      input,
      '--json',
    );
    expect(rejected.code).toBe(1);
    expect(rejected.out).not.toContain(input);
  }
  expect(
    (await run('config', 'set', 'obsidian.vaults', 'wrong')).err,
  ).toContain('Unknown configuration key');
  expect(await readFile(config, 'utf8')).toBe(before);
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.anki.local.url',
        'http://anki.example.invalid',
      )
    ).code,
  ).toBe(1);
  expect(await readFile(config, 'utf8')).toBe(before);
  expect((await run('config', 'unset', 'mcp.anki.remote.url')).code).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8'))).toEqual({
    future: { active: true },
    mcp: {
      other: { port: 123 },
      anki: { local: { url: 'http://127.0.0.1:8766/api/v1' } },
    },
  });
  expect(
    JSON.parse(
      (await run('config', 'get', 'mcp.anki.remote.url', '--json')).out,
    ).result,
  ).toMatchObject({
    value: 'https://anki.shadowsnexus.com/mcp',
    source: 'Default',
  });
  expect(await readFile(installed, 'utf8')).toBe('# existing Codex config\n');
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
  environment.NOTION_TOKEN = 'fixture-private-notion-token';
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
  expect(result.out).not.toContain('https://private.example.invalid/mcp');
  const payload = JSON.parse(result.out);
  expect(payload.command).toBe('doctor');
  const settings = payload.result.checks.filter(
    (check: { group: string }) => check.group === 'Configuration',
  );
  for (const key of [
    'mcp.logseq.reading.apiKey',
    'mcp.logseq.techLearning.apiKey',
    'mcp.obsidian.local.apiKey',
    'mcp.obsidian.remote.apiKey',
  ]) {
    expect(
      settings.filter((item: { key: string }) => item.key === key),
    ).toEqual([
      expect.objectContaining({
        id: key,
        category: key.includes('.logseq.') ? 'Logseq' : 'Obsidian',
        status: key.includes('.logseq.') ? 'warning' : 'skipped',
        action: `chc config set ${key}`,
      }),
    ]);
  }
  expect(payload.result.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'chc.update', status: 'skipped' }),
      expect.objectContaining({ id: 'anki.remote', status: 'skipped' }),
      expect.objectContaining({
        id: 'logseq.reading.local',
        status: 'warning',
      }),
      expect.objectContaining({
        id: 'logseq.reading.remote',
        status: 'skipped',
      }),
      expect.objectContaining({
        id: 'logseq.techLearning.local',
        status: 'warning',
      }),
      expect.objectContaining({
        id: 'logseq.techLearning.remote',
        status: 'skipped',
      }),
      expect.objectContaining({ id: 'notion', status: 'skipped' }),
      expect.objectContaining({ id: 'notion.token', status: 'ok' }),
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

test('Obsidian remote URL defaults to the hosted MCP and reset restores that default', async () => {
  const key = 'mcp.obsidian.remote.url';
  const url = 'https://obsidian-mcp.shadowsnexus.com/mcp/';
  const get = async () =>
    JSON.parse((await run('config', 'get', key, '--json')).out).result;
  expect(await get()).toMatchObject({ value: url, source: 'Default' });
  expect(
    await run('config', 'set', key, 'https://alternative.example.invalid/mcp/'),
  ).toMatchObject({ code: 0 });
  expect(await get()).toMatchObject({
    value: 'https://alternative.example.invalid/mcp/',
    source: 'Saved',
  });
  expect(await run('config', 'unset', key)).toMatchObject({ code: 0 });
  expect(await get()).toMatchObject({ value: url, source: 'Default' });
  expect(
    JSON.parse(
      (await run('config', 'get', 'mcp.obsidian.local.url', '--json')).out,
    ).result,
  ).toMatchObject({ value: 'http://127.0.0.1:27123/mcp/', source: 'Default' });
});

test('configures the Obsidian endpoint without reading legacy Vault profiles or touching skill files', async () => {
  const vault = join(home, 'Existing Vault');
  const skill = join(vault, 'Agents', 'skills', 'coach', 'SKILL.md');
  await mkdir(dirname(skill), { recursive: true });
  await writeFile(skill, 'Existing skill.');
  const config = join(home, '.cthutool', 'config.json');
  const profiles = join(home, 'obsidian', 'obsidian-agents.json');
  await json(profiles, {
    version: 3,
    vaults: [{ vaultPath: vault, sourcePath: join(vault, 'Agents') }],
  });

  const legacyConfig = await readFile(profiles, 'utf8');

  async function setting(key: string) {
    return JSON.parse((await run('config', 'get', key, '--json')).out).result;
  }

  expect(await setting('mcp.obsidian.local.url')).toMatchObject({
    source: 'Default',
    value: 'http://127.0.0.1:27123/mcp/',
  });
  expect(await setting('mcp.obsidian.local.apiKey')).toMatchObject({
    source:
      process.platform === 'win32'
        ? 'Unset'
        : expect.stringMatching(/^(Unset|Unavailable)$/),
    value: null,
  });
  expect(
    (await run('config', 'set', 'mcp.obsidian.local.vault', vault)).code,
  ).toBe(1);
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.obsidian.local.url',
        'http://localhost:27125/',
      )
    ).code,
  ).toBe(0);
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.obsidian.local.url',
        'http://example.invalid/mcp',
      )
    ).code,
  ).toBe(1);
  expect(
    (await run('config', 'set', 'mcp.obsidian.local.apiKey', 'not-a-real-key'))
      .err,
  ).toContain('chc config set mcp.obsidian.local.apiKey');
  expect(
    (await run('config', 'obsidian', 'auth', 'local', '--no-interactive')).code,
  ).toBe(1);
  expect(
    await run('config', 'set', 'mcp.obsidian.local.apiKey', '--no-interactive'),
  ).toMatchObject({
    code: 1,
    err: expect.stringContaining('or use --stdin'),
  });
  expect(await setting('mcp.obsidian.local.url')).toMatchObject({
    source: 'Saved',
    value: 'http://127.0.0.1:27125/mcp/',
  });
  expect(await readFile(config, 'utf8')).not.toContain('not-a-real-key');
  expect((await run('obsidian', 'agents', 'status')).code).toBe(1);
  expect((await run('config', 'obsidian', 'setup')).code).toBe(1);
  expect((await run('config', 'obsidian', '--help')).out).toContain('auth');
  expect(await readFile(profiles, 'utf8')).toBe(legacyConfig);
  expect(await readFile(skill, 'utf8')).toBe('Existing skill.');
  await expect(access(join(vault, 'state'))).rejects.toThrow();
});

test('legacy Vault configuration is ignored by the inventory and preserved for credential compatibility', async () => {
  const vault = join(home, 'Previously selected Vault');
  const config = join(home, '.cthutool', 'config.json');
  await json(config, {
    obsidian: { vault },
    mcp: { obsidian: { local: { vault } } },
  });
  const listing = await run('config', 'list', 'mcp');
  expect(listing.code).toBe(0);
  expect(listing.out).not.toContain(vault);
  expect(listing.out).not.toContain('mcp.obsidian.local.vault');
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.obsidian.local.url',
        'http://127.0.0.1:27125/',
      )
    ).code,
  ).toBe(0);
  expect((await run('config', 'unset', 'mcp.obsidian.local.url')).code).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8'))).toMatchObject({
    obsidian: { vault },
    mcp: { obsidian: { local: { vault } } },
  });
});

import { afterEach, beforeEach, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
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
  };
  for (const key of Object.keys(environment)) {
    if (key.toUpperCase() === 'PATH') delete environment[key];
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

test('default config lists values, sources, and unavailable settings', async () => {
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

  const listing = await run('config');
  expect(listing).toMatchObject({ code: 0, err: '' });
  for (const term of [
    'CHC configuration',
    'Effective value',
    'Source',
    'Dotfiles',
    'dotfiles.host',
    'windows-desktop',
    'mcp.obsidian.local.url',
    'mcp.obsidian.local.apiKey',
    'mcp.anki.url',
    'Not set',
    'chc config set mcp.anki.url',
    'chc config menu',
    'chc config source status',
    'chc config completion --help',
  ])
    expect(listing.out).toContain(term);
  expect(listing.out).not.toContain('USAGE');
  expect(listing.out).not.toContain('cli.source');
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
  const rows = JSON.parse((await run('config', '--json')).out).result;
  expect(rows.some((row: { key: string }) => row.key === 'cli.source')).toBe(
    false,
  );
  expect(
    rows.find((row: { key: string }) => row.key === 'mcp.obsidian.local.url'),
  ).toMatchObject({ value: 'http://127.0.0.1:27123/mcp/', source: 'Default' });
  expect(
    rows.find((row: { key: string }) => row.key === 'dotfiles.host'),
  ).toMatchObject({ value: 'windows-desktop' });
  expect((await run('config', '--help')).out).toContain(
    'View or update CHC user settings',
  );
  const help = (await run('config', '--help')).out;
  expect(help).not.toMatch(/^\s+(?:dotfiles|obsidian)\s+/m);
  expect((await run('__complete', 'config', 'so')).out.trim()).toBe('source');
  expect(await run('config', 'get', 'cli.source', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  expect((await run('__complete', 'config', 'source', 'use')).out.trim()).toBe(
    'use',
  );
  expect(
    (await run('__complete', 'config', 'get', 'mcp.')).out
      .trim()
      .split(/\r?\n/),
  ).toEqual([
    'mcp.anki.url',
    'mcp.obsidian.local.apiKey',
    'mcp.obsidian.local.url',
  ]);
  await expect(access(join(home, '.cthutool'))).rejects.toThrow();
});

test('config validates and persists the Anki address without editing an installed plugin', async () => {
  const config = join(home, '.cthutool', 'config.json');
  await json(config, {
    future: { active: true },
    mcp: { other: { port: 123 } },
  });
  const installed = join(home, '.codex', 'config.toml');
  await mkdir(dirname(installed));
  await writeFile(installed, '# existing Codex config\n');
  const url = `https://anki.example.invalid/${'long-segment-'.repeat(8)}mcp`;
  const set = await run('config', 'set', 'mcp.anki.url', url);
  expect(set).toMatchObject({ code: 0, err: '' });
  expect(set.out).not.toContain(url);
  const result = JSON.parse(
    (await run('config', 'list', 'mcp', '--json')).out,
  ).result;
  expect(result).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        key: 'mcp.anki.url',
        source: 'Saved',
        value: url,
      }),
    ]),
  );
  const table = (await run('config', 'get', 'mcp.anki.url')).out;
  expect(table).toContain('mcp.anki.url');
  expect(table).toContain('● Saved');
  expect(table).toContain('Source file');
  expect(table).toContain('chc config set mcp.anki.url <url>');
  expect(table).toContain('https://anki.example.invalid/');

  const before = await readFile(config, 'utf8');
  expect(await run('config', 'set', 'mcp.anki.url', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('chc config set mcp.anki.url'),
  });
  expect(
    await run('config', 'set', 'mcp.anki.url', url, '--stdin'),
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
      'mcp.anki.url',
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
  expect((await run('config', 'unset', 'mcp.anki.url')).code).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8'))).toEqual({
    future: { active: true },
    mcp: { other: { port: 123 }, anki: {} },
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
    const result = await run('config', 'menu', ...flags);
    expect(result.code).toBe(1);
    expect(result.err).toContain('requires an interactive terminal');
    expect(result.out).toBe('');
  }
  const result = await run('config', 'menu', '--json');
  expect(result.code).toBe(1);
  expect(JSON.parse(result.out)).toMatchObject({
    ok: false,
    error: { code: 'invalid_option' },
  });
  expect(await readFile(config, 'utf8')).toBe(before);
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

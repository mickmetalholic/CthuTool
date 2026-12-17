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
    CTHUTOOL_AGENT_DATA_DIR: join(home, 'agent'),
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

test('default config lists values, sources, separate vault rows, and unavailable settings', async () => {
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
  await json(join(home, 'agent', 'config.json'), {
    deploymentOrigin: 'https://agent.example.invalid',
    deviceName: 'Fixture computer',
    connectionEnabled: false,
  });

  const listing = await run('config');
  expect(listing).toMatchObject({ code: 0, err: '' });
  for (const term of [
    'CHC configuration',
    'Effective value',
    'Source',
    'Dotfiles',
    'dotfiles.host',
    'windows-desktop',
    'obsidian.vaults',
    'First vault',
    'Second vault',
    'Fixture computer',
    'mcp.anki.url',
    'Not set',
    'chc config set mcp.anki.url',
  ])
    expect(listing.out).toContain(term);
  expect(listing.out).not.toContain('USAGE');
  expect(listing.out).not.toContain('cli.source');
  expect((await run('config', 'list')).out).toBe(listing.out);
  const vaultResult = await run('config', 'get', 'obsidian.vaults', '--json');
  expect(vaultResult.out.trim().split('\n')).toHaveLength(1);
  expect(JSON.parse(vaultResult.out).result).toMatchObject({
    value: vaults,
    source: 'Saved',
  });
  const agentResult = JSON.parse(
    (await run('config', 'list', 'agent', '--json')).out,
  ).result;
  expect(
    agentResult.find(
      (row: { key: string }) => row.key === 'agent.connection-enabled',
    ),
  ).toMatchObject({ value: false, source: 'Saved' });
  expect(
    agentResult.find(
      (row: { key: string }) => row.key === 'agent.browser-executable-path',
    ),
  ).toMatchObject({ value: null, source: 'Unset' });

  const emptyAgent = join(home, 'agent', 'config.json');
  await rm(emptyAgent);
  await writeFile(profiles, '{');
  const rows = JSON.parse((await run('config', '--json')).out).result;
  expect(rows.some((row: { key: string }) => row.key === 'cli.source')).toBe(
    false,
  );
  expect(
    rows.find((row: { key: string }) => row.key === 'obsidian.vaults'),
  ).toMatchObject({ value: null, source: 'Unavailable' });
  expect(
    rows.find((row: { key: string }) => row.key === 'agent.device-name'),
  ).toMatchObject({ source: 'Default' });
  expect(
    rows.find((row: { key: string }) => row.key === 'dotfiles.host'),
  ).toMatchObject({ value: 'windows-desktop' });
  expect((await run('config', '--help')).out).toContain(
    'View or update CHC user settings',
  );
  expect((await run('__complete', 'config', 'so')).out.trim()).toBe('');
  expect(await run('config', 'get', 'cli.source', '--json')).toMatchObject({
    code: 1,
    out: expect.stringContaining('Unknown configuration key'),
  });
  expect((await run('__complete', 'source', 'use')).out.trim()).toBe('use');
  expect(
    (await run('__complete', 'config', 'get', 'mcp.')).out
      .trim()
      .split(/\r?\n/),
  ).toEqual([
    'mcp.anki.url',
    'mcp.obsidian.local.apiKey',
    'mcp.obsidian.local.caFile',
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
  ).toContain('chc config obsidian setup');
  expect(await readFile(config, 'utf8')).toBe(before);
  expect((await run('config', 'unset', 'mcp.anki.url')).code).toBe(0);
  expect(JSON.parse(await readFile(config, 'utf8'))).toEqual({
    future: { active: true },
    mcp: { other: { port: 123 }, anki: {} },
  });
  expect(await readFile(installed, 'utf8')).toBe('# existing Codex config\n');
});

test('selects a Vault and keeps its skill and state files outside the configuration workflow', async () => {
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

  async function setting(key: string) {
    return JSON.parse((await run('config', 'get', key, '--json')).out).result;
  }

  expect(await setting('obsidian.vault')).toMatchObject({
    source: 'Default',
    value: vault,
  });
  expect(await setting('mcp.obsidian.local.url')).toMatchObject({
    source: 'Default',
    value: 'https://127.0.0.1:27124/mcp/',
  });
  expect(await setting('mcp.obsidian.local.apiKey')).toMatchObject({
    source: 'Unset',
    value: null,
  });
  expect((await run('config', 'set', 'obsidian.vault', vault)).code).toBe(0);
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.obsidian.local.url',
        'https://localhost:27125/mcp',
      )
    ).code,
  ).toBe(0);
  expect(
    (
      await run(
        'config',
        'set',
        'mcp.obsidian.local.url',
        'https://example.invalid/mcp',
      )
    ).code,
  ).toBe(1);
  expect(
    (await run('config', 'set', 'mcp.obsidian.local.apiKey', 'not-a-real-key'))
      .err,
  ).toContain('chc config obsidian auth local');
  expect(
    (await run('config', 'obsidian', 'auth', 'local', '--no-interactive')).code,
  ).toBe(1);
  expect(await setting('obsidian.vault')).toMatchObject({
    source: 'Saved',
    value: vault,
  });
  expect(await setting('mcp.obsidian.local.url')).toMatchObject({
    source: 'Saved',
    value: 'https://127.0.0.1:27125/mcp/',
  });
  expect(await readFile(config, 'utf8')).not.toContain('not-a-real-key');
  expect(await readFile(skill, 'utf8')).toBe('Existing skill.');
  await expect(access(join(vault, 'state'))).rejects.toThrow();
});

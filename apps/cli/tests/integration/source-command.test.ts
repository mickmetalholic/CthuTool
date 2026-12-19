import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cliRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(cliRoot, '../..');
const ESC = String.fromCharCode(27);
const ansiPattern = new RegExp(`${ESC}\\[[0-9;]*m`, 'g');

function stripAnsi(value: string): string {
  return value.replace(ansiPattern, '');
}

async function runCli(
  args: string[],
  env: Record<string, string | undefined> = {},
) {
  const proc = Bun.spawn([process.execPath, 'run', 'src/index.ts', ...args], {
    cwd: cliRoot,
    env: { ...process.env, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
    stdin: 'ignore',
  });
  const out = await new Response(proc.stdout).text();
  const err = await new Response(proc.stderr).text();
  const code = await proc.exited;
  return { code, out, err };
}

describe('source command', () => {
  test('config get and set expose the actual CLI source using the existing selector workflow', async () => {
    const home = await mkdtemp(join(tmpdir(), 'chc-source-config-'));
    const env = { HOME: home, USERPROFILE: home };
    try {
      const current = await runCli(
        ['config', 'get', 'chc.source', '--json'],
        env,
      );
      expect(current.code).toBe(0);
      const entry = JSON.parse(current.out).result;
      expect(entry).toMatchObject({
        key: 'chc.source',
        source: 'System',
        value: entry.sourceInventory.active.id,
        location: entry.sourceInventory.active.path,
        installationStatus: { bundlePresent: true },
      });
      const selected = await runCli(
        ['config', 'set', 'chc.source', '.', '--json'],
        env,
      );
      expect(selected.code).toBe(0);
      expect(JSON.parse(selected.out)).toMatchObject({
        ok: true,
        command: 'config set',
        result: {
          key: 'chc.source',
          updated: true,
          status: 'already_active',
          selected: { id: entry.value },
        },
      });
      expect(
        JSON.parse(
          (
            await runCli(
              [
                'config',
                'set',
                'chc.source',
                'worktree:does-not-exist',
                '--json',
              ],
              env,
            )
          ).out,
        ),
      ).toMatchObject({ ok: false, error: { code: 'source_unavailable' } });
      expect(
        JSON.parse(
          (await runCli(['config', 'set', 'chc.source', '--json'], env)).out,
        ),
      ).toMatchObject({
        ok: false,
        error: { code: 'missing_required_argument' },
      });
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
  test('prints the registered source operations for a bare group', async () => {
    const bare = await runCli(['config', 'source']);
    const explicit = await runCli(['config', 'source', '--help']);
    expect(bare.out).toContain('USAGE chc config source');

    expect(bare).toEqual(explicit);
    expect(bare.code).toBe(0);
    expect(bare.err).toBe('');
    for (const operation of ['status', 'use', 'update']) {
      expect(bare.out).toContain(operation);
    }
    expect(bare.out).not.toContain('list');
    expect(bare.out).not.toContain('current');
    expect(bare.out).not.toContain('register');
  });

  test('lists the active source and worktree candidates as one JSON value', async () => {
    const result = await runCli(['source', 'list', '--json']);

    expect(result.code).toBe(0);
    expect(result.err).toBe('');
    expect(JSON.parse(result.out)).toMatchObject({
      ok: true,
      command: 'source list',
      active: {
        mode: 'local',
        kind: expect.stringMatching(/main|worktree/),
        active: true,
      },
      candidates: expect.arrayContaining([
        expect.objectContaining({ id: 'local', kind: 'main' }),
        expect.objectContaining({ id: 'remote', kind: 'managed' }),
      ]),
    });
  });

  test('renders a human catalog and suppresses it in quiet mode', async () => {
    const human = await runCli(['source', 'list']);
    const quiet = await runCli(['source', 'list', '--quiet']);
    const output = stripAnsi(human.out);

    expect(human.code).toBe(0);
    expect(output).toContain('CthuTool sources');
    expect(output).toMatch(/●\s+\S+.*active/);
    expect(output).toMatch(/(main|worktree) ·/);
    expect(output).toMatch(/~[\\/]/);
    expect(quiet).toMatchObject({ code: 0, out: '', err: '' });
  });

  test('rejects the removed current operation and bootstrap option', async () => {
    const current = await runCli(['source', 'current']);
    const bootstrap = await runCli(['source', 'use', 'remote', '--bootstrap']);

    expect(current.code).not.toBe(0);
    expect(`${current.out}\n${current.err}`).toContain('current');
    expect(bootstrap.code).not.toBe(0);
    expect(`${bootstrap.out}\n${bootstrap.err}`).toContain('bootstrap');
  });

  test('includes source inventory in the canonical status', async () => {
    const list = await runCli(['source', 'list', '--json']);
    const result = await runCli(['source', 'status', '--json']);

    expect(result.code).toBe(0);
    expect(result.err).toBe('');
    const output = JSON.parse(result.out) as {
      readonly status: {
        readonly sourceKind: string;
        readonly sourceId: string;
      };
      readonly candidates: readonly unknown[];
    };
    expect(output).toMatchObject({
      ok: true,
      command: 'source status',
      status: {
        mode: 'local',
      },
      candidates: expect.arrayContaining([
        expect.objectContaining({ id: 'local', kind: 'main' }),
        expect.objectContaining({ id: 'remote', kind: 'managed' }),
      ]),
    });
    expect(output.candidates).toEqual(JSON.parse(list.out).candidates);
    expect(['main', 'worktree']).toContain(output.status.sourceKind);
    if (output.status.sourceKind === 'main') {
      expect(output.status.sourceId).toBe('local');
    } else {
      expect(output.status.sourceId).toMatch(/^worktree:/);
    }
    const explicit = await runCli([
      'source',
      'status',
      '--install-dir',
      repoRoot,
      '--json',
    ]);
    expect(JSON.parse(explicit.out)).toMatchObject({
      status: { installDir: repoRoot },
    });
    expect(JSON.parse(explicit.out)).not.toHaveProperty('candidates');
  });

  test('preserves legacy status JSON and canonical human, quiet, and error behavior', async () => {
    const canonical = await runCli(['config', 'source', 'status', '--json']);
    expect(await runCli(['source', 'status', '--json'])).toEqual(canonical);
    const legacy = await runCli(['status', '--json']);
    const human = await runCli(['source', 'status']);
    const selected = await runCli([
      'source',
      'status',
      '--install-dir',
      repoRoot,
    ]);
    const quiet = await runCli(['source', 'status', '--quiet']);
    const failure = await runCli(
      ['source', 'status', '--install-dir', repoRoot, '--json'],
      { PATH: '' },
    );

    expect(canonical.code).toBe(0);
    expect(legacy.code).toBe(0);
    expect(JSON.parse(canonical.out)).toMatchObject({
      ok: true,
      command: 'source status',
    });
    expect(JSON.parse(legacy.out)).toMatchObject({
      ok: true,
      command: 'status',
      status: JSON.parse(canonical.out).status,
    });
    expect(human.code).toBe(0);
    expect(human.out).toContain('CthuTool');
    expect(human.out).toContain('Other sources');
    expect(human.out).toContain('Switch: chc config set chc.source <selector>');
    expect(human.out).not.toContain('CthuTool sources');
    const sourceId = JSON.parse(canonical.out).status.sourceId as string;
    expect(human.out.split(sourceId)).toHaveLength(2);
    expect(selected.out).toContain('● Selected');
    expect(selected.out).not.toContain('Other sources');
    expect(quiet).toMatchObject({ code: 0, out: '', err: '' });
    expect(failure.code).not.toBe(0);
    expect(JSON.parse(failure.out)).toMatchObject({
      ok: false,
      error: { code: 'update_failed' },
    });
  });

  test('requires an explicit use argument without a TTY', async () => {
    const use = await runCli(['source', 'use', '--json']);

    expect(use.code).not.toBe(0);
    expect(JSON.parse(use.out)).toMatchObject({
      ok: false,
      error: { code: 'missing_required_argument' },
    });
  });

  test('rejects the removed register operation before resolving a checkout', async () => {
    const result = await runCli(['source', 'register', repoRoot]);

    expect(result.code).not.toBe(0);
    expect(stripAnsi(`${result.out}\n${result.err}`)).toContain(
      'Unknown command',
    );
  });

  test('returns a stable JSON error for an unknown source selector', async () => {
    const result = await runCli([
      'source',
      'use',
      'worktree:does-not-exist',
      '--json',
    ]);

    expect(result.code).not.toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({
      ok: false,
      error: { code: 'source_unavailable' },
    });
  });
});

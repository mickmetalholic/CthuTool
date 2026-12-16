import { describe, expect, test } from 'bun:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cliRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

async function runCli(args: string[], env: Record<string, string> = {}) {
  const proc = Bun.spawn(['bun', 'run', 'src/index.ts', ...args], {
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

function parseDiagnostics(stderr: string): Array<Record<string, unknown>> {
  return stderr
    .split(/\r?\n/)
    .filter((line) => line.trim().startsWith('{'))
    .map((line) => JSON.parse(line));
}

describe('CLI command diagnostics coverage', () => {
  test('emits lifecycle diagnostics for a successful top-level command', async () => {
    const result = await runCli(['completion', 'zsh'], {
      CHC_CLI_DIAGNOSTICS: '1',
    });

    expect(result.code).toBe(0);
    expect(result.out).toContain('#compdef chc');
    const diagnostics = parseDiagnostics(result.err);
    expect(diagnostics.map((event) => event.event)).toEqual([
      'cli.command_started',
      'cli.command_completed',
    ]);
    expect(diagnostics[1]).toEqual(
      expect.objectContaining({
        command: 'completion',
        exitCode: 0,
      }),
    );
  });

  test('emits failure diagnostics for a deliberate command error', async () => {
    const result = await runCli(['completion', 'enable', 'fish'], {
      CHC_CLI_DIAGNOSTICS: '1',
    });

    expect(result.code).not.toBe(0);
    expect(result.out).toBe('');
    expect(result.err).toContain('unsupported managed completion shell: fish');
    const diagnostics = parseDiagnostics(result.err);
    expect(diagnostics.map((event) => event.event)).toEqual([
      'cli.command_started',
      'cli.command_failed',
    ]);
    expect(diagnostics[1]).toEqual(
      expect.objectContaining({
        command: 'completion',
        errorCode: 'invalid_option',
        exitCode: 1,
      }),
    );
  });

  test('identifies canonical and compatibility lifecycle routes independently', async () => {
    const canonical = await runCli(['source', 'status', '--json'], {
      CHC_CLI_DIAGNOSTICS: '1',
    });
    const compatibility = await runCli(['status', '--json'], {
      CHC_CLI_DIAGNOSTICS: '1',
    });

    expect(canonical.code).toBe(0);
    expect(JSON.parse(canonical.out).command).toBe('source status');
    expect(parseDiagnostics(canonical.err).at(-1)).toEqual(
      expect.objectContaining({
        command: 'source',
        subcommand: 'status',
        exitCode: 0,
      }),
    );
    expect(compatibility.code).toBe(0);
    expect(JSON.parse(compatibility.out).command).toBe('status');
    expect(parseDiagnostics(compatibility.err).at(-1)).toEqual(
      expect.objectContaining({
        command: 'status',
        exitCode: 0,
      }),
    );
    expect(parseDiagnostics(compatibility.err).at(-1)).not.toHaveProperty(
      'subcommand',
    );
  });

  test('does not emit diagnostics for the internal completion protocol command', async () => {
    const result = await runCli(['__complete', 'co'], {
      CHC_CLI_DIAGNOSTICS: '1',
    });

    expect(result.code).toBe(0);
    expect(result.err).toBe('');
    expect(result.out).not.toContain('codex');
    expect(result.out).toContain('completion');
  });
});

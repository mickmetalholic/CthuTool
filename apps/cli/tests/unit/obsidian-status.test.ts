import { afterEach, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  displayWidth,
  formatObsidianAgentsStatus,
  quoteVaultPath,
} from '../../src/command/obsidian-status';
import {
  applyObsidianAgentsSetup,
  createObsidianAgentsSetupPlan,
  inspectObsidianAgentsStatus,
} from '../../src/domain/obsidian-agents-service';
import { createObsidianAgentsDataPaths } from '../../src/infra/obsidian-agents-paths';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'cthutool-format-'));
  roots.push(root);
  const vaultPath = join(root, '工作笔记 Long Vault Name');
  await mkdir(vaultPath);
  const paths = createObsidianAgentsDataPaths({ dataRoot: join(root, 'data') });
  await applyObsidianAgentsSetup(
    paths,
    await createObsidianAgentsSetupPlan(paths, { vaultPath }),
  );
  return { vaultPath, paths };
}
// biome-ignore lint/suspicious/noControlCharactersInRegex: strip terminal ANSI styles for comparison
const stripStyle = (line: string) => line.replace(/\x1b\[[0-9;]*m/g, '');
const unindent = (lines: string[]) =>
  lines
    .map(stripStyle)
    .map((line) => line.replace(/^ {11}/, ''))
    .join('');

describe('Obsidian status presentation', () => {
  test('measures CJK, combining marks, and emoji by display cells', () => {
    expect(displayWidth('工作笔记')).toBe(8);
    expect(displayWidth('cafe\u0301')).toBe(4);
    expect(displayWidth('👩‍💻')).toBe(2);
  });
  test('renders colored healthy sections and readable plain equivalents', async () => {
    const f = await fixture();
    const report = await inspectObsidianAgentsStatus({ paths: f.paths });
    const colored = formatObsidianAgentsStatus(report, {
      color: true,
      columns: 96,
    });
    const plain = formatObsidianAgentsStatus(report, {
      color: false,
      columns: 96,
    });
    expect(colored.join('\n')).toContain('\x1b[');
    expect(colored.map(stripStyle)).toEqual(plain);
    expect(plain.join('\n')).toContain('READY');
    expect(plain.join('\n')).toContain('Skills OK  /  State OK');
    expect(plain.join('\n')).not.toContain('Issue');
  });
  test('wraps narrow sections without losing CJK paths or repair commands', async () => {
    const f = await fixture();
    await unlink(join(f.vaultPath, '.agents'));
    const report = await inspectObsidianAgentsStatus({ paths: f.paths });
    const vault = report.vaults[0];
    if (!vault) throw new Error('Expected vault');
    for (const columns of [20, 36, 80]) {
      const lines = formatObsidianAgentsStatus(report, { columns });
      expect(lines.every((line) => displayWidth(line) <= columns)).toBe(true);
      const compact = unindent(lines);
      expect(compact).toContain(vault.vaultPath);
      expect(compact).toContain(
        `chc obsidian agents setup --vault ${quoteVaultPath(vault.vaultPath)}`,
      );
      expect(lines.join('\n')).toContain('NEEDS ATTENTION');
    }
  });
  test('conflicts show manual relocation and empty state does not show a success badge', async () => {
    const f = await fixture();
    await unlink(join(f.vaultPath, '.agents'));
    await mkdir(join(f.vaultPath, '.agents'));
    const report = await inspectObsidianAgentsStatus({ paths: f.paths });
    expect(unindent(formatObsidianAgentsStatus(report))).toContain(
      'Relocate the occupied .agents path manually',
    );
    const empty = formatObsidianAgentsStatus({
      summary: { total: 0, healthy: 0, needsAttention: 0 },
      vaults: [],
    });
    expect(empty.join('\n')).toContain('No vaults configured.');
    expect(empty.join('\n')).not.toContain('READY');
  });
  test('shows missing Claude links and manual relocation for occupied Claude paths', async () => {
    const f = await fixture();
    const link = join(f.vaultPath, '.claude', 'skills');
    await unlink(link);
    let report = await inspectObsidianAgentsStatus({ paths: f.paths });
    let output = unindent(formatObsidianAgentsStatus(report, { columns: 96 }));
    expect(output).toContain('.claude/skills');
    expect(report.vaults[0]?.claudeLink.status).toBe('missing');
    // Inspection and rendering leave a missing link missing.
    report = await inspectObsidianAgentsStatus({ paths: f.paths });
    expect(report.vaults[0]?.claudeLink.status).toBe('missing');
    await mkdir(link);
    report = await inspectObsidianAgentsStatus({ paths: f.paths });
    output = unindent(formatObsidianAgentsStatus(report, { columns: 96 }));
    expect(output).toContain(
      'Relocate the occupied .claude/skills path manually',
    );
  });

  test('quotes repair arguments without interpreting shell characters', async () => {
    const windows = process.platform === 'win32';
    const path = windows
      ? "C:\\Notes O'Brien $(1+1) `t"
      : "/tmp/space ' quote $(printf unsafe) `echo unsafe`";
    const quoted = quoteVaultPath(path);
    const command = windows
      ? [
          'powershell.exe',
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          `[Console]::Write(${quoted})`,
        ]
      : ['/bin/sh', '-c', `printf '%s' ${quoted}`];
    const proc = Bun.spawn(command, { stdout: 'pipe' });
    expect(await new Response(proc.stdout).text()).toBe(path);
    expect(await proc.exited).toBe(0);
    expect(quoteVaultPath("C:\\Notes O'Brien", 'win32')).toBe(
      "'C:\\Notes O''Brien'",
    );
  });
});

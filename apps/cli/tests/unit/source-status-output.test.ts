import { describe, expect, test } from 'bun:test';
import { renderSourceStatus } from '../../src/command/source-status-output';
import type { CliSourceInventory } from '../../src/domain/cli-source-manager';
import type { CliInstallationStatus } from '../../src/domain/self-update-manager';
import type { CliContext } from '../../src/runtime/cli-context';
import type { CliOutput } from '../../src/runtime/output';

const status: CliInstallationStatus = {
  version: '1.2.3',
  mode: 'local',
  sourceKind: 'worktree',
  sourceId: 'worktree:active',
  installDir: '/home/me/worktree',
  repo: 'https://example.com/repo.git',
  ref: 'feature/source',
  commit: 'abc1234',
  commitTime: '2026-12-17T10:30:00+08:00',
  commitMessage: 'Improve source display',
  bundlePath: '/home/me/worktree/apps/cli/dist/index.js',
  bundlePresent: true,
  dirty: true,
};

const inventory: CliSourceInventory = {
  active: {
    id: 'worktree:active',
    kind: 'worktree',
    mode: 'local',
    path: '/home/me/worktree',
    active: true,
    available: true,
    bundlePresent: true,
  },
  candidates: [
    {
      id: 'worktree:active',
      kind: 'worktree',
      mode: 'local',
      path: '/home/me/worktree',
      active: true,
      available: true,
      bundlePresent: true,
    },
    {
      id: 'remote',
      kind: 'managed',
      mode: 'remote',
      path: '/home/me/managed',
      active: false,
      available: false,
      bundlePresent: false,
    },
  ],
  warnings: [],
};

function render(
  options: { readonly color?: boolean; readonly json?: boolean } = {},
) {
  let stdout = '';
  const output: CliOutput = {
    stdout: { write: (chunk) => (stdout += chunk) },
    stderr: { write: () => undefined },
  };
  const context: CliContext = {
    isTty: options.color ?? false,
    interactive: false,
    json: options.json ?? false,
    quiet: false,
  };
  renderSourceStatus(context, status, inventory, false, {
    output,
    home: () => '/home/me',
    isOutputTty: () => options.color ?? false,
    isColorSupported: () => options.color ?? false,
  });
  return stdout;
}

describe('source status output', () => {
  test('shows the active source once and presents alternatives with recovery hints', () => {
    const output = render();

    expect(output).toContain('◆ CthuTool  v1.2.3  LOCAL · WORKTREE');
    expect(output).toContain('● Active  worktree:active');
    expect(output.split('worktree:active')).toHaveLength(2);
    expect(output).toContain('feature/source · dirty');
    expect(output).toContain('abc1234 · 2026-12-17 10:30:00 +08:00');
    expect(output).toContain('Other sources');
    expect(output).toContain('remote  managed');
    expect(output).toContain('unavailable');
    expect(output).toContain('Repair or move the existing managed path');
    expect(output).toContain('Switch: chc config set chc.source <selector>');
    expect(output).not.toContain(String.fromCharCode(27));
  });

  test('uses color only for a supported TTY and stays silent in JSON mode', () => {
    expect(render({ color: true })).toContain(`${String.fromCharCode(27)}[`);
    expect(render({ json: true })).toBe('');
  });
});

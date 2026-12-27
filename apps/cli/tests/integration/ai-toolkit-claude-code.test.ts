import { expect, test } from 'bun:test';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  planToolkitTarget as planTarget,
  readToolkitRelease,
  type ToolkitPaths,
} from '../../src/domain/ai-toolkit';
import { updateAnkiUrl } from '../../src/domain/chc-config-store';
import { inspectClaudeCodeToolkit } from '../../src/infra/ai-toolkit-claude-code';
import {
  hostRunner,
  installToolkitTarget,
} from '../../src/infra/ai-toolkit-installers';

const planToolkitTarget: typeof planTarget = (
  release,
  target,
  paths,
  readKey = async () => 'fixture-obsidian-key',
) => planTarget(release, target, paths, readKey);

test.skipIf(process.env.CTHU_TEST_CLAUDE_CODE !== '1')(
  'native Claude CLI installs and upgrades both local surfaces in isolated configuration',
  async () => {
    const home = await mkdtemp(join(tmpdir(), 'cthu-claude-native-'));
    const fixture = join(home, 'source');
    const paths: ToolkitPaths = {
      home,
      state: join(home, 'state'),
      claudeRoot: join(home, 'Claude', 'org-plugins'),
      dshProfile: 'desktop',
    };
    const run = hostRunner(home, {
      ...process.env,
      CLAUDE_CONFIG_DIR: join(home, 'claude-config'),
    });
    try {
      await cp(join(import.meta.dir, '../../../../ai-toolkit'), fixture, {
        recursive: true,
      });
      await updateAnkiUrl(home, 'https://anki.example.invalid/mcp');
      const firstRelease = await readToolkitRelease(fixture);
      const firstPlan = await planToolkitTarget(
        firstRelease,
        'claude-3p',
        paths,
      );
      const first = await installToolkitTarget(firstPlan, fixture, paths, run);
      expect(first.surfaces?.desktop.status).toBe('pending_sync');
      expect(first.surfaces?.code.status).toBe('installed');
      expect((await inspectClaudeCodeToolkit(paths, run)).version).toBe(
        firstRelease.version,
      );
      expect(
        await readFile(join(firstPlan.destination, '.mcp.json'), 'utf8'),
      ).toContain('gateway-bridge.mjs');

      const parts = firstRelease.version.split('.').map(Number);
      const nextVersion = `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
      await writeFile(
        join(fixture, 'toolkit.yaml'),
        `version: ${nextVersion}\n`,
      );
      const nextRelease = await readToolkitRelease(fixture);
      const nextPlan = await planToolkitTarget(nextRelease, 'claude-3p', paths);
      const second = await installToolkitTarget(nextPlan, fixture, paths, run);
      expect(second.surfaces?.code.status).toBe('installed');
      expect((await inspectClaudeCodeToolkit(paths, run)).version).toBe(
        nextVersion,
      );
      const repeated = await installToolkitTarget(
        nextPlan,
        fixture,
        paths,
        run,
      );
      expect(repeated.surfaces?.code.status).toBe('installed');
      const inventory = JSON.parse(
        (await run('claude', ['plugin', 'list', '--json'])).stdout,
      );
      expect(
        inventory.filter(
          (entry: { id: string }) =>
            entry.id === 'cthu-ai-toolkit@cthu-ai-toolkit',
        ),
      ).toHaveLength(1);
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  },
  120_000,
);

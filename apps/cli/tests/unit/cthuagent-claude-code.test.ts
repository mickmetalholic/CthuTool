import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { updateAnkiUrl } from '../../src/domain/chc-config-store';
import {
  planToolkitTarget as planTarget,
  readToolkitRelease,
  type ToolkitPaths,
} from '../../src/domain/cthuagent';
import {
  buildToolkitPackage,
  claudeCodePluginDirectory,
} from '../../src/domain/cthuagent-package';
import {
  claudeCodeMarketplacePath,
  inspectClaudeCodeToolkit,
  installClaudeCodeToolkit,
} from '../../src/infra/cthuagent-claude-code';
import type { Run } from '../../src/infra/cthuagent-installers';

const planToolkitTarget: typeof planTarget = (
  release,
  target,
  paths,
  readKey = async () => 'fixture-obsidian-key',
) => planTarget(release, target, paths, readKey);

const source = join(import.meta.dir, '../../../../cthuagent');
let home: string;
let fixture: string;
let paths: ToolkitPaths;

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'cthu-claude-code-test-'));
  fixture = join(home, 'source');
  await cp(source, fixture, { recursive: true });
  paths = {
    home,
    state: join(home, 'state'),
    claudeRoot: join(home, 'Claude', 'org-plugins'),
    dshProfile: 'desktop',
  };
  await updateAnkiUrl(home, 'https://anki.example.invalid/mcp');
});

afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});

describe('Claude Code CthuAgent installer', () => {
  test('builds matching Claude packages, installs, upgrades, and repeats safely', async () => {
    const marketPath = claudeCodeMarketplacePath(paths);
    const calls: string[] = [];
    let registered = false;
    let version: string | undefined;
    let enabled = false;
    const installPath = join(home, 'installed');
    const run: Run = async (command, args) => {
      expect(command).toBe('claude');
      const operation = args.join(' ');
      calls.push(operation);
      let stdout = '';
      if (operation === 'plugin marketplace list --json')
        stdout = JSON.stringify(
          registered
            ? [
                {
                  name: 'cthuagent',
                  source: 'directory',
                  path: marketPath,
                },
              ]
            : [],
        );
      else if (operation === 'plugin list --json')
        stdout = JSON.stringify(
          version
            ? [
                {
                  id: 'cthuagent@cthuagent',
                  version,
                  enabled,
                  scope: 'user',
                  installPath,
                },
                { id: 'unrelated@other', version: '1.0.0', enabled: true },
              ]
            : [{ id: 'unrelated@other', version: '1.0.0', enabled: true }],
        );
      else if (args[1] === 'marketplace' && args[2] === 'add')
        registered = true;
      else if (args[1] === 'install' || args[1] === 'update') {
        const manifest = JSON.parse(
          await readFile(
            join(
              marketPath,
              'plugins',
              'cthuagent',
              '.claude-plugin',
              'plugin.json',
            ),
            'utf8',
          ),
        );
        version = manifest.version;
        await cp(join(marketPath, 'plugins', 'cthuagent'), installPath, {
          recursive: true,
        });
        enabled = true;
      } else if (args[1] === 'enable') enabled = true;
      return { code: 0, stdout, stderr: '' };
    };

    const firstRelease = await readToolkitRelease(fixture);
    const firstPlan = await planToolkitTarget(firstRelease, 'claude-3p', paths);
    await buildToolkitPackage(firstPlan, fixture);
    const codeDir = claudeCodePluginDirectory(firstPlan);
    expect(await readFile(join(codeDir, 'skills', 'anki', 'SKILL.md'))).toEqual(
      await readFile(join(firstPlan.directory, 'skills', 'anki', 'SKILL.md')),
    );
    const workMcp = JSON.parse(
      await readFile(join(firstPlan.directory, '.mcp.json'), 'utf8'),
    ).mcpServers;
    const codeMcp = JSON.parse(
      await readFile(join(codeDir, '.mcp.json'), 'utf8'),
    ).mcpServers;
    for (const name of ['cthu', 'anki-local']) {
      expect(codeMcp[name]).toBeDefined();
      expect(codeMcp[name]).toEqual(workMcp[name]);
    }
    expect(codeMcp.notion).toBeUndefined();
    expect(codeMcp['notion-review']).toBeUndefined();
    const desktopManifest = JSON.parse(
      await readFile(
        join(firstPlan.directory, '.claude-plugin', 'plugin.json'),
        'utf8',
      ),
    );
    const codeManifest = JSON.parse(
      await readFile(join(codeDir, '.claude-plugin', 'plugin.json'), 'utf8'),
    );
    expect(desktopManifest.installationPreference).toBe('auto_install');
    for (const manifest of [desktopManifest, codeManifest]) {
      expect(manifest.name).toBe('cthuagent');
      expect(manifest.displayName).toBe('CthuAgent');
    }
    expect(codeManifest.installationPreference).toBeUndefined();
    expect(codeManifest.version).toBe(desktopManifest.version);
    expect((await installClaudeCodeToolkit(firstPlan, paths, run)).status).toBe(
      'installed',
    );
    expect((await inspectClaudeCodeToolkit(paths, run)).version).toBe(
      firstRelease.version,
    );
    expect(
      calls.some((call) => call.startsWith('plugin marketplace add ')),
    ).toBe(true);

    const nextVersion = `${firstRelease.version.split('.')[0]}.${firstRelease.version.split('.')[1]}.${Number(firstRelease.version.split('.')[2]) + 1}`;
    await writeFile(join(fixture, 'toolkit.yaml'), `version: ${nextVersion}\n`);
    const nextRelease = await readToolkitRelease(fixture);
    const nextPlan = await planToolkitTarget(nextRelease, 'claude-3p', paths);
    await buildToolkitPackage(nextPlan, fixture);
    expect((await installClaudeCodeToolkit(nextPlan, paths, run)).status).toBe(
      'installed',
    );
    expect((await inspectClaudeCodeToolkit(paths, run)).version).toBe(
      nextVersion,
    );
    const installCount = calls.filter((call) =>
      call.startsWith('plugin install '),
    ).length;
    const updateCount = calls.filter((call) =>
      call.startsWith('plugin update '),
    ).length;
    nextPlan.mcpBindings.cthu.enabledTools = ['anki_get_api_version'];
    await buildToolkitPackage(nextPlan, fixture);
    expect((await installClaudeCodeToolkit(nextPlan, paths, run)).status).toBe(
      'installed',
    );
    expect(
      JSON.parse(await readFile(join(installPath, '.mcp.json'), 'utf8'))
        .mcpServers.cthu.env.CTHU_TOOLKIT_GATEWAY_TOOLS,
    ).toBe(JSON.stringify(['anki_get_api_version']));
    expect(
      calls.filter((call) => call.startsWith('plugin install ')),
    ).toHaveLength(installCount);
    expect(
      calls.filter((call) => call.startsWith('plugin update ')),
    ).toHaveLength(updateCount);
    expect(registered).toBe(true);
    expect(version).toBe(nextVersion);
    expect(
      await readFile(
        join(marketPath, '.claude-plugin', 'marketplace.json'),
        'utf8',
      ),
    ).toContain('CthuTool');
  });

  test('reports missing CLI and preserves a colliding marketplace directory', async () => {
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'claude-3p', paths);
    await buildToolkitPackage(plan, fixture);
    const missing: Run = async () => {
      throw new Error('Could not find claude on PATH');
    };
    expect(
      (await installClaudeCodeToolkit(plan, paths, missing)).detail,
    ).toContain('retry chc agent distribute --target claude-3p');
    expect((await inspectClaudeCodeToolkit(paths, missing)).status).toBe(
      'failed',
    );

    const market = claudeCodeMarketplacePath(paths);
    await mkdir(market);
    await writeFile(
      join(market, 'unrelated-marker'),
      'unrelated directory marker',
    );
    const validInventory: Run = async (_command, args) => ({
      code: 0,
      stdout: args[1] === 'list' || args[2] === 'list' ? '[]' : '',
      stderr: '',
    });
    expect(
      (await installClaudeCodeToolkit(plan, paths, validInventory)).detail,
    ).toContain('not CthuAgent-owned');
    expect(await readFile(join(market, 'unrelated-marker'), 'utf8')).toBe(
      'unrelated directory marker',
    );
  });

  test('detects a registered marketplace collision before installing', async () => {
    const release = await readToolkitRelease(fixture);
    const plan = await planToolkitTarget(release, 'claude-3p', paths);
    await buildToolkitPackage(plan, fixture);
    const calls: string[] = [];
    const run: Run = async (_command, args) => {
      calls.push(args.join(' '));
      return {
        code: 0,
        stdout: JSON.stringify([
          {
            name: 'cthuagent',
            source: 'directory',
            path: join(home, 'other'),
          },
        ]),
        stderr: '',
      };
    };
    const result = await installClaudeCodeToolkit(plan, paths, run);
    expect(result.status).toBe('failed');
    expect(result.detail).toContain('already points to another source');
    expect(calls).toEqual(['plugin marketplace list --json']);
  });

  test('inventory distinguishes absent, disabled, load errors, and enabled', async () => {
    let plugin: Record<string, unknown> | undefined;
    const run: Run = async () => ({
      code: 0,
      stdout: JSON.stringify(plugin ? [plugin] : []),
      stderr: '',
    });
    expect((await inspectClaudeCodeToolkit(paths, run)).status).toBe(
      'pending_install',
    );
    plugin = {
      id: 'cthuagent@cthuagent',
      version: '0.2.6',
      scope: 'user',
      enabled: false,
    };
    expect((await inspectClaudeCodeToolkit(paths, run)).status).toBe(
      'pending_install',
    );
    plugin.enabled = true;
    plugin.errors = ['Marketplace cache miss'];
    expect((await inspectClaudeCodeToolkit(paths, run)).status).toBe('failed');
    plugin.errors = [];
    expect((await inspectClaudeCodeToolkit(paths, run)).status).toBe(
      'installed',
    );
  });
});

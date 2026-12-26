import { access, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parse as parseToml } from 'smol-toml';
import { inspectClaudeCodeToolkit } from '../infra/ai-toolkit-claude-code';
import { readToolkitRecord, toolkitMissing } from '../infra/ai-toolkit-files';
import {
  hostRunner,
  inventoryEntry,
  readDshDesktopToolkit,
  toolkitPathsFor,
} from '../infra/ai-toolkit-installers';
import { createCodexConfigPaths } from '../infra/codex-config-paths';
import type { DotfilesSystem } from '../infra/dotfiles/system';
import {
  isToolkitReleaseVersion,
  type ToolkitPaths,
  type ToolkitRelease,
  type ToolkitTarget,
  toolkitId,
  toolkitRecord,
  toolkitTargetLabels,
  toolkitTargets,
} from './ai-toolkit';
import type { DoctorCheck } from './doctor';

const desktopId = `${toolkitId}-chatgpt-desktop`;

async function exists(path: string) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (toolkitMissing(error)) return false;
    throw error;
  }
}

function compareVersions(a: string, b: string) {
  const parts = a.split('.').map(Number);
  const other = b.split('.').map(Number);
  return parts[0] - other[0] || parts[1] - other[1] || parts[2] - other[2];
}

export async function diagnoseToolkit(
  release: ToolkitRelease,
  system: DotfilesSystem,
  paths: ToolkitPaths = toolkitPathsFor('desktop', system.home),
  onCheck?: (check: DoctorCheck) => void,
): Promise<DoctorCheck[]> {
  const run = hostRunner(
    paths.home,
    {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GCM_INTERACTIVE: 'never',
    },
    25_000,
  );

  const make = (
    target: ToolkitTarget,
    status: DoctorCheck['status'],
    message: string,
    surface?: 'work' | 'code',
    detail?: string,
    action?: string,
  ): DoctorCheck => ({
    id: `toolkit.${target}${surface ? `.${surface}` : ''}`,
    group: 'AI Toolkit',
    name: `${target === 'claude-3p' ? 'Claude Desktop' : toolkitTargetLabels[target]}${surface === 'work' ? ' (Work)' : surface === 'code' ? ' (Code)' : ''}`,
    status,
    message,
    ...(detail ? { detail } : {}),
    ...(action ? { action } : {}),
  });

  const distribute = (target: ToolkitTarget) =>
    `chc ai-toolkit distribute --target ${target}${target === 'chatgpt-web' ? ', then publish the ZIP.' : ''}`;
  const missing = (target: ToolkitTarget, surface?: 'work' | 'code') =>
    make(
      target,
      'warning',
      'Toolkit not installed',
      surface,
      undefined,
      distribute(target),
    );
  const unavailable = (
    target: ToolkitTarget,
    message: string,
    surface?: 'work' | 'code',
  ) => make(target, 'skipped', message, surface);
  const version = (
    target: ToolkitTarget,
    installed: unknown,
    enabled: boolean,
    surface?: 'work' | 'code',
    evidence = 'Installed version and activation verified by local inventory.',
  ) => {
    if (!isToolkitReleaseVersion(installed))
      return make(
        target,
        'warning',
        'Version could not be verified',
        surface,
        evidence,
        distribute(target),
      );
    const comparison = compareVersions(installed, release.version);
    if (comparison < 0)
      return make(
        target,
        'update',
        `${installed} → ${release.version}${target === 'chatgpt-web' ? ' · Publication receipt' : !enabled ? ' · Activation unverified' : ''}`,
        surface,
        evidence,
        distribute(target),
      );
    if (comparison > 0)
      return make(
        target,
        'warning',
        `${installed} · Newer than source ${release.version}`,
        surface,
        evidence,
        'Check the active CHC source before distributing.',
      );
    if (!enabled)
      return make(
        target,
        'warning',
        `${installed} · Disabled or pending activation`,
        surface,
        evidence,
        distribute(target),
      );
    return make(
      target,
      target === 'chatgpt-web' || surface === 'work' ? 'warning' : 'ok',
      target === 'chatgpt-web'
        ? `${installed} · Published receipt · Live status unknown`
        : surface === 'work'
          ? `${installed} · Sync receipt only`
          : `${installed} · Inventory verified`,
      surface,
      `${evidence}\nSource: ${release.version} · Installed: ${installed} · Host tool execution unverified.`,
      target === 'chatgpt-web'
        ? 'Verify the published plugin in the signed-in ChatGPT account.'
        : surface === 'work'
          ? 'Open Claude Work and confirm Toolkit tools are loaded.'
          : undefined,
    );
  };

  async function inspectDesktop() {
    const codex = createCodexConfigPaths({ homeRoot: paths.home });
    const market = await readToolkitRecord(codex.marketplacePath);
    const entry = Array.isArray(market?.plugins)
      ? market.plugins
          .map(toolkitRecord)
          .find((item) => item?.name === desktopId)
      : undefined;
    const configFile = join(codex.localCodexRoot, 'config.toml');
    const config = (await exists(configFile))
      ? parseToml(await readFile(configFile, 'utf8'))
      : undefined;
    const enabled =
      toolkitRecord(toolkitRecord(config?.plugins)?.[`${desktopId}@personal`])
        ?.enabled === true;
    if (!entry) {
      return config
        ? missing('chatgpt-desktop')
        : unavailable('chatgpt-desktop', 'Local profile not detected');
    }
    const source = toolkitRecord(entry.source);
    const manifest =
      typeof source?.path === 'string'
        ? await readToolkitRecord(
            join(
              resolve(paths.home, source.path),
              '.codex-plugin',
              'plugin.json',
            ),
          )
        : undefined;
    const installed =
      manifest?.name === desktopId ? manifest.version : undefined;
    if (!isToolkitReleaseVersion(installed))
      return make(
        'chatgpt-desktop',
        'warning',
        'Marketplace source unavailable',
        undefined,
        undefined,
        distribute('chatgpt-desktop'),
      );
    const cached = await readToolkitRecord(
      join(
        codex.cacheRoot,
        desktopId,
        installed,
        '.codex-plugin',
        'plugin.json',
      ),
    );
    if (cached?.name !== desktopId || cached.version !== installed)
      return make(
        'chatgpt-desktop',
        'warning',
        `${installed} · Plugin cache missing`,
        undefined,
        undefined,
        distribute('chatgpt-desktop'),
      );
    return version('chatgpt-desktop', installed, enabled);
  }

  async function inspectWeb() {
    const published = await readToolkitRecord(
      join(paths.state, 'chatgpt-publication.json'),
    );
    if (
      isToolkitReleaseVersion(published?.version) &&
      typeof published?.accountPluginId === 'string' &&
      typeof published?.releaseId === 'string'
    )
      return version(
        'chatgpt-web',
        published.version,
        true,
        undefined,
        'Local publication receipt; account state is not checked',
      );
    const result =
      (await readToolkitRecord(
        join(paths.state, 'results', 'chatgpt-web.json'),
      )) ??
      (await readToolkitRecord(join(paths.state, 'results', 'chatgpt.json')));
    return result?.status === 'pending_publication'
      ? make(
          'chatgpt-web',
          'warning',
          'Awaiting publication',
          undefined,
          undefined,
          'Publish the prepared ZIP using Plugin Creator.',
        )
      : make(
          'chatgpt-web',
          'warning',
          'No publication receipt',
          undefined,
          undefined,
          'Check the publication status in the signed-in account.',
        );
  }

  async function inspectCli(
    target: 'antigravity' | 'hermes',
    command: string,
    args: string[],
  ) {
    if (!(await system.which(command)))
      return unavailable(target, 'Host CLI not detected');
    const result = await run(command, args);
    if (result.code !== 0)
      return make(
        target,
        'warning',
        'Host inventory unavailable',
        undefined,
        undefined,
        `${command} ${args.join(' ')}`,
      );
    const entry = inventoryEntry(result.stdout, toolkitId);
    return entry
      ? version(
          target,
          entry.version,
          entry.enabled === true || entry.status === 'enabled',
        )
      : missing(target);
  }

  async function inspectWork() {
    const root = paths.claudeRoot;
    if (!root)
      return unavailable(
        'claude-3p',
        'Work installation not supported on this platform',
        'work',
      );
    const manifest = await readToolkitRecord(
      join(root, toolkitId, '.claude-plugin', 'plugin.json'),
    );
    if (!manifest) {
      return (await exists(dirname(root)))
        ? missing('claude-3p', 'work')
        : unavailable('claude-3p', 'Host not detected', 'work');
    }
    const receipt = await readToolkitRecord(
      join(paths.state, 'claude-3p-sync.json'),
    );
    const synced =
      receipt?.version === manifest.version &&
      receipt?.pluginId === toolkitId &&
      typeof receipt.marker === 'string' &&
      !!receipt.marker.trim();
    if (
      isToolkitReleaseVersion(manifest.version) &&
      compareVersions(manifest.version, release.version) !== 0
    )
      return version(
        'claude-3p',
        manifest.version,
        synced,
        'work',
        synced
          ? 'Installed manifest and local Work sync receipt'
          : 'Work sync unverified',
      );
    if (!synced)
      return make(
        'claude-3p',
        'warning',
        `${isToolkitReleaseVersion(manifest.version) ? manifest.version : 'Unknown version'} · Work sync unverified`,
        'work',
        undefined,
        'Open Claude Work and confirm the Toolkit has synced.',
      );
    return version(
      'claude-3p',
      manifest.version,
      true,
      'work',
      'Installed manifest and local Work sync receipt',
    );
  }

  async function inspectCode() {
    if (!(await system.which('claude')))
      return unavailable('claude-3p', 'Claude CLI not detected', 'code');
    const result = await inspectClaudeCodeToolkit(paths, run);
    if (result.status === 'failed')
      throw new Error('Claude Code inventory unavailable');
    return result.version
      ? version(
          'claude-3p',
          result.version,
          result.status === 'installed',
          'code',
        )
      : missing('claude-3p', 'code');
  }

  async function inspectDsh() {
    const installed = await readDshDesktopToolkit(paths, toolkitId);
    if (installed)
      return version('deepseek-harness', installed.version, installed.enabled);
    const profile = join(
      process.env.DSH_HOME || join(paths.home, '.dsh'),
      'profiles',
      'desktop',
      'package.json',
    );
    return (await exists(profile))
      ? missing('deepseek-harness')
      : unavailable('deepseek-harness', 'Desktop profile not detected');
  }

  async function check(
    target: ToolkitTarget,
    inspect: () => Promise<DoctorCheck>,
    surface?: 'work' | 'code',
  ) {
    const selected =
      release.skills.some((skill) => skill.targets.includes(target)) ||
      release.mcp.some((mcp) => mcp.targets.includes(target)) ||
      release.hooks.some((hook) => hook.targets[target]);
    if (!selected) return unavailable(target, 'No package selected', surface);
    try {
      return await inspect();
    } catch {
      return make(
        target,
        'error',
        'Plugin inventory could not be read',
        surface,
        undefined,
        distribute(target),
      );
    }
  }

  const checks = {
    'chatgpt-desktop': () => inspectDesktop(),
    'chatgpt-web': () => inspectWeb(),
    antigravity: () =>
      inspectCli('antigravity', 'agy', ['plugin', 'list', '--json']),
    hermes: () =>
      inspectCli('hermes', 'hermes', ['plugins', 'list', '--user', '--json']),
    'deepseek-harness': () => inspectDsh(),
  };
  const publish = async (task: Promise<DoctorCheck>) => {
    const result = await task;
    onCheck?.(result);
    return result;
  };
  return (
    await Promise.all(
      toolkitTargets.map((target) =>
        target === 'claude-3p'
          ? Promise.all([
              publish(check(target, inspectWork, 'work')),
              publish(check(target, inspectCode, 'code')),
            ])
          : publish(check(target, checks[target])),
      ),
    )
  ).flat();
}

import { cp, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  type ToolkitPaths,
  type ToolkitPlan,
  toolkitId,
  toolkitName,
  toolkitRecord,
} from '../domain/cthuagent';
import { claudeCodePluginDirectory } from '../domain/cthuagent-package';
import {
  replaceToolkitDirectory,
  toolkitJson,
  toolkitMissing,
  updateToolkitFiles,
  writeToolkitFile,
} from './cthuagent-files';
import type { Run } from './cthuagent-installers';

const marketplaceName = toolkitId;
const pluginId = `${toolkitId}@${marketplaceName}`;

export type ClaudeCodeOutcome = {
  status: 'planned' | 'installed' | 'pending_install' | 'failed';
  version?: string;
  detail?: string;
  artifact?: string;
  destination?: string;
  marketplace?: string;
};

export function claudeCodeMarketplacePath(paths: ToolkitPaths) {
  return join(paths.state, `claude-code-marketplace-${marketplaceName}`);
}

async function cli(run: Run, args: string[]) {
  const result = await run('claude', args);
  if (result.code !== 0)
    throw new Error(
      `claude ${args.slice(0, 3).join(' ')} exited with ${result.code}: ${(result.stderr || result.stdout).trim().slice(-1000)}`,
    );
  return result.stdout;
}

function rows(stdout: string, label: string): Record<string, unknown>[] {
  const value: unknown = JSON.parse(stdout);
  if (!Array.isArray(value) || value.some((row) => !toolkitRecord(row)))
    throw new Error(`Claude returned an unexpected ${label} inventory`);
  return value as Record<string, unknown>[];
}

async function installedPlugin(run: Run) {
  return rows(await cli(run, ['plugin', 'list', '--json']), 'plugin').find(
    (entry) => entry.id === pluginId,
  );
}

async function registeredMarketplace(run: Run, path: string) {
  const market = rows(
    await cli(run, ['plugin', 'marketplace', 'list', '--json']),
    'marketplace',
  ).find((entry) => entry.name === marketplaceName);
  if (
    market &&
    (market.source !== 'directory' ||
      typeof market.path !== 'string' ||
      resolve(market.path) !== resolve(path))
  )
    throw new Error(
      `Claude marketplace ${marketplaceName} already points to another source`,
    );
  return Boolean(market);
}

async function assertOwnedMarketplace(path: string) {
  try {
    await stat(path);
  } catch (error) {
    if (toolkitMissing(error)) return;
    throw error;
  }
  try {
    const manifest = toolkitRecord(
      JSON.parse(
        await readFile(
          join(path, '.claude-plugin', 'marketplace.json'),
          'utf8',
        ),
      ),
    );
    const entries = manifest?.plugins;
    if (
      manifest?.name !== marketplaceName ||
      toolkitRecord(manifest.owner)?.name !== 'CthuTool' ||
      !Array.isArray(entries) ||
      entries.length !== 1 ||
      toolkitRecord(entries[0])?.name !== toolkitId ||
      toolkitRecord(entries[0])?.source !== `./plugins/${toolkitId}`
    )
      throw new Error(
        `Local Claude marketplace is not CthuAgent-owned: ${path}`,
      );
  } catch (error) {
    if (toolkitMissing(error))
      throw new Error(
        `Local Claude marketplace is not CthuAgent-owned: ${path}`,
      );
    throw error;
  }
}

async function stageMarketplace(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
  run: Run,
) {
  const path = claudeCodeMarketplacePath(paths);
  await assertOwnedMarketplace(path);
  await replaceToolkitDirectory(path, async (staging) => {
    await cp(
      claudeCodePluginDirectory(plan),
      join(staging, 'plugins', plan.pluginId),
      {
        recursive: true,
      },
    );
    await writeToolkitFile(
      join(staging, '.claude-plugin', 'marketplace.json'),
      toolkitJson({
        name: marketplaceName,
        owner: { name: 'CthuTool' },
        plugins: [
          {
            source: `./plugins/${plan.pluginId}`,
            name: plan.pluginId,
            description: toolkitName,
          },
        ],
      }),
    );
    await cli(run, ['plugin', 'validate', staging]);
  });
  return path;
}

export async function installClaudeCodeToolkit(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
  run: Run,
): Promise<ClaudeCodeOutcome> {
  const marketplace = claudeCodeMarketplacePath(paths);
  const artifact = claudeCodePluginDirectory(plan);
  const destination = `Claude Code user plugin ${pluginId}`;
  try {
    const registered = await registeredMarketplace(run, marketplace);
    const before = await installedPlugin(run);
    if (before && before.scope !== 'user')
      throw new Error(`${pluginId} is installed at ${before.scope} scope`);
    await cli(run, ['plugin', 'validate', artifact]);
    await stageMarketplace(plan, paths, run);
    if (registered)
      await cli(run, ['plugin', 'marketplace', 'update', marketplaceName]);
    else await cli(run, ['plugin', 'marketplace', 'add', marketplace]);
    if (!before)
      await cli(run, ['plugin', 'install', pluginId, '--scope', 'user']);
    else if (before.version !== plan.version)
      await cli(run, ['plugin', 'update', pluginId]);
    else if (
      !!plan.mcpBindings.cthu ||
      Object.values(plan.mcpBindings).some(({ auth }) => auth === 'bearer')
    ) {
      // Directory marketplaces keep a versioned copy. Refresh the owned cache
      // when credentials change while the CthuAgent release stays the same.
      if (typeof before.installPath !== 'string')
        throw new Error(
          'Claude Code did not report its CthuAgent installation path',
        );
      await updateToolkitFiles(
        artifact,
        before.installPath,
        '.claude-plugin/plugin.json',
        plan.pluginId,
      );
    }
    let after = await installedPlugin(run);
    if (after?.enabled === false) {
      await cli(run, ['plugin', 'enable', pluginId, '--scope', 'user']);
      after = await installedPlugin(run);
    }
    if (
      after?.id !== pluginId ||
      after.version !== plan.version ||
      after.enabled !== true ||
      after.scope !== 'user' ||
      (Array.isArray(after.errors) && after.errors.length > 0)
    )
      throw new Error(
        `Claude Code did not report ${pluginId} ${plan.version} as enabled at user scope`,
      );
    return {
      status: 'installed',
      version: plan.version,
      artifact,
      destination,
      marketplace,
    };
  } catch (error) {
    return {
      status: 'failed',
      version: plan.version,
      artifact,
      destination,
      marketplace,
      detail: `${error instanceof Error ? error.message : String(error)}. Check the Claude Code CLI, then retry chc agent distribute --target claude-3p.`,
    };
  }
}

export async function inspectClaudeCodeToolkit(
  _paths: ToolkitPaths,
  run: Run,
): Promise<ClaudeCodeOutcome> {
  const destination = `Claude Code user plugin ${pluginId}`;
  try {
    const entry = await installedPlugin(run);
    if (!entry)
      return {
        status: 'pending_install',
        destination,
        detail:
          'Run chc agent distribute --target claude-3p to install the Code plugin.',
      };
    if (entry.scope !== 'user' || entry.enabled !== true)
      return {
        status: 'pending_install',
        version: typeof entry.version === 'string' ? entry.version : undefined,
        destination,
        detail: `Claude Code plugin ${pluginId} is not enabled at user scope. Retry distribution.`,
      };
    if (Array.isArray(entry.errors) && entry.errors.length > 0)
      return {
        status: 'failed',
        version: typeof entry.version === 'string' ? entry.version : undefined,
        destination,
        detail: `Claude Code reports plugin load errors for ${pluginId}. Retry distribution.`,
      };
    return {
      status: 'installed',
      version: typeof entry.version === 'string' ? entry.version : undefined,
      destination,
    };
  } catch (error) {
    return {
      status: 'failed',
      destination,
      detail: `${error instanceof Error ? error.message : String(error)}. Install or repair the Claude Code CLI, then retry distribution.`,
    };
  }
}

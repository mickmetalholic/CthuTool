import { access, cp, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import {
  type ToolkitPaths,
  type ToolkitPlan,
  toolkitRecord,
} from '../domain/ai-toolkit';
import {
  buildToolkitPackage,
  toolkitMcpBridgeFile,
} from '../domain/ai-toolkit-package';
import { installRepositoryCodexPlugins } from '../domain/codex-plugin-install-manager';
import {
  deployToolkitDirectory,
  replaceToolkitDirectory,
  toolkitMissing,
  updateToolkitFiles,
} from './ai-toolkit-files';
import { createCodexConfigPaths } from './codex-config-paths';
import { configureCodexToolkitMcpPolicy } from './codex-toolkit-mcp-policy';
import { type CommandResult, createDotfilesSystem } from './dotfiles/system';

export type ToolkitOutcome = {
  status:
    | 'installed'
    | 'pending_publication'
    | 'published'
    | 'pending_sync'
    | 'pending_install'
    | 'failed';
  detail?: string;
  revision?: string;
};

type Run = (
  command: string,
  args: string[],
  cwd?: string,
) => Promise<CommandResult>;

function hostRunner(home: string): Run {
  const system = createDotfilesSystem(home);
  return async (command, args, cwd) => {
    if (process.platform === 'win32' && command === 'dsh') {
      const script =
        "$ErrorActionPreference='Stop'; & dsh " +
        args.map((arg) => `'${arg.replaceAll("'", "''")}'`).join(' ') +
        '; exit $LASTEXITCODE';
      return system.run(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-EncodedCommand',
          Buffer.from(script, 'utf16le').toString('base64'),
        ],
        { cwd },
      );
    }
    const executable =
      command === 'npm' ? command : await system.which(command);
    if (!executable) throw new Error(`Could not find ${command} on PATH`);
    return system.run(executable, args, { cwd });
  };
}

async function requireSuccess(
  run: Run,
  command: string,
  args: string[],
  cwd?: string,
) {
  const result = await run(command, args, cwd);
  if (result.code !== 0) {
    throw new Error(
      `${command} exited with ${result.code}: ${(result.stderr || result.stdout).trim().slice(-1800)}`,
    );
  }
  return result.stdout;
}

function inventoryEntry(stdout: string, id: string) {
  const result: unknown = JSON.parse(stdout);
  const rows = Array.isArray(result) ? result : toolkitRecord(result)?.plugins;
  if (!Array.isArray(rows))
    throw new Error('Installer returned an unexpected plugin inventory');
  return rows
    .map(toolkitRecord)
    .find((entry) => entry?.name === id || entry?.id === id);
}

function enabledAtVersion(
  entry: Record<string, unknown> | undefined,
  version: string,
) {
  return (
    entry?.version === version &&
    (entry.enabled === true || entry.status === 'enabled')
  );
}

function needsActivation(entry: Record<string, unknown> | undefined) {
  return (
    entry?.enabled === false ||
    entry?.disabled === true ||
    entry?.status === 'disabled'
  );
}

async function installAntigravity(
  plan: ToolkitPlan,
  run: Run,
): Promise<ToolkitOutcome> {
  const check = async () =>
    inventoryEntry(
      await requireSuccess(run, 'agy', ['plugin', 'list', '--json']),
      plan.pluginId,
    );
  await requireSuccess(run, 'agy', [
    'plugin',
    'validate',
    '--strict',
    plan.directory,
  ]);
  const before = await check();
  if (before?.version !== plan.version) {
    try {
      await requireSuccess(run, 'agy', ['plugin', 'install', plan.directory]);
    } catch (error) {
      if (
        process.platform !== 'win32' ||
        !(error instanceof Error) ||
        !/failed to copy plugin:.*rename .*Access is denied/i.test(
          error.message,
        )
      ) {
        throw error;
      }
      // Antigravity's documented global directory also supports manual installs.
      if (before) {
        await updateToolkitFiles(
          plan.directory,
          plan.destination,
          'plugin.json',
          plan.pluginId,
        );
      } else {
        await replaceToolkitDirectory(plan.destination, (staging) =>
          cp(plan.directory, staging, { recursive: true }),
        );
      }
    }
  } else if (Object.keys(plan.mcpBindings).length) {
    await updateToolkitFiles(
      plan.directory,
      plan.destination,
      'plugin.json',
      plan.pluginId,
    );
  }
  if (needsActivation(await check())) {
    await requireSuccess(run, 'agy', ['plugin', 'enable', plan.pluginId]);
  }
  if (!enabledAtVersion(await check(), plan.version)) {
    throw new Error(
      `Antigravity did not report ${plan.pluginId} ${plan.version} as enabled`,
    );
  }
  return { status: 'installed' };
}

async function prepareHermesRevision(
  plan: ToolkitPlan,
  files: string[],
  run: Run,
) {
  const repo = plan.artifact;
  const git = (args: string[]) => requireSuccess(run, 'git', args, repo);
  await mkdir(repo, { recursive: true });
  await git(['init', '--quiet']);
  const tracked = (await git(['ls-files', '-z'])).split('\0').filter(Boolean);
  const removed = tracked.filter((path) => !files.includes(path));
  if (
    removed.some(
      (path) =>
        path !== 'mcp.json' &&
        path !== toolkitMcpBridgeFile &&
        !/^skills\/[a-z0-9-]+\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(
          path,
        ),
    )
  ) {
    throw new Error(
      `Unexpected tracked files in toolkit staging repository: ${repo}`,
    );
  }
  if (removed.length) await git(['rm', '-f', '--', ...removed]);
  for (const path of files) {
    const target = join(repo, path);
    await mkdir(dirname(target), { recursive: true });
    await cp(join(plan.directory, path), target);
  }
  await git(['add', '--', ...files]);
  if (await git(['diff', '--cached', '--name-only'])) {
    await git([
      '-c',
      'user.name=Cthu AI Toolkit',
      '-c',
      'user.email=toolkit@cthutool.local',
      '-c',
      'commit.gpgSign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--quiet',
      '-m',
      `Release ${plan.version}`,
    ]);
  }
  return (await git(['rev-parse', 'HEAD'])).trim();
}

async function installHermes(
  plan: ToolkitPlan,
  files: string[],
  run: Run,
): Promise<ToolkitOutcome> {
  const revision = await prepareHermesRevision(plan, files, run);
  const check = async () =>
    inventoryEntry(
      await requireSuccess(run, 'hermes', [
        'plugins',
        'list',
        '--user',
        '--json',
      ]),
      plan.pluginId,
    );
  const before = await check();
  if (before?.version !== plan.version) {
    await requireSuccess(run, 'hermes', [
      'plugins',
      'install',
      pathToFileURL(plan.artifact).href,
      '--ref',
      revision,
      '--enable',
      ...(before ? ['--force'] : []),
    ]);
  } else if (before.status !== 'enabled') {
    await requireSuccess(run, 'hermes', ['plugins', 'enable', plan.pluginId]);
  }
  if (!enabledAtVersion(await check(), plan.version)) {
    throw new Error(
      `Hermes did not report ${plan.pluginId} ${plan.version} as enabled`,
    );
  }
  return { status: 'installed', revision };
}

export async function isDshDesktopToolkitInstalled(
  paths: ToolkitPaths,
  id: string,
  version: string,
) {
  const root = join(
    process.env.DSH_HOME || join(paths.home, '.dsh'),
    'profiles',
    'desktop',
  );
  try {
    const profile = JSON.parse(
      await readFile(join(root, 'package.json'), 'utf8'),
    );
    const installed = JSON.parse(
      await readFile(join(root, 'node_modules', id, 'package.json'), 'utf8'),
    );
    return (
      installed.version === version &&
      Array.isArray(profile.dsh?.profile?.bundles) &&
      profile.dsh.profile.bundles.includes(id)
    );
  } catch (error) {
    if (toolkitMissing(error)) return false;
    throw error;
  }
}

async function installDsh(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
  run: Run,
): Promise<ToolkitOutcome> {
  await requireSuccess(
    run,
    'npm',
    ['pack', '--ignore-scripts', '--pack-destination', dirname(plan.artifact)],
    plan.directory,
  );
  await access(plan.artifact);
  if (paths.dshProfile === 'desktop') {
    if (
      await isDshDesktopToolkitInstalled(paths, plan.pluginId, plan.version)
    ) {
      return { status: 'installed' };
    }
    return {
      status: 'pending_install',
      detail:
        'Use DeepSeek Harness desktop Plugins → Add plugin with this tarball and enable the bundle. The desktop profile is managed by the application.',
    };
  }
  await requireSuccess(run, 'dsh', [
    'plugin',
    '--profile',
    paths.dshProfile,
    'add',
    plan.artifact,
  ]);
  const composed = parse(
    await requireSuccess(run, 'dsh', [
      '--profile',
      paths.dshProfile,
      '--dump-config',
    ]),
    { logLevel: 'silent' },
  );
  if (
    !Array.isArray(composed) ||
    !composed.some((row) => row?.id === plan.pluginId && !row.disabled)
  ) {
    throw new Error(
      `DeepSeek Harness did not enable ${plan.pluginId} in ${paths.dshProfile}`,
    );
  }
  return { status: 'installed' };
}

export async function installToolkitTarget(
  plan: ToolkitPlan,
  source: string,
  paths: ToolkitPaths,
  run: Run = hostRunner(paths.home),
): Promise<ToolkitOutcome> {
  const files = await buildToolkitPackage(plan, source);
  switch (plan.target) {
    case 'chatgpt-desktop': {
      const codexPaths = createCodexConfigPaths({
        repoRoot: plan.artifact,
        homeRoot: paths.home,
      });
      await configureCodexToolkitMcpPolicy(
        join(codexPaths.localCodexRoot, 'config.toml'),
        `${plan.pluginId}@personal`,
        plan.mcpBindings,
      );
      const result = await installRepositoryCodexPlugins(codexPaths);
      if (
        result.syncedPluginCaches.length !== 1 ||
        result.syncedPluginCaches[0].name !== plan.pluginId
      ) {
        throw new Error(
          'The ChatGPT Desktop installer did not report exactly one toolkit cache',
        );
      }
      return { status: 'installed' };
    }
    case 'chatgpt-web':
      return {
        status: 'pending_publication',
        detail:
          'Publish this ZIP to the private ChatGPT Web toolkit plugin through Plugin Creator.',
      };
    case 'antigravity':
      return installAntigravity(plan, run);
    case 'hermes':
      return installHermes(plan, files, run);
    case 'claude-3p':
      try {
        await deployToolkitDirectory(plan.directory, plan.destination);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === 'EACCES' || code === 'EPERM') {
          throw new Error(
            `Administrator access is required to deploy to ${plan.destination}`,
            { cause: error },
          );
        }
        throw error;
      }
      return {
        status: 'pending_sync',
        detail:
          'Open Claude Desktop on 3P and confirm that the toolkit has synced.',
      };
    case 'deepseek-harness':
      return installDsh(plan, paths, run);
  }
}

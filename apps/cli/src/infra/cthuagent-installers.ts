import { access, chmod, cp, mkdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { installRepositoryCodexPlugins } from '../domain/codex-plugin-install-manager';
import {
  type ToolkitPaths,
  type ToolkitPlan,
  toolkitName,
  toolkitRecord,
  webPublicationHint,
} from '../domain/cthuagent';
import {
  buildToolkitPackage,
  toolkitMcpBridgeFile,
} from '../domain/cthuagent-package';
import { claudeWorkRoot } from './claude-work-directory';
import { deployClaudeWork } from './claude-work-elevation';
import { claudeWorkSynced, workSyncHint } from './claude-work-sync';
import { createCodexConfigPaths } from './codex-config-paths';
import { configureCodexToolkitMcpPolicy } from './codex-toolkit-mcp-policy';
import {
  type ClaudeCodeOutcome,
  installClaudeCodeToolkit,
} from './cthuagent-claude-code';
import { dshNotionSpec, dshNotionStatus, readDshBundle } from './cthuagent-dsh';
import {
  replaceToolkitDirectory,
  toolkitMissing,
  updateToolkitFiles,
} from './cthuagent-files';
import { withHermesGatewayPaused } from './cthuagent-hermes-gateway';
import { configureHermesToolkitHooks } from './cthuagent-hermes-hooks';
import {
  configureHermesToolkitMcp,
  removeLegacyHermesCredentials,
} from './cthuagent-hermes-mcp';
import { type CommandResult, createDotfilesSystem } from './dotfiles/system';

export type ToolkitSurfaceOutcome = {
  status:
    | 'planned'
    | 'installed'
    | 'published'
    | 'pending_sync'
    | 'pending_install'
    | 'failed';
  detail?: string;
  revision?: string;
  version?: string;
  artifact?: string;
  destination?: string;
};

export type ToolkitOutcome = ToolkitSurfaceOutcome & {
  surfaces?: {
    desktop: ToolkitSurfaceOutcome;
    code: ClaudeCodeOutcome;
  };
};

type ReportProgress = (phase: string) => void;
type DesktopWait = {
  onWait: (skip: () => void) => void;
  timeoutMs?: number;
  intervalMs?: number;
};

export type Run = (
  command: string,
  args: string[],
  cwd?: string,
) => Promise<CommandResult>;

export function toolkitPathsFor(
  profile: string,
  home = homedir(),
): ToolkitPaths {
  return {
    home,
    state: join(home, '.cthutool', 'cthuagent'),
    claudeRoot: claudeWorkRoot(),
    dshProfile: profile,
  };
}

export function hostRunner(
  home: string,
  environment?: NodeJS.ProcessEnv,
  timeoutMs?: number,
): Run {
  const system = createDotfilesSystem(home);
  return async (command, args, cwd) => {
    if (
      process.platform === 'win32' &&
      (command === 'dsh' ||
        command === 'claude' ||
        (isAbsolute(command) && command.endsWith('.cmd')))
    ) {
      const script =
        "$ErrorActionPreference='Stop'; & " +
        [command, ...args]
          .map((arg) => `'${arg.replaceAll("'", "''")}'`)
          .join(' ') +
        '; exit $LASTEXITCODE';
      return system.run(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-EncodedCommand',
          Buffer.from(script, 'utf16le').toString('base64'),
        ],
        { cwd, env: environment, timeoutMs },
      );
    }
    const executable =
      command === 'npm' ? command : await system.which(command);
    if (!executable) throw new Error(`Could not find ${command} on PATH`);
    return system.run(executable, args, { cwd, env: environment, timeoutMs });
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

export function inventoryEntry(stdout: string, id: string) {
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
  } else if (Object.keys(plan.mcpBindings).length || plan.hooks.length) {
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
        path !== 'mcp/gateway-bridge.mjs' &&
        ![
          'mcp/cthu/bridge.mjs',
          'mcp/cthu/tools.json',
          'mcp/cthu/anki.mjs',
          'mcp/cthu/markdown.mjs',
        ].includes(path) &&
        path !== 'logseq/local.mjs' &&
        path !== 'mcp/anki-local/server.mjs' &&
        path !== 'mcp/anki-bridge.mjs' &&
        path !== 'mcp/obsidian/bridge.mjs' &&
        path !== 'mcp/obsidian/server.mjs' &&
        path !== 'mcp/logseq-reading/local.mjs' &&
        path !== 'mcp/logseq-tech-learning/local.mjs' &&
        !/^(?:skills|hooks)\/[a-z0-9-]+\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(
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
      `user.name=${toolkitName}`,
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
  reportProgress?: ReportProgress,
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
  const installedRevision =
    typeof before?.source === 'string' &&
    before.source.startsWith('git pinned@')
      ? before.source.slice('git pinned@'.length)
      : undefined;
  const replace =
    before?.version !== plan.version ||
    (installedRevision !== undefined &&
      !revision.startsWith(installedRevision));
  const apply = async () => {
    if (replace) {
      await requireSuccess(run, 'hermes', [
        'plugins',
        'install',
        pathToFileURL(plan.artifact).href,
        '--ref',
        revision,
        '--enable',
        ...(before ? ['--force'] : []),
      ]);
    } else if (before?.status !== 'enabled') {
      await requireSuccess(run, 'hermes', ['plugins', 'enable', plan.pluginId]);
    }
    if (!enabledAtVersion(await check(), plan.version)) {
      throw new Error(
        `Hermes did not report ${plan.pluginId} ${plan.version} as enabled`,
      );
    }
    await removeLegacyHermesCredentials(plan);
    await configureHermesToolkitHooks(plan);
    return configureHermesToolkitMcp(plan);
  };
  const mcpConflicts =
    before && replace
      ? await withHermesGatewayPaused(
          dirname(dirname(plan.destination)),
          run,
          apply,
          reportProgress,
        )
      : await apply();
  if (mcpConflicts.length)
    return {
      status: 'pending_install',
      revision,
      detail: `Hermes already has a different ${mcpConflicts.join(', ')} MCP server. Keep that entry or replace it manually before retrying CthuAgent distribution.`,
    };
  const guidance = [
    ...(plan.hooks.length
      ? [
          'Review the CthuAgent pre_llm_call hook in Hermes and approve it for this profile before use.',
        ]
      : []),
    ...(Object.values(plan.mcpBindings).some(({ auth }) => auth === 'oauth')
      ? [
          'Authorize Notion with hermes mcp login notion, then reload MCP in Hermes.',
        ]
      : []),
  ];
  return {
    status: 'installed',
    revision,
    ...(guidance.length ? { detail: guidance.join(' ') } : {}),
  };
}

export async function readDshDesktopToolkit(paths: ToolkitPaths, id: string) {
  return readDshBundle(paths, id, 'desktop');
}

export async function isDshDesktopToolkitInstalled(
  paths: ToolkitPaths,
  id: string,
  version: string,
  requireNotion = false,
) {
  const installed = await readDshDesktopToolkit(paths, id);
  return (
    installed?.version === version &&
    installed.enabled &&
    (!requireNotion || (await dshNotionStatus(paths)) === 'Configured (OAuth)')
  );
}

async function findDshDesktopCli(home: string) {
  const roots =
    process.platform === 'win32'
      ? [
          join(
            process.env.LOCALAPPDATA || join(home, 'AppData', 'Local'),
            'Programs',
          ),
          process.env.ProgramFiles,
        ]
      : process.platform === 'darwin'
        ? [join(home, 'Applications'), '/Applications']
        : [];
  const app =
    process.platform === 'win32'
      ? 'DeepSeek Harness/resources'
      : 'DeepSeek Harness.app/Contents/Resources';
  const launcher = process.platform === 'win32' ? 'dsh.cmd' : 'dsh';
  for (const root of roots) {
    if (!root) continue;
    const path = join(root, app, 'runtime', 'cli', 'bin', launcher);
    try {
      if ((await stat(path)).isFile()) return path;
    } catch (error) {
      if (!toolkitMissing(error)) throw error;
    }
  }
}

async function isDshDesktopRunning(run: Run) {
  if (process.platform === 'win32') {
    const processes = await requireSuccess(run, 'tasklist.exe', [
      '/FI',
      'IMAGENAME eq DeepSeek Harness.exe',
      '/FO',
      'CSV',
      '/NH',
    ]);
    return /^"DeepSeek Harness\.exe",/im.test(processes);
  }
  const result = await run('pgrep', [
    '-f',
    String.raw`/DeepSeek Harness\.app/Contents/MacOS/DeepSeek Harness( |$)`,
  ]);
  if (result.code > 1)
    throw new Error(
      `Could not check if DeepSeek Harness Desktop is running: ${result.stderr.trim()}`,
    );
  return result.code === 0;
}

export async function waitForDshExit(
  running: () => Promise<boolean>,
  wait: DesktopWait,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const deadline = performance.now() + (wait.timeoutMs ?? 120_000);
  wait.onWait(() => controller.abort());
  while (!signal.aborted && performance.now() < deadline) {
    try {
      await delay(
        Math.min(wait.intervalMs ?? 1000, deadline - performance.now()),
        undefined,
        { signal },
      );
    } catch (error) {
      if (signal.aborted) return false;
      throw error;
    }
    if (signal.aborted || performance.now() >= deadline) return false;
    if (!(await running()))
      return !signal.aborted && performance.now() < deadline;
  }
  return false;
}

async function installDshDesktop(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
  run: Run,
  reportProgress?: ReportProgress,
  desktopWait?: DesktopWait,
): Promise<ToolkitOutcome> {
  const { pluginId, version, artifact } = plan;
  reportProgress?.('Checking Desktop profile');
  let installed = await readDshDesktopToolkit(paths, pluginId);
  const requiresGatewayRefresh =
    installed?.version === version &&
    !!plan.mcpBindings.cthu &&
    !(
      await readFile(join(installed.directory, 'cordis.patch.yml')).catch(
        (error) => {
          if (toolkitMissing(error)) return undefined;
          throw error;
        },
      )
    )?.equals(await readFile(join(plan.directory, 'cordis.patch.yml')));
  const installAgent = installed?.version !== version || requiresGatewayRefresh;
  const installNotion =
    !!plan.mcpBindings.notion && (await dshNotionStatus(paths)) === 'Missing';
  if (installAgent || installNotion) {
    const launcher = await findDshDesktopCli(paths.home);
    if (!launcher) {
      return {
        status: 'pending_install',
        detail:
          'DeepSeek Harness Desktop CLI was not found. Use Plugins → Add plugin with this tarball, then enable the toolkit.',
      };
    }
    if (
      (await isDshDesktopRunning(run)) &&
      (!desktopWait ||
        !(await waitForDshExit(() => isDshDesktopRunning(run), desktopWait)))
    ) {
      return {
        status: 'pending_install',
        detail:
          'Fully quit DeepSeek Harness Desktop from the application menu or system tray, then run chc agent distribute --target deepseek-harness.',
      };
    }
    reportProgress?.('Installing plugin and dependencies');
    await requireSuccess(
      run,
      launcher,
      [
        'plugin',
        '--profile',
        'desktop',
        'add',
        ...(installAgent ? [`file:./${basename(artifact)}`] : []),
        ...(installNotion ? [dshNotionSpec] : []),
      ],
      dirname(artifact),
    );
    reportProgress?.('Checking installed plugin');
    installed = await readDshDesktopToolkit(paths, pluginId);
  }
  if (installed?.version !== version)
    throw new Error(
      `DeepSeek Harness Desktop did not install ${pluginId} ${version}`,
    );
  if (
    !!plan.mcpBindings.cthu &&
    !(await readFile(join(installed.directory, 'cordis.patch.yml'))).equals(
      await readFile(join(plan.directory, 'cordis.patch.yml')),
    )
  ) {
    throw new Error(
      'DeepSeek Harness Desktop did not refresh the CthuAgent MCP configuration. Retry distribution after fully quitting Desktop.',
    );
  }
  if (!installed?.enabled) {
    return {
      status: 'pending_install',
      detail: `Open DeepSeek Harness Desktop and enable ${toolkitName} under Plugins.`,
    };
  }
  return dshInstallResult(plan, paths);
}

async function dshInstallResult(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
): Promise<ToolkitOutcome> {
  if (!plan.mcpBindings.notion) return { status: 'installed' };
  const status = await dshNotionStatus(paths);
  if (status === 'Missing')
    throw new Error(
      'DeepSeek Harness did not install the official Notion plugin.',
    );
  if (status === 'Disabled')
    return {
      status: 'pending_install',
      detail:
        'Enable the official Notion plugin in DeepSeek Harness → Plugins.',
    };
  return {
    status: 'installed',
    detail:
      'Notion OAuth is managed by DeepSeek Harness. If needed, connect your workspace in Plugins → Notion.',
  };
}

async function installDsh(
  plan: ToolkitPlan,
  paths: ToolkitPaths,
  run: Run,
  reportProgress?: ReportProgress,
  desktopWait?: DesktopWait,
): Promise<ToolkitOutcome> {
  reportProgress?.('Packing plugin archive');
  await requireSuccess(
    run,
    'npm',
    ['pack', '--ignore-scripts', '--pack-destination', dirname(plan.artifact)],
    plan.directory,
  );
  await access(plan.artifact);
  if (plan.mcpBindings.cthu) await chmod(plan.artifact, 0o600);
  if (paths.dshProfile.toLowerCase() === 'desktop')
    return installDshDesktop(plan, paths, run, reportProgress, desktopWait);
  reportProgress?.('Installing plugin and dependencies');
  await requireSuccess(run, 'dsh', [
    'plugin',
    '--profile',
    paths.dshProfile,
    'add',
    plan.artifact,
    ...(plan.mcpBindings.notion && (await dshNotionStatus(paths)) === 'Missing'
      ? [dshNotionSpec]
      : []),
  ]);
  reportProgress?.('Checking installed plugin');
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
  return dshInstallResult(plan, paths);
}

export async function installToolkitTarget(
  plan: ToolkitPlan,
  source: string,
  paths: ToolkitPaths,
  run: Run = hostRunner(paths.home),
  reportProgress?: ReportProgress,
  allowElevation = false,
  desktopWait?: DesktopWait,
): Promise<ToolkitOutcome> {
  if (plan.target === 'chatgpt-web') throw new Error(webPublicationHint);
  reportProgress?.('Building package');
  const files = await buildToolkitPackage(plan, source);
  if (plan.target !== 'deepseek-harness')
    reportProgress?.('Installing or updating plugin');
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
        result.syncedPluginCaches[0].name !== plan.pluginId ||
        result.syncedPluginCaches[0].version !== plan.version
      ) {
        throw new Error(
          'The ChatGPT Desktop installer did not report the expected toolkit cache',
        );
      }
      const deferred = result.syncedPluginCaches[0].deferredVersions;
      const notices = [];
      if (deferred?.length)
        notices.push(
          `Cache cleanup deferred for ${deferred.join(', ')}. CHC will retry on the next distribution.`,
        );
      if (plan.hooks.length)
        notices.push(
          'Review and trust the new CthuAgent hook in ChatGPT Desktop before use.',
        );
      return {
        status: 'installed',
        ...(notices.length ? { detail: notices.join(' ') } : {}),
      };
    }
    case 'antigravity':
      return installAntigravity(plan, run);
    case 'hermes':
      return installHermes(plan, files, run, reportProgress);
    case 'claude-3p': {
      let desktop: ToolkitSurfaceOutcome;
      try {
        await deployClaudeWork(plan, allowElevation, reportProgress);
        desktop = {
          status: 'pending_sync',
          version: plan.version,
          artifact: plan.artifact,
          destination: plan.destination,
          detail: workSyncHint,
        };
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        desktop = {
          status: 'failed',
          version: plan.version,
          artifact: plan.artifact,
          destination: plan.destination,
          detail:
            code === 'EACCES' || code === 'EPERM'
              ? `Administrator access is required to deploy to ${plan.destination}`
              : error instanceof Error
                ? error.message
                : String(error),
        };
      }
      const code = await installClaudeCodeToolkit(plan, paths, run);
      if (desktop.status === 'pending_sync') {
        reportProgress?.('Checking Claude Work synchronization');
        if (await claudeWorkSynced(paths, plan.version)) {
          desktop.status = 'installed';
          delete desktop.detail;
        }
      }
      return {
        status:
          desktop.status === 'failed' || code.status === 'failed'
            ? 'failed'
            : desktop.status,
        detail: [desktop.detail, code.detail].filter(Boolean).join(' '),
        surfaces: { desktop, code },
      };
    }
    case 'deepseek-harness':
      return installDsh(plan, paths, run, reportProgress, desktopWait);
  }
}

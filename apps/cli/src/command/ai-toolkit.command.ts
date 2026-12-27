import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineCommand } from 'citty';
import {
  chatgptToolkitArchivePath,
  isToolkitReleaseVersion,
  legacyToolkitTargets,
  planToolkitTarget,
  readToolkitRelease,
  selectToolkitTargets,
  type ToolkitPaths,
  type ToolkitPlan,
  type ToolkitTarget,
  toolkitRecord,
  toolkitTargetLabels,
  toolkitTargets,
} from '../domain/ai-toolkit';
import {
  claudeCodePluginDirectory,
  removedChatgptSkillPaths,
} from '../domain/ai-toolkit-package';
import { getCliRuntimeRoot } from '../domain/self-update-manager';
import {
  type ClaudeCodeOutcome,
  claudeCodeMarketplacePath,
  inspectClaudeCodeToolkit,
} from '../infra/ai-toolkit-claude-code';
import {
  readToolkitRecord as readOptionalRecord,
  toolkitJson,
  toolkitMissing,
  writeToolkitFile,
} from '../infra/ai-toolkit-files';
import {
  hostRunner,
  installToolkitTarget,
  isDshDesktopToolkitInstalled,
  type ToolkitOutcome,
  type ToolkitSurfaceOutcome,
  toolkitPathsFor,
} from '../infra/ai-toolkit-installers';
import { retainToolkitArtifacts } from '../infra/ai-toolkit-retention';
import { claudeWorkSynced, workSyncHint } from '../infra/claude-work-sync';
import { loadOpenTui } from '../infra/opentui-runtime';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeHumanStatus,
  writeJsonValue,
} from '../runtime/output';
import { canUseTui } from '../runtime/terminal-ui';
import {
  type DistributionProgress,
  distributionDashboard,
} from './ai-toolkit-distribute-tui';
import {
  type DistributionRow,
  formatDistributionFailures,
  formatToolkitDistribution,
  formatToolkitStatus,
  type StatusSource,
  toolkitStatusSource,
  toolkitStatusView,
  withToolkitProgress,
} from './ai-toolkit-output';
import { showToolkitStatusTui } from './ai-toolkit-tui';
import { openDashboard } from './dashboard-tui';

type ToolkitReport = Omit<
  ToolkitPlan,
  'files' | 'directory' | 'mcpBindings' | 'stdioBindings' | 'hooks'
> &
  (ToolkitOutcome | { status: 'planned' }) & {
    hooks: string[];
    archiveSha256?: string;
    files?: string[];
    chatgptUpdate?: {
      accountPluginId: string;
      previousReleaseId: string;
      deletePaths: string[];
    };
  };

function publicPlan({
  files: _files,
  directory: _directory,
  mcpBindings: _mcpBindings,
  stdioBindings: _stdioBindings,
  hooks,
  ...plan
}: ToolkitPlan) {
  return { ...plan, hooks: hooks.map(({ name }) => name) };
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function redactMcpDetails(detail: string, plan?: ToolkitPlan) {
  return Object.values(plan?.mcpBindings ?? {}).reduce(
    (description, { url, apiKey }) => {
      const redacted = description.replaceAll(url, '[configured MCP URL]');
      return apiKey
        ? redacted.replaceAll(apiKey, '[configured MCP API key]')
        : redacted;
    },
    detail,
  );
}

function resultPath(state: string, target: string) {
  return join(state, 'results', `${target}.json`);
}

async function chatgptUpdateFor(plan: ToolkitPlan, state: string) {
  const receipt = await readOptionalRecord(
    join(state, 'chatgpt-publication.json'),
  );
  if (
    !isToolkitReleaseVersion(receipt?.version) ||
    receipt.version === plan.version ||
    typeof receipt.archiveSha256 !== 'string' ||
    typeof receipt.accountPluginId !== 'string' ||
    typeof receipt.releaseId !== 'string'
  )
    return;

  for (const archiveTarget of ['chatgpt-web', 'chatgpt'] as const) {
    const path = chatgptToolkitArchivePath(
      state,
      receipt.version,
      archiveTarget,
    );
    let previous: Buffer;
    try {
      previous = await readFile(path);
    } catch (error) {
      if (toolkitMissing(error)) continue;
      throw error;
    }
    if (
      createHash('sha256').update(previous).digest('hex') ===
      receipt.archiveSha256
    ) {
      return {
        accountPluginId: receipt.accountPluginId,
        previousReleaseId: receipt.releaseId,
        deletePaths: removedChatgptSkillPaths(previous, plan),
      };
    }
  }
}

async function statusFor(
  target: ToolkitTarget,
  paths: ToolkitPaths,
  inspectCode: (paths: ToolkitPaths) => Promise<ClaudeCodeOutcome>,
) {
  let saved = await readOptionalRecord(resultPath(paths.state, target));
  const legacy = legacyToolkitTargets[target];
  if (!saved && legacy)
    saved = await readOptionalRecord(resultPath(paths.state, legacy));
  if (!saved) return { target, status: 'not_distributed' };
  const previous: Record<string, unknown> = { ...saved, target };
  if (target === 'chatgpt-web' && previous.status === 'pending_publication') {
    const receipt = await readOptionalRecord(
      join(paths.state, 'chatgpt-publication.json'),
    );
    if (
      receipt?.version === previous.version &&
      receipt?.archiveSha256 === previous.archiveSha256 &&
      typeof receipt?.accountPluginId === 'string' &&
      typeof receipt.releaseId === 'string'
    ) {
      return {
        ...previous,
        status: 'published',
        detail: receipt.url,
        accountPluginId: receipt.accountPluginId,
        releaseId: receipt.releaseId,
      };
    }
  }
  if (target === 'claude-3p') {
    const previousSurfaces = toolkitRecord(previous.surfaces);
    let desktop: ToolkitSurfaceOutcome = (toolkitRecord(
      previousSurfaces?.desktop,
    ) as ToolkitSurfaceOutcome) ?? {
      status: previous.status as ToolkitSurfaceOutcome['status'],
      version: previous.version as string,
      detail: previous.detail as string,
      artifact: previous.artifact as string,
      destination: previous.destination as string,
    };
    if (desktop.status === 'pending_sync' || desktop.status === 'installed') {
      const synced = await claudeWorkSynced(paths, desktop.version);
      desktop = {
        ...desktop,
        status: synced ? 'installed' : 'pending_sync',
        detail: synced ? undefined : workSyncHint,
      };
    }
    const code = await inspectCode(paths);
    if (code.status === 'installed' && code.version !== previous.version) {
      code.status = 'pending_install';
      code.detail = `Claude Code has ${code.version}; run chc ai-toolkit distribute --target claude-3p for ${previous.version}.`;
    }
    const status =
      desktop.status === 'failed' || code.status === 'failed'
        ? 'failed'
        : code.status !== 'installed'
          ? 'pending_install'
          : desktop.status;
    return {
      ...previous,
      status,
      detail: [desktop.detail, code.detail].filter(Boolean).join(' '),
      surfaces: { desktop, code },
    };
  }
  if (
    target === 'deepseek-harness' &&
    previous.status === 'pending_install' &&
    typeof previous.pluginId === 'string' &&
    typeof previous.version === 'string' &&
    (await isDshDesktopToolkitInstalled(
      paths,
      previous.pluginId,
      previous.version,
    ))
  ) {
    return { ...previous, status: 'installed', detail: undefined };
  }
  return previous;
}

function outputJson(
  subcommand: string,
  rows: Record<string, unknown>[],
  source?: StatusSource,
) {
  const failed = rows.some((row) => row.status === 'failed');
  writeJsonValue(processOutput, {
    ok: !failed,
    command: `ai-toolkit ${subcommand}`,
    result: rows,
    ...(source
      ? {
          currentPlan:
            'plans' in source
              ? {
                  version: source.version,
                  targets: Object.fromEntries(source.plans),
                }
              : source,
        }
      : {}),
  });
  if (failed) process.exitCode = 1;
}

export function createAiToolkitCommand(
  deps: {
    source: () => string;
    paths: (profile: string) => ToolkitPaths;
    install: typeof installToolkitTarget;
    inspectCode?: (paths: ToolkitPaths) => Promise<ClaudeCodeOutcome>;
  } = {
    source: () => join(getCliRuntimeRoot(), 'ai-toolkit'),
    paths: toolkitPathsFor,
    install: installToolkitTarget,
  },
) {
  const distribute = defineCommand({
    meta: {
      name: 'distribute',
      description: 'Build and distribute Cthu AI Toolkit plugins.',
    },
    args: {
      ...cliContractArgs,
      target: {
        type: 'string',
        default: 'all',
        description: `all or one of ${toolkitTargets.join(', ')}`,
      },
      'dry-run': {
        type: 'boolean',
        description: 'Preview without writing artifacts or installing plugins',
      },
      details: {
        type: 'boolean',
        description:
          'Include package contents and artifact and destination paths',
      },
      'dsh-profile': {
        type: 'string',
        default: 'desktop',
        description: 'DeepSeek Harness profile',
      },
    },
    run: ({ args }) =>
      runObservedCliCommand(
        args,
        { command: 'ai-toolkit', subcommand: 'distribute' },
        async (scope) => {
          let dashboard: Awaited<ReturnType<typeof openDashboard>>;
          try {
            const targets = selectToolkitTargets(args.target);
            const profile = args['dsh-profile'];
            if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(profile))
              throw new Error('Invalid DeepSeek Harness profile name');
            const paths = deps.paths(profile);
            const dryRun = args['dry-run'];
            const interactive =
              scope.context.interactive &&
              process.stdout.isTTY === true &&
              !scope.context.json &&
              !scope.context.quiet;
            const rows: DistributionRow[] = [];
            let progress: DistributionProgress = {
              message: 'Reading Cthu AI Toolkit release',
            };
            let version: string | undefined;
            const dashboardView = (done = false) =>
              distributionDashboard(targets, rows, progress, version, {
                dryRun,
                details: args.details,
                done,
              });
            dashboard = await openDashboard(scope.context, dashboardView());
            const reportProgress = (
              message: string,
              target?: ToolkitTarget,
            ) => {
              progress = { message, target };
              dashboard?.update(dashboardView(), target);
            };
            const showProgress =
              !dashboard &&
              !dryRun &&
              !scope.context.json &&
              !scope.context.quiet;
            const release = await withToolkitProgress(
              showProgress,
              'Reading Cthu AI Toolkit release',
              () => readToolkitRelease(deps.source()),
            );
            version = release.version;
            for (const target of targets) {
              reportProgress('Planning package', target);
              let plan: ToolkitPlan | undefined;
              let report: ToolkitReport;
              try {
                const selectedPlan = await planToolkitTarget(
                  release,
                  target,
                  paths,
                );
                plan = selectedPlan;
                if (
                  !plan.skills.length &&
                  !plan.bindings.length &&
                  !plan.hooks.length
                ) {
                  rows.push({
                    target,
                    version: release.version,
                    pluginId: plan.pluginId,
                    skills: [],
                    skipped: plan.skipped,
                    bindings: [],
                    hooks: [],
                    status: 'skipped',
                    detail:
                      'No skills, MCP servers, or hooks select this target.',
                  });
                  dashboard?.update(dashboardView(), target);
                  continue;
                }
                report = {
                  ...publicPlan(plan),
                  ...(dryRun
                    ? {
                        status: 'planned',
                        files: Object.keys(plan.files),
                        ...(target === 'claude-3p'
                          ? {
                              surfaces: {
                                desktop: {
                                  status: 'planned' as const,
                                  version: plan.version,
                                  artifact: plan.artifact,
                                  destination: plan.destination,
                                },
                                code: {
                                  status: 'planned' as const,
                                  version: plan.version,
                                  artifact: claudeCodePluginDirectory(plan),
                                  destination: `Claude Code user plugin ${plan.pluginId}@cthu-ai-toolkit`,
                                  marketplace: claudeCodeMarketplacePath(paths),
                                },
                              },
                            }
                          : {}),
                      }
                    : await withToolkitProgress(
                        showProgress,
                        `Distributing to ${toolkitTargetLabels[target]}`,
                        (reportPhase) =>
                          deps.install(
                            selectedPlan,
                            release.root,
                            paths,
                            undefined,
                            (phase) => {
                              reportPhase(phase);
                              reportProgress(phase, target);
                            },
                            interactive,
                            interactive && target === 'deepseek-harness'
                              ? {
                                  onWait(skip) {
                                    const message =
                                      'Quit DeepSeek Harness Desktop from the app menu or system tray. Waiting up to 2 minutes to resume installation automatically.';
                                    progress = { target, message, skip };
                                    if (dashboard) {
                                      if (
                                        !dashboard.update(
                                          dashboardView(),
                                          target,
                                        )
                                      )
                                        skip();
                                    } else
                                      processOutput.stderr.write(
                                        `→ ${message}\n`,
                                      );
                                  },
                                }
                              : undefined,
                          ),
                      )),
                };
                if ('detail' in report && report.detail)
                  report.detail = redactMcpDetails(report.detail, plan);
                if ('surfaces' in report && report.surfaces) {
                  for (const surface of Object.values(report.surfaces)) {
                    if (surface.detail)
                      surface.detail = redactMcpDetails(surface.detail, plan);
                  }
                }
                if (report.status === 'pending_publication') {
                  report.archiveSha256 = createHash('sha256')
                    .update(await readFile(plan.artifact))
                    .digest('hex');
                  report.chatgptUpdate = await chatgptUpdateFor(
                    plan,
                    paths.state,
                  );
                  if (!report.chatgptUpdate && report.detail)
                    report.detail +=
                      ' For updates, verify the previous managed inventory before publishing.';
                }
              } catch (error) {
                const detail = redactMcpDetails(message(error), plan);
                const result = {
                  ...(plan
                    ? publicPlan(plan)
                    : { target, version: release.version }),
                  status: 'failed',
                  detail,
                };
                if (!dryRun)
                  await writeToolkitFile(
                    resultPath(paths.state, target),
                    toolkitJson(result),
                  );
                rows.push(result);
                dashboard?.update(dashboardView(), target);
                continue;
              }
              if (!dryRun) {
                await writeToolkitFile(
                  resultPath(paths.state, target),
                  toolkitJson(report),
                );
                if (
                  report.status === 'installed' ||
                  report.status === 'pending_publication' ||
                  report.status === 'pending_sync'
                )
                  await retainToolkitArtifacts(
                    paths,
                    target,
                    report.version,
                  ).catch(() => {
                    if (
                      !scope.context.quiet &&
                      !scope.context.json &&
                      !dashboard
                    )
                      processOutput.stderr.write(
                        `Skipped artifact cleanup for ${target}.\n`,
                      );
                  });
              }
              rows.push(report);
              dashboard?.update(dashboardView(), target);
            }
            if (scope.context.json) {
              outputJson('distribute', rows);
              return;
            }
            const dashboardComplete = dashboard?.update(dashboardView(true));
            if (dashboard && dashboardComplete) {
              await dashboard.wait();
            } else if (!scope.context.quiet)
              writeHumanStatus(
                scope.context,
                processOutput,
                formatToolkitDistribution(rows, release.version, {
                  dryRun,
                  details: args.details,
                }),
              );
            if (rows.some(({ status }) => status === 'failed')) {
              if (!dashboardComplete)
                processOutput.stderr.write(
                  `\n${formatDistributionFailures(rows)}\n`,
                );
              process.exitCode = 1;
            }
          } catch (error) {
            if (dashboard && !dashboard.renderer.isDestroyed)
              await dashboard.close();
            const failure = createCliError('invalid_option', message(error));
            scope.fail(failure);
            writeCommandError(scope.context, processOutput, failure);
            process.exitCode = failure.exitCode;
          } finally {
            if (dashboard && !dashboard.renderer.isDestroyed)
              await dashboard.close();
          }
        },
      ),
  });

  const status = defineCommand({
    meta: {
      name: 'status',
      description: 'Show the latest distribution result for each AI tool.',
    },
    args: {
      ...cliContractArgs,
      details: {
        type: 'boolean',
        description:
          'Include artifact and destination paths from saved results',
      },
    },
    run: ({ args }) =>
      runObservedCliCommand(
        args,
        { command: 'ai-toolkit', subcommand: 'status' },
        async (scope) => {
          const paths = deps.paths('desktop');
          const rows = await Promise.all(
            toolkitTargets.map(async (target) => {
              try {
                return await statusFor(
                  target,
                  paths,
                  deps.inspectCode ??
                    ((current) =>
                      inspectClaudeCodeToolkit(
                        current,
                        hostRunner(current.home),
                      )),
                );
              } catch (error) {
                return { target, status: 'failed', detail: message(error) };
              }
            }),
          );
          const failed = rows.filter((row) => row.status === 'failed');
          if (failed.length) process.exitCode = 1;
          if (scope.context.quiet && !scope.context.json) {
            for (const row of failed)
              processOutput.stderr.write(`${row.target}: ${row.detail}\n`);
            return;
          }
          const source = await Promise.resolve()
            .then(() => readToolkitRelease(deps.source()))
            .then(
              (release) => toolkitStatusSource(release, paths),
              (error: unknown) => ({ error: message(error) }),
            );
          if (scope.context.json) {
            outputJson('status', rows, source);
            return;
          }
          const statusRows = toolkitTargets.map((target, index) => ({
            target,
            result: rows[index],
          }));
          if (canUseTui(scope.context)) {
            try {
              const ui = await loadOpenTui();
              await showToolkitStatusTui(
                ui,
                toolkitStatusView(statusRows, source, args.details),
              );
              return;
            } catch (error) {
              processOutput.stderr.write(
                `Interactive view unavailable: ${message(error)}\n`,
              );
            }
          }
          writeHumanStatus(
            scope.context,
            processOutput,
            formatToolkitStatus(statusRows, source, { details: args.details }),
          );
        },
      ),
  });

  return defineCommand({
    meta: {
      name: 'ai-toolkit',
      description: 'Distribute Cthu AI Toolkit to AI tools.',
    },
    subCommands: { distribute, status },
  });
}

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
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
  toolkitTargets,
} from '../domain/ai-toolkit';
import { removedChatgptSkillPaths } from '../domain/ai-toolkit-package';
import { getCliRuntimeRoot } from '../domain/self-update-manager';
import {
  toolkitJson,
  toolkitMissing,
  writeToolkitFile,
} from '../infra/ai-toolkit-files';
import {
  installToolkitTarget,
  isDshDesktopToolkitInstalled,
  type ToolkitOutcome,
} from '../infra/ai-toolkit-installers';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import {
  type ObservedCliCommandScope,
  runObservedCliCommand,
} from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeHumanStatus,
  writeJsonValue,
} from '../runtime/output';
import { formatToolkitStatus } from './ai-toolkit-output';

type ToolkitReport = Omit<
  ToolkitPlan,
  'files' | 'directory' | 'codexBindings'
> &
  (ToolkitOutcome | { status: 'planned' }) & {
    archiveSha256?: string;
    files?: string[];
    chatgptUpdate?: {
      accountPluginId: string;
      previousReleaseId: string;
      deletePaths: string[];
    };
  };

function pathsFor(profile: string): ToolkitPaths {
  const home = homedir();
  return {
    home,
    state: join(home, '.cthutool', 'ai-toolkit'),
    claudeRoot:
      process.platform === 'win32'
        ? join(
            process.env.ProgramFiles || 'C:\\Program Files',
            'Claude',
            'org-plugins',
          )
        : null,
    dshProfile: profile,
  };
}

function publicPlan({
  files: _files,
  directory: _directory,
  codexBindings: _codexBindings,
  ...plan
}: ToolkitPlan) {
  return plan;
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function resultPath(state: string, target: string) {
  return join(state, 'results', `${target}.json`);
}

async function readOptionalRecord(path: string) {
  try {
    return toolkitRecord(JSON.parse(await readFile(path, 'utf8')));
  } catch (error) {
    if (toolkitMissing(error)) return undefined;
    throw error;
  }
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

async function statusFor(target: ToolkitTarget, paths: ToolkitPaths) {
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
  if (target === 'claude-3p' && previous.status === 'pending_sync') {
    const receipt = await readOptionalRecord(
      join(paths.state, 'claude-3p-sync.json'),
    );
    if (
      receipt?.version === previous.version &&
      receipt?.pluginId === previous.pluginId &&
      typeof receipt?.marker === 'string' &&
      receipt.marker.trim()
    ) {
      return {
        ...previous,
        status: 'installed',
        detail: `Verified in Claude Desktop: ${receipt.marker}`,
      };
    }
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

function output(
  scope: ObservedCliCommandScope,
  subcommand: string,
  rows: Record<string, unknown>[],
) {
  const failed = rows.some((row) => row.status === 'failed');
  if (scope.context.json) {
    writeJsonValue(processOutput, {
      ok: !failed,
      command: `ai-toolkit ${subcommand}`,
      result: rows,
    });
  } else {
    for (const row of rows) {
      const skills = Array.isArray(row.skills)
        ? row.skills.map((skill) => skill.name).join(', ')
        : '';
      const text = `${row.target} ${row.version ?? ''} | ${row.status}${row.detail ? ` | ${row.detail}` : ''}`;
      if (row.status === 'failed') processOutput.stderr.write(`${text}\n`);
      else writeHumanStatus(scope.context, processOutput, text);
      if (row.artifact)
        writeHumanStatus(
          scope.context,
          processOutput,
          `  ${row.artifact} → ${row.destination}`,
        );
      if (row.status === 'planned') {
        writeHumanStatus(
          scope.context,
          processOutput,
          `  Skills: ${skills || '(none)'}. Bindings: ${Array.isArray(row.bindings) && row.bindings.length ? row.bindings.join(', ') : '(none)'}.`,
        );
        if (Array.isArray(row.files))
          writeHumanStatus(
            scope.context,
            processOutput,
            `  Skill files: ${row.files.join(', ')}`,
          );
      }
      const update = toolkitRecord(row.chatgptUpdate);
      if (
        row.status === 'pending_publication' &&
        Array.isArray(update?.deletePaths) &&
        update.deletePaths.length
      )
        writeHumanStatus(
          scope.context,
          processOutput,
          `  Verify and remove: ${update.deletePaths.join(', ')}`,
        );
    }
  }
  if (failed) process.exitCode = 1;
}

export function createAiToolkitCommand(
  deps = {
    source: () => join(getCliRuntimeRoot(), 'ai-toolkit'),
    paths: pathsFor,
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
        description: `all or one of ${toolkitTargets.join(', ')}`,
      },
      'dry-run': {
        type: 'boolean',
        description: 'Preview without writing artifacts or installing plugins',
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
          try {
            const targets = selectToolkitTargets(args.target);
            const profile = args['dsh-profile'];
            if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(profile))
              throw new Error('Invalid DeepSeek Harness profile name');
            const paths = deps.paths(profile);
            const release = await readToolkitRelease(deps.source());
            const dryRun = args['dry-run'];
            const rows: Record<string, unknown>[] = [];
            for (const target of targets) {
              let plan: ToolkitPlan | undefined;
              let report: ToolkitReport;
              try {
                plan = await planToolkitTarget(release, target, paths);
                if (plan.skills.length === 0 && plan.bindings.length === 0) {
                  rows.push({
                    target,
                    version: release.version,
                    pluginId: plan.pluginId,
                    skills: [],
                    bindings: [],
                    status: 'skipped',
                    detail: 'No skills or MCP servers select this target.',
                  });
                  continue;
                }
                report = {
                  ...publicPlan(plan),
                  ...(dryRun
                    ? { status: 'planned', files: Object.keys(plan.files) }
                    : await deps.install(plan, release.root, paths)),
                };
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
                const detail = Object.values(plan?.codexBindings ?? {}).reduce(
                  (description, { url }) =>
                    description.replaceAll(url, '[configured MCP URL]'),
                  message(error),
                );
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
                continue;
              }
              if (!dryRun)
                await writeToolkitFile(
                  resultPath(paths.state, target),
                  toolkitJson(report),
                );
              rows.push(report);
            }
            output(scope, 'distribute', rows);
          } catch (error) {
            const failure = createCliError('invalid_option', message(error));
            scope.fail(failure);
            writeCommandError(scope.context, processOutput, failure);
            process.exitCode = failure.exitCode;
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
                return await statusFor(target, paths);
              } catch (error) {
                return { target, status: 'failed', detail: message(error) };
              }
            }),
          );
          if (scope.context.json) {
            output(scope, 'status', rows);
            return;
          }
          const failed = rows.filter((row) => row.status === 'failed');
          if (failed.length) process.exitCode = 1;
          if (scope.context.quiet) {
            for (const row of failed)
              processOutput.stderr.write(`${row.target}: ${row.detail}\n`);
            return;
          }
          const source = await Promise.resolve()
            .then(() => readToolkitRelease(deps.source()))
            .then(
              (release) => ({ release }),
              (error: unknown) => ({ error: message(error) }),
            );
          writeHumanStatus(
            scope.context,
            processOutput,
            formatToolkitStatus(
              toolkitTargets.map((target, index) => ({
                target,
                result: rows[index],
              })),
              source,
              { details: args.details },
            ),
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

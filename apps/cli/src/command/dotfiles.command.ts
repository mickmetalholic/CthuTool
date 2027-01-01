import { type ArgsDef, defineCommand } from 'citty';
import { adoptFiles, templateProfile } from '../domain/dotfiles/configuration';
import {
  defaults,
  executePlan,
  type Options,
  planChanges,
} from '../domain/dotfiles/workflow';
import { NotionError, redactSecrets } from '../infra/dotfiles/notion-http';
import { installedSource } from '../infra/dotfiles/source';
import {
  createDotfilesSystem,
  type DotfilesSystem,
} from '../infra/dotfiles/system';
import { cliContractArgs } from '../runtime/cli-context';
import { type CliErrorCode, createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeJsonValue,
} from '../runtime/output';
import { terminalText } from '../runtime/terminal-text';
import {
  type AnyCommandDef,
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
} from './command-discovery';
import { showDotfiles } from './dotfiles-tui';

const filters = {
  only: { type: 'string', description: 'Limit scope to tools or config' },
  upgrade: {
    type: 'boolean',
    description: 'Also check and select supported upgrades',
  },
} satisfies ArgsDef;
export type DotfilesCommandDeps = {
  system: DotfilesSystem;
  isTty: () => boolean;
};
export function createDotfilesCommand(
  overrides: Partial<DotfilesCommandDeps> = {},
) {
  const deps = {
    system: createDotfilesSystem(),
    isTty: () => process.stdin.isTTY === true,
    ...overrides,
  };
  function leaf(
    name: string,
    description: string,
    extra: ArgsDef,
  ): AnyCommandDef {
    return defineCommand({
      meta: { name, description },
      args: { ...cliContractArgs, ...extra },
      async run({ args, rawArgs }) {
        if (
          name === 'dotfiles' &&
          ['add', 'apply', 'diff'].includes(rawArgs[0])
        )
          return;
        await runObservedCliCommand(
          args,
          { command: 'dotfiles', subcommand: name },
          async (scope) => {
            try {
              const ctx = scope.context;
              const allowed = new Set([
                ...Object.keys(cliContractArgs),
                ...Object.keys(extra),
                'no-interactive',
              ]);
              for (const option of rawArgs) {
                if (option === '--') break;
                if (
                  option.startsWith('-') &&
                  !allowed.has(option.slice(2).split('=')[0])
                )
                  throw new Error(
                    `Unknown dotfiles option: ${option.split('=')[0]}`,
                  );
              }
              if (
                args.only !== undefined &&
                args.only !== 'tools' &&
                args.only !== 'config'
              )
                throw new Error('Use --only tools or --only config.');
              if (name !== 'add' && args._.length)
                throw new Error(
                  'Unexpected path. Use chc dotfiles add <path...>.',
                );
              const options: Options = {
                only: args.only,
                upgrade: args.upgrade === true,
              };
              const interactive =
                ctx.isTty && ctx.interactive && !ctx.json && !ctx.quiet;
              const s = deps.system;
              const command = name === 'dotfiles' ? name : `dotfiles ${name}`;
              function output(result: object, human: string, ok = true) {
                if (ctx.json)
                  writeJsonValue(processOutput, { ok, command, result });
                else if (!ctx.quiet || !ok)
                  processOutput.stdout.write(`${human}\n`);
                process.exitCode = ok ? 0 : 1;
              }
              if (name === 'add') {
                const source = installedSource();
                const result = await adoptFiles(
                  s,
                  source,
                  await templateProfile(s, source),
                  args._,
                  interactive,
                );
                output(result, [result.notice, ...result.reviewed].join('\n'));
                return;
              }
              if (
                name === 'dotfiles' &&
                interactive &&
                (await showDotfiles(ctx, s, options))
              )
                return;
              if (name === 'apply' && args.yes !== true)
                throw new Error(
                  'Review chc dotfiles diff, then pass --yes to apply or run chc dotfiles to select interactively.',
                );
              const plan = await planChanges(s, options);
              const selection = defaults(plan, options.upgrade);
              const errors = Object.values(plan.errors);
              if (plan.errors.tools) selection.clear();
              const applying =
                name === 'apply' &&
                (!errors.length ||
                  (!plan.errors.tools &&
                    selection.has('prerequisite:chezmoi')));
              const outcomes = applying
                ? await executePlan(s, plan, selection)
                : [];
              const lines = [
                plan.device?.name ?? 'Dotfiles',
                plan.source,
                plan.branch,
                plan.profile,
              ]
                .filter(Boolean)
                .join(' · ');
              const report = [
                lines,
                ...errors,
                ...plan.changes.flatMap((row) => [
                  (selection.has(row.id) ? '[x] ' : '    ') +
                    row.status.padEnd(10) +
                    row.name +
                    '  ' +
                    (row.kind === 'tools'
                      ? [row.method, row.pkg, row.detail]
                          .filter(Boolean)
                          .join(' · ')
                      : ''),
                  ...(row.kind === 'config' ? [row.detail] : []),
                ]),
                ...outcomes.map((o) => `${o.status}  ${o.name}  ${o.detail}`),
              ];
              output(
                { ...plan, selected: [...selection], outcomes },
                report
                  .map((t) => t.split(/\r?\n/).map(terminalText).join('\n'))
                  .join('\n'),
                !errors.length && outcomes.every((r) => r.status === 'done'),
              );
            } catch (error) {
              const code = (
                error instanceof NotionError ? error.code : 'dotfiles_failed'
              ) as CliErrorCode;
              const e = createCliError(
                code,
                redactSecrets(
                  error instanceof Error
                    ? error.message
                    : 'Dotfiles operation failed',
                ),
              );
              scope.fail(e);
              writeCommandError(scope.context, processOutput, e);
              process.exitCode = e.exitCode;
            }
          },
          { isTty: deps.isTty },
        );
      },
    });
  }

  const children: CliCommandRegistration[] = [
    leaf(
      'diff',
      'Preview Dev Tools and rendered configuration without applying',
      filters,
    ),
    leaf('apply', 'Apply safe defaults and verify the result', {
      ...filters,
      yes: { type: 'boolean', description: 'Confirm changes in this scope' },
    }),
    leaf('add', 'Adopt explicit home files into the active CHC checkout', {
      path: { type: 'positional', required: false },
    }),
  ].map((command) => ({
    name: (command.meta as { name: string }).name,
    command,
    visibility: 'public',
    bareBehavior: 'run',
  }));
  const group = leaf(
    'dotfiles',
    'Review Dev Tools and Git configuration interactively',
    { upgrade: filters.upgrade },
  );
  return registerCommandGroup(
    { ...group, subCommands: buildRegisteredSubCommands(children) },
    children,
  );
}
export const dotfilesCommand = createDotfilesCommand();

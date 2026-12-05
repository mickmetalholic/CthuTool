import { homedir } from 'node:os';
import { type ArgsDef, defineCommand } from 'citty';
import {
  type ConfigKey,
  configHints,
  configKeys,
  readChcConfig,
} from '../domain/chc-config';
import { ankiUrlKey, updateAnkiUrl } from '../domain/chc-config-store';
import { saveBinding } from '../domain/dotfiles/configuration';
import { FileSystemAgentLifecycleService } from '../infra/agent-lifecycle-service';
import { loadSnapshot, resolveSource } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError, isCliCommandError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeHumanStatus,
  writeJsonValue,
} from '../runtime/output';
import { agentCommand } from './agent.command';
import {
  type AnyCommandDef,
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  getCommandRegistration,
  registerCommandGroup,
  registerPositionalCandidates,
} from './command-discovery';
import { formatConfigTable } from './config-output';
import { obsidianAgentsSetupCommand } from './obsidian.command';

function configResult(
  args: Record<string, unknown>,
  subcommand: string | undefined,
  execute: () => Promise<{ result: unknown; human: string | (() => string) }>,
  essential = false,
) {
  return runObservedCliCommand(
    args,
    { command: 'config', subcommand },
    async (scope) => {
      try {
        const { result, human } = await execute();
        if (scope.context.json) {
          writeJsonValue(processOutput, {
            ok: true,
            command: subcommand ? `config ${subcommand}` : 'config',
            result,
          });
        } else {
          const text = typeof human === 'function' ? human() : human;
          if (essential) processOutput.stdout.write(`${text}\n`);
          else writeHumanStatus(scope.context, processOutput, text);
        }
      } catch (error) {
        const failure = isCliCommandError(error)
          ? error
          : createCliError(
              'invalid_option',
              error instanceof Error
                ? error.message
                : 'Configuration operation failed',
            );
        scope.fail(failure);
        writeCommandError(scope.context, processOutput, failure);
        process.exitCode = failure.exitCode;
      }
    },
  );
}

function listConfig(args: Record<string, unknown>, subcommand?: string) {
  return configResult(
    args,
    subcommand,
    async () => {
      const selected = args.namespace
        ? configKeys.filter((key) => key.startsWith(`${args.namespace}.`))
        : configKeys;
      if (!selected.length)
        throw new Error(
          'Unknown configuration namespace. Use chc config list to see available keys.',
        );
      const entries = await readChcConfig(selected);
      return { result: entries, human: () => formatConfigTable(entries) };
    },
    true,
  );
}

function configKey(key: unknown): ConfigKey {
  if (typeof key !== 'string' || !Object.hasOwn(configHints, key))
    throw new Error(
      'Unknown configuration key. Use chc config list to see available keys.',
    );
  return key as ConfigKey;
}

const listArgs = {
  ...cliContractArgs,
  namespace: {
    type: 'positional',
    required: false,
    description: 'Filter settings by namespace',
  },
} as const;
const keyArgs = {
  ...cliContractArgs,
  key: { type: 'positional', required: true, description: 'Configuration key' },
} as const;
const bindArgs = {
  ...cliContractArgs,
  source: { type: 'string', required: true, description: 'CthuTool checkout' },
  host: { type: 'string', required: true, description: 'Published host ID' },
  'migrate-from': {
    type: 'string',
    description: 'Exact previous chezmoi source',
  },
} satisfies ArgsDef;

function publicCommand(
  name: string,
  command: AnyCommandDef,
  bareBehavior: CliCommandRegistration['bareBehavior'] = 'run',
): CliCommandRegistration {
  return { name, command, visibility: 'public', bareBehavior };
}

function group(
  name: string,
  description: string,
  registrations: CliCommandRegistration[],
) {
  return registerCommandGroup(
    defineCommand({
      meta: { name, description },
      subCommands: buildRegisteredSubCommands(registrations),
    }),
    registrations,
  );
}

function existingRoute(
  command: AnyCommandDef,
  name: string,
): CliCommandRegistration {
  const registration = getCommandRegistration(command, name);
  if (!registration) throw new Error(`Missing CHC route: ${name}`);
  return registration;
}

const bind = defineCommand({
  meta: {
    name: 'bind',
    description: 'Set the Dotfiles checkout and published host',
  },
  args: bindArgs,
  run: ({ args }) =>
    configResult(args, 'dotfiles bind', async () => {
      const system = createDotfilesSystem();
      if (!args.source.trim() || !args.host.trim())
        throw new Error('Provide both --source <checkout> and --host <id>.');
      if (!(await system.which('chezmoi')))
        throw new Error(
          'chezmoi is required to bind Dotfiles. Run chc dotfiles init first.',
        );
      const { source } = await resolveSource(system, args.source);
      const { catalog } = await loadSnapshot(source);
      const result = await saveBinding(system, {
        source,
        host: args.host,
        migrateFrom: args['migrate-from'],
        interactive: false,
        catalog,
      });
      return { result, human: `Bound ${result.host} to ${source}.` };
    }),
});

const registrations = [
  publicCommand(
    'list',
    registerPositionalCandidates(
      defineCommand({
        meta: {
          name: 'list',
          description: 'Show effective settings and their sources',
        },
        args: listArgs,
        run: ({ args }) => listConfig(args, 'list'),
      }),
      () => [...new Set(configKeys.map((key) => key.split('.')[0]))],
    ),
  ),
  publicCommand(
    'get',
    registerPositionalCandidates(
      defineCommand({
        meta: {
          name: 'get',
          description: 'Show a single effective setting and its source',
        },
        args: keyArgs,
        run: ({ args }) =>
          configResult(
            args,
            'get',
            async () => {
              const entries = await readChcConfig([configKey(args.key)]);
              return {
                result: entries[0],
                human: () => formatConfigTable(entries, { detail: true }),
              };
            },
            true,
          ),
      }),
      () => configKeys,
    ),
  ),
  publicCommand(
    'set',
    registerPositionalCandidates(
      defineCommand({
        meta: { name: 'set', description: 'Update a supported setting' },
        args: {
          ...keyArgs,
          value: {
            type: 'positional',
            required: true,
            description: 'New value',
          },
        },
        run: ({ args }) =>
          configResult(args, 'set', async () => {
            const key = configKey(args.key);
            if (key === ankiUrlKey) {
              if (typeof args.value !== 'string')
                throw new Error(`Use ${configHints[key]}.`);
              await updateAnkiUrl(homedir(), args.value);
            } else if (key === 'agent.autostart') {
              if (args.value !== 'true' && args.value !== 'false')
                throw new Error('Use true or false for agent.autostart.');
              const result =
                await new FileSystemAgentLifecycleService().autostart(
                  args.value === 'true' ? 'enable' : 'disable',
                );
              if (!result.supported)
                throw createCliError(
                  'agent_autostart_unsupported',
                  'Agent autostart is unsupported on this platform.',
                );
            } else {
              throw new Error(`To change ${key}, use ${configHints[key]}.`);
            }
            return { result: { key, updated: true }, human: `Updated ${key}.` };
          }),
      }),
      () => [ankiUrlKey, 'agent.autostart'],
    ),
  ),
  publicCommand(
    'unset',
    registerPositionalCandidates(
      defineCommand({
        meta: { name: 'unset', description: 'Clear a supported saved setting' },
        args: keyArgs,
        run: ({ args }) =>
          configResult(args, 'unset', async () => {
            const key = configKey(args.key);
            if (key !== ankiUrlKey)
              throw new Error(`To manage ${key}, use ${configHints[key]}.`);
            await updateAnkiUrl(homedir());
            return { result: { key, updated: true }, human: `Cleared ${key}.` };
          }),
      }),
      () => [ankiUrlKey],
    ),
  ),
  publicCommand(
    'dotfiles',
    group('dotfiles', 'Manage the local Dotfiles binding', [
      publicCommand('bind', bind),
    ]),
    'help',
  ),
  publicCommand(
    'obsidian',
    group('obsidian', 'Manage vault profiles', [
      publicCommand('setup', obsidianAgentsSetupCommand),
    ]),
    'help',
  ),
  publicCommand(
    'agent',
    group('agent', 'Open local Agent settings', [
      existingRoute(agentCommand, 'settings'),
    ]),
    'help',
  ),
];

export const configCommand = registerCommandGroup(
  defineCommand({
    meta: { name: 'config', description: 'View or update CHC user settings' },
    args: cliContractArgs,
    subCommands: buildRegisteredSubCommands(registrations),
    run({ args, rawArgs }) {
      if (!rawArgs.some((argument) => !argument.startsWith('-')))
        return listConfig(args);
    },
  }),
  registrations,
);

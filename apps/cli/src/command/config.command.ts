import { realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute } from 'node:path';
import { isCancel, password } from '@clack/prompts';
import { type ArgsDef, defineCommand } from 'citty';
import {
  checkObsidianConnection,
  storeObsidianCredential,
  validateObsidianApiKey,
} from '../../../../ai-toolkit/mcp/obsidian/bridge.mjs';
import {
  type ConfigKey,
  configHints,
  configKeys,
  readChcConfig,
  readEffectiveObsidianSettings,
} from '../domain/chc-config';
import {
  ankiUrlKey,
  obsidianCaKey,
  obsidianUrlKey,
  obsidianVaultKey,
  saveDefaultObsidianVault,
  updateAnkiUrl,
  updateObsidianSetting,
} from '../domain/chc-config-store';
import { saveBinding } from '../domain/dotfiles/configuration';
import { FileSystemAgentLifecycleService } from '../infra/agent-lifecycle-service';
import { loadSnapshot, resolveSource } from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import { cliContractArgs, createCliContext } from '../runtime/cli-context';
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

async function existingObsidianPath(
  value: string,
  key: typeof obsidianVaultKey | typeof obsidianCaKey,
) {
  const path = isAbsolute(value)
    ? await realpath(value).catch(() => undefined)
    : undefined;
  const info = path ? await stat(path).catch(() => undefined) : undefined;
  if (
    !path ||
    !(key === obsidianVaultKey ? info?.isDirectory() : info?.isFile())
  )
    throw new Error(
      `${key} requires the absolute path to an existing ${key === obsidianVaultKey ? 'directory' : 'CA certificate file'}.`,
    );
  return path;
}

const obsidianAuthCommand = registerPositionalCandidates(
  defineCommand({
    meta: {
      name: 'auth',
      description: 'Validate and save an Obsidian MCP credential',
    },
    args: {
      ...cliContractArgs,
      connection: {
        type: 'positional',
        required: true,
        description: 'Connection to configure (local)',
      },
      stdin: {
        type: 'boolean',
        description: 'Read the API key from standard input without echoing it',
      },
    },
    run: ({ args }) =>
      configResult(args, 'obsidian auth', async () => {
        if (args.connection !== 'local')
          throw new Error('Choose the local Obsidian MCP connection.');
        const home = homedir();
        const settings = await readEffectiveObsidianSettings(home);
        if (!settings.vault)
          throw new Error(
            `Select the Vault with ${configHints[obsidianVaultKey]}.`,
          );
        const vault = await existingObsidianPath(
          settings.vault,
          obsidianVaultKey,
        );
        let key: string;
        if (args.stdin) {
          key = '';
          for await (const chunk of process.stdin) {
            key += chunk.toString();
            if (key.length > 1026)
              throw new Error('Enter the API key from Obsidian settings.');
          }
        } else {
          const context = createCliContext({
            json: args.json,
            noInteractive: args.noInteractive,
          });
          if (!context.interactive || context.json)
            throw new Error(
              'Run chc config obsidian auth local in a terminal or use --stdin.',
            );
          const input = await password({
            message: 'Obsidian Local REST API key',
          });
          if (isCancel(input))
            return {
              result: { saved: false },
              human: 'Obsidian authentication cancelled.',
            };
          key = input;
        }
        key = validateObsidianApiKey(key.trim());
        await checkObsidianConnection(settings, key);
        await storeObsidianCredential(home, { ...settings, vault }, key);
        if (settings.vaultSource === 'Default')
          await saveDefaultObsidianVault(home, vault);
        return {
          result: { saved: true },
          human: 'Local Obsidian MCP authenticated.',
        };
      }),
  }),
  () => ['local'],
);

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
            } else if (
              key === obsidianVaultKey ||
              key === obsidianUrlKey ||
              key === obsidianCaKey
            ) {
              if (typeof args.value !== 'string')
                throw new Error(`Use ${configHints[key]}.`);
              const value =
                key === obsidianUrlKey
                  ? args.value
                  : await existingObsidianPath(args.value, key);
              await updateObsidianSetting(homedir(), key, value);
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
      () => [
        ankiUrlKey,
        obsidianVaultKey,
        obsidianUrlKey,
        obsidianCaKey,
        'agent.autostart',
      ],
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
            if (key === ankiUrlKey) await updateAnkiUrl(homedir());
            else if (
              key === obsidianVaultKey ||
              key === obsidianUrlKey ||
              key === obsidianCaKey
            )
              await updateObsidianSetting(homedir(), key);
            else throw new Error(`To manage ${key}, use ${configHints[key]}.`);
            return { result: { key, updated: true }, human: `Cleared ${key}.` };
          }),
      }),
      () => [ankiUrlKey, obsidianVaultKey, obsidianUrlKey, obsidianCaKey],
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
      publicCommand('auth', obsidianAuthCommand),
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

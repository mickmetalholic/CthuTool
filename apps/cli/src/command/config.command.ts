import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { confirm, isCancel, password, select, text } from '@clack/prompts';
import { type ArgsDef, defineCommand } from 'citty';
import {
  type ConfigKey,
  configHints,
  configKeys,
  configLabels,
  readChcConfig,
} from '../domain/chc-config';
import {
  ankiUrlKey,
  chcConfigPath,
  obsidianApiKey,
  obsidianUrlKey,
  readConfig,
  updateAnkiUrl,
  updateObsidianSetting,
} from '../domain/chc-config-store';
import { saveBinding } from '../domain/dotfiles/configuration';
import { assertCompatibleHost } from '../domain/dotfiles/model';
import {
  checkObsidianConnection,
  obsidianLocalSettings,
  storeObsidianCredential,
  validateObsidianApiKey,
} from '../domain/obsidian-mcp.mjs';
import {
  loadSnapshot,
  readBinding,
  resolveSource,
} from '../infra/dotfiles/source';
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
import { terminalText } from '../runtime/terminal-text';
import {
  type AnyCommandDef,
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
  registerPositionalCandidates,
} from './command-discovery';
import { completionCommand } from './completion.command';
import { createConfigMenuCommand } from './config-menu.command';
import { formatConfigTable } from './config-output';
import { sourceCommand } from './source.command';

function canPrompt(args: Record<string, unknown>) {
  const context = createCliContext(args);
  return context.interactive && !context.json;
}

async function saveObsidianApiKey(args: Record<string, unknown>) {
  const home = homedir();
  const settings = obsidianLocalSettings(await readConfig(chcConfigPath(home)));
  let key: string;
  if (args.stdin) {
    key = '';
    for await (const chunk of process.stdin) {
      key += chunk.toString();
      if (key.length > 1026)
        throw new Error('Enter the API key from Obsidian settings.');
    }
  } else {
    if (!canPrompt(args))
      throw new Error(
        `Run ${configHints[obsidianApiKey]} in a terminal or use --stdin.`,
      );
    const input = await password({ message: configLabels[obsidianApiKey] });
    if (isCancel(input)) return false;
    key = input;
  }
  key = validateObsidianApiKey(key.trim());
  await checkObsidianConnection(settings, key);
  await storeObsidianCredential(home, settings, key);
  return true;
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
        const saved = await saveObsidianApiKey(args);
        return {
          result: { saved },
          human: saved
            ? 'Local Obsidian MCP authenticated.'
            : 'Obsidian authentication cancelled.',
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
      return {
        result: entries,
        human: () => {
          const table = formatConfigTable(entries);
          if (args.namespace) return table;
          return [
            table,
            '',
            '  Interactive setup   chc config menu',
            '  CLI source          chc config source status',
            '  Shell completion    chc config completion --help',
          ].join('\n');
        },
      };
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

async function configInput(key: ConfigKey, args: Record<string, unknown>) {
  if (typeof args.value === 'string') return args.value;
  if (!canPrompt(args)) throw new Error(`Use ${configHints[key]}.`);
  const [entry] = await readChcConfig([key]);
  const current = typeof entry?.value === 'string' ? entry.value : undefined;
  const answer = await text({
    message: configLabels[key],
    initialValue:
      current && terminalText(current) === current ? current : undefined,
    validate: (value) => (value.trim() ? undefined : 'Enter a value.'),
  });
  return isCancel(answer) ? undefined : answer.trim();
}

async function setDotfilesBinding(
  key: 'dotfiles.source' | 'dotfiles.host',
  args: Record<string, unknown>,
) {
  const system = createDotfilesSystem();
  if (!(await system.which('chezmoi')))
    throw new Error(
      'chezmoi is required to bind Dotfiles. Run chc dotfiles init first.',
    );
  const previous = await readBinding(system);
  const sourceInput =
    key === 'dotfiles.source' ? await configInput(key, args) : undefined;
  if (key === 'dotfiles.source' && sourceInput === undefined) return;
  if (sourceInput !== undefined && !sourceInput.trim())
    throw new Error('Enter a CthuTool checkout path.');
  const { source } = await resolveSource(system, sourceInput);
  const { catalog } = await loadSnapshot(source);
  const compatibleHosts = Object.keys(catalog.hosts).filter((id) => {
    try {
      assertCompatibleHost(catalog, id, system);
      return true;
    } catch {
      return false;
    }
  });
  const explicitHost = key === 'dotfiles.host' ? args.value : args.host;
  let host = typeof explicitHost === 'string' ? explicitHost.trim() : undefined;
  if (explicitHost !== undefined && !host)
    throw new Error('Enter a published host ID.');
  if (
    key === 'dotfiles.source' &&
    !host &&
    previous.host &&
    compatibleHosts.includes(previous.host)
  )
    host = previous.host;
  if (!host) {
    if (!canPrompt(args))
      throw new Error(
        key === 'dotfiles.source'
          ? 'Provide --host <published-id> for this checkout, or run the command in a terminal.'
          : `Use ${configHints[key]}.`,
      );
    if (!compatibleHosts.length)
      throw new Error('No published hosts are compatible with this machine.');
    const chosen = await select({
      message: 'Choose a published host',
      options: compatibleHosts.map((id) => ({
        value: id,
        label: id,
        hint: id === previous.host ? 'Current host' : undefined,
      })),
    });
    if (isCancel(chosen)) return;
    host = chosen;
  }
  assertCompatibleHost(catalog, host, system);
  let migrateFrom =
    typeof args['migrate-from'] === 'string' ? args['migrate-from'] : undefined;
  if (
    key === 'dotfiles.source' &&
    previous.source &&
    resolve(previous.source) !== source &&
    !migrateFrom &&
    canPrompt(args)
  ) {
    const migrate = await confirm({
      message: `Change Dotfiles source from ${terminalText(previous.source)} to ${terminalText(source)}?`,
    });
    if (isCancel(migrate) || !migrate) return;
    migrateFrom = previous.source;
  }
  return saveBinding(system, {
    source,
    host,
    migrateFrom,
    interactive: false,
    catalog,
  });
}

async function setConfigValue(args: Record<string, unknown>) {
  const key = configKey(args.key);
  if (args.stdin && key !== obsidianApiKey)
    throw new Error('--stdin is available for mcp.obsidian.local.apiKey.');
  if (
    (args.host !== undefined || args['migrate-from'] !== undefined) &&
    key !== 'dotfiles.source'
  )
    throw new Error(
      '--host and --migrate-from are available for dotfiles.source.',
    );
  let updated = false;
  let human = 'Configuration update cancelled.';
  if (key === obsidianApiKey) {
    if (args.value !== undefined)
      throw new Error(
        `Use ${configHints[key]} in a terminal or use --stdin for the API key.`,
      );
    updated = await saveObsidianApiKey(args);
    if (updated) human = 'Local Obsidian MCP authenticated.';
  } else if (key === 'dotfiles.source' || key === 'dotfiles.host') {
    const result = await setDotfilesBinding(key, args);
    if (result) {
      updated = true;
      human = `Bound ${result.host} to ${result.source}.`;
    }
  } else {
    const input = await configInput(key, args);
    if (input !== undefined) {
      if (key === ankiUrlKey) await updateAnkiUrl(homedir(), input);
      else await updateObsidianSetting(homedir(), input);
      updated = true;
      human = `Updated ${key}.`;
    }
  }
  return { result: { key, updated }, human };
}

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

const bind = defineCommand({
  meta: {
    name: 'bind',
    description: 'Set the Dotfiles checkout and published host',
  },
  args: bindArgs,
  run: ({ args }) =>
    configResult(args, 'dotfiles bind', async () => {
      if (!args.source.trim() || !args.host.trim())
        throw new Error('Provide both --source <checkout> and --host <id>.');
      const result = await setDotfilesBinding('dotfiles.source', {
        ...args,
        value: args.source,
        noInteractive: true,
      });
      if (!result) throw new Error('Dotfiles binding was cancelled.');
      return { result, human: `Bound ${result.host} to ${result.source}.` };
    }),
});

const registrations = [
  publicCommand(
    'menu',
    createConfigMenuCommand(() => configCommand),
  ),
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
        meta: {
          name: 'set',
          description: 'Update a setting; prompt for omitted values',
        },
        args: {
          ...keyArgs,
          value: {
            type: 'positional',
            required: false,
            description:
              'New value (omit to enter securely or select interactively)',
          },
          stdin: {
            type: 'boolean',
            description: 'Read the MCP API key from standard input',
          },
          host: {
            type: 'string',
            description: 'Published host ID when setting dotfiles.source',
          },
          'migrate-from': bindArgs['migrate-from'],
        },
        run: ({ args }) =>
          configResult(args, 'set', () => setConfigValue(args)),
      }),
      () => configKeys,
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
            else if (key === obsidianUrlKey)
              await updateObsidianSetting(homedir());
            else throw new Error(`To manage ${key}, use ${configHints[key]}.`);
            return { result: { key, updated: true }, human: `Cleared ${key}.` };
          }),
      }),
      () => [ankiUrlKey, obsidianUrlKey],
    ),
  ),
  {
    name: 'dotfiles',
    command: group('dotfiles', 'Manage the local Dotfiles binding', [
      publicCommand('bind', bind),
    ]),
    visibility: 'compat' as const,
    bareBehavior: 'help' as const,
  },
  {
    name: 'obsidian',
    command: group('obsidian', 'Manage local Obsidian MCP authentication', [
      publicCommand('auth', obsidianAuthCommand),
    ]),
    visibility: 'compat' as const,
    bareBehavior: 'help' as const,
  },
  publicCommand('source', sourceCommand, 'help'),
  publicCommand('completion', completionCommand, 'help'),
];

export const configCommand: AnyCommandDef = registerCommandGroup(
  defineCommand({
    meta: {
      name: 'config',
      description:
        'View or update CHC user settings, source, and shell completion',
    },
    args: cliContractArgs,
    subCommands: buildRegisteredSubCommands(registrations),
    run({ args, rawArgs }) {
      if (!rawArgs.some((argument) => !argument.startsWith('-')))
        return listConfig(args);
    },
  }),
  registrations,
);

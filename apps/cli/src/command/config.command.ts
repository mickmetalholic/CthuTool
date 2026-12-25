import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { confirm, isCancel, password, select, text } from '@clack/prompts';
import { type ArgsDef, defineCommand, runCommand } from 'citty';
import {
  removeBearerCredential,
  storeBearerCredential,
  validateBearerKey,
} from '../domain/bearer-mcp.mjs';
import {
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  completionShells,
  configHints,
  configKeys,
  configLabels,
  notionTokenKey,
  readChcConfig,
  settableConfigKeys,
} from '../domain/chc-config';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  chcConfigPath,
  obsidianApiKey,
  obsidianRemoteApiKey,
  obsidianRemoteUrlKey,
  obsidianUrlKey,
  obsidianVaultKey,
  readConfig,
  updateAnkiLocalUrl,
  updateAnkiUrl,
  updateLogseqPath,
  updateLogseqUrl,
  updateObsidianRemoteUrl,
  updateObsidianSetting,
  updateObsidianVault,
} from '../domain/chc-config-store';
import {
  CliSourceError,
  createCliSourceManagerDeps,
  getCliSourceSelectorCandidates,
  switchCliSource,
} from '../domain/cli-source-manager';
import { saveBinding } from '../domain/dotfiles/configuration';
import { assertCompatibleHost } from '../domain/dotfiles/model';
import {
  checkLogseqConnection,
  type LogseqServer,
  logseqServers,
  logseqSettings,
} from '../domain/logseq-mcp';
import {
  checkObsidianConnection,
  obsidianLocalSettings,
  obsidianRemoteSettings,
  storeObsidianCredential,
  validateObsidianApiKey,
} from '../domain/obsidian-mcp.mjs';
import {
  loadSnapshot,
  readBinding,
  resolveSource,
} from '../infra/dotfiles/source';
import { createDotfilesSystem } from '../infra/dotfiles/system';
import {
  readCompletionProfile,
  setCompletionProfile,
} from '../infra/shell-completion-profile';
import { cliContractArgs, createCliContext } from '../runtime/cli-context';
import { createCliError, isCliCommandError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  configPromptInput,
  withConfigPromptInput,
} from '../runtime/config-prompt-input';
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
  type CandidateProviderContext,
  type CliCommandRegistration,
  registerCommandGroup,
  registerPositionalCandidates,
} from './command-discovery';
import { completionCommand } from './completion.command';
import {
  type ConfigSetOptions,
  createConfigMenuCommand,
} from './config-menu.command';
import { formatConfigTable } from './config-output';
import { configEditor } from './config-tui';
import { chooseCliSource, sourceCommand } from './source.command';

function canPrompt(args: Record<string, unknown>) {
  const context = createCliContext(args);
  return context.interactive && !context.json;
}

async function saveMcpApiKey(
  args: Record<string, unknown>,
  options: ConfigSetOptions = {},
  keyName:
    | typeof obsidianApiKey
    | typeof obsidianRemoteApiKey
    | LogseqServer['apiKey'] = obsidianApiKey,
) {
  const home = homedir();
  const config = await readConfig(chcConfigPath(home));
  const logseq = logseqServers.find((server) => server.apiKey === keyName);
  let key: string;
  if (args.stdin) {
    key = '';
    for await (const chunk of process.stdin) {
      key += chunk.toString();
      if (key.length > (logseq ? 4098 : 1026))
        throw new Error(
          logseq
            ? 'Enter a valid MCP bearer token.'
            : 'Enter the API key from Obsidian settings.',
        );
    }
  } else {
    if (!options.prompt && !canPrompt(args))
      throw new Error(
        `Run ${configHints[keyName]} in a terminal or use --stdin.`,
      );
    const [entry] = await readChcConfig([keyName]);
    const status =
      entry.source === 'Saved'
        ? 'Configured'
        : entry.source === 'Unavailable'
          ? 'Unavailable'
          : 'Not set';
    const title = `${configLabels[keyName]} · ${status}`;
    const input = options.prompt
      ? await options.prompt({
          title,
          secret: true,
          secretLimit: logseq ? 4096 : 1024,
        })
      : await password({ message: title, input: configPromptInput() });
    if (input === undefined || isCancel(input)) return false;
    key = input;
  }
  if (logseq) {
    const settings = logseqSettings(logseq, config);
    key = validateBearerKey(key.trim());
    await checkLogseqConnection(logseq, settings.url, key);
    await storeBearerCredential(home, settings, key);
    return true;
  }
  const settings =
    keyName === obsidianRemoteApiKey
      ? obsidianRemoteSettings(config)
      : obsidianLocalSettings(config);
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
        const saved = await saveMcpApiKey(args);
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
          : error instanceof CliSourceError
            ? createCliError(error.code, error.message)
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
        human: () => formatConfigTable(entries),
      };
    },
    true,
  );
}

function configKey(key: unknown): ConfigKey {
  if (key === 'mcp.anki.url') return ankiUrlKey;
  if (typeof key !== 'string' || !Object.hasOwn(configHints, key))
    throw new Error(
      'Unknown configuration key. Use chc config list to see available keys.',
    );
  if (!configKeys.includes(key as ConfigKey))
    throw new Error(
      `${key} is unavailable on this platform. Use ${completionKeys[0]}.`,
    );
  return key as ConfigKey;
}

function writableConfigKey(value: unknown) {
  const key = configKey(value);
  if (key === notionTokenKey)
    throw new Error(`${key} is read-only. ${configHints[key]}.`);
  return key;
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

async function configInput(
  key: ConfigKey,
  args: Record<string, unknown>,
  options: ConfigSetOptions = {},
) {
  if (typeof args.value === 'string') return args.value;
  if (!options.prompt && !canPrompt(args))
    throw new Error(`Use ${configHints[key]}.`);
  const [entry] = await readChcConfig([key], options.selectedSource);
  const current =
    typeof entry?.value === 'string' &&
    terminalText(entry.value) === entry.value
      ? entry.value
      : undefined;
  const defaultGraph =
    entry.source === 'Default' &&
    logseqServers.some((server) => server.localKey === key);
  if (options.prompt) {
    const answer = await options.prompt({
      title: configLabels[key],
      current,
      usePlaceholder: entry.source === 'Default',
    });
    return defaultGraph && answer === current ? undefined : answer;
  }
  const answer = await text({
    message: configLabels[key],
    input: configPromptInput(),
    placeholder: current,
    defaultValue: defaultGraph ? undefined : current,
    validate: (value) =>
      value?.trim() || current ? undefined : 'Enter a value.',
  });
  return isCancel(answer)
    ? undefined
    : answer.trim() || (defaultGraph ? undefined : current);
}

async function setDotfilesBinding(
  key: 'dotfiles.source' | 'dotfiles.host',
  args: Record<string, unknown>,
  options: ConfigSetOptions = {},
) {
  const system = createDotfilesSystem();
  if (!(await system.which('chezmoi')))
    throw new Error(
      'chezmoi is required to bind Dotfiles. Run chc dotfiles init first.',
    );
  const previous = await readBinding(system);
  const sourceInput =
    key === 'dotfiles.source'
      ? await configInput(key, args, options)
      : undefined;
  if (key === 'dotfiles.source' && sourceInput === undefined) return;
  if (sourceInput !== undefined && !sourceInput.trim())
    throw new Error('Enter a CthuTool checkout path.');
  const { source } = await resolveSource(
    system,
    sourceInput ?? (previous.source ? undefined : options.selectedSource),
  );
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
    if (!options.prompt && !canPrompt(args))
      throw new Error(
        key === 'dotfiles.source'
          ? 'Provide --host <published-id> for this checkout, or run the command in a terminal.'
          : `Use ${configHints[key]}.`,
      );
    if (!compatibleHosts.length)
      throw new Error('No published hosts are compatible with this machine.');
    const current = compatibleHosts.includes(previous.host ?? '')
      ? previous.host
      : undefined;
    const choices = compatibleHosts.map((id) => ({
      value: id,
      label: id,
      hint: id === previous.host ? 'Current host' : undefined,
    }));
    const chosen = options.prompt
      ? await options.prompt({
          title: 'Choose a published host',
          current,
          choices,
        })
      : await select({
          message: 'Choose a published host',
          input: configPromptInput(),
          initialValue: current,
          options: choices,
        });
    if (chosen === undefined || isCancel(chosen)) return;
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
    (options.prompt || canPrompt(args))
  ) {
    if (options.prompt) {
      const migrate = await options.prompt({
        title: 'Change Dotfiles source',
        description: `From: ${previous.source}\nTo: ${source}`,
        current: 'cancel',
        choices: [
          { value: 'confirm', label: 'Confirm source change' },
          { value: 'cancel', label: 'Cancel' },
        ],
      });
      if (migrate !== 'confirm') return;
    } else {
      const migrate = await confirm({
        message: `Change Dotfiles source from ${terminalText(previous.source)} to ${terminalText(source)}?`,
        input: configPromptInput(),
      });
      if (isCancel(migrate) || !migrate) return;
    }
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

async function setConfigValue(
  args: Record<string, unknown>,
  options: ConfigSetOptions = {},
) {
  const key = writableConfigKey(args.key);
  const logseq = logseqServers.find(
    (server) =>
      server.localKey === key || server.apiKey === key || server.urlKey === key,
  );
  if (
    args.stdin &&
    key !== obsidianApiKey &&
    key !== obsidianRemoteApiKey &&
    key !== logseq?.apiKey
  )
    throw new Error('--stdin is available for Obsidian and Logseq API keys.');
  if (
    (args.host !== undefined || args['migrate-from'] !== undefined) &&
    key !== 'dotfiles.source'
  )
    throw new Error(
      '--host and --migrate-from are available for dotfiles.source.',
    );
  let updated = false;
  let human = 'Configuration update cancelled.';
  if (key === cliSourceKey) {
    let selector =
      typeof args.value === 'string' ? args.value.trim() : undefined;
    if (!selector) {
      if (!options.prompt && !canPrompt(args))
        throw createCliError(
          'missing_required_argument',
          `Use ${configHints[key]}.`,
        );
      if (options.prompt || options.selectedSource) {
        const [entry] = await readChcConfig(
          [cliSourceKey],
          options.selectedSource,
        );
        const editor = configEditor(entry);
        if (!editor?.choices?.length)
          throw new Error('No usable CLI source is available.');
        if (options.prompt) selector = await options.prompt(editor);
        else {
          const chosen = await select({
            message: 'Choose the source for global chc',
            input: configPromptInput(),
            initialValue: editor.current,
            options: editor.choices,
          });
          if (!isCancel(chosen)) selector = chosen;
        }
      } else selector = await chooseCliSource();
      if (!selector) {
        if (!options.prompt) process.exitCode = 130;
        return { result: { key, updated: false }, human };
      }
    }
    const selectedSource = options.selectedSource;
    const result = await switchCliSource(
      selector,
      selectedSource
        ? createCliSourceManagerDeps({
            runtimeRoot: () => selectedSource,
          })
        : undefined,
    );
    const verb =
      result.status === 'already_active'
        ? 'Already using'
        : result.status === 'bootstrapped'
          ? 'Bootstrapped and switched to'
          : 'Switched to';
    const guidance =
      result.selected.kind === 'worktree'
        ? '\n  Switch away before deleting this worktree; otherwise restore chc with the public remote installer.'
        : '';
    return {
      result: { key, updated: true, ...result },
      human: `${verb} ${result.selected.id}\n  ${result.selected.path}${guidance}`,
    };
  } else if (key === 'completion.powershell' || key === 'completion.zsh') {
    const shell = completionShells[key];
    let value = args.value;
    if (value === undefined) {
      if (!options.prompt && !canPrompt(args))
        throw new Error(`Use ${configHints[key]}.`);
      const state = await readCompletionProfile(shell);
      const choices = [
        {
          value: 'true',
          label: 'Enabled',
          hint: state.enabled ? 'Current' : undefined,
        },
        {
          value: 'false',
          label: 'Disabled',
          hint: state.enabled ? undefined : 'Current',
        },
      ];
      const selected = options.prompt
        ? await options.prompt({
            title: configLabels[key],
            current: String(state.enabled),
            choices,
          })
        : await select({
            message: configLabels[key],
            input: configPromptInput(),
            initialValue: state.enabled ? 'true' : 'false',
            options: choices,
          });
      if (selected === undefined || isCancel(selected))
        return { result: { key, updated: false }, human };
      value = selected;
    }
    if (value !== 'true' && value !== 'false')
      throw new Error(`Use ${configHints[key]}.`);
    const state = await setCompletionProfile(shell, value === 'true');
    return {
      result: {
        key,
        updated: true,
        value: state.enabled,
        location: state.path,
      },
      human: `${configLabels[key]} ${state.enabled ? 'enabled' : 'disabled'}: ${state.path}${state.enabled ? `\n${state.reloadHint}` : ''}`,
    };
  } else if (
    key === obsidianApiKey ||
    key === obsidianRemoteApiKey ||
    key === logseq?.apiKey
  ) {
    if (args.value !== undefined)
      throw new Error(
        `Use ${configHints[key]} in a terminal or use --stdin for the API key.`,
      );
    updated = await saveMcpApiKey(args, options, key);
    if (updated)
      human = logseq
        ? `${logseq.label} MCP authenticated.`
        : 'Obsidian MCP authenticated.';
  } else if (key === 'dotfiles.source' || key === 'dotfiles.host') {
    const result = await setDotfilesBinding(key, args, options);
    if (result) {
      updated = true;
      human = `Bound ${result.host} to ${result.source}.`;
    }
  } else {
    const input = await configInput(key, args, options);
    if (input !== undefined) {
      if (logseq && key === logseq.localKey)
        await updateLogseqPath(homedir(), logseq, input);
      else if (logseq) await updateLogseqUrl(homedir(), logseq, input);
      else if (key === ankiUrlKey) await updateAnkiUrl(homedir(), input);
      else if (key === ankiLocalUrlKey)
        await updateAnkiLocalUrl(homedir(), input);
      else if (key === obsidianRemoteUrlKey)
        await updateObsidianRemoteUrl(homedir(), input);
      else if (key === obsidianVaultKey)
        await updateObsidianVault(homedir(), input);
      else await updateObsidianSetting(homedir(), input);
      updated = true;
      human = `Updated ${key}.`;
    }
  }
  return { result: { key, updated }, human };
}

async function unsetConfigValue(args: Record<string, unknown>) {
  const key = writableConfigKey(args.key);
  const logseq = logseqServers.find(
    (server) =>
      server.localKey === key || server.urlKey === key || server.apiKey === key,
  );
  if (logseq && key === logseq.apiKey) {
    const home = homedir();
    const settings = logseqSettings(
      logseq,
      await readConfig(chcConfigPath(home)),
    );
    await removeBearerCredential(home, settings);
  } else if (logseq && key === logseq.localKey)
    await updateLogseqPath(homedir(), logseq);
  else if (logseq) await updateLogseqUrl(homedir(), logseq);
  else if (key === ankiUrlKey) await updateAnkiUrl(homedir());
  else if (key === ankiLocalUrlKey) await updateAnkiLocalUrl(homedir());
  else if (key === obsidianUrlKey) await updateObsidianSetting(homedir());
  else if (key === obsidianRemoteUrlKey)
    await updateObsidianRemoteUrl(homedir());
  else if (key === obsidianVaultKey) await updateObsidianVault(homedir());
  else throw new Error(`To manage ${key}, use ${configHints[key]}.`);
  return { result: { key, updated: true }, human: `Cleared ${key}.` };
}

function configSetCandidates({
  completedWords,
  path,
}: CandidateProviderContext) {
  const tail = completedWords.slice(path.length);
  const positionals: string[] = [];
  for (let index = 0; index < tail.length; index++) {
    const word = tail[index];
    if (word === '--host' || word === '--migrate-from') index++;
    else if (!word.startsWith('-')) positionals.push(word);
  }
  if (!positionals.length) return settableConfigKeys;
  if (positionals.length !== 1) return [];
  if (positionals[0] === cliSourceKey) return getCliSourceSelectorCandidates();
  if (completionKeys.some((key) => key === positionals[0]))
    return ['true', 'false'];
  return [];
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

const menuCommand = createConfigMenuCommand(setConfigValue, unsetConfigValue);
const registrations = [
  {
    name: 'menu',
    command: menuCommand,
    visibility: 'compat' as const,
    bareBehavior: 'run' as const,
  },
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
          configResult(args, 'set', () => {
            if (
              canPrompt(args) &&
              !args.stdin &&
              (args.value === undefined || args.key === 'dotfiles.source')
            )
              return withConfigPromptInput(() => setConfigValue(args));
            return setConfigValue(args);
          }),
      }),
      configSetCandidates,
    ),
  ),
  publicCommand(
    'unset',
    registerPositionalCandidates(
      defineCommand({
        meta: { name: 'unset', description: 'Clear a supported saved setting' },
        args: keyArgs,
        run: ({ args }) =>
          configResult(args, 'unset', () => unsetConfigValue(args)),
      }),
      () => [
        ankiLocalUrlKey,
        ankiUrlKey,
        obsidianUrlKey,
        obsidianRemoteUrlKey,
        obsidianVaultKey,
        ...logseqServers.flatMap((server) => [
          server.localKey,
          server.urlKey,
          server.apiKey,
        ]),
      ],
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
  {
    name: 'source',
    command: sourceCommand,
    visibility: 'compat' as const,
    bareBehavior: 'help' as const,
  },
  {
    name: 'completion',
    command: completionCommand,
    visibility: 'compat' as const,
    bareBehavior: 'help' as const,
  },
];

export const configCommand: AnyCommandDef = registerCommandGroup(
  defineCommand({
    meta: {
      name: 'config',
      description:
        'Configure CHC interactively or view and update individual settings',
    },
    args: cliContractArgs,
    subCommands: buildRegisteredSubCommands(registrations),
    run({ rawArgs }) {
      if (!rawArgs.some((argument) => !argument.startsWith('-')))
        return runCommand(menuCommand, { rawArgs });
    },
  }),
  registrations,
);

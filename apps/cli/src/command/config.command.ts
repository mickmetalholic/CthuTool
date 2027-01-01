import { homedir } from 'node:os';
import { isCancel, select, text } from '@clack/prompts';
import { defineCommand, runCommand } from 'citty';
import {
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  completionShells,
  configFilters,
  configHints,
  configKeys,
  configLabels,
  filterConfigKeys,
  readChcConfig,
  settableConfigKeys,
} from '../domain/chc-config';
import {
  ankiLocalUrlKey,
  obsidianVaultKey,
  setDevice,
  subtitleUrlKeys,
  updateAnkiLocalUrl,
  updateLogseqPath,
  updateObsidianVault,
  updateSubtitleUrl,
} from '../domain/chc-config-store';
import {
  CliSourceError,
  createCliSourceManagerDeps,
  getCliSourceSelectorCandidates,
  switchCliSource,
} from '../domain/cli-source-manager';
import { bindDevice, liveLibrary, type Picker } from '../domain/dotfiles/live';
import { logseqServers } from '../domain/logseq-mcp';
import { installedSource } from '../infra/dotfiles/source';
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
        ? filterConfigKeys(String(args.namespace))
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
  if (!settableConfigKeys.includes(key))
    throw new Error(`${key} is read-only. ${configHints[key]}.`);
  return key;
}

const listArgs = {
  ...cliContractArgs,
  namespace: {
    type: 'positional',
    required: false,
    description: 'Filter settings by application or namespace',
  },
} as const;
const keyArgs = {
  ...cliContractArgs,
  key: { type: 'positional', required: true, description: 'Configuration key' },
} as const;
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

async function setConfigValue(
  args: Record<string, unknown>,
  options: ConfigSetOptions = {},
) {
  const key = writableConfigKey(args.key);
  const logseq = logseqServers.find((server) => server.localKey === key);
  if (
    args.host !== undefined ||
    args.source !== undefined ||
    args['migrate-from'] !== undefined
  )
    throw new Error(
      'Dotfiles follows chc.source. Use chc config set dotfiles.device to change devices.',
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
  } else if (key === 'dotfiles.device') {
    if (args.value === undefined && !options.prompt && !canPrompt(args))
      throw new Error(
        'Provide a Notion device page ID or run chc config set dotfiles.device in a terminal.',
      );
    const system = createDotfilesSystem();
    const { devices } = await liveLibrary(
      system,
      options.selectedSource ?? installedSource(),
    );
    const prompt: Picker | undefined =
      options.prompt ??
      (canPrompt(args)
        ? async (editor) => {
            const result = await select({
              message: editor.title,
              input: configPromptInput(),
              initialValue: editor.current,
              options: editor.choices,
            });
            return isCancel(result) ? undefined : result;
          }
        : undefined);
    const choice = await bindDevice(
      system,
      devices,
      prompt,
      typeof args.value === 'string' ? args.value : undefined,
    );
    if (choice) {
      updated = true;
      human = `Bound device: ${choice.name}`;
    } else if (!prompt)
      throw new Error('Provide a compatible Notion device page ID.');
  } else {
    const input = await configInput(key, args, options);
    if (input !== undefined) {
      if (logseq && key === logseq.localKey)
        await updateLogseqPath(homedir(), logseq, input);
      else if (key === 'anysub.url')
        await updateSubtitleUrl(homedir(), key, input);
      else if (key === ankiLocalUrlKey)
        await updateAnkiLocalUrl(homedir(), input);
      else if (key === obsidianVaultKey)
        await updateObsidianVault(homedir(), input);
      else throw new Error('Unknown setting');
      updated = true;
      human = `Updated ${key}.`;
    }
  }
  return { result: { key, updated }, human };
}

async function unsetConfigValue(args: Record<string, unknown>) {
  const key = writableConfigKey(args.key);
  if (key === 'dotfiles.device') {
    await setDevice(homedir());
    return { result: { key, updated: true }, human: 'Device binding cleared.' };
  }
  const logseq = logseqServers.find((server) => server.localKey === key);
  if (logseq) await updateLogseqPath(homedir(), logseq);
  else if (key === 'anysub.url') await updateSubtitleUrl(homedir(), key);
  else if (key === ankiLocalUrlKey) await updateAnkiLocalUrl(homedir());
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
    if (!word.startsWith('-')) positionals.push(word);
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
      () => configFilters,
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
            description: 'New value (omit to enter or select interactively)',
          },
        },
        run: ({ args }) =>
          configResult(args, 'set', () => {
            if (canPrompt(args) && args.value === undefined)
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
        'dotfiles.device',
        ...subtitleUrlKeys,
        ankiLocalUrlKey,
        obsidianVaultKey,
        ...logseqServers.map((server) => server.localKey),
      ],
    ),
  ),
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

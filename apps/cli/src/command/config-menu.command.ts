import { isCancel, select } from '@clack/prompts';
import { defineCommand, runCommand } from 'citty';
import {
  type ConfigKey,
  configLabels,
  readChcConfig,
} from '../domain/chc-config';
import {
  ankiUrlKey,
  obsidianApiKey,
  obsidianUrlKey,
} from '../domain/chc-config-store';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import { processOutput, writeCommandError } from '../runtime/output';
import { terminalText } from '../runtime/terminal-text';
import type { AnyCommandDef } from './command-discovery';
import { supportedCompletionShells } from './completion.command';
import { formatConfigTable } from './config-output';

type Choice = { value: string; label: string; hint?: string };
type MenuInteraction = {
  choose: (message: string, options: Choice[]) => Promise<string | undefined>;
  show: (message: string) => void;
};
const interaction: MenuInteraction = {
  async choose(message, options) {
    const answer = await select({ message, options });
    return isCancel(answer) ? undefined : answer;
  },
  show: (message) => process.stdout.write(`${message}\n`),
};

const back = { value: 'back', label: 'Back' };
type ScalarKey = Exclude<
  ConfigKey,
  'dotfiles.source' | 'dotfiles.host' | typeof obsidianApiKey
>;
type Execute = (args: string[]) => Promise<boolean>;

export async function runConfigMenu(
  execute: Execute,
  ui: MenuInteraction = interaction,
  readSettings = readChcConfig,
): Promise<void> {
  async function showSettings(keys: ConfigKey[], detail = false) {
    const entries = await readSettings(keys);
    ui.show(formatConfigTable(entries, { detail }));
  }

  async function editSetting(key: ScalarKey) {
    while (true) {
      await showSettings([key], true);
      const action = await ui.choose(configLabels[key], [
        { value: 'set', label: 'Change value' },
        {
          value: 'unset',
          label: 'Clear saved value',
          hint: 'Use the default if available',
        },
        back,
      ]);
      if (action === 'unset') {
        await execute(['unset', key]);
      } else if (action === 'set') {
        await execute(['set', key]);
      } else {
        return;
      }
    }
  }

  async function obsidian() {
    while (true) {
      await showSettings([obsidianUrlKey, obsidianApiKey]);
      const action = await ui.choose('Obsidian', [
        { value: obsidianUrlKey, label: configLabels[obsidianUrlKey] },
        {
          value: obsidianApiKey,
          label: 'Set API key',
          hint: 'Enter or replace the API key securely',
        },
        back,
      ]);
      if (!action || action === 'back') return;
      if (action === obsidianApiKey) await execute(['set', obsidianApiKey]);
      else await editSetting(action as ScalarKey);
    }
  }

  async function dotfiles() {
    while (true) {
      await showSettings(['dotfiles.source', 'dotfiles.host']);
      const choice = await ui.choose('Dotfiles', [
        { value: 'dotfiles.source', label: 'Change checkout' },
        { value: 'dotfiles.host', label: 'Choose published host' },
        back,
      ]);
      if (!choice || choice === 'back') return;
      await execute(['set', choice]);
    }
  }

  async function settings() {
    while (true) {
      const action = await ui.choose('Configuration settings', [
        { value: 'anki', label: 'Anki' },
        { value: 'obsidian', label: 'Obsidian' },
        { value: 'dotfiles', label: 'Dotfiles' },
        back,
      ]);
      if (action === 'anki') await editSetting(ankiUrlKey);
      else if (action === 'obsidian') await obsidian();
      else if (action === 'dotfiles') await dotfiles();
      else return;
    }
  }

  async function source() {
    while (true) {
      await execute(['source', 'status']);
      const choice = await ui.choose('CLI source', [
        { value: 'use', label: 'Switch source' },
        { value: 'check', label: 'Check for updates' },
        { value: 'update', label: 'Update current source' },
        back,
      ]);
      if (choice === 'check') await execute(['source', 'update', '--check']);
      else if (choice === 'use' || choice === 'update') {
        if (await execute(['source', choice])) {
          // The running CLI may now differ from the globally linked source.
          ui.show(
            'Source operation complete. Open chc config menu again from the active CLI.',
          );
          return true;
        }
      } else return false;
    }
  }

  async function completion() {
    while (true) {
      for (const shell of supportedCompletionShells)
        await execute(['completion', 'status', shell]);
      const shell = await ui.choose('Shell completion', [
        { value: 'powershell', label: 'PowerShell' },
        { value: 'zsh', label: 'zsh' },
        back,
      ]);
      if (!shell || shell === 'back') return;
      const action = await ui.choose(`${shell} completion`, [
        { value: 'enable', label: 'Enable' },
        { value: 'disable', label: 'Disable' },
        back,
      ]);
      if (action === 'enable' || action === 'disable')
        await execute(['completion', action, shell]);
    }
  }

  while (true) {
    const choice = await ui.choose('CHC Configuration', [
      {
        value: 'settings',
        label: 'Configuration settings',
        hint: 'Anki, Obsidian, Dotfiles',
      },
      {
        value: 'source',
        label: 'CLI source',
        hint: 'View, switch, or update CHC',
      },
      {
        value: 'completion',
        label: 'Shell completion',
        hint: 'PowerShell and zsh',
      },
      { value: 'exit', label: 'Exit' },
    ]);
    try {
      if (choice === 'settings') await settings();
      else if (choice === 'completion') await completion();
      else if (choice === 'source') {
        if (await source()) return;
      } else return;
    } catch (error) {
      ui.show(
        terminalText(error instanceof Error ? error.message : String(error)),
      );
    }
  }
}

export function createConfigMenuCommand(resolveConfig: () => AnyCommandDef) {
  return defineCommand({
    meta: {
      name: 'menu',
      description: 'Open the interactive configuration menu',
    },
    args: cliContractArgs,
    run: ({ args }) =>
      runObservedCliCommand(
        args,
        { command: 'config', subcommand: 'menu' },
        async (scope) => {
          if (
            !scope.context.interactive ||
            scope.context.json ||
            scope.context.quiet ||
            !process.stdout.isTTY
          ) {
            const error = createCliError(
              'invalid_option',
              'chc config menu requires an interactive terminal. Use chc config --help for direct commands.',
            );
            scope.fail(error);
            writeCommandError(scope.context, processOutput, error);
            process.exitCode = error.exitCode;
            return;
          }
          await runConfigMenu(async (rawArgs) => {
            process.exitCode = 0;
            try {
              await runCommand(resolveConfig(), { rawArgs });
              return process.exitCode === 0;
            } finally {
              process.exitCode = 0;
            }
          });
        },
      ),
  });
}

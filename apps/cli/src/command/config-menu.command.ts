import { isCancel, select } from '@clack/prompts';
import { defineCommand, runCommand } from 'citty';
import pc from 'picocolors';
import {
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  configLabels,
  notionTokenKey,
  readChcConfig,
} from '../domain/chc-config';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  obsidianApiKey,
  obsidianUrlKey,
} from '../domain/chc-config-store';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  configPromptInput,
  withConfigPromptInput,
} from '../runtime/config-prompt-input';
import { processOutput, writeCommandError } from '../runtime/output';
import { terminalText } from '../runtime/terminal-text';
import type { AnyCommandDef } from './command-discovery';

type Choice = { value: string; label: string; hint?: string };
type MenuInteraction = {
  choose: (
    message: string,
    options: Choice[],
    escapeAction?: 'back' | 'exit',
  ) => Promise<string | undefined>;
  show: (message: string) => void;
};
const interaction: MenuInteraction = {
  async choose(message, options, escapeAction = 'back') {
    const answer = await select({
      message: `${message} (${escapeAction === 'exit' ? 'Esc to exit' : 'Esc to go back'})`,
      input: configPromptInput(),
      options,
    });
    return isCancel(answer) ? undefined : answer;
  },
  show: (message) => process.stdout.write(`${message}\n`),
};

type ScalarKey =
  | typeof ankiLocalUrlKey
  | typeof ankiUrlKey
  | typeof obsidianUrlKey;
type Execute = (args: string[]) => Promise<boolean>;
const requiredSettings = [
  'dotfiles.host',
  notionTokenKey,
  obsidianApiKey,
] as const;

export async function runConfigMenu(
  execute: Execute,
  ui: MenuInteraction = interaction,
  readSettings = readChcConfig,
): Promise<void> {
  async function editSetting(key: ScalarKey) {
    while (true) {
      const action = await ui.choose(configLabels[key], [
        { value: 'set', label: 'Change value' },
        {
          value: 'unset',
          label: 'Clear saved value',
          hint: 'Use the default if available',
        },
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

  async function anki() {
    while (true) {
      const key = await ui.choose('Anki', [
        { value: ankiLocalUrlKey, label: configLabels[ankiLocalUrlKey] },
        { value: ankiUrlKey, label: configLabels[ankiUrlKey] },
      ]);
      if (!key) return;
      await editSetting(key as ScalarKey);
    }
  }

  async function obsidian() {
    while (true) {
      const action = await ui.choose('Obsidian', [
        { value: obsidianUrlKey, label: configLabels[obsidianUrlKey] },
        {
          value: obsidianApiKey,
          label: 'Set API key',
          hint: 'Enter or replace the API key securely',
        },
      ]);
      if (!action) return;
      if (action === obsidianApiKey) await execute(['set', obsidianApiKey]);
      else await editSetting(action as ScalarKey);
    }
  }

  async function dotfiles() {
    while (true) {
      const [token] = await readSettings([notionTokenKey]);
      const tokenStatus =
        token.source === 'Environment'
          ? pc.green('configured')
          : token.source === 'Unavailable'
            ? pc.yellow('unavailable')
            : pc.yellow('not set');
      const choice = await ui.choose(
        `Dotfiles · Notion token ${tokenStatus} (read-only)`,
        [
          { value: 'dotfiles.source', label: 'Change checkout' },
          { value: 'dotfiles.host', label: 'Choose published host' },
        ],
      );
      if (!choice) return;
      await execute(['set', choice]);
    }
  }

  async function source() {
    while (true) {
      const key = await ui.choose('CHC source', [
        { value: cliSourceKey, label: 'Active checkout' },
      ]);
      if (!key) return false;
      if (await execute(['set', cliSourceKey])) {
        // A successful switch may change the globally linked executable.
        ui.show(
          'Source operation complete. Open chc config again from the active CLI.',
        );
        return true;
      }
    }
  }

  async function completion() {
    while (true) {
      const key = await ui.choose('Shell completion', [
        ...completionKeys.map((key) => ({
          value: key,
          label: configLabels[key],
        })),
      ]);
      if (!key) return;
      await execute(['set', key]);
    }
  }

  while (true) {
    const required = await readSettings(requiredSettings);
    const missing = required.filter(({ source }) => source === 'Unset').length;
    const unavailable = required.filter(
      ({ source }) => source === 'Unavailable',
    ).length;
    const notice = [
      missing
        ? `${missing} required ${missing === 1 ? 'setting' : 'settings'} missing`
        : undefined,
      unavailable ? `${unavailable} unavailable` : undefined,
    ]
      .filter(Boolean)
      .join(' · ');
    const settingLabel = (
      category: string,
      ...settings: [ConfigKey, string][]
    ) => {
      const labels = [category];
      for (const [key, name] of settings) {
        const source = required.find((entry) => entry.key === key)?.source;
        if (source === 'Unset') labels.push(pc.yellow(`${name} not set`));
        if (source === 'Unavailable')
          labels.push(pc.yellow(`${name} unavailable`));
      }
      return labels.join(' · ');
    };
    const choice = await ui.choose(
      notice ? `CHC Configuration · ${pc.yellow(notice)}` : 'CHC Configuration',
      [
        {
          value: 'source',
          label: 'CHC source',
          hint: 'Choose the checkout used by CHC',
        },
        {
          value: 'completion',
          label: 'Shell completion',
          hint: 'PowerShell and zsh',
        },
        {
          value: 'dotfiles',
          label: settingLabel(
            'Dotfiles',
            ['dotfiles.host', 'Host'],
            [notionTokenKey, 'Notion token'],
          ),
        },
        { value: 'anki', label: 'Anki' },
        {
          value: 'obsidian',
          label: settingLabel('Obsidian', [obsidianApiKey, 'API key']),
        },
      ],
      'exit',
    );
    try {
      if (choice === 'anki') await anki();
      else if (choice === 'obsidian') await obsidian();
      else if (choice === 'dotfiles') await dotfiles();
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
      runObservedCliCommand(args, { command: 'config' }, async (scope) => {
        if (
          !scope.context.interactive ||
          scope.context.json ||
          scope.context.quiet ||
          !process.stdout.isTTY
        ) {
          const error = createCliError(
            'invalid_option',
            'chc config requires an interactive terminal. Use chc config list to view settings or chc config --help for direct commands.',
          );
          scope.fail(error);
          writeCommandError(scope.context, processOutput, error);
          process.exitCode = error.exitCode;
          return;
        }
        await withConfigPromptInput(() =>
          runConfigMenu(async (rawArgs) => {
            process.exitCode = 0;
            try {
              await runCommand(resolveConfig(), { rawArgs });
              return process.exitCode === 0;
            } finally {
              process.exitCode = 0;
            }
          }),
        );
      }),
  });
}

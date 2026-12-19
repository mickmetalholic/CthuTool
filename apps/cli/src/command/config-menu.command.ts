import { defineCommand } from 'citty';
import { cliSourceKey, configKeys, readChcConfig } from '../domain/chc-config';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import { processOutput, writeCommandError } from '../runtime/output';
import {
  type ConfigEditor,
  configDashboard,
  promptConfigValue,
} from './config-tui';
import { openDashboard } from './dashboard-tui';

export type ConfigSetOptions = {
  selectedSource?: string;
  prompt?: (editor: ConfigEditor) => Promise<string | undefined>;
};
type ConfigApplyResult = {
  result: { updated: boolean; selected?: { path: string } };
  human: string;
};
type ApplyConfig = (
  args: Record<string, unknown>,
  options?: ConfigSetOptions,
) => Promise<ConfigApplyResult>;
type UnsetConfig = (
  args: Record<string, unknown>,
) => Promise<ConfigApplyResult>;

// The dashboard remains in the process the user opened. Keep track of the
// selected global CLI so edits after a source switch use that checkout's state.
export function createConfigSession(
  applyConfig: ApplyConfig,
  unsetConfig: UnsetConfig,
  readConfig = readChcConfig,
) {
  let selectedSource: string | undefined;
  return {
    read: () => readConfig(configKeys, selectedSource),
    async apply(
      action: string,
      key: string,
      prompt: NonNullable<ConfigSetOptions['prompt']>,
    ) {
      const result =
        action === 'unset'
          ? await unsetConfig({ key })
          : await applyConfig({ key }, { selectedSource, prompt });
      if (
        key === cliSourceKey &&
        result.result.updated &&
        result.result.selected
      )
        selectedSource = result.result.selected.path;
      return result;
    },
  };
}

export function createConfigMenuCommand(
  applyConfig: ApplyConfig,
  unsetConfig: UnsetConfig,
) {
  return defineCommand({
    meta: {
      name: 'menu',
      description: 'Open the interactive configuration dashboard',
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
        const session = createConfigSession(applyConfig, unsetConfig);
        const entries = await session.read();
        let dashboard: Awaited<ReturnType<typeof openDashboard>>;
        dashboard = await openDashboard(
          scope.context,
          configDashboard(entries),
          async (action, row) => {
            const current = dashboard;
            if (!current) return;
            const result = await session.apply(action.id, row.id, (editor) =>
              promptConfigValue(current.ui, current.renderer, editor),
            );
            if (!result.result.updated) return;
            current.update({
              ...configDashboard(await session.read()),
              notice: result.human,
            });
          },
        );
        if (!dashboard) {
          const error = createCliError(
            'invalid_option',
            'The configuration dashboard requires a terminal with TUI support. Open it in a supported terminal, or use chc config list and chc config set for direct commands.',
          );
          scope.fail(error);
          writeCommandError(scope.context, processOutput, error);
          process.exitCode = error.exitCode;
          return;
        }
        await dashboard.wait();
      }),
  });
}

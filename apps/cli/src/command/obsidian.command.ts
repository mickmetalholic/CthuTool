import { homedir } from 'node:os';
import { defineCommand } from 'citty';
import {
  inspectObsidianEnhancer,
  installObsidianEnhancer,
} from '../domain/obsidian-enhancer';
import { getCliRuntimeRoot } from '../domain/self-update-manager';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeHumanStatus,
  writeJsonValue,
} from '../runtime/output';
import {
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
} from './command-discovery';

function operation(name: 'install' | 'status') {
  return defineCommand({
    meta: {
      name,
      description:
        name === 'install'
          ? 'Install or update Obsidian Enhancer in the configured Vault'
          : 'Show Obsidian Enhancer installation status',
    },
    args: cliContractArgs,
    run: ({ args }) =>
      runObservedCliCommand(
        args,
        { command: `obsidian ${name}` },
        async (scope) => {
          try {
            const result =
              name === 'install'
                ? await installObsidianEnhancer(homedir(), getCliRuntimeRoot())
                : await inspectObsidianEnhancer(homedir());
            if (scope.context.json)
              writeJsonValue(processOutput, {
                ok: true,
                command: `obsidian ${name}`,
                result,
              });
            else {
              const message =
                'configured' in result
                  ? !result.configured
                    ? 'Configure a Vault with chc config set obsidian.vaultPath <path>.'
                    : `${result.installed ? `Obsidian Enhancer ${result.version ?? ''} installed` : 'Obsidian Enhancer not installed'}\n${result.directory}`
                  : `Installed Obsidian Enhancer ${result.version}\n${result.directory}\nEnable it in Obsidian Settings → Community plugins.`;
              writeHumanStatus(scope.context, processOutput, message);
            }
          } catch (error) {
            const failure = createCliError(
              'invalid_option',
              error instanceof Error
                ? error.message
                : 'Obsidian operation failed.',
            );
            scope.fail(failure);
            writeCommandError(scope.context, processOutput, failure);
            process.exitCode = failure.exitCode;
          }
        },
      ),
  });
}

const registrations: readonly CliCommandRegistration[] = (
  ['install', 'status'] as const
).map((name) => ({
  name,
  command: operation(name),
  visibility: 'public',
  bareBehavior: 'run',
}));

export const obsidianCommand = registerCommandGroup(
  defineCommand({
    meta: {
      name: 'obsidian',
      description: 'Manage Obsidian Enhancer in your Vault',
    },
    subCommands: buildRegisteredSubCommands(registrations),
  }),
  registrations,
);

import { defineCommand } from 'citty';
import { getCompletionCandidates } from '../domain/completion-candidates';
import {
  type CompletionShell,
  isCompletionShell,
  readCompletionProfile,
  setCompletionProfile,
  supportedCompletionShells,
} from '../infra/shell-completion-profile';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  type AnyCommandDef,
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
  registerPositionalCandidates,
} from './command-discovery';

type RootCommandResolver = () => AnyCommandDef;
type CompletionProfileAction = 'enable' | 'disable' | 'status';
const emptyCompletionWord = '__cthutool_empty_completion_word__';

const powershellScript = `Register-ArgumentCompleter -Native -CommandName chc -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  $words = @($commandAst.CommandElements | Select-Object -Skip 1 | ForEach-Object { $_.Extent.Text })
  if ($words.Count -eq 0 -or $words[-1] -ne $wordToComplete) {
    if ($wordToComplete -eq '') {
      $words += '__cthutool_empty_completion_word__'
    } else {
      $words += $wordToComplete
    }
  }
  chc __complete @words | ForEach-Object {
    $completionText = if ($_.StartsWith('-')) { $_ } else { "$_ " }
    [System.Management.Automation.CompletionResult]::new($completionText, $_, 'ParameterValue', $_)
  }
}
`;

const zshScript = `#compdef chc
_chc_completion() {
  local -a candidates
  candidates=("\${(@f)$(chc __complete "\${words[@]:1}")}")
  compadd -- "\${candidates[@]}"
}
compdef _chc_completion chc
`;

const completionShellScripts: Record<CompletionShell, string> = {
  powershell: powershellScript,
  zsh: zshScript,
};

function createCompletionShellCommand(shell: CompletionShell) {
  return defineCommand({
    meta: {
      name: shell,
      description: `Print the ${shell} completion adapter.`,
    },
    async run({ args }) {
      await runObservedCliCommand(
        args,
        { command: 'completion', subcommand: shell },
        async () => {
          process.stdout.write(completionShellScripts[shell]);
          process.exitCode = 0;
        },
      );
    },
  });
}

function createCompletionProfileCommand(action: CompletionProfileAction) {
  const command = defineCommand({
    meta: {
      name: action,
      description: `${action[0]?.toUpperCase()}${action.slice(1)} persistent shell completion.`,
    },
    args: {
      shell: {
        type: 'positional',
        description: 'Shell profile to manage (powershell or zsh)',
        required: true,
      },
    },
    async run({ args }) {
      await runObservedCliCommand(
        args,
        { command: 'completion', subcommand: action },
        async ({ fail }) => {
          const shell = typeof args.shell === 'string' ? args.shell : '';
          if (!isCompletionShell(shell)) {
            const error = createCliError(
              'invalid_option',
              `unsupported managed completion shell: ${shell || '<missing>'}`,
            );
            fail(error, { details: { action, shell } });
            process.stderr.write(`${error.message}\n`);
            process.exitCode = error.exitCode;
            return;
          }
          try {
            const state =
              action === 'status'
                ? await readCompletionProfile(shell)
                : await setCompletionProfile(shell, action === 'enable');
            const label = shell === 'powershell' ? 'PowerShell' : 'zsh';
            const status = state.enabled
              ? 'previouslyEnabled' in state && state.previouslyEnabled
                ? 'already enabled'
                : 'enabled'
              : 'disabled';
            process.stdout.write(
              `${label} completion ${status}: ${state.path}\n`,
            );
            if (state.enabled) process.stdout.write(`${state.reloadHint}\n`);
            process.exitCode = 0;
          } catch (error) {
            const cliError = createCliError(
              'invalid_option',
              error instanceof Error ? error.message : String(error),
            );
            fail(cliError, { details: { action, shell } });
            process.stderr.write(`${cliError.message}\n`);
            process.exitCode = cliError.exitCode;
          }
        },
      );
    },
  });
  return registerPositionalCandidates(command, ({ completedWords, path }) =>
    completedWords.length === path.length ? supportedCompletionShells : [],
  );
}

export function createCompletionCommand() {
  const registrations: readonly CliCommandRegistration[] = [
    ...supportedCompletionShells.map((shell) => ({
      name: shell,
      command: createCompletionShellCommand(shell),
      visibility: 'public' as const,
      bareBehavior: 'run' as const,
    })),
    ...(['enable', 'disable', 'status'] as const).map((action) => ({
      name: action,
      command: createCompletionProfileCommand(action),
      visibility: 'public' as const,
      bareBehavior: 'run' as const,
    })),
  ];
  return registerCommandGroup(
    defineCommand({
      meta: {
        name: 'completion',
        description: 'Print or manage shell completion setup.',
      },
      subCommands: buildRegisteredSubCommands(registrations),
    }),
    registrations,
  );
}

export const completionCommand = createCompletionCommand();

export function createInternalCompleteCommand(
  resolveRootCommand: RootCommandResolver,
) {
  return defineCommand({
    meta: {
      name: '__complete',
      description: 'Internal shell completion protocol.',
    },
    async run({ rawArgs }) {
      try {
        const words = rawArgs.map((word) =>
          word === emptyCompletionWord ? '' : word,
        );
        const candidates = await getCompletionCandidates({
          rootCommand: resolveRootCommand(),
          words,
        });
        if (candidates.length > 0) {
          process.stdout.write(`${candidates.join('\n')}\n`);
        }
        process.exitCode = 0;
      } catch {
        process.exitCode = 0;
      }
    },
  });
}

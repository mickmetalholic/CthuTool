import { defineCommand } from 'citty';
import { runDoctor, summarizeDoctor } from '../domain/doctor';
import { cliContractArgs } from '../runtime/cli-context';
import { createCliError } from '../runtime/cli-error';
import { runObservedCliCommand } from '../runtime/command-diagnostics';
import {
  processOutput,
  writeCommandError,
  writeHumanStatus,
  writeJsonValue,
} from '../runtime/output';
import { withToolkitProgress } from './ai-toolkit-output';
import { formatDoctor } from './doctor-output';

export const doctorCommand = defineCommand({
  meta: {
    name: 'doctor',
    description:
      'Check CHC configuration, connections, updates and installed Toolkit plugins.',
  },
  args: {
    ...cliContractArgs,
    details: {
      type: 'boolean',
      description: 'Show additional diagnostic details',
    },
    offline: {
      type: 'boolean',
      description: 'Skip network connection and remote update checks',
    },
  },
  run: ({ args }) =>
    runObservedCliCommand(args, { command: 'doctor' }, async (scope) => {
      try {
        const checks = await withToolkitProgress(
          process.stdout.isTTY === true &&
            !scope.context.json &&
            !scope.context.quiet,
          'Checking CHC health',
          () => runDoctor({ offline: args.offline }),
        );
        const summary = summarizeDoctor(checks);
        const exitCode = summary.error ? 1 : 0;
        if (scope.context.json)
          writeJsonValue(processOutput, {
            ok: exitCode === 0,
            command: 'doctor',
            result: { summary, checks },
          });
        else if (scope.context.quiet) {
          for (const check of checks.filter(({ status }) => status === 'error'))
            processOutput.stderr.write(`${check.name}: ${check.message}\n`);
        } else {
          writeHumanStatus(
            scope.context,
            processOutput,
            formatDoctor(checks, { details: args.details }),
          );
        }
        process.exitCode = exitCode;
      } catch {
        const error = createCliError(
          'invalid_option',
          'CHC Doctor could not complete the diagnostic checks.',
        );
        scope.fail(error);
        writeCommandError(scope.context, processOutput, error);
        process.exitCode = error.exitCode;
      }
    }),
});

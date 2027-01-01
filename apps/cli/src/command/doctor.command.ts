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
import { withToolkitProgress } from './cthuagent-output';
import { openDashboard } from './dashboard-tui';
import { formatDoctor } from './doctor-output';
import { doctorDashboard } from './doctor-tui';

export const doctorCommand = defineCommand({
  meta: {
    name: 'doctor',
    description:
      'Check CHC configuration, environment variables, connections, updates and installed CthuAgent plugins.',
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
      const dashboard = await openDashboard(
        scope.context,
        doctorDashboard(undefined, args.offline),
        undefined,
        !args.offline,
      );
      try {
        const checks = await withToolkitProgress(
          !dashboard &&
            process.stdout.isTTY === true &&
            !scope.context.json &&
            !scope.context.quiet,
          'Checking CHC health',
          (reportPhase) =>
            runDoctor({
              offline: args.offline,
              onProgress(progress) {
                const remaining = progress.items.filter(
                  ({ status }) => status === 'pending',
                ).length;
                reportPhase(
                  `${progress.items.length - remaining}/${progress.items.length} checked`,
                );
                dashboard?.update(
                  doctorDashboard(undefined, args.offline, progress),
                );
              },
            }),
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
        } else if (dashboard?.update(doctorDashboard(checks, args.offline))) {
          await dashboard.wait();
        } else {
          writeHumanStatus(
            scope.context,
            processOutput,
            formatDoctor(checks, { details: args.details }),
          );
        }
        process.exitCode = exitCode;
      } catch {
        if (dashboard && !dashboard.renderer.isDestroyed)
          await dashboard.close();
        const error = createCliError(
          'invalid_option',
          'CHC Doctor could not complete the diagnostic checks.',
        );
        scope.fail(error);
        writeCommandError(scope.context, processOutput, error);
        process.exitCode = error.exitCode;
      } finally {
        if (dashboard && !dashboard.renderer.isDestroyed)
          await dashboard.close();
      }
    }),
});

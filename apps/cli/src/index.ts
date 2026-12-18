import { type ArgsDef, type CommandDef, renderUsage, runMain } from 'citty';
import pc from 'picocolors';
import {
  type AnyCommandDef,
  filterUsageCommandChoices,
  getCommandHelpAppendixProvider,
  getCommandRegistration,
  getCommandRegistrations,
  normalizeRegisteredArgs,
  stripAnsi,
} from './command/command-discovery';
import { rootCommand } from './command/root.command';
import { getCliVersion } from './domain/self-update-manager';

function formatUsageForStdout(
  value: string,
  hiddenCommands: ReadonlySet<string> = new Set(),
): string {
  return normalizeCommandRows(
    value.replace(/`([^`]+)`/g, '$1').replace(/[ \t]+$/gm, ''),
    hiddenCommands,
  );
}

function normalizeCommandRows(
  value: string,
  hiddenCommands: ReadonlySet<string>,
): string {
  const lines = value.split('\n');
  const normalized: string[] = [];
  let inCommands = false;
  let pendingRows: Array<{
    readonly name: string;
    readonly description: string;
  }> = [];

  const flushRows = () => {
    if (pendingRows.length === 0) {
      return;
    }
    const visibleRows = pendingRows.filter(
      (row) => row.name !== '__complete' && !hiddenCommands.has(row.name),
    );
    if (visibleRows.length === 0) {
      pendingRows = [];
      return;
    }
    const width = Math.max(...visibleRows.map((row) => row.name.length));
    for (const row of visibleRows) {
      normalized.push(
        `  ${pc.bold(pc.cyan(row.name.padEnd(width + 2)))}${row.description}`,
      );
    }
    pendingRows = [];
  };

  for (const line of lines) {
    const visibleLine = filterUsageCommandChoices(line, hiddenCommands);
    const plain = stripAnsi(visibleLine).trim();
    if (plain === 'COMMANDS') {
      flushRows();
      inCommands = true;
      normalized.push(visibleLine);
      continue;
    }

    const commandRow = inCommands
      ? stripAnsi(visibleLine).match(/^\s{2,}([A-Za-z0-9_-]+)\s{2,}(.+)$/)
      : null;
    if (commandRow) {
      pendingRows.push({
        name: commandRow[1],
        description: commandRow[2],
      });
      continue;
    }

    flushRows();
    if (inCommands && plain.length > 0) {
      inCommands = false;
    }
    normalized.push(visibleLine);
  }

  flushRows();
  return normalized.join('\n');
}

async function showNativeUsage<T extends ArgsDef = ArgsDef>(
  command: CommandDef<T>,
  parent?: CommandDef<T>,
): Promise<void> {
  // Citty supplies only the immediate parent of a nested command.
  // Preserve the complete registered invocation in help.
  let current = rootCommand;
  const path = ['chc'];
  for (const word of rawArgs) {
    if (word.startsWith('-')) continue;
    const registration = getCommandRegistration(current, word);
    if (!registration) break;
    if (registration.command === command) {
      parent = { meta: { name: path.join(' ') } };
      break;
    }
    current = registration.command;
    path.push(word);
  }
  const hiddenCommands = new Set(
    getCommandRegistrations(command as AnyCommandDef)
      ?.filter((registration) => registration.visibility !== 'public')
      .map((registration) => registration.name) ?? [],
  );
  const appendix = await getCommandHelpAppendixProvider(
    command as AnyCommandDef,
  )?.({ rawArgs });
  const rendered = formatUsageForStdout(
    await renderUsage(command, parent),
    hiddenCommands,
  );
  process.stdout.write(`${rendered}${appendix ? `\n\n${appendix}` : ''}\n`);
}

async function resolveBareTopLevelHelpCommand(
  rawArgs: readonly string[],
): Promise<{ command: AnyCommandDef; parent: AnyCommandDef } | undefined> {
  if (
    !rawArgs.length ||
    rawArgs.some((word) => word.startsWith('-')) ||
    rawArgs[0] === '__complete'
  )
    return undefined;
  let current: AnyCommandDef = rootCommand;
  for (const [index, word] of rawArgs.entries()) {
    const registration = getCommandRegistration(current, word);
    if (!registration) return undefined;
    if (index === rawArgs.length - 1)
      return registration.bareBehavior === 'help'
        ? {
            command: registration.command,
            parent: {
              meta: { name: ['chc', ...rawArgs.slice(0, -1)].join(' ') },
            },
          }
        : undefined;
    current = registration.command;
  }
  return undefined;
}

const rawArgs = normalizeRegisteredArgs(rootCommand, process.argv.slice(2));
const bareTopLevelHelpCommand = await resolveBareTopLevelHelpCommand(rawArgs);
if (rawArgs.length === 1 && rawArgs[0] === '--version') {
  process.stdout.write(`chc ${getCliVersion()}\n`);
  process.exitCode = 0;
} else if (rawArgs.length === 0) {
  await showNativeUsage(rootCommand);
  process.exitCode = 0;
} else if (bareTopLevelHelpCommand) {
  await showNativeUsage(
    bareTopLevelHelpCommand.command,
    bareTopLevelHelpCommand.parent,
  );
  process.exitCode = 0;
} else {
  await runMain(rootCommand, { rawArgs, showUsage: showNativeUsage }).catch(
    () => {
      process.exitCode = 1;
    },
  );
}

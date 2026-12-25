import { defineCommand } from 'citty';
import { createAiToolkitCommand } from './ai-toolkit.command';
import {
  type AnyCommandDef,
  buildRegisteredSubCommands,
  type CliCommandRegistration,
  registerCommandGroup,
} from './command-discovery';
import {
  completionCommand,
  createInternalCompleteCommand,
} from './completion.command';
import { configCommand } from './config.command';
import { doctorCommand } from './doctor.command';
import { dotfilesCommand } from './dotfiles.command';
import { logseqCommand } from './logseq.command';
import { obsidianCommand } from './obsidian.command';
import { normalizeScriptsArgs, scriptsCommand } from './run-scripts.command';
import {
  statusCommand,
  updateCommand,
  versionCommand,
} from './self-update.command';
import { sourceCommand } from './source.command';

let rootCommand: AnyCommandDef;

const rootCommandRegistrations: readonly CliCommandRegistration[] = [
  {
    name: 'config',
    command: configCommand,
    visibility: 'public',
    bareBehavior: 'run',
  },
  {
    name: 'doctor',
    command: doctorCommand,
    visibility: 'public',
    bareBehavior: 'run',
  },
  {
    name: 'dotfiles',
    command: dotfilesCommand,
    visibility: 'public',
    bareBehavior: 'help',
  },
  {
    name: 'logseq',
    command: logseqCommand,
    visibility: 'public',
    bareBehavior: 'help',
  },
  {
    name: 'obsidian',
    command: obsidianCommand,
    visibility: 'public',
    bareBehavior: 'help',
  },
  {
    name: 'ai-toolkit',
    command: createAiToolkitCommand(),
    visibility: 'public',
    bareBehavior: 'help',
  },
  {
    name: 'version',
    command: versionCommand,
    visibility: 'compat',
    bareBehavior: 'run',
  },
  {
    name: 'status',
    command: statusCommand,
    visibility: 'compat',
    bareBehavior: 'run',
  },
  {
    name: 'update',
    command: updateCommand,
    visibility: 'public',
    bareBehavior: 'run',
  },
  {
    name: 'source',
    command: sourceCommand,
    visibility: 'compat',
    bareBehavior: 'help',
  },
  {
    name: 'completion',
    command: completionCommand,
    visibility: 'compat',
    bareBehavior: 'help',
  },
  {
    name: '__complete',
    command: createInternalCompleteCommand(() => rootCommand),
    visibility: 'internal',
    bareBehavior: 'run',
  },
  {
    name: 'scripts',
    command: scriptsCommand,
    visibility: 'public',
    bareBehavior: 'help',
    normalizeArgs: normalizeScriptsArgs,
  },
];

rootCommand = registerCommandGroup(
  defineCommand({
    meta: {
      name: 'chc',
      description: 'CthuTool monorepo CLI',
    },
    subCommands: buildRegisteredSubCommands(rootCommandRegistrations),
  }),
  rootCommandRegistrations,
);

export { rootCommand, rootCommandRegistrations };

import { describe, expect, test } from 'bun:test';
import {
  getCommandRegistration,
  getCommandRegistrations,
} from '../../src/command/command-discovery';
import { rootCommand } from '../../src/command/root.command';

describe('root command', () => {
  test('does not expose a browser command group', async () => {
    const subCommands = await rootCommand.subCommands;

    expect(Object.keys(subCommands ?? {})).not.toContain('browser');
  });

  test('omits retired agent command groups', async () => {
    const subCommands = await rootCommand.subCommands;

    expect(Object.keys(subCommands ?? {})).toContain('agent');
    expect(Object.keys(subCommands ?? {})).not.toContain('ai-toolkit');
    expect(Object.keys(subCommands ?? {})).not.toContain('codex');
    expect(Object.keys(subCommands ?? {})).not.toContain('opencode');
  });

  test('retains source and completion as compatibility routes', () => {
    const config = getCommandRegistration(rootCommand, 'config');
    for (const name of ['source', 'completion']) {
      const nested = getCommandRegistration(
        config?.command ?? rootCommand,
        name,
      );
      const alias = getCommandRegistration(rootCommand, name);
      expect(nested?.visibility).toBe('compat');
      expect(alias?.visibility).toBe('compat');
      expect(nested?.command).toBe(alias?.command);
    }
  });

  test('exposes update as the lifecycle command and keeps legacy aliases', async () => {
    const rootRegistrations = getCommandRegistrations(rootCommand) ?? [];
    const config = getCommandRegistration(rootCommand, 'config');
    const source = getCommandRegistration(
      config?.command ?? rootCommand,
      'source',
    );
    const sourceRegistrations = getCommandRegistrations(
      source?.command ?? rootCommand,
    );

    expect(getCommandRegistration(rootCommand, 'status')?.visibility).toBe(
      'compat',
    );
    expect(getCommandRegistration(rootCommand, 'update')?.visibility).toBe(
      'public',
    );
    expect(rootRegistrations.map((registration) => registration.name)).toEqual(
      expect.arrayContaining(['status', 'update']),
    );
    expect(
      sourceRegistrations
        ?.filter((registration) => registration.visibility === 'public')
        .map((registration) => registration.name),
    ).toEqual(['status', 'use', 'update']);
  });
});

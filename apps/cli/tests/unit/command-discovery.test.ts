import { describe, expect, test } from 'bun:test';
import {
  filterUsageCommandChoices,
  getCommandRegistration,
  getCommandRegistrations,
} from '../../src/command/command-discovery';
import { rootCommand } from '../../src/command/root.command';
import { completionKeyForPlatform } from '../../src/domain/chc-config';
import { getCompletionCandidates } from '../../src/domain/completion-candidates';

describe('command discovery registry', () => {
  test('filters hidden usage choices from ANSI-styled help', () => {
    const line =
      '\u001b[36mUSAGE chc config|version|status|__complete|scripts\u001b[39m';

    expect(
      filterUsageCommandChoices(line, new Set(['version', '__complete'])),
    ).toBe('USAGE chc config|status|scripts');
  });

  test('filters hidden operations from nested usage choices', () => {
    expect(
      filterUsageCommandChoices(
        'USAGE chc source status|use|internal',
        new Set(['internal']),
      ),
    ).toBe('USAGE chc source status|use');
  });

  test('root completion candidates match public registrations', async () => {
    const registrations = getCommandRegistrations(rootCommand) ?? [];
    const publicNames = registrations
      .filter((registration) => registration.visibility === 'public')
      .map((registration) => registration.name)
      .sort();

    await expect(
      getCompletionCandidates({ rootCommand, words: [''] }),
    ).resolves.toEqual(publicNames);

    const hiddenNames = registrations
      .filter((registration) => registration.visibility !== 'public')
      .map((registration) => registration.name);
    expect(hiddenNames).toEqual(
      expect.arrayContaining([
        '__complete',
        'source',
        'completion',
        'status',
        'version',
      ]),
    );
    expect(publicNames).not.toEqual(expect.arrayContaining(hiddenNames));
  });

  test('public command groups declare help for bare invocation', () => {
    const registrations = getCommandRegistrations(rootCommand) ?? [];
    const bareHelpNames = registrations
      .filter(
        (registration) =>
          registration.visibility === 'public' &&
          registration.bareBehavior === 'help',
      )
      .map((registration) => registration.name)
      .sort();

    expect(bareHelpNames).toEqual([
      'ai-toolkit',
      'dotfiles',
      'logseq',
      'obsidian',
      'scripts',
    ]);
  });

  test('AI Toolkit exposes distribution and status in completion', async () => {
    await expect(
      getCompletionCandidates({ rootCommand, words: ['ai-toolkit', ''] }),
    ).resolves.toEqual(['distribute', 'status']);
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['ai-toolkit', 'distribute', '--d'],
      }),
    ).resolves.toEqual(['--details', '--dry-run', '--dsh-profile']);
  });

  test('configuration exposes only list, get, set, and unset', async () => {
    await expect(
      getCompletionCandidates({ rootCommand, words: ['config', ''] }),
    ).resolves.toEqual(['get', 'list', 'set', 'unset']);
    const config = getCommandRegistration(rootCommand, 'config');
    for (const name of ['source', 'completion', 'menu']) {
      expect(
        getCommandRegistration(config?.command ?? rootCommand, name)
          ?.visibility,
      ).toBe('compat');
      await expect(
        getCompletionCandidates({ rootCommand, words: ['config', name, ''] }),
      ).resolves.toEqual([]);
    }
  });

  test('configuration key and value completion follows the selected setting', async () => {
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['config', 'set', 'chc.'],
      }),
    ).resolves.toEqual(['chc.source']);
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['config', 'set', 'chc.source', ''],
      }),
    ).resolves.toEqual(expect.arrayContaining(['.', 'local', 'remote']));
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['config', 'set', completionKeyForPlatform(), ''],
      }),
    ).resolves.toEqual(['false', 'true']);
    expect(completionKeyForPlatform('win32')).toBe('completion.powershell');
    expect(completionKeyForPlatform('darwin')).toBe('completion.zsh');
    expect(completionKeyForPlatform('linux')).toBe('completion.zsh');
    const other =
      process.platform === 'win32' ? 'completion.zsh' : 'completion.powershell';
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['config', 'set', other, ''],
      }),
    ).resolves.toEqual([]);
    await expect(
      getCompletionCandidates({
        rootCommand,
        words: ['config', 'set', 'mcp.anki.remote.url', ''],
      }),
    ).resolves.toEqual([]);
  });
});

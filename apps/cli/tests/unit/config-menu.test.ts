import { expect, test } from 'bun:test';
import { runConfigMenu } from '../../src/command/config-menu.command';
import type { ConfigEntry, ConfigKey } from '../../src/domain/chc-config';
import { ankiUrlKey, obsidianApiKey } from '../../src/domain/chc-config-store';

function scriptedMenu(choices: string[], inputs: (string | undefined)[] = []) {
  const shown: string[] = [];
  const calls: string[][] = [];
  const values = new Map<ConfigKey, string>([[obsidianApiKey, 'Configured']]);
  return {
    shown,
    calls,
    values,
    ui: {
      async choose(_message: string, options: { value: string }[]) {
        const choice = choices.shift();
        if (choice === undefined) throw new Error('Unexpected menu prompt');
        expect(options.map(({ value }) => value)).toContain(choice);
        return choice;
      },
      show(message: string) {
        shown.push(message);
      },
    },
    async read(keys: readonly ConfigKey[]): Promise<ConfigEntry[]> {
      return keys.map((key) => ({
        key,
        value: values.get(key) ?? null,
        source: values.has(key) ? 'Saved' : 'Unset',
        configure: 'chc config',
      }));
    },
    async execute(args: string[]) {
      calls.push(args);
      if (args[0] === 'set') {
        const value = inputs.shift();
        if (value !== undefined) values.set(args[1] as ConfigKey, value);
      }
      if (args[0] === 'unset') values.delete(args[1] as ConfigKey);
      return true;
    },
  };
}

test('configuration menu refreshes edits and routes credential and shell operations', async () => {
  const url = 'https://anki.example.invalid/mcp';
  const menu = scriptedMenu(
    [
      'settings',
      'anki',
      'set',
      'unset',
      'set',
      'back',
      'obsidian',
      obsidianApiKey,
      'back',
      'dotfiles',
      'dotfiles.source',
      'dotfiles.host',
      'back',
      'back',
      'completion',
      'zsh',
      'enable',
      'back',
      'exit',
    ],
    [url, undefined],
  );
  await runConfigMenu(menu.execute, menu.ui, menu.read);
  expect(menu.calls).toEqual([
    ['set', ankiUrlKey],
    ['unset', ankiUrlKey],
    ['set', ankiUrlKey],
    ['set', obsidianApiKey],
    ['set', 'dotfiles.source'],
    ['set', 'dotfiles.host'],
    ['completion', 'status', 'powershell'],
    ['completion', 'status', 'zsh'],
    ['completion', 'enable', 'zsh'],
    ['completion', 'status', 'powershell'],
    ['completion', 'status', 'zsh'],
  ]);
  expect(menu.shown.some((message) => message.includes(url))).toBe(true);
  expect(menu.values.has(ankiUrlKey)).toBe(false);
  expect(menu.shown.some((message) => message.includes('Configured'))).toBe(
    true,
  );
});

test('menu closes on a successful source switch and allows retry after a failed action', async () => {
  const menu = scriptedMenu(['source', 'check', 'use', 'use']);
  let switches = 0;
  await runConfigMenu(
    async (args) => {
      await menu.execute(args);
      return args[1] !== 'use' || ++switches === 2;
    },
    menu.ui,
    menu.read,
  );
  expect(menu.calls).toEqual([
    ['source', 'status'],
    ['source', 'update', '--check'],
    ['source', 'status'],
    ['source', 'use'],
    ['source', 'status'],
    ['source', 'use'],
  ]);
  expect(menu.shown.at(-1)).toContain('Source operation complete.');
});

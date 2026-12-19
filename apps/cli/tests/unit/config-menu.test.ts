import { expect, test } from 'bun:test';
import { PassThrough } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';
import { isCancel, password, select, text } from '@clack/prompts';
import { runConfigMenu } from '../../src/command/config-menu.command';
import {
  type ConfigEntry,
  type ConfigKey,
  notionTokenKey,
} from '../../src/domain/chc-config';
import { ankiUrlKey, obsidianApiKey } from '../../src/domain/chc-config-store';
import {
  configPromptInput,
  withConfigPromptInput,
} from '../../src/runtime/config-prompt-input';

function scriptedMenu(
  choices: (string | undefined)[],
  inputs: (string | undefined)[] = [],
) {
  const shown: string[] = [];
  const calls: string[][] = [];
  const prompts: { message: string; labels: string[] }[] = [];
  const values = new Map<ConfigKey, string>([[obsidianApiKey, 'Configured']]);
  return {
    shown,
    calls,
    prompts,
    values,
    ui: {
      async choose(
        message: string,
        options: { value: string; label: string }[],
      ) {
        prompts.push({
          message: stripVTControlCharacters(message),
          labels: options.map(({ label }) => stripVTControlCharacters(label)),
        });
        expect(options.map(({ value }) => value)).not.toContain('list');
        expect(options.map(({ value }) => value)).not.toContain('back');
        expect(options.map(({ value }) => value)).not.toContain('exit');
        if (!choices.length) throw new Error('Unexpected menu prompt');
        const choice = choices.shift();
        if (choice !== undefined)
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
        source: values.has(key)
          ? key === notionTokenKey
            ? 'Environment'
            : 'Saved'
          : 'Unset',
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
      'anki',
      ankiUrlKey,
      'set',
      'unset',
      'set',
      undefined,
      undefined,
      'obsidian',
      obsidianApiKey,
      undefined,
      'dotfiles',
      'dotfiles.source',
      'dotfiles.host',
      undefined,
      'completion',
      'completion.zsh',
      undefined,
      undefined,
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
    ['set', 'completion.zsh'],
  ]);
  expect(menu.values.has(ankiUrlKey)).toBe(false);
  expect(menu.shown).toEqual([]);
});

test('root menu marks missing required settings and refreshes the notice after configuration', async () => {
  const menu = scriptedMenu(
    [
      'dotfiles',
      'dotfiles.host',
      undefined,
      'obsidian',
      obsidianApiKey,
      undefined,
      undefined,
    ],
    ['windows-desktop', 'Configured'],
  );
  menu.values.set(ankiUrlKey, 'https://anki.example.invalid/mcp');
  menu.values.set(notionTokenKey, 'Configured');
  menu.values.delete(obsidianApiKey);
  await runConfigMenu(menu.execute, menu.ui, menu.read);
  const roots = menu.prompts.filter(({ message }) =>
    message.startsWith('CHC Configuration'),
  );
  expect(roots.map(({ message }) => message)).toEqual([
    'CHC Configuration · 2 required settings missing',
    'CHC Configuration · 1 required setting missing',
    'CHC Configuration',
  ]);
  expect(roots[0].labels).toContain('Dotfiles · Host not set');
  expect(roots[0].labels).toContain('Obsidian · API key not set');
  expect(roots[0].labels).toContain('Anki');
  expect(roots[1].labels).toContain('Dotfiles');
  expect(roots[2].labels).toContain('Obsidian');
});

test('Dotfiles displays a missing read-only Notion token without an edit choice', async () => {
  const menu = scriptedMenu(['dotfiles', undefined, undefined]);
  menu.values.set(ankiUrlKey, 'https://anki.example.invalid/mcp');
  menu.values.set('dotfiles.host', 'windows-desktop');
  await runConfigMenu(menu.execute, menu.ui, menu.read);
  expect(menu.prompts[0].message).toContain('1 required setting missing');
  expect(menu.prompts[0].labels).toContain('Dotfiles · Notion token not set');
  expect(menu.prompts[1].message).toBe(
    'Dotfiles · Notion token not set (read-only)',
  );
  expect(menu.shown).toEqual([]);
  expect(menu.prompts[1].labels).toEqual([
    'Change checkout',
    'Choose published host',
  ]);
  expect(menu.calls).toEqual([]);
});

test('menu closes on a successful source switch and allows retry after a failed action', async () => {
  const menu = scriptedMenu(['source', 'chc.source', 'chc.source']);
  let switches = 0;
  await runConfigMenu(
    async (args) => {
      await menu.execute(args);
      return args[1] !== 'chc.source' || ++switches === 2;
    },
    menu.ui,
    menu.read,
  );
  expect(menu.calls).toEqual([
    ['set', 'chc.source'],
    ['set', 'chc.source'],
  ]);
  expect(menu.shown.at(-1)).toContain('Source operation complete.');
});

test('categories allow returning without opening a setter', async () => {
  const menu = scriptedMenu([
    'source',
    undefined,
    'anki',
    undefined,
    undefined,
  ]);
  await runConfigMenu(menu.execute, menu.ui, menu.read);
  expect(menu.prompts[1]).toEqual({
    message: 'CHC source',
    labels: ['Active checkout'],
  });
  expect(menu.prompts[3]).toEqual({
    message: 'Anki',
    labels: ['Local Anki URL', 'Remote Anki MCP URL'],
  });
  expect(menu.calls).toEqual([]);
});

test('Esc cancels selection, text, and credential prompts', async () => {
  for (const kind of ['select', 'text', 'password']) {
    const input = new PassThrough();
    const output = new PassThrough();
    output.resume();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1000);
    const options = {
      message: 'Test prompt',
      input,
      output,
      signal: controller.signal,
    };
    try {
      const prompt =
        kind === 'select'
          ? select({ ...options, options: [{ value: 'one', label: 'One' }] })
          : kind === 'text'
            ? text(options)
            : password(options);
      input.write('\x1b');
      expect(isCancel(await prompt)).toBe(true);
      expect(controller.signal.aborted).toBe(false);
    } finally {
      clearTimeout(timeout);
      input.destroy();
      output.destroy();
    }
  }
});

test.skipIf(process.platform !== 'win32')(
  'a Windows configuration session keeps the terminal input active across consecutive prompts',
  async () => {
    const rawModes: boolean[] = [];
    const terminal = Object.assign(new PassThrough(), {
      isTTY: true,
      isRaw: false,
      setRawMode(enabled: boolean) {
        this.isRaw = enabled;
        rawModes.push(enabled);
      },
    });
    const output = new PassThrough();
    output.resume();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1000);
    try {
      await withConfigPromptInput(async () => {
        const input = configPromptInput();
        expect(input).toBeDefined();
        for (let round = 0; round < 3; round++) {
          await withConfigPromptInput(async () => {
            expect(configPromptInput()).toBe(input);
            const selected = select({
              message: 'Choose a setting',
              options: [
                { value: 'first', label: 'First' },
                { value: 'second', label: 'Second' },
              ],
              input,
              output,
              signal: controller.signal,
            });
            terminal.write('\x1b[B\r');
            expect(await selected).toBe('second');
            const canceled = text({
              message: 'Enter a value',
              input,
              output,
              signal: controller.signal,
            });
            terminal.write('\x1b');
            expect(isCancel(await canceled)).toBe(true);
            expect(controller.signal.aborted).toBe(false);
            expect(rawModes).toEqual([true]);
          }, terminal);
        }
      }, terminal);
      expect(rawModes).toEqual([true, false]);
      expect(configPromptInput()).toBeUndefined();
    } finally {
      clearTimeout(timeout);
      terminal.destroy();
      output.destroy();
    }
  },
);

import { expect, test } from 'bun:test';
import { PassThrough } from 'node:stream';
import { isCancel, password, select, text } from '@clack/prompts';
import { createConfigSession } from '../../src/command/config-menu.command';
import { configDashboard } from '../../src/command/config-tui';
import {
  type ConfigEntry,
  completionKeyForPlatform,
} from '../../src/domain/chc-config';
import {
  configPromptInput,
  withConfigPromptInput,
} from '../../src/runtime/config-prompt-input';

test('source changes refresh the same configuration session and subsequent operations use the selected source', async () => {
  const selectRoots: (string | undefined)[] = [];
  const readRoots: (string | undefined)[] = [];
  const session = createConfigSession(
    async (args, options) => {
      selectRoots.push(options?.selectedSource);
      const value = await options?.prompt?.({ title: String(args.key) });
      return {
        result: {
          updated: Boolean(value),
          ...(args.key === 'chc.source' && value
            ? { selected: { path: value } }
            : {}),
        },
        human: 'Updated',
      };
    },
    async () => ({ result: { updated: true }, human: 'Reset' }),
    async (keys, selected) => {
      readRoots.push(selected);
      return keys.map(
        (key): ConfigEntry => ({
          key,
          value: key === 'chc.source' ? (selected ?? 'initial') : null,
          source: 'System',
          configure: '',
        }),
      );
    },
  );
  expect((await session.read())[0].value).toBe('initial');
  await session.apply('set', 'chc.source', async () => 'another checkout');
  expect((await session.read())[0].value).toBe('another checkout');
  await session.apply('set', 'dotfiles.device', async () => 'windows-desktop');
  await session.apply('set', 'chc.source', async () => undefined);
  expect((await session.read())[0].value).toBe('another checkout');
  expect(selectRoots).toEqual([
    undefined,
    'another checkout',
    'another checkout',
  ]);
  expect(readRoots).toEqual([
    undefined,
    'another checkout',
    'another checkout',
  ]);
  expect(
    (
      await session.apply('unset', 'mcp.anki.local.url', async () => {
        throw new Error('Reset does not prompt');
      })
    ).result.updated,
  ).toBe(true);
});

test('configuration dashboard preserves required-setting notices and read-only token status', () => {
  const entries: ConfigEntry[] = [
    {
      key: 'completion.powershell',
      value: true,
      source: 'System',
      configure: '',
    },
    { key: 'completion.zsh', value: false, source: 'System', configure: '' },
    { key: 'dotfiles.device', value: null, source: 'Unset', configure: '' },
    {
      key: 'notion.token',
      value: null,
      source: 'Unset',
      readOnly: true,
      configure: '',
    },
  ];
  const view = configDashboard(entries);
  expect(
    view.sections
      .find((section) => section.id === 'Shell completion')
      ?.rows.map((row) => row.id),
  ).toEqual([completionKeyForPlatform()]);
  expect(
    view.summary?.some((line) => line.text.includes('2 required missing')),
  ).toBe(true);
  expect(
    view.sections.find((section) => section.id === 'Dotfiles')?.marker,
  ).toBe('!');
  const notion = view.sections.find((section) => section.id === 'Notion');
  expect(notion?.marker).toBe('!');
  expect(notion?.rows.map((row) => row.id)).toEqual(['notion.token']);
  expect(notion?.rows[0].actions).toEqual([]);
  expect(
    view.sections
      .find((section) => section.id === 'Dotfiles')
      ?.rows.map((row) => row.id),
  ).toEqual(['dotfiles.device']);
});

test('Anysub retains its settings and token actions stay disabled', () => {
  const view = configDashboard([
    {
      key: 'anysub.token',
      source: 'Environment',
      value: 'Configured',
      readOnly: true,
      configure: '',
    },
    {
      key: 'anysub.url',
      source: 'Default',
      value: 'https://example.org',
      configure: '',
    },
  ]);
  const anysub = view.sections.find((s) => s.id === 'Anysub');
  expect(anysub?.rows.map((row) => row.id)).toEqual([
    'anysub.token',
    'anysub.url',
  ]);
  expect(anysub?.rows[0].actions).toEqual([]);
  expect(view.sections.some((s) => s.id === 'Ollama')).toBe(false);
  expect(view.sections.some((s) => s.id === 'Subtitles')).toBe(false);
});

test('Obsidian offers only the local Vault setting', () => {
  const entry: ConfigEntry = {
    key: 'obsidian.vaultPath',
    source: 'Unset',
    value: null,
    configure: '',
  };
  const group = configDashboard([entry]).sections.find(
    (s) => s.id === 'Obsidian',
  );
  expect(group?.rows.map((row) => row.id)).toEqual(['obsidian.vaultPath']);
  expect(group?.marker).not.toBe('!');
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

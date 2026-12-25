import { homedir } from 'node:os';
import type {
  CliRenderer,
  InputRenderable,
  KeyEvent,
  PasteEvent,
  ScrollBoxRenderable,
  TextOptions,
  TextRenderable,
} from '@opentui/core';
import {
  type ConfigEntry,
  type ConfigKey,
  cliSourceKey,
  completionKeys,
  configLabels,
  hasObsidianCredential,
  notionTokenKey,
  obsidianCredentialKeys,
} from '../domain/chc-config';
import {
  ankiLocalUrlKey,
  ankiUrlKey,
  obsidianApiKey,
  obsidianRemoteApiKey,
  obsidianRemoteUrlKey,
  obsidianUrlKey,
  obsidianVaultKey,
} from '../domain/chc-config-store';
import { logseqServers } from '../domain/logseq-mcp';
import {
  displayWidth,
  terminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';
import { type OpenTui, tuiPalette } from '../runtime/terminal-ui';
import type {
  DashboardRow,
  DashboardTone,
  DashboardView,
} from './dashboard-tui';
import {
  actionableCliSourceCandidates,
  sourceChoiceLabel,
} from './source-presentation';

const categories: { label: string; keys: readonly ConfigKey[] }[] = [
  { label: 'CHC', keys: [cliSourceKey] },
  { label: 'Shell completion', keys: completionKeys },
  {
    label: 'Dotfiles',
    keys: ['dotfiles.source', 'dotfiles.host'],
  },
  { label: 'Notion', keys: [notionTokenKey] },
  { label: 'Anki', keys: [ankiLocalUrlKey, ankiUrlKey] },
  {
    label: 'Logseq',
    keys: logseqServers.flatMap((server) => [
      server.localKey,
      server.urlKey,
      server.apiKey,
    ]),
  },
  {
    label: 'Obsidian',
    keys: [
      obsidianVaultKey,
      obsidianUrlKey,
      obsidianApiKey,
      obsidianRemoteUrlKey,
      obsidianRemoteApiKey,
    ],
  },
];
const required = new Set<ConfigKey>(['dotfiles.host', notionTokenKey]);
const resettable = new Set<ConfigKey>([
  ...logseqServers.flatMap((server) => [
    server.localKey,
    server.urlKey,
    server.apiKey,
  ]),
  ankiLocalUrlKey,
  ankiUrlKey,
  obsidianUrlKey,
  obsidianRemoteUrlKey,
  obsidianVaultKey,
]);
const sourceTones: Record<ConfigEntry['source'], DashboardTone> = {
  Default: 'muted',
  Saved: 'green',
  System: 'cyan',
  Environment: 'cyan',
  Unset: 'dim',
  Unavailable: 'yellow',
};

export type ConfigEditor = {
  title: string;
  description?: string;
  secret?: boolean;
  secretLimit?: number;
  current?: string;
  usePlaceholder?: boolean;
  choices?: { value: string; label: string }[];
};

export function configEditor(entry: ConfigEntry): ConfigEditor | undefined {
  const title = configLabels[entry.key];
  if (resettable.has(entry.key)) {
    return {
      title,
      current: typeof entry.value === 'string' ? entry.value : undefined,
      usePlaceholder: entry.source === 'Default',
    };
  }
  if (
    typeof entry.value === 'boolean' &&
    completionKeys.some((key) => key === entry.key)
  ) {
    return {
      title,
      current: String(entry.value),
      choices: [
        { value: 'true', label: 'Enabled' },
        { value: 'false', label: 'Disabled' },
      ],
    };
  }
  if (entry.key === cliSourceKey && entry.sourceInventory) {
    const home = homedir();
    const choices = actionableCliSourceCandidates(
      entry.sourceInventory.candidates,
      home,
    ).map((candidate) => ({
      value: candidate.id,
      label: sourceChoiceLabel(candidate, home),
    }));
    if (choices.length)
      return { title, current: String(entry.value ?? ''), choices };
  }
  return undefined;
}

// All settings use the same modal editor, including masked credentials and
// the separate steps of a Dotfiles binding.
export function promptConfigValue(
  ui: OpenTui,
  renderer: CliRenderer,
  editor: ConfigEditor,
) {
  const palette = tuiPalette(ui);
  return new Promise<string | undefined>((resolve) => {
    const overlay = new ui.BoxRenderable(renderer, {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      zIndex: 100,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.background,
    });
    const panel = new ui.BoxRenderable(renderer, {
      width: '90%',
      maxWidth: 76,
      flexDirection: 'column',
      border: true,
      borderStyle: 'rounded',
      borderColor: palette.border,
      backgroundColor: palette.background,
      padding: 1,
    });
    overlay.add(panel);
    const text = (value: string, options: Omit<TextOptions, 'content'> = {}) =>
      new ui.TextRenderable(renderer, {
        content: terminalText(value),
        fg: palette.text,
        height: 1,
        flexShrink: 0,
        selectable: false,
        truncate: true,
        ...options,
      });
    const panelWidth = () =>
      Math.max(1, Math.min(76, Math.floor(renderer.width * 0.9)) - 4);
    const wrappedText = (lines: string[], fg: typeof palette.text) =>
      new ui.TextRenderable(renderer, {
        content: lines.join('\n'),
        height: lines.length,
        flexShrink: 0,
        selectable: false,
        truncate: false,
        wrapMode: 'none',
        fg,
      });
    panel.add(
      text(editor.title, {
        attributes: ui.TextAttributes.BOLD,
        fg: palette.accent,
      }),
    );
    let input: InputRenderable | undefined;
    let list: ScrollBoxRenderable | undefined;
    let description: ScrollBoxRenderable | undefined;
    let descriptionHeight = 0;
    let masked: TextRenderable | undefined;
    let secret = '';
    let caret = 0;
    let selected = Math.max(
      0,
      editor.choices?.findIndex((choice) => choice.value === editor.current) ??
        0,
    );
    let complete = false;
    const finish = (value?: string) => {
      if (complete) return;
      complete = true;
      renderer.keyInput.off('keypress', onKey);
      renderer.keyInput.off('paste', onPaste);
      renderer.off('resize', onResize);
      input?.blur();
      secret = '';
      overlay.destroyRecursively();
      renderer.requestRender();
      resolve(value);
    };
    const submit = () => {
      const value = editor.choices
        ? editor.choices[selected]?.value
        : editor.secret
          ? secret.trim()
          : input?.value.trim() || editor.current;
      if (value !== undefined && value !== '') finish(value);
    };
    const renderDescription = () => {
      description?.destroyRecursively();
      description = undefined;
      descriptionHeight = 0;
      if (!editor.description) return;
      const lines = editor.description
        .split(/\r?\n/)
        .flatMap((line) =>
          wrapTerminalText(terminalText(line), Math.max(1, panelWidth() - 1)),
        );
      descriptionHeight = Math.min(
        lines.length,
        Math.max(1, renderer.height - 12),
      );
      description = new ui.ScrollBoxRenderable(renderer, {
        height: descriptionHeight,
        marginTop: 1,
        flexShrink: 0,
        scrollX: false,
        scrollY: true,
        scrollbarOptions: {
          showArrows: false,
          trackOptions: {
            backgroundColor: palette.background,
            foregroundColor: palette.border,
          },
        },
      });
      description.add(wrappedText(lines, palette.muted));
      panel.add(description, 1);
    };
    const renderChoices = () => {
      list?.destroyRecursively();
      const choices = (editor.choices ?? []).map((choice) =>
        wrapTerminalText(
          terminalText(choice.label),
          Math.max(1, panelWidth() - 3),
        ),
      );
      list = new ui.ScrollBoxRenderable(renderer, {
        height: Math.max(
          1,
          Math.min(
            choices.reduce((sum, lines) => sum + lines.length, 0),
            renderer.height - 8 - (description ? descriptionHeight + 1 : 0),
          ),
        ),
        flexShrink: 0,
        scrollX: false,
        scrollY: true,
        marginTop: 1,
        scrollbarOptions: {
          showArrows: false,
          trackOptions: {
            backgroundColor: palette.background,
            foregroundColor: palette.border,
          },
        },
      });
      for (const [index, lines] of choices.entries()) {
        const button = new ui.BoxRenderable(renderer, {
          height: lines.length,
          flexShrink: 0,
          width: '100%',
          flexDirection: 'row',
          onMouseDown(event) {
            if (event.button === 0) {
              selected = index;
              renderChoices();
            }
          },
        });
        button.add(
          text(selected === index ? '▎' : ' ', {
            width: 2,
            fg: selected === index ? palette.accent : palette.text,
          }),
        );
        button.add(
          wrappedText(
            lines,
            selected === index ? palette.accent : palette.text,
          ),
        );
        list.add(button);
        if (selected === index) list.scrollChildIntoView(button);
      }
      panel.add(list, description ? 2 : 1);
      renderer.requestRender();
    };
    const renderCurrent = () => {
      list?.destroyRecursively();
      list = undefined;
      const current =
        !editor.secret && editor.current && terminalText(editor.current);
      if (!current || displayWidth(current) <= panelWidth() - 4) return;
      const lines = wrapTerminalText(
        `Current: ${current}`,
        Math.max(1, panelWidth() - 1),
      );
      list = new ui.ScrollBoxRenderable(renderer, {
        height: Math.min(lines.length, Math.max(1, renderer.height - 13)),
        flexShrink: 0,
        scrollX: false,
        scrollY: true,
        marginTop: 1,
        scrollbarOptions: {
          showArrows: false,
          trackOptions: {
            backgroundColor: palette.background,
            foregroundColor: palette.border,
          },
        },
      });
      list.add(wrappedText(lines, palette.muted));
      panel.add(list, 1);
      renderer.requestRender();
    };
    const updateMask = () => {
      if (!masked) return;
      const width = Math.max(2, panelWidth() - 4);
      const start = Math.max(0, caret - width + 2);
      const left = '•'.repeat(caret - start);
      const right = '•'.repeat(
        Math.min(secret.length - caret, Math.max(0, width - left.length - 2)),
      );
      masked.content = secret
        ? `${start ? '…' : ''}${left}▏${right}`
        : 'Enter API key';
      masked.fg = secret ? palette.text : palette.muted;
      renderer.requestRender();
    };
    const insertSecret = (value: string) => {
      // Keep an overlong input invalid instead of silently truncating a key
      // into a different, potentially valid credential.
      const limit = editor.secretLimit ?? 1024;
      const inserted = value.slice(0, Math.max(0, limit + 1 - secret.length));
      secret = secret.slice(0, caret) + inserted + secret.slice(caret);
      caret += inserted.length;
      updateMask();
    };
    renderDescription();
    if (editor.choices) {
      renderChoices();
    } else {
      const field = new ui.BoxRenderable(renderer, {
        height: 3,
        flexShrink: 0,
        marginTop: 1,
        paddingX: 1,
        border: true,
        borderStyle: 'rounded',
        borderColor: palette.accent,
      });
      if (editor.secret) {
        masked = text('Enter API key', { fg: palette.muted, width: '100%' });
        field.add(masked);
      } else {
        input = new ui.InputRenderable(renderer, {
          width: '100%',
          value: editor.usePlaceholder ? '' : (editor.current ?? ''),
          placeholder: editor.usePlaceholder ? editor.current : undefined,
          placeholderColor: palette.muted,
          backgroundColor: palette.background,
          focusedBackgroundColor: palette.background,
          textColor: palette.text,
          focusedTextColor: palette.text,
        });
        input.on(ui.InputRenderableEvents.ENTER, submit);
        field.add(input);
      }
      panel.add(field);
      renderCurrent();
    }
    const buttons = new ui.BoxRenderable(renderer, {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      columnGap: 2,
      height: 1,
      marginTop: 1,
      flexShrink: 0,
    });
    buttons.add(
      text('[ Esc Cancel ]', {
        fg: palette.muted,
        onMouseDown(event) {
          if (event.button === 0) finish();
        },
      }),
    );
    buttons.add(
      text('[ Save ]', {
        fg: palette.accent,
        attributes: ui.TextAttributes.BOLD,
        onMouseDown(event) {
          if (event.button === 0) submit();
        },
      }),
    );
    panel.add(buttons);
    const onKey = (key: KeyEvent) => {
      if (key.name === 'escape' || (key.ctrl && key.name === 'c')) {
        key.preventDefault();
        finish();
      } else if (
        (description || list) &&
        (key.name === 'pageup' || key.name === 'pagedown')
      ) {
        key.preventDefault();
        (description ?? list)?.scrollBy(
          key.name === 'pageup' ? -1 : 1,
          'viewport',
        );
      } else if (editor.secret) {
        key.preventDefault();
        switch (key.name) {
          case 'enter':
          case 'return':
            submit();
            return;
          case 'backspace':
            if (caret > 0) {
              secret = secret.slice(0, caret - 1) + secret.slice(caret);
              caret--;
            }
            break;
          case 'delete':
            secret = secret.slice(0, caret) + secret.slice(caret + 1);
            break;
          case 'left':
            caret = Math.max(0, caret - 1);
            break;
          case 'right':
            caret = Math.min(secret.length, caret + 1);
            break;
          case 'home':
            caret = 0;
            break;
          case 'end':
            caret = secret.length;
            break;
          default:
            if (key.ctrl && key.name === 'u') {
              secret = '';
              caret = 0;
            } else if (
              !key.ctrl &&
              !key.meta &&
              !key.super &&
              /^[\x20-\x7e]+$/.test(key.sequence)
            ) {
              insertSecret(key.sequence);
              return;
            }
        }
        updateMask();
      } else if (editor.choices?.length) {
        if (key.name === 'up' || key.name === 'down') {
          key.preventDefault();
          selected =
            (selected + (key.name === 'up' ? -1 : 1) + editor.choices.length) %
            editor.choices.length;
          renderChoices();
        } else if (key.name === 'return' || key.name === 'enter') {
          key.preventDefault();
          submit();
        }
      }
    };
    const onPaste = (event: PasteEvent) => {
      if (!editor.secret) return;
      event.preventDefault();
      insertSecret(new TextDecoder().decode(event.bytes).trim());
    };
    const onResize = () => {
      renderDescription();
      if (editor.choices) renderChoices();
      else if (editor.secret) updateMask();
      else renderCurrent();
    };
    renderer.root.add(overlay);
    renderer.keyInput.on('keypress', onKey);
    if (editor.secret) renderer.keyInput.on('paste', onPaste);
    renderer.on('resize', onResize);
    input?.focus();
    renderer.requestRender();
  });
}

function setting(
  entry: ConfigEntry,
  obsidianConfigured: boolean,
): DashboardRow {
  const missing =
    (required.has(entry.key) ||
      (!obsidianConfigured && obsidianCredentialKeys.has(entry.key))) &&
    entry.source === 'Unset';
  const unavailable = entry.source === 'Unavailable';
  const value =
    entry.value === null
      ? 'Not set'
      : typeof entry.value === 'boolean'
        ? entry.value
          ? 'Enabled'
          : 'Disabled'
        : entry.value;
  return {
    id: entry.key,
    label: configLabels[entry.key],
    value,
    valueSource: entry.source,
    valueSourceTone: missing ? 'yellow' : sourceTones[entry.source],
    marker: missing || unavailable ? '!' : '·',
    tone:
      missing || unavailable
        ? 'yellow'
        : entry.source === 'Default'
          ? 'muted'
          : 'text',
    lines: [
      {
        text: `${entry.key}${entry.readOnly ? ' · Read-only' : ''}`,
        tone: 'accent',
      },
      ...(entry.location
        ? [{ text: `Location · ${entry.location}`, tone: 'muted' as const }]
        : []),
      ...(entry.issue ? [{ text: entry.issue, tone: 'yellow' as const }] : []),
      ...(!obsidianConfigured && obsidianCredentialKeys.has(entry.key)
        ? [
            {
              text: 'Configure either local or remote Obsidian MCP.',
              tone: 'yellow' as const,
            },
          ]
        : []),
      ...(entry.sourceInventory
        ? [
            { text: '' },
            { text: 'Available sources', tone: 'accent' as const },
            ...entry.sourceInventory.candidates.map((candidate) => ({
              text: `${candidate.active ? '●' : '○'} ${candidate.id} · ${candidate.path}`,
            })),
          ]
        : []),
      { text: '' },
      { text: entry.configure, tone: 'muted' },
    ],
    actions: entry.readOnly
      ? []
      : [
          { id: 'set', label: 'Edit' },
          ...(resettable.has(entry.key) && entry.source === 'Saved'
            ? [{ id: 'unset', label: 'Reset' }]
            : []),
        ],
  };
}

export function configDashboard(
  entries: readonly ConfigEntry[],
): DashboardView {
  const obsidianConfigured = hasObsidianCredential(entries);
  const missing =
    entries.filter(
      (entry) => required.has(entry.key) && entry.source === 'Unset',
    ).length +
    (!obsidianConfigured &&
    entries.some(
      (entry) =>
        obsidianCredentialKeys.has(entry.key) && entry.source === 'Unset',
    )
      ? 1
      : 0);
  const unavailable = entries.filter(
    (entry) => entry.source === 'Unavailable',
  ).length;
  return {
    title: 'CHC Configuration',
    wrapValues: true,
    summary: [
      { text: `${entries.length} settings`, tone: 'muted' },
      ...(missing
        ? [{ text: `! ${missing} required missing`, tone: 'yellow' as const }]
        : []),
      ...(unavailable
        ? [{ text: `! ${unavailable} unavailable`, tone: 'yellow' as const }]
        : []),
    ],
    sections: categories.map((category) => {
      const rows = entries
        .filter((entry) => category.keys.includes(entry.key))
        .map((entry) => setting(entry, obsidianConfigured));
      return {
        id: category.label,
        label: category.label,
        ...(rows.some(({ marker }) => marker === '!')
          ? { marker: '!', tone: 'yellow' as const }
          : {}),
        rows,
      };
    }),
  };
}

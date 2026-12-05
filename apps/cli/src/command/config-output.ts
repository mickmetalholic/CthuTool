import pc from 'picocolors';
import type { ConfigEntry } from '../domain/chc-config';
import { displayWidth, wrapTerminalText } from '../runtime/terminal-text';

const groupTitles: Readonly<Record<string, string>> = {
  dotfiles: 'Dotfiles',
  obsidian: 'Obsidian',
  agent: 'Agent',
  mcp: 'MCP',
};

const indicators: Record<ConfigEntry['source'], string> = {
  Saved: '●',
  Default: '○',
  System: '◆',
  Unset: '–',
  Unavailable: '!',
};

function terminalText(value: string): string {
  return value.replace(/[\p{Cc}\p{Bidi_Control}]/gu, (character) => {
    const code = character.charCodeAt(0);
    const hex = code.toString(16);
    return code <= 0xff
      ? `\\x${hex.padStart(2, '0')}`
      : `\\u${hex.padStart(4, '0')}`;
  });
}

function valueLines(entry: ConfigEntry): string[] {
  if (entry.value === null) return [entry.issue ?? 'Not set'];
  if (typeof entry.value === 'boolean')
    return [entry.value ? 'Enabled' : 'Disabled'];
  if (typeof entry.value === 'string') return [terminalText(entry.value)];
  return entry.value.flatMap(({ vaultPath, sourcePath }, index) => [
    ...(index === 0 ? [] : ['']),
    `Vault   ${terminalText(vaultPath)}`,
    `Agents  ${terminalText(sourcePath)}`,
  ]);
}

function groupEntries(entries: readonly ConfigEntry[]) {
  const groups = new Map<string, ConfigEntry[]>();
  for (const entry of entries) {
    const namespace = entry.key.split('.')[0];
    const group = groups.get(namespace);
    if (group) group.push(entry);
    else groups.set(namespace, [entry]);
  }
  return [...groups];
}

type FormatOptions = { columns?: number; color?: boolean; detail?: boolean };
type Style = (value: string) => string;
const plain: Style = (value) => value;

export function formatConfigTable(
  entries: readonly ConfigEntry[],
  options: FormatOptions = {},
): string {
  const c = pc.createColors(
    options.color ?? (process.stdout.isTTY === true && pc.isColorSupported),
  );
  const columns = options.columns ?? process.stdout.columns;
  const width = Math.max(16, Math.min(columns || 100, 112));
  const inner = width - 4;
  const keyWidth = Math.max(
    'Setting'.length,
    ...entries.map(({ key }) => key.length),
  );
  const sourceLabel = (source: ConfigEntry['source']) =>
    `${indicators[source]} ${source}`;
  const sourceWidth = Math.max(
    'Source'.length,
    ...entries.map(({ source }) => displayWidth(sourceLabel(source))),
  );
  const valueWidth = inner - keyWidth - sourceWidth - 4;
  const wide = valueWidth >= 24;
  const tones = {
    Saved: c.green,
    Default: c.dim,
    System: c.cyan,
    Unset: c.dim,
    Unavailable: c.yellow,
  };

  const cell = (value: string, size: number, style: Style = plain) =>
    style(value) + ' '.repeat(size - displayWidth(value));
  const frame = (content: string) => `${c.dim('│')} ${content} ${c.dim('│')}`;
  const fullRow = (value: string, style?: Style) =>
    frame(cell(value, inner, style));
  const rail = (left: string, right: string) =>
    c.dim(left + '─'.repeat(width - 2) + right);
  const wideRow = (
    key: string,
    value: string,
    source: string,
    valueStyle: Style,
    sourceStyle: Style,
  ) =>
    frame(
      [
        cell(key, keyWidth, c.bold),
        cell(value, valueWidth, valueStyle),
        cell(source, sourceWidth, sourceStyle),
      ].join('  '),
    );

  const unset = entries.filter(({ source }) => source === 'Unset').length;
  const unavailable = entries.filter(
    ({ source }) => source === 'Unavailable',
  ).length;
  const summary = [
    `${entries.length} ${entries.length === 1 ? 'setting' : 'settings'}`,
    ...(unset ? [`${unset} unset`] : []),
    ...(unavailable ? [`${unavailable} unavailable`] : []),
  ].join('  ·  ');
  const lines = [
    ...wrapTerminalText('CHC configuration', width).map(c.bold),
    ...wrapTerminalText(summary, width).map(c.dim),
    '',
    rail('╭', '╮'),
  ];
  if (wide) {
    lines.push(
      wideRow('Setting', 'Effective value', 'Source', c.bold, c.bold),
      rail('├', '┤'),
    );
  }

  for (const [index, [group, settings]] of groupEntries(entries).entries()) {
    if (index > 0) lines.push(rail('├', '┤'));
    lines.push(
      fullRow(groupTitles[group] ?? group, (text) => c.bold(c.cyan(text))),
    );
    for (const [settingIndex, entry] of settings.entries()) {
      const source = sourceLabel(entry.source);
      const sourceStyle = tones[entry.source];
      const valueStyle = entry.value === null ? sourceStyle : plain;
      if (wide) {
        const values = valueLines(entry).flatMap((value) =>
          wrapTerminalText(value, valueWidth),
        );
        for (const [line, value] of values.entries()) {
          lines.push(
            wideRow(
              line === 0 ? entry.key : '',
              value,
              line === 0 ? source : '',
              valueStyle,
              sourceStyle,
            ),
          );
        }
      } else {
        if (settingIndex > 0) lines.push(fullRow(''));
        lines.push(
          ...wrapTerminalText(entry.key, inner).map((line) =>
            fullRow(line, c.bold),
          ),
        );
        for (const value of valueLines(entry)) {
          for (const line of wrapTerminalText(value, inner - 2))
            lines.push(fullRow(`  ${line}`, valueStyle));
        }
        for (const line of wrapTerminalText(`Source  ${source}`, inner - 2))
          lines.push(fullRow(`  ${line}`, sourceStyle));
      }
    }
  }
  lines.push(rail('╰', '╯'));

  const detail = options.detail ? entries[0] : undefined;
  if (detail?.location) {
    const location = terminalText(detail.location);
    lines.push('', c.bold('Source file'));
    lines.push(
      ...wrapTerminalText(location, width - 2).map((line) => `  ${line}`),
    );
  }
  const hints = new Set(
    entries
      .filter((entry) => entry === detail || entry.value === null)
      .map(({ configure }) => configure),
  );
  if (hints.size) {
    lines.push('', c.bold('Configure'));
    for (const hint of hints) {
      for (const [index, line] of wrapTerminalText(hint, width - 4).entries())
        lines.push(`${index === 0 ? c.cyan('  › ') : '    '}${line}`);
    }
  }
  return lines.join('\n');
}

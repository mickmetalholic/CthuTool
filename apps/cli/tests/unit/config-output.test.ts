import { expect, test } from 'bun:test';
import { stripVTControlCharacters } from 'node:util';
import { formatConfigTable } from '../../src/command/config-output';
import type { ConfigEntry } from '../../src/domain/chc-config';
import { displayWidth } from '../../src/runtime/terminal-text';

const longPath = `C:\\工作资料\\${'归档👩‍💻e\u0301'.repeat(12)}\\CthuTool`;
const bindingHint = 'chc config dotfiles bind --source <checkout> --host <id>';
const entries: ConfigEntry[] = [
  {
    key: 'dotfiles.source',
    value: longPath,
    source: 'Saved',
    configure: bindingHint,
  },
  {
    key: 'dotfiles.host',
    value: null,
    source: 'Unset',
    configure: bindingHint,
  },
  {
    key: 'obsidian.vaults',
    value: [
      { vaultPath: 'C:\\工作笔记', sourcePath: 'C:\\工作笔记\\Agents' },
      { vaultPath: 'C:\\Second vault', sourcePath: 'C:\\Second vault\\Agents' },
    ],
    source: 'Saved',
    configure: 'chc config obsidian setup --vault <path>',
  },
  {
    key: 'agent.connection-enabled',
    value: false,
    source: 'Default',
    configure: 'chc config agent settings',
  },
  {
    key: 'mcp.anki.url',
    value: null,
    source: 'Unavailable',
    issue: 'Could not read this setting',
    location: 'C:\\Users\\Example\\.cthutool\\config.json',
    configure: 'chc config set mcp.anki.url <url>',
  },
];

test('config table groups settings and preserves long Unicode values across rows', () => {
  expect(displayWidth('工作👩‍💻e\u0301')).toBe(7);
  const table = formatConfigTable(entries, { columns: 92, color: false });
  expect(table).toContain('5 settings  ·  1 unset  ·  1 unavailable');
  expect(table).toContain('Effective value');
  expect(table).toContain('C:\\工作笔记\\Agents');
  expect(table).toContain('C:\\Second vault');
  expect(table).toContain('Disabled');
  expect(table).toContain('! Unavailable');
  expect(table).toBe(stripVTControlCharacters(table));

  const rows = table.split('\n');
  const start = rows.findIndex((line) => line.includes('dotfiles.source'));
  const end = rows.findIndex((line) => line.includes('dotfiles.host'));
  const valueStart = '│ '.length + 'agent.connection-enabled'.length + 2;
  const reconstructedPath = rows
    .slice(start, end)
    .map((row) => row.slice(valueStart).replace(/(?:\s+● Saved)?\s+│$/, ''))
    .join('');
  expect(reconstructedPath).toBe(longPath);
  expect(
    rows
      .filter((row) => row.startsWith('│'))
      .every((row) => displayWidth(row) === 92),
  ).toBe(true);
});

test('config table stacks values in narrow terminals and keeps details readable', () => {
  const compact = formatConfigTable(entries, { columns: 42, color: true });
  const plain = stripVTControlCharacters(compact);
  expect(compact).not.toBe(plain);
  expect(plain).toContain('Source  ● Saved');
  expect(plain).toContain('C:\\Second vault');
  expect(plain.split('\n').every((line) => displayWidth(line) <= 42)).toBe(
    true,
  );

  const detail = formatConfigTable([entries[4]], {
    columns: 60,
    color: false,
    detail: true,
  });
  expect(detail).toContain(
    'Source file\n  C:\\Users\\Example\\.cthutool\\config.json',
  );
  expect(detail).toContain('chc config set mcp.anki.url <url>');
});

import { expect, test } from 'bun:test';
import { stripVTControlCharacters } from 'node:util';
import pc from 'picocolors';
import { formatConfigTable } from '../../src/command/config-output';
import type { ConfigEntry } from '../../src/domain/chc-config';
import { displayWidth } from '../../src/runtime/terminal-text';

const longPath = `C:\\工作资料\\${'归档👩‍💻e\u0301'.repeat(12)}\\CthuTool`;
const entries: ConfigEntry[] = [
  {
    key: 'obsidian.vaultPath',
    value: longPath,
    source: 'Saved',
    configure: 'chc config set obsidian.vaultPath <checkout>',
  },
  {
    key: 'dotfiles.device',
    value: null,
    source: 'Unset',
    configure: 'chc config set dotfiles.device <id>',
  },
  {
    key: 'mcp.obsidian.local.url',
    value: 'http://127.0.0.1:27123/mcp/',
    source: 'Saved',
    configure: 'chc config set mcp.obsidian.local.url <url>',
  },
  {
    key: 'mcp.anki.remote.url',
    value: null,
    source: 'Unavailable',
    issue: 'Could not read this setting',
    location: 'C:\\Users\\Example\\.cthutool\\config.json',
    configure: 'chc config set mcp.anki.remote.url <url>',
  },
];

test('config table groups settings and preserves long Unicode values across rows', () => {
  expect(displayWidth('工作👩‍💻e\u0301')).toBe(7);
  const table = formatConfigTable(entries, { columns: 92, color: false });
  expect(table).toContain('4 settings  ·  1 unset  ·  1 unavailable');
  expect(table).toContain('Effective value');
  expect(table).toContain('http://127.0.0.1:27123/mcp/');
  expect(table).toContain('! Unavailable');
  expect(table).toBe(stripVTControlCharacters(table));

  const rows = table.split('\n');
  expect(rows.join('').replaceAll(/\s|│|● Saved/g, '')).toContain(
    longPath.replaceAll(/\s/g, ''),
  );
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
  expect(plain).toContain('http://127.0.0.1:27123/mcp/');
  expect(plain.split('\n').every((line) => displayWidth(line) <= 42)).toBe(
    true,
  );

  const detail = formatConfigTable([entries[3]], {
    columns: 60,
    color: false,
    detail: true,
  });
  expect(detail).toContain(
    'Source file\n  C:\\Users\\Example\\.cthutool\\config.json',
  );
  expect(detail).toContain('chc config set mcp.anki.remote.url <url>');
});

test('default values use gray in the wide and compact configuration tables', () => {
  const entry: ConfigEntry = { ...entries[2], source: 'Default' };
  const gray = pc.createColors(true).gray;
  const value = String(entry.value);
  expect(formatConfigTable([entry], { columns: 100, color: true })).toContain(
    gray(value),
  );
  expect(formatConfigTable([entry], { columns: 42, color: true })).toContain(
    gray(`  ${value}`),
  );
  expect(formatConfigTable([entry], { columns: 100, color: false })).toContain(
    value,
  );
});

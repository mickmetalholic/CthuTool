import { afterEach, beforeEach, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import {
  link,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { locateVault, registryPath } from '../../src/domain/obsidian-vault';

let home: string;
let root: string;
const server = resolve(
  import.meta.dir,
  '../../../../ai-toolkit/mcp/obsidian/server.mjs',
);
beforeEach(async () => {
  home = await realpath(await mkdtemp(join(tmpdir(), 'cthu-ob-')));
  root = join(home, '笔记 Vault');
  await mkdir(join(root, '.obsidian'), { recursive: true });
});
afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});
function request(method: string, params: unknown = {}) {
  const output = execFileSync('node', [server], {
    encoding: 'utf8',
    env: { ...process.env, CTHU_TOOLKIT_OBSIDIAN_VAULT: root },
    input: `${JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })}\n`,
    timeout: 6000,
  });
  return JSON.parse(output).result;
}
function call(name: string, args: Record<string, unknown>, error = false) {
  const v = request('tools/call', { name, arguments: args });
  expect(!!v.isError).toBe(error);
  return error ? v.content[0].text : JSON.parse(v.content[0].text);
}

test('single registered Vault works without open Obsidian, never guesses among multiple Vaults', async () => {
  const file = registryPath(home);
  expect(registryPath(home, 'darwin')).toBe(
    join(home, 'Library', 'Application Support', 'obsidian', 'obsidian.json'),
  );
  expect(registryPath(home, 'win32')).toBe(
    join(home, 'AppData', 'Roaming', 'obsidian', 'obsidian.json'),
  );
  expect((await locateVault(home)).root).toBeUndefined();
  await mkdir(join(file, '..'), { recursive: true });
  const other = join(home, 'Another');
  await writeFile(
    file,
    JSON.stringify({ vaults: { a: { path: root }, b: { path: other } } }),
  );
  expect(await locateVault(home)).toMatchObject({ root, saved: false });
  expect((await locateVault(home, other)).root).toBeUndefined();
  await mkdir(join(other, '.obsidian'), { recursive: true });
  expect((await locateVault(home)).reason).toContain('Multiple');
  expect(await locateVault(home, other)).toMatchObject({
    root: other,
    saved: true,
  });
});

test('standalone Vault MCP creates, edits and finds Unicode notes with version checks', async () => {
  expect(
    request('initialize', { protocolVersion: '2025-06-18' }).protocolVersion,
  ).toBe('2025-06-18');
  expect(
    request('tools/list').tools.map((t: { name: string }) => t.name),
  ).toEqual([
    'vault_list',
    'search_simple',
    'vault_read',
    'vault_write',
    'vault_append',
    'vault_patch',
  ]);
  const path = 'state/coach-english/学习.md';
  const content = '---\r\ntags: [word]\r\n---\r\n学习 English\r\n';
  const create = { path, content, ifNoneMatch: '*' };
  const written = call('vault_write', create);
  call('vault_write', create, true);
  const note = call('vault_read', { path });
  expect(note).toMatchObject({ ...written, content });
  expect(call('vault_list', {}).results).toEqual([
    { path: 'state', type: 'folder' },
  ]);
  expect(
    call('search_simple', { query: 'ENGLISH', path: 'state' }).results[0].path,
  ).toBe(path);
  const patch = call('vault_patch', {
    path,
    oldText: '学习',
    newText: '复习',
    ifMatch: note.version,
  });
  call('vault_append', { path, content: 'stale', ifMatch: note.version }, true);
  call('vault_append', { path, content: 'done', ifMatch: patch.version });
  const updated = call('vault_read', { path });
  expect(updated.content).toBe(`${content.replace('学习', '复习')}done`);
  await writeFile(join(root, path), 'external');
  call(
    'vault_write',
    { path, content: 'stale', ifMatch: updated.version },
    true,
  );
  expect(await readFile(join(root, path), 'utf8')).toBe('external');
}, 20000);

test('rejects traversal, hidden files, links, unguarded updates and changes outside Markdown', async () => {
  const file = join(home, 'outside.md');
  await writeFile(file, 'unchanged');
  await link(file, join(root, 'linked.md'));
  await symlink(home, join(root, 'escape'), 'junction');
  for (const path of [
    '../outside.md',
    '/outside.md',
    '.obsidian/file.md',
    'escape/outside.md',
    'linked.md',
    'a\\b.md',
    'file.js',
    'a.md:stream.md',
  ]) {
    call('vault_write', { path, content: 'bad', ifNoneMatch: '*' }, true);
    call('vault_read', { path }, true);
  }
  call('vault_write', { path: 'note.md', content: 'bad' }, true);
  expect(call('search_simple', { query: 'unchanged' }).results).toEqual([]);
  expect(await readFile(file, 'utf8')).toBe('unchanged');
}, 20000);

test('only one concurrent write can use a version and duplicate patches fail', async () => {
  const path = 'same.md';
  const { version } = call('vault_write', {
    path,
    content: 'one one',
    ifNoneMatch: '*',
  });
  call(
    'vault_patch',
    { path, oldText: 'one', newText: 'two', ifMatch: version },
    true,
  );
  const writes = await Promise.all(
    ['A', 'B'].map(async (content) => {
      const input = `${JSON.stringify({
        id: 1,
        jsonrpc: '2.0',
        method: 'tools/call',
        params: {
          name: 'vault_append',
          arguments: { path, content, ifMatch: version },
        },
      })}\n`;
      const proc = Bun.spawn(['node', server], {
        env: { ...process.env, CTHU_TOOLKIT_OBSIDIAN_VAULT: root },
        stdin: Buffer.from(input),
        stdout: 'pipe',
      });
      const response = await new Response(proc.stdout).text();
      expect(await proc.exited).toBe(0);
      return JSON.parse(response).result;
    }),
  );
  expect(writes.filter((r) => r.isError)).toHaveLength(1);
  expect(call('vault_read', { path }).content).toMatch(/^one one[AB]$/);
}, 15000);

test('local search paginates results and reports unreadable Markdown', async () => {
  await writeFile(join(root, 'a.md'), Buffer.from([0xff]));
  await writeFile(join(root, 'b.md'), 'book 1');
  await writeFile(join(root, 'c.md'), 'book 2');
  const first = call('search_simple', { query: 'book', limit: 1 });
  expect(first).toMatchObject({
    skipped: 1,
    nextOffset: 1,
    results: [{ path: 'b.md' }],
  });
  expect(
    call('search_simple', {
      query: 'book',
      offset: first.nextOffset,
      limit: 1,
    }),
  ).toMatchObject({ nextOffset: null, results: [{ path: 'c.md' }] });
  call('vault_read', { path: 'a.md' }, true);
  call('vault_list', { limit: 0 }, true);
});

import { afterEach, beforeEach, expect, test } from 'bun:test';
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
import { join } from 'node:path';
import { callLocal, graphTools } from '../../../../ai-toolkit/logseq/local.mjs';
import { configDashboard, configEditor } from '../../src/command/config-tui';
import {
  chcConfigPath,
  readConfig,
  updateLogseqPath,
  updateLogseqUrl,
} from '../../src/domain/chc-config-store';
import {
  localGraph,
  localSetting,
  logseqLocation,
  logseqServers,
} from '../../src/domain/logseq-mcp';

let home: string;
let root: string;
const [reading, tech] = logseqServers;
async function graph(folder: string) {
  for (const sub of ['pages', 'journals'])
    await mkdir(join(folder, sub), { recursive: true });
  return realpath(folder);
}
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'chc-logseq-'));
  root = await graph(join(home, 'OneDrive', '应用', 'logseq', 'reading'));
});
afterEach(async () => {
  await rm(home, { recursive: true, force: true });
});
const path = 'pages/测试___Book.md';
const call = async <N extends string>(
  name: N,
  args: Record<string, unknown> = {},
) =>
  (await callLocal(
    { graph: 'reading', root, home },
    name,
    args,
  )) as N extends 'list_notes' ? unknown[] : Record<string, unknown>;

test('OneDrive defaults are muted placeholders until explicitly overridden', async () => {
  const mac = join(
    home,
    'Library',
    'CloudStorage',
    'OneDrive-Personal',
    '应用',
    'logseq',
    'tech-learning',
  );
  const win = join(home, 'Mapped OneDrive', '应用', 'logseq', 'tech-learning');
  expect(
    await logseqLocation(tech, undefined, home, 'win32', {
      OneDrive: join(home, 'Mapped OneDrive'),
    }),
  ).toEqual({ setting: win, root: undefined });
  expect(await logseqLocation(tech, undefined, home, 'darwin')).toEqual({
    setting: mac,
    root: undefined,
  });
  expect(
    localSetting(tech, {
      mcp: { logseq: { techLearning: { localPath: 'auto' } } },
    }),
  ).toBeUndefined();
  const entry = {
    key: tech.localKey,
    source: 'Default' as const,
    value: mac,
    configure: 'set',
  };
  const rows = configDashboard([entry]).sections.flatMap(
    (section) => section.rows,
  );
  expect(rows[0]).toMatchObject({
    value: mac,
    tone: 'muted',
    valueSourceTone: 'muted',
  });
  expect(configEditor(entry)).toMatchObject({
    current: mac,
    usePlaceholder: true,
  });
  expect(configEditor({ ...entry, source: 'Saved' })).toMatchObject({
    current: mac,
    usePlaceholder: false,
  });
});

test('Windows and macOS select the correct OneDrive graph and reject ambiguous defaults', async () => {
  const mac = await graph(
    join(
      home,
      'Library',
      'CloudStorage',
      'OneDrive-Personal',
      'Apps',
      'logseq',
      'tech-learning',
    ),
  );
  const drive = join(home, 'D drive');
  const win = await graph(join(drive, '应用', 'logseq', 'tech-learning'));
  expect(await localGraph(reading, undefined, home, 'win32')).toBe(root);
  expect(await localGraph(tech, undefined, home, 'win32')).toBeUndefined();
  expect(
    await localGraph(tech, undefined, home, 'win32', {
      OneDriveConsumer: drive,
    }),
  ).toBe(win);
  expect(await localGraph(tech, undefined, home, 'darwin')).toBe(mac);
  expect(await localGraph(reading, undefined, home, 'darwin')).toBe(root);
  expect(await localGraph(reading, undefined, home, 'linux')).toBeUndefined();
  await graph(join(home, 'OneDrive', 'Apps', 'logseq', 'reading'));
  await expect(localGraph(reading, undefined, home, 'win32')).rejects.toThrow(
    'Multiple',
  );
});
test('forced HTTPS ignores an available OneDrive graph until the override is reset', async () => {
  const config = () => readConfig(chcConfigPath(home));
  await updateLogseqPath(home, reading, 'remote');
  for (const platform of ['win32', 'darwin'] as const)
    expect(
      await localGraph(reading, await config(), home, platform),
    ).toBeUndefined();
  await updateLogseqPath(home, reading);
  for (const platform of ['win32', 'darwin'] as const)
    expect(await localGraph(reading, await config(), home, platform)).toBe(
      root,
    );
});

test('explicit setting survives URL edits and never falls back to another graph or HTTPS', async () => {
  const config = () => readConfig(chcConfigPath(home));
  await updateLogseqPath(home, tech, 'remote');
  await updateLogseqPath(home, reading, root);
  await updateLogseqUrl(home, reading, 'https://example.org');
  expect(
    await localGraph(tech, await config(), home, 'darwin'),
  ).toBeUndefined();
  expect(await localGraph(reading, await config(), home, 'linux')).toBe(root);
  await rm(join(root, 'journals'), { recursive: true, maxRetries: 3 });
  await expect(
    localGraph(reading, await config(), home, 'win32'),
  ).rejects.toThrow();
  await expect(call('list_notes')).rejects.toThrow();
  await updateLogseqPath(home, reading);
  expect(await config()).toMatchObject({
    mcp: {
      logseq: {
        reading: { url: 'https://example.org/mcp' },
        techLearning: { localPath: 'remote' },
      },
    },
  });
});
test('learning inventory is tech-only, reads every page header and resolves Outline progress without editing notes', async () => {
  const tool = 'list_learning_topics';
  expect(graphTools('reading').map((item) => item.name)).not.toContain(tool);
  expect(graphTools(tech.graph).map((item) => item.name)).toContain(tool);
  await expect(call(tool)).rejects.toThrow('Unknown local tool');
  const query = () => callLocal({ graph: tech.graph, root, home }, tool);
  const note = (file: string, body: string) =>
    writeFile(join(root, 'pages', `${file}.md`), body);
  const page = [
    '\uFEFFalias:: [[JS]]',
    'status:: #NOW',
    '',
    '- Outline',
    '\t- Loading',
    '\t\t- DONE Imports',
    '\t\t\t- TODO Unrelated task',
    '\t\t\t- ```js',
    '\t\t- TODO Not a real block',
    '\t\t\t  ```',
    '\t\t- TODO Lazy loading',
    '- Sources',
    '\t- Reference',
    '\t\t- TODO Other work',
  ].join('\r\n');
  await mkdir(join(root, 'logseq'));
  await writeFile(
    join(root, 'logseq', 'config.edn'),
    '{:file/name-format :triple-lowbar\n :preferred-workflow :todo\n :private "hidden"}',
  );
  await note('Code___Modules', page);
  await note('Plain', '- Block\n  status:: #NOW');
  await note('Conflict', 'status:: #NOW\nstatus:: #DONE');
  await note('Repeated', 'status:: #NOW\nstatus:: #NOW');
  await note('Finished', 'status:: #DONE\n- Outline\n  - Basics\n    - Topic');
  await note('Legacy', 'status:: #LATER\n- Outline\n  - Basics\n    - Topic');
  await note('Unavailable', 'bad\0file');
  await writeFile(join(root, 'journals', '2026_01_01.md'), 'status:: #DONE');
  for (let i = 0; i < 51; i++) await note(`Page${i}`, 'status:: #LATER');
  const result = await query();
  expect(result).toMatchObject({
    format: { nameFormat: 'triple-lowbar', workflow: 'todo' },
    scanned: 57,
    counts: { '#NOW': 1, '#LATER': 52, '#DONE': 1 },
    unreadable: ['pages/Unavailable.md'],
  });
  expect(JSON.stringify(result)).not.toContain('hidden');
  const { topics, conflicts } = result as {
    topics: Record<string, unknown>[];
    conflicts: unknown[];
  };
  expect(conflicts).toHaveLength(2);
  expect(topics).toHaveLength(54);
  expect(topics[0]).toMatchObject({
    title: 'Code/Modules',
    aliases: '[[JS]]',
    total: 2,
    done: 1,
    todo: 1,
    next: { chapter: 'Loading', block: 'Lazy loading' },
  });
  expect(topics.find((topic) => topic.title === 'Legacy')?.next).toEqual({
    chapter: 'Basics',
    block: 'Topic',
  });
  expect(topics.at(-1)?.next).toBeUndefined();
  expect(topics.at(-1)?.todo).toBeUndefined();
  expect(await readFile(join(root, 'pages', 'Code___Modules.md'), 'utf8')).toBe(
    page,
  );
  await note('Code___Modules', 'status:: #DONE');
  expect(await query()).toMatchObject({ counts: { '#NOW': 0, '#DONE': 2 } });
});

test('learning inventory distinguishes a paused first task from an unstarted topic', async () => {
  const outline = 'status:: #LATER\n- Outline\n  - Basics\n    - ';
  await writeFile(join(root, 'pages', 'Fresh.md'), `${outline}Topic`);
  await writeFile(join(root, 'pages', 'Paused.md'), `${outline}TODO Topic`);
  const inventory = await callLocal(
    { graph: tech.graph, root, home },
    'list_learning_topics',
  );
  expect(inventory).toMatchObject({
    topics: [
      { title: 'Fresh', total: 1, todo: 0, done: 0 },
      { title: 'Paused', total: 1, todo: 1, done: 0 },
    ],
  });
});

test('restoring a deleted blank file preserves the exact backup without allowing blank writes', async () => {
  for (const markdown of ['', ' \t\r\n']) {
    await writeFile(join(root, path), markdown);
    const current = await call('read_note', { path });
    const edit = { path, version: current.version, dry_run: false };
    await expect(call('write_note', { ...edit, markdown })).rejects.toThrow();
    const deletion = await call('delete_note', edit);
    const missing = await call('read_note', { path });
    const restore = {
      path,
      version: missing.version,
      backup_id: deletion.backup_id,
    };
    expect(await call('restore_note', restore)).toMatchObject({ markdown });
    expect((await call('read_note', { path })).exists).toBe(false);
    await call('restore_note', { ...restore, dry_run: false });
    expect(await readFile(join(root, path), 'utf8')).toBe(markdown);
  }
});

test('version checks, preview, backup, delete and restore use exact Markdown', async () => {
  const original = '\uFEFF- 初始\r\n';
  const file = join(root, path);
  const absent = await call('read_note', { path });
  const create = { path, markdown: original, version: absent.version };
  expect(await call('write_note', create)).toMatchObject({ status: 'preview' });
  expect(await call('list_notes')).toEqual([]);
  const saved = await call('write_note', { ...create, dry_run: false });
  expect(saved).toMatchObject({ status: 'saved_locally', cloud: 'unverified' });
  expect(await readFile(file, 'utf8')).toBe(original);
  expect(await call('write_note', { ...create, dry_run: false })).toEqual({
    error: 'conflict',
  });
  await writeFile(file, '- other editor');
  expect(
    await call('delete_note', { path, version: saved.version, dry_run: false }),
  ).toEqual({ error: 'conflict' });
  const current = await call('read_note', { path });
  const edited = await call('write_note', {
    ...create,
    version: current.version,
    dry_run: false,
  });
  expect(edited.backup_id).toBeTruthy();
  const del = { path, version: edited.version };
  await call('delete_note', del);
  expect(await readFile(file, 'utf8')).toBe(original);
  const deleted = await call('delete_note', { ...del, dry_run: false });
  const after = await call('read_note', { path });
  expect(after.backup_ids).toEqual([deleted.backup_id]);
  const restore = {
    path,
    version: after.version,
    backup_id: deleted.backup_id,
  };
  expect(await call('restore_note', restore)).toMatchObject({
    markdown: original,
    status: 'preview',
  });
  await call('restore_note', { ...restore, dry_run: false });
  expect(await readFile(file, 'utf8')).toBe(original);
  expect(await call('restore_note', { ...restore, dry_run: false })).toEqual({
    error: 'conflict',
  });
});
test('literal search resumes within a note, lists unreadable files and rejects stale cursors', async () => {
  const search = (cursor?: unknown) =>
    call('search_graph', {
      method: 'literal',
      query: 'match',
      ...(cursor ? { cursor } : {}),
    });
  const file = join(root, 'pages', 'A.md');
  await writeFile(file, 'match\n'.repeat(51));
  await writeFile(join(root, 'pages', 'B.md'), 'x'.repeat(1024 * 1024 + 1));
  await writeFile(join(root, 'pages', 'C.md'), 'match');
  const first = await search();
  expect(first.hits).toHaveLength(50);
  expect(first.truncated).toBe(true);
  expect(typeof first.next_cursor).toBe('string');
  expect(await search(first.next_cursor)).toEqual({
    hits: [
      { path: 'pages/A.md', line: 51, excerpt: 'match' },
      { path: 'pages/C.md', line: 1, excerpt: 'match' },
    ],
    unreadable: ['pages/B.md'],
    truncated: false,
    next_cursor: null,
  });
  await expect(search('../invalid')).rejects.toThrow('cursor');
  await expect(
    call('search_graph', {
      method: 'literal',
      query: 'changed',
      cursor: first.next_cursor,
    }),
  ).rejects.toThrow('cursor');
  await writeFile(file, 'match\n'.repeat(49));
  await expect(search(first.next_cursor)).rejects.toThrow('cursor');
  expect(await search()).toMatchObject({ truncated: false, next_cursor: null });
});

test('UUID lookup skips fenced IDs and fake sibling bullets, and refuses duplicate properties', async () => {
  const id = 'aabbccdd-0000-0000-0000-000000000001';
  const lookup = () =>
    call('read_graph_data', {
      target_type: 'block',
      query: `测试/Book|${id}`,
    });
  const example = ['- Example', '  ~~~md', '- fake', `  id:: ${id}`, '  ~~~~'];
  const actual = [
    '- Real',
    `  id:: ${id}`,
    '  ```',
    '- fake sibling',
    '  ```',
    '  - child',
  ];
  const note = [...example, ...actual, '- Next'].join('\r\n');
  await writeFile(join(root, path), note);
  expect(await lookup()).toMatchObject({
    line: 6,
    markdown: actual.join('\n'),
  });
  await writeFile(join(root, path), `${note}\n  id:: ${id}`);
  await expect(lookup()).rejects.toThrow('Duplicate block UUID');
  await writeFile(join(root, path), example.join('\n'));
  await expect(lookup()).rejects.toThrow('Block not found');
});

test('literal search, UUID block lookup, journal append and unsafe inputs', async () => {
  const id = 'aabbccdd-0000-0000-0000-000000000001';
  await writeFile(join(root, path), `- 示例\n  id:: ${id}\n  - child\n- next`);
  expect(
    await call('search_graph', { method: 'literal', query: '示例' }),
  ).toEqual({
    hits: [{ path, line: 1, excerpt: '- 示例' }],
    truncated: false,
    next_cursor: null,
    unreadable: [],
  });
  const block = await call('read_graph_data', {
    target_type: 'block',
    query: `测试/Book|${id}`,
  });
  expect(block.markdown).toBe(`- 示例\n  id:: ${id}\n  - child`);
  const journal = 'journals/2026_12_25.md';
  const { version } = await call('read_note', { path: journal });
  await call('mutate_graph', {
    path: journal,
    version,
    action: 'append_journal',
    target: '',
    payload: { markdown_body: '- 今天' },
    dry_run: false,
  });
  expect(await readFile(join(root, journal), 'utf8')).toBe('- 今天');
  for (const bad of [
    'pages/../file.md',
    'journals/test.md',
    'pages/.hidden.md',
    'pages/CON.md',
    'pages/a:b.md',
    'pages/a\\b.md',
    'assets/f.md',
    '/pages/f.md',
  ])
    await expect(call('read_note', { path: bad })).rejects.toThrow();
  await expect(
    call('delete_note', { path, version, dry_run: 'false' }),
  ).rejects.toThrow();
  await link(join(root, path), join(home, 'external.md'));
  await expect(call('read_note', { path })).rejects.toThrow();
  await rm(join(root, 'pages'), { recursive: true, maxRetries: 3 });
  await mkdir(join(home, 'outside'));
  await symlink(join(home, 'outside'), join(root, 'pages'), 'junction');
  await expect(call('list_notes')).rejects.toThrow();
});

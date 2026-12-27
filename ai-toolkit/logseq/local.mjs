// Shared by CHC and the self-contained stdio server in each local plugin.
import { createHash, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  open,
  readdir,
  realpath,
  rename,
  unlink,
} from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

const limit = 1024 * 1024;
const folders = ['pages', 'journals'];
const hash = (...parts) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const missing = (error) => error.code === 'ENOENT';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
function valid(path) {
  return (
    typeof path === 'string' &&
    /^(?:pages\/[^./\\:\x00-\x1f][^/\\:\x00-\x1f]*|journals\/\d{4}_\d{2}_\d{2})\.md$/.test(
      path,
    ) &&
    !/\/(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(path) &&
    Buffer.byteLength(path.split('/')[1]) <= 255
  );
}
async function directory(path) {
  if (!(await lstat(path)).isDirectory())
    throw new Error('Expected a directory without symlinks: ' + path);
}
export async function validateGraph(root) {
  if (!root || !isAbsolute(root)) throw new Error('Missing local graph path');
  await directory(root);
  const canonical = await realpath(root);
  for (const folder of folders) await directory(join(canonical, folder));
  return canonical;
}
async function read(file) {
  let meta;
  try {
    meta = await lstat(file);
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
  if (!meta.isFile() || meta.nlink !== 1 || meta.size > limit)
    throw new Error('Unsafe or oversized file');
  const handle = await open(file, 'r');
  try {
    const actual = await handle.stat();
    if (
      actual.ino !== meta.ino ||
      actual.dev !== meta.dev ||
      actual.nlink !== 1 ||
      actual.size > limit
    )
      throw new Error('File changed');
    const bytes = await handle.readFile();
    if (bytes.length !== actual.size || bytes.includes(0))
      throw new Error('Invalid Markdown');
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } finally {
    await handle.close();
  }
}
async function save(file, markdown) {
  const handle = await open(file, 'wx', 0o600);
  try {
    await handle.writeFile(markdown);
    await handle.sync();
  } catch (error) {
    await handle.close();
    await unlink(file);
    throw error;
  }
  await handle.close();
}
async function paths(root, selected = folders) {
  const names = [];
  for (const folder of selected) {
    for (const entry of await readdir(join(root, folder), {
      withFileTypes: true,
    })) {
      const path = folder + '/' + entry.name;
      if (entry.isFile() && valid(path)) names.push(path);
    }
  }
  return names.sort();
}

// Only the two layout hints are public. Never return arbitrary EDN settings.
async function learningFormat(root) {
  const folder = join(root, 'logseq');
  try {
    await directory(folder);
    const config = await read(join(folder, 'config.edn'));
    const format = { nameFormat: null, workflow: null };
    for (const line of config?.split(/\r?\n/) ?? []) {
      const property =
        /^\s*\{?\s*:(file\/name-format|preferred-workflow)\s+:([a-z-]+)(?=[\s,};]|$)/.exec(
          line,
        );
      if (!property) continue;
      if (property[1] === 'file/name-format') format.nameFormat = property[2];
      else format.workflow = property[2];
    }
    return format;
  } catch {
    return { nameFormat: null, workflow: null };
  }
}

// Treat a fenced block's opening bullet as a block, but never interpret its
// examples as properties, sibling boundaries or learning tasks.
function* outlineLines(lines) {
  let fence;
  for (const [index, line] of lines.entries()) {
    const block = /^([ \t]*)-(?:\s+(.*)|$)/.exec(line);
    const title = (block ? block[2] ?? '' : line).trim();
    if (fence) {
      const closing = line.trim();
      if (closing.startsWith(fence) && /^(?:`+|~+)$/.test(closing))
        fence = undefined;
      continue;
    }
    fence = /^(?:```+|~~~+)/.exec(title)?.[0];
    if (!block && fence) continue;
    const indent = block?.[1].replaceAll('\t', '    ').length;
    yield { index, indent, title };
  }
}

function learningOutline(lines) {
  const stack = [];
  const chapters = [];
  let next = null;
  let total = 0;
  let done = 0;
  let todo = 0;
  for (const { indent, title } of outlineLines(lines)) {
    if (indent === undefined) continue;
    while (stack.length && stack.at(-1).indent >= indent) stack.pop();
    stack.push({ indent, title });
    if (stack[0].title !== 'Outline') continue;
    if (stack.length === 2) chapters.push(title);
    if (stack.length !== 3) continue;
    total++;
    if (/^DONE\s+/.test(title)) done++;
    else {
      if (/^TODO\s+/.test(title)) todo++;
      next ??= {
        chapter: stack[1].title,
        block: title.replace(/^TODO\s+/, ''),
      };
    }
  }
  return { chapters, total, done, todo, next };
}

async function learningTopics(root) {
  const format = await learningFormat(root);
  const counts = { '#NOW': 0, '#LATER': 0, '#DONE': 0 };
  const order = Object.keys(counts);
  const topics = [];
  const conflicts = [];
  const unreadable = [];
  const pages = await paths(root, ['pages']);
  for (const path of pages) {
    const markdown = await read(join(root, path)).catch(() => null);
    if (markdown === null) {
      unreadable.push(path);
      continue;
    }
    const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/);
    const statuses = [];
    let aliases = '';
    let title = path.slice(6, -3);
    if (format.nameFormat === 'triple-lowbar')
      title = title.replaceAll('___', '/');
    for (const line of lines) {
      if (!line.trim()) continue;
      const property = /^([^\s:]+)::[ \t]*(.*?)\s*$/.exec(line);
      if (!property) break;
      const [, key, value] = property;
      if (key === 'status') statuses.push(value);
      if (key === 'alias') aliases = value;
      if (key === 'title' && value) title = value;
    }
    if (statuses.length > 1) {
      conflicts.push({ path, statuses });
      continue;
    }
    const [status] = statuses;
    if (!status || !Object.hasOwn(counts, status)) continue;
    counts[status]++;
    const topic = { path, title, status, aliases };
    const outline = learningOutline(lines);
    if (status === '#DONE') {
      topics.push({ ...topic, chapters: outline.chapters });
    } else {
      topics.push({ ...topic, ...outline });
    }
  }
  topics.sort(
    (a, b) =>
      order.indexOf(a.status) - order.indexOf(b.status) ||
      a.title.localeCompare(b.title),
  );
  return {
    format,
    scanned: pages.length - unreadable.length,
    counts,
    topics,
    conflicts,
    unreadable,
  };
}

async function search(root, query, cursor) {
  if (!query.trim()) throw new Error('Empty query');
  const needle = query.toLowerCase();
  const hits = [];
  const unreadable = [];
  const files = await paths(root);
  // Resume at the first omitted match, even when a single file fills the page.
  // Resolve only enumerated paths and reject stale, cross-query cursors.
  const [, start, offset, digest] =
    /^([^:]+):(\d+):([a-f0-9]{64})$/.exec(cursor ?? '') ?? [];
  const first = cursor === undefined ? 0 : files.indexOf(start);
  if (first < 0) throw new Error('Invalid search cursor; restart search');
  for (let file = first; file < files.length; file++) {
    const path = files[file];
    const text = await read(join(root, path)).catch(() => null);
    const resume = path === start;
    if (resume && (text === null || digest !== hash(needle, path, text, offset)))
      throw new Error('Search cursor expired; restart search');
    if (text === null) {
      unreadable.push(path);
      continue;
    }
    const lines = text.split(/\r?\n/);
    for (let i = resume ? Number(offset) : 0; i < lines.length; i++) {
      const line = lines[i];
      const index = line.toLowerCase().indexOf(needle);
      if (index < 0) continue;
      if (hits.length === 50)
        return {
          hits,
          unreadable,
          truncated: true,
          next_cursor: [path, i, hash(needle, path, text, String(i))].join(':'),
        };
      hits.push({
        path,
        line: i + 1,
        excerpt: line.slice(Math.max(0, index - 80), index + 240),
      });
    }
  }
  return { hits, unreadable, truncated: false, next_cursor: null };
}
function findBlock(markdown, id) {
  if (!uuid.test(id)) throw new Error('Invalid block UUID');
  const target = id.toLowerCase();
  const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/);
  let block;
  let match;
  let end = lines.length;
  for (const { index, indent, title } of outlineLines(lines)) {
    if (indent !== undefined) {
      if (match && end === lines.length && indent <= match.indent) end = index;
      block = { index, indent };
      continue;
    }
    if (!block) continue;
    const property = /^id::[ \t]+(\S+)$/i.exec(title);
    if (property?.[1].toLowerCase() !== target) continue;
    if (match)
      throw new Error('Duplicate block UUID; confirm the exact block with read_note');
    match = block;
  }
  if (!match) throw new Error('Block not found');
  return {
    line: match.index + 1,
    markdown: lines.slice(match.index, end).join('\n'),
  };
}
async function lookup(root, { target_type, query }) {
  const i = target_type === 'block' ? query.lastIndexOf('|') : -1;
  const title = i < 0 ? query : query.slice(0, i);
  const stem = title.replaceAll('/', '___').normalize().toLowerCase();
  const matches = (await paths(root)).filter(
    (name) =>
      name.split('/')[1].slice(0, -3).normalize().toLowerCase() === stem,
  );
  if (matches.length !== 1)
    throw new Error('Use list_notes and read_note to select the exact file');
  const path = matches[0];
  const markdown = await read(join(root, path));
  if (markdown === null) throw new Error('Note no longer available');
  return {
    path,
    ...(target_type === 'block'
      ? findBlock(markdown, query.slice(i + 1))
      : { markdown }),
  };
}

async function change(root, graph, home, name, args) {
  const { path, version, backup_id } = args;
  if (!valid(path)) throw new Error('Invalid note path');
  const file = join(root, path);
  const store = join(
    home,
    '.cthutool',
    'logseq-backups',
    graph,
    hash(root, path),
  );
  const stamp = (text) => hash(graph, root, path, text);
  const backupFile = (id) => join(store, id + '.md');
  const deleted = join(store, 'deleted');
  const before = await read(file);
  if (name === 'read_note') {
    const result = {
      path,
      exists: before !== null,
      markdown: before,
      version: stamp(before),
    };
    if (before === null) {
      let ids = [];
      try {
        ids = await readdir(deleted);
      } catch (error) {
        if (!missing(error)) throw error;
      }
      result.backup_ids = ids.filter((id) => uuid.test(id));
    }
    return result;
  }
  if (stamp(before) !== version) return { error: 'conflict' };
  const deleting = name === 'delete_note';
  let next = args.markdown;
  if (deleting) {
    if (before === null) throw new Error('Missing note');
    next = null;
  } else if (name === 'restore_note') {
    if (before !== null || !uuid.test(backup_id))
      throw new Error('Invalid restore');
    if ((await read(join(deleted, backup_id))) !== path)
      throw new Error('Unknown deletion');
    next = await read(backupFile(backup_id));
  } else if (name === 'mutate_graph') {
    const body = args.payload?.markdown_body;
    if (
      !path.startsWith('journals/') ||
      args.target !== '' ||
      typeof body !== 'string' ||
      !body.trim()
    )
      throw new Error('Invalid journal append');
    const newline = before?.includes('\r\n') ? '\r\n' : '\n';
    next =
      (before ?? '') + (before && !before.endsWith('\n') ? newline : '') + body;
  }
  if (
    !deleting &&
    (typeof next !== 'string' ||
      (name !== 'restore_note' && !next.trim()) ||
      next.includes('\0') ||
      Buffer.byteLength(next) > limit ||
      Buffer.from(next).toString() !== next)
  )
    throw new Error('Invalid Markdown');
  if (args.dry_run !== false)
    return { status: 'preview', path, version, markdown: next };
  await mkdir(store, { recursive: true, mode: 0o700 });
  const lock = join(store, 'writer.lock');
  const handle = await open(lock, 'wx', 0o600);
  let temp;
  const id = before === null ? undefined : randomUUID();
  try {
    if ((await validateGraph(root)) !== root || (await read(file)) !== before)
      return { error: 'conflict' };
    if (id) await save(backupFile(id), before);
    if (deleting) {
      await mkdir(deleted, { recursive: true, mode: 0o700 });
      await save(join(deleted, id), path);
    } else if (before !== null) {
      const staging = join(
        root,
        path.split('/')[0],
        '.chc-' + randomUUID() + '.tmp',
      );
      await save(staging, next);
      temp = staging;
    }
    // Check again after staging. External editors and OneDrive do not share our lock.
    if ((await validateGraph(root)) !== root || (await read(file)) !== before)
      return { error: 'conflict' };
    if (deleting) await unlink(file);
    else if (temp) {
      await rename(temp, file);
      temp = undefined;
    } else await save(file, next);
    if ((await read(file)) !== next)
      return { error: 'outcome_unknown', backup_id: id };
    return {
      status: deleting ? 'deleted_locally' : 'saved_locally',
      path,
      cloud: 'unverified',
      version: stamp(next),
      backup_id: id,
    };
  } finally {
    await handle.close();
    await unlink(lock);
    if (temp) await unlink(temp);
  }
}

const string = { type: 'string' };
const dry_run = { type: 'boolean', default: true };
const edit = { path: string, version: string, dry_run };
function tool(name, description, properties) {
  return {
    name,
    description,
    inputSchema: {
      type: 'object',
      properties,
      required: Object.keys(properties).filter(
        (key) => key !== 'dry_run' && key !== 'cursor',
      ),
      additionalProperties: false,
    },
  };
}
export const localTools = [
  tool('list_notes', 'List Markdown paths in pages and journals.', {}),
  tool(
    'read_note',
    'Read exact Markdown and version before editing. Missing notes include deletion backup IDs.',
    { path: string },
  ),
  tool(
    'read_graph_data',
    'Look up a filename title or Title|UUID. Namespaces use / or ___.',
    { target_type: { type: 'string', enum: ['page', 'block'] }, query: string },
  ),
  tool(
    'search_graph',
    'Search literal text. Follow next_cursor with the same query for more hits. Check unreadable on every page. May download OneDrive files.',
    {
      method: { type: 'string', enum: ['literal'] },
      query: string,
      cursor: string,
    },
  ),
  tool(
    'write_note',
    'Create or replace Markdown. Pass read_note version. Only dry_run=false commits.',
    { ...edit, markdown: string },
  ),
  tool(
    'delete_note',
    'Back up and remove one note. Deletion may sync. Only dry_run=false commits.',
    edit,
  ),
  tool(
    'restore_note',
    'Restore a deleted note only when missing. Use read_note backup_ids. Only dry_run=false commits.',
    { ...edit, backup_id: string },
  ),
  tool(
    'mutate_graph',
    'Append markdown_body to a dated journal. Use empty target. Only dry_run=false commits.',
    {
      ...edit,
      action: { type: 'string', enum: ['append_journal'] },
      target: string,
      payload: {
        type: 'object',
        required: ['markdown_body'],
        properties: { markdown_body: string },
        additionalProperties: false,
      },
    },
  ),
];
const learningTool = tool(
  'list_learning_topics',
  'Read all learning page headers and Outline progress in tech-learning. Reports conflicting statuses, unreadable pages and graph format hints. May download OneDrive files.',
  {},
);
export function graphTools(graph) {
  return graph === 'tech-learning' ? [...localTools, learningTool] : localTools;
}
function check(schema, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args))
    throw new Error('Expected arguments');
  for (const key of schema.required)
    if (!Object.hasOwn(args, key)) throw new Error('Missing ' + key);
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(schema.properties, key))
      throw new Error('Unexpected argument');
    const field = schema.properties[key];
    if (
      typeof value !== field.type ||
      (field.enum && !field.enum.includes(value))
    )
      throw new Error('Invalid ' + key);
    if (field.type === 'object') check(field, value);
  }
}
export async function callLocal(
  { graph, root, home = homedir() },
  name,
  args = {},
) {
  if (!['reading', 'tech-learning'].includes(graph))
    throw new Error('Invalid graph');
  const spec = graphTools(graph).find((t) => t.name === name);
  if (!spec) throw new Error('Unknown local tool');
  check(spec.inputSchema, args);
  if ((await validateGraph(root)) !== root)
    throw new Error('Graph location changed');
  switch (name) {
    case 'list_learning_topics':
      return learningTopics(root);
    case 'list_notes':
      return paths(root);
    case 'search_graph':
      return search(root, args.query, args.cursor);
    case 'read_graph_data':
      return lookup(root, args);
    default:
      return change(root, graph, home, name, args);
  }
}

async function reply(options, request) {
  const { method, params } = request;
  if (method === 'initialize') {
    const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
    return {
      result: {
        protocolVersion: versions.includes(params?.protocolVersion)
          ? params.protocolVersion
          : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'logseq-' + options.graph, version: '1.0.0' },
        instructions:
          'Local Markdown only. Read the note before edits. Preview first and commit only authorized changes. Re-read on conflicts or uncertain outcomes. Cloud sync is unverified.',
      },
    };
  }
  if (method === 'ping') return { result: {} };
  if (method === 'tools/list')
    return { result: { tools: graphTools(options.graph) } };
  if (method !== 'tools/call')
    return { error: { code: -32601, message: 'Method not found' } };
  if (!params || typeof params.name !== 'string')
    return { error: { code: -32602, message: 'Invalid tool request' } };
  let value;
  try {
    value = await callLocal(options, params.name, params.arguments);
  } catch (error) {
    value = {
      error: error.code
        ? 'Local file unavailable. Check the note before retrying.'
        : error.message,
    };
  }
  return {
    result: {
      content: [{ type: 'text', text: JSON.stringify(value) }],
      isError: Boolean(value.error),
    },
  };
}

export async function serveLogseq(options) {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) {
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        }) + '\n',
      );
      continue;
    }
    if (!req || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32600, message: 'Invalid request' },
        }) + '\n',
      );
      continue;
    }
    if (!Object.hasOwn(req, 'id')) continue;
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: req.id,
        ...(await reply(options, req)),
      }) + '\n',
    );
  }
}

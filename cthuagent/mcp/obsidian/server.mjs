import { createHash, randomUUID } from 'node:crypto';
import {
  link,
  lstat,
  mkdir,
  open,
  readdir,
  realpath,
  rename,
  unlink,
} from 'node:fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  resolve,
  relative,
  sep,
} from 'node:path';
import { createInterface } from 'node:readline';

import { pathToFileURL } from 'node:url';

const root = process.env.CTHU_TOOLKIT_OBSIDIAN_VAULT;
const maxBytes = 4 * 1024 * 1024;
const str = { type: 'string' };
const page = {
  offset: { type: 'integer', minimum: 0 },
  limit: { type: 'integer', minimum: 1, maximum: 100 },
};
function tool(name, description, properties, required, readOnlyHint = true) {
  return {
    name,
    description,
    inputSchema: {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    },
    annotations: { readOnlyHint },
  };
}
export const tools = [
  tool(
    'vault_list',
    'List direct subfolders and Markdown notes. Omit path for root.',
    { path: str, ...page },
    [],
  ),
  tool(
    'search_simple',
    'Find literal text in Markdown paths or contents. Optional path scopes the search to a directory.',
    { query: str, path: str, ...page },
    ['query'],
  ),
  tool(
    'vault_read',
    'Read a Markdown note and its version for ifMatch.',
    { path: str },
    ['path'],
  ),
  tool(
    'vault_write',
    'Create Markdown with ifNoneMatch "*" or replace a note with its last read version as ifMatch.',
    {
      path: str,
      content: str,
      ifMatch: str,
      ifNoneMatch: { const: '*', type: 'string' },
    },
    ['path', 'content'],
    false,
  ),
  tool(
    'vault_append',
    'Append exact Markdown text to a previously read note.',
    { path: str, content: str, ifMatch: str },
    ['path', 'content', 'ifMatch'],
    false,
  ),
  tool(
    'vault_patch',
    'Replace one unique literal occurrence in a previously read note.',
    { path: str, oldText: str, newText: str, ifMatch: str },
    ['path', 'oldText', 'newText', 'ifMatch'],
    false,
  ),
];
function check(test, message = 'Invalid arguments') {
  if (!test) throw new Error(message);
}
function safeName(name) {
  return (
    name &&
    !name.startsWith('.') &&
    !/[ .]$|[\\/:*?"<>|\x00-\x1f]/.test(name) &&
    !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)
  );
}
async function stat(path) {
  try {
    return await lstat(path);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
export async function validateVault() {
  check(
    root &&
      isAbsolute(root) &&
      root !== dirname(root) &&
      resolve(root) === root &&
      (await realpath(root)) === root &&
      (await stat(root))?.isDirectory() &&
      (await stat(join(root, '.obsidian')))?.isDirectory(),
    'Local Vault unavailable',
  );
}
async function locate(path, file = false, create = false) {
  const parts = path === '' ? [] : path.split('/');
  check(
    parts.every(safeName) && (!file || /\.md$/i.test(path)),
    'Use a Vault-relative Markdown path without hidden or parent segments',
  );
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const last = file && index === parts.length - 1;
    let info = await stat(current);
    if (!info && create) {
      if (last) return current;
      await mkdir(current, { mode: 0o700 }).catch((e) => {
        if (e.code !== 'EEXIST') throw e;
      });
      info = await stat(current);
    }
    check(info, 'Path not found');
    check(
      (last ? info.isFile() && info.nlink === 1 : info.isDirectory()) &&
        (await realpath(current)) === current,
      'Links and alternate paths are not allowed',
    );
  }
  return current;
}
const version = (data) => createHash('sha256').update(data).digest('hex');
async function read(path) {
  const full = await locate(path, true);
  const handle = await open(full, 'r');
  try {
    const info = await handle.stat();
    check(
      info.isFile() && info.nlink === 1 && info.size <= maxBytes,
      'Unsafe or oversized note (4 MiB limit)',
    );
    const buf = await handle.readFile();
    const content = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: true,
    }).decode(buf);
    return { path, content, version: version(buf), mode: info.mode & 0o777 };
  } finally {
    await handle.close();
  }
}
async function* walk(dir, recursive) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const item of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!safeName(item.name)) continue;
    const path = relative(root, join(dir, item.name)).split(sep).join('/');
    if (item.isDirectory()) {
      if (recursive) yield* walk(await locate(path), true);
      else yield { path, type: 'folder' };
    } else if (item.isFile() && /\.md$/i.test(path)) {
      const info = await stat(join(dir, item.name));
      if (info?.nlink === 1) yield { path, type: 'file' };
    }
  }
}
// Match the public search_simple limits without exposing filesystem paths.
export async function searchSimple({
  query,
  contextLength = 100,
  maxResults = 20,
  maxMatchesPerFile = 10,
}) {
  await validateVault();
  const terms = [...new Set(query.toLowerCase().trim().split(/\s+/))];
  check(terms[0], 'Enter a search term');
  const results = [];
  let skipped = 0;
  for await (const { path } of walk(root, true)) {
    let content;
    try {
      ({ content } = await read(path));
    } catch {
      skipped++;
      continue;
    }
    const lower = content.toLowerCase();
    if (
      !terms.every(
        (term) => lower.includes(term) || path.toLowerCase().includes(term),
      )
    )
      continue;
    const matches = [];
    let totalMatches = 0;
    for (const term of terms) {
      for (
        let pos = lower.indexOf(term);
        pos >= 0;
        pos = lower.indexOf(term, pos + term.length)
      ) {
        totalMatches++;
        if (matches.length >= maxMatchesPerFile) continue;
        const start = Math.max(0, pos - contextLength);
        matches.push({
          match: { start: pos - start, end: pos - start + term.length },
          context: content.slice(start, pos + term.length + contextLength),
        });
      }
    }
    results.push({
      filename: path,
      score: totalMatches,
      totalMatches,
      matches,
    });
  }
  results.sort((a, b) => b.score - a.score);
  return {
    items: results.slice(0, maxResults),
    skipped,
    omitted: Math.max(0, results.length - maxResults),
  };
}
async function list({ path = '', query, offset = 0, limit = 50 }) {
  const results = [];
  let count = 0,
    skipped = 0;
  const needle = query?.toLowerCase();
  if (query !== undefined)
    check(needle.trim().length > 0, 'Enter a search term');
  for await (const item of walk(await locate(path), !!needle)) {
    if (needle && !item.path.toLowerCase().includes(needle)) {
      let note;
      try {
        note = await read(item.path);
      } catch {
        skipped++;
        continue;
      }
      const idx = note.content.toLowerCase().indexOf(needle);
      if (idx < 0) continue;
      item.snippet = note.content.slice(Math.max(0, idx - 70), idx + 150);
    }
    if (count++ < offset) continue;
    if (results.length === limit)
      return { results, nextOffset: offset + limit, skipped };
    results.push(item);
  }
  return { results, nextOffset: null, skipped };
}
async function save(name, args) {
  const { path, ifMatch, ifNoneMatch } = args;
  const create = name === 'vault_write' && ifNoneMatch === '*';
  check(
    create ? ifMatch === undefined : ifNoneMatch === undefined && !!ifMatch,
    'Use ifNoneMatch "*" to create or ifMatch from vault_read to update',
  );
  const dest = await locate(path, true, create);
  const lock = join(dirname(dest), '.' + basename(dest) + '.cthu.lock');
  const handle = await open(lock, 'wx', 0o600).catch((e) => {
    if (e.code === 'EEXIST')
      throw new Error('Note busy. Re-read before retrying.');
    throw e;
  });
  try {
    let content = args.content,
      mode = 0o600;
    if (!create) {
      const prev = await read(path);
      check(prev.version === ifMatch, 'Version conflict. Re-read the note.');
      mode = prev.mode;
      if (name === 'vault_append') content = prev.content + args.content;
      if (name === 'vault_patch') {
        const { oldText, newText } = args;
        const start = prev.content.indexOf(oldText);
        check(
          oldText && start >= 0 && start === prev.content.lastIndexOf(oldText),
          'Expected one exact match',
        );
        content =
          prev.content.slice(0, start) +
          newText +
          prev.content.slice(start + oldText.length);
      }
    }
    check(Buffer.byteLength(content) <= maxBytes, 'Note exceeds 4 MiB');
    const temp = join(dirname(dest), '.cthu-' + randomUUID() + '.tmp');
    const out = await open(temp, 'wx', mode);
    try {
      try {
        await out.writeFile(content);
        await out.sync();
      } finally {
        await out.close();
      }
      await validateVault();
      if (create) {
        await locate(path, true, true);
        await link(temp, dest).catch((e) => {
          if (e.code === 'EEXIST') throw new Error('Note already exists');
          throw e;
        });
      } else {
        check(
          (await read(path)).version === ifMatch,
          'Version conflict. Re-read the note.',
        );
        await rename(temp, dest);
      }
    } finally {
      await unlink(temp).catch((e) => {
        if (e.code !== 'ENOENT') throw e;
      });
    }
    const saved = await read(path);
    check(
      saved.version === version(content),
      'Write outcome uncertain. Re-read the note.',
    );
    return { path, version: saved.version };
  } finally {
    await handle.close();
    await unlink(lock);
  }
}
export async function call(name, args) {
  const schema = tools.find((t) => t.name === name)?.inputSchema;
  check(schema && args && typeof args === 'object' && !Array.isArray(args));
  for (const field of schema.required) check(Object.hasOwn(args, field));
  for (const [key, v] of Object.entries(args)) {
    check(Object.hasOwn(schema.properties, key));
    const rule = schema.properties[key];
    check(
      rule.type === 'integer'
        ? Number.isSafeInteger(v) &&
            v >= rule.minimum &&
            v <= (rule.maximum ?? Number.MAX_SAFE_INTEGER)
        : typeof v === 'string' && (!rule.const || rule.const === v),
    );
  }
  await validateVault();
  if (name === 'vault_list' || name === 'search_simple') return list(args);
  if (name === 'vault_read') {
    const { content, version } = await read(args.path);
    return { path: args.path, content, version };
  }
  return save(name, args);
}
async function reply({ method, params }) {
  if (method === 'initialize') {
    const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
    return {
      result: {
        protocolVersion: versions.includes(params?.protocolVersion)
          ? params.protocolVersion
          : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'obsidian', version: '1.0.0' },
      },
    };
  }
  if (method === 'ping') return { result: {} };
  if (method === 'tools/list') return { result: { tools } };
  if (method !== 'tools/call')
    return { error: { code: -32601, message: 'Method not found' } };
  try {
    const value = await call(params?.name, params?.arguments ?? {});
    return {
      result: { content: [{ type: 'text', text: JSON.stringify(value) }] },
    };
  } catch (e) {
    const text = e.code
      ? 'Local file unavailable. Check the Vault and re-read before retrying.'
      : e.message;
    return { result: { isError: true, content: [{ type: 'text', text }] } };
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  for await (const line of createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  })) {
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      process.stdout.write(
        '{"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"Parse error"}}\n',
      );
      continue;
    }
    if (!req || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
      process.stdout.write(
        '{"jsonrpc":"2.0","id":null,"error":{"code":-32600,"message":"Invalid request"}}\n',
      );
      continue;
    }
    if (!Object.hasOwn(req, 'id')) continue;
    process.stdout.write(
      JSON.stringify({ jsonrpc: '2.0', id: req.id, ...(await reply(req)) }) +
        '\n',
    );
  }
}

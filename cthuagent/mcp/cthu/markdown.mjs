// No operation token is part of the HTTP contract. Pin each graph and the
// vault independently for the lifetime of this stdio connection.
function nativeOnly(service, method, args) {
  if (service === 'obsidian') {
    return (
      [
        'vault_get_document_map',
        'vault_patch',
        'search_query',
        'tag_list',
      ].includes(method) ||
      (method === 'vault_read' &&
        (args.targetType !== undefined ||
          args.target !== undefined ||
          args.scope !== undefined))
    );
  }
  if (method === 'search_graph') return args.method !== 'bm25';
  return (
    method === 'read_graph_data' &&
    !['page', 'block_ast'].includes(args.target_type)
  );
}

async function openFiles(service) {
  try {
    if (service === 'obsidian') {
      if (!process.env.CTHU_TOOLKIT_OBSIDIAN_VAULT) return;
      const vault = await import('../obsidian/server.mjs');
      await vault.validateVault();
      return (method, args) => vaultCall(vault, method, args);
    }
    const graph = service.slice('logseq-'.length);
    const root =
      process.env[
        graph === 'reading'
          ? 'CTHU_LOGSEQ_READING'
          : 'CTHU_LOGSEQ_TECH_LEARNING'
      ];
    if (!root) return;
    const { validateGraph, callLocal } = await import('../../logseq/local.mjs');
    if ((await validateGraph(root)) !== root)
      throw new Error('Graph location changed.');
    const call = (method, args) => callLocal({ graph, root }, method, args);
    return async (method, args) => {
      if (method === 'read_graph_data') {
        const result = await call(method, {
          target_type: args.target_type === 'page' ? 'page' : 'block',
          query: args.query ?? '',
        });
        return result.markdown;
      }
      if (method === 'search_graph') return searchPages(call, args.query ?? '');
      const result = await call(method, args);
      if (result?.error)
        throw new Error(
          'Logseq ' + result.error + '. Read the same note before continuing.',
        );
      return result;
    };
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
}

// Rank readable local pages without sending graph data to a search service.
async function searchPages(call, query) {
  const options = query.trim().startsWith('{')
    ? JSON.parse(query)
    : { keyword: query };
  const { keyword, limit = 15 } = options;
  if (
    typeof keyword !== 'string' ||
    !keyword.trim() ||
    !Number.isSafeInteger(limit) ||
    limit < 1
  )
    throw new Error('Expected keywords and a positive limit.');
  const terms = [...new Set(keyword.toLowerCase().trim().split(/\s+/))];
  const docs = [],
    unreadable = [],
    df = terms.map(() => 0);
  let total = 0;
  for (const path of await call('list_notes', {})) {
    if (!path.startsWith('pages/')) continue;
    let text;
    try {
      text = (await call('read_note', { path })).markdown;
    } catch {
      unreadable.push(path);
      continue;
    }
    if (text === null) {
      unreadable.push(path);
      continue;
    }
    const lower = (path.slice(6, -3) + '\n' + text).toLowerCase();
    const length = lower.length;
    total += length;
    let first = length;
    const counts = terms.map((term, i) => {
      let n = 0;
      for (
        let at = lower.indexOf(term);
        at !== -1;
        at = lower.indexOf(term, at + term.length)
      ) {
        if (!n++) df[i]++;
        first = Math.min(first, at);
      }
      return n;
    });
    docs.push({
      path,
      length,
      counts,
      snippet: lower.slice(Math.max(0, first - 65), first + 135),
    });
  }
  const hits = [];
  for (const d of docs) {
    const norm = 1.2 * (0.25 + (0.75 * d.length * docs.length) / total);
    const score = d.counts.reduce(
      (sum, count, i) =>
        sum +
        (Math.log(1 + (docs.length - df[i] + 0.5) / (df[i] + 0.5)) *
          count *
          2.2) /
          (count + norm),
      0,
    );
    if (score > 0) hits.push({ path: d.path, score, snippet: d.snippet });
  }
  hits.sort((a, b) => b.score - a.score);
  return {
    hits: hits.slice(0, limit),
    truncated: hits.length > limit,
    unreadable,
  };
}

async function vaultCall(vault, method, args) {
  if (method === 'vault_list') {
    const path = (args.path ?? '').replace(/\/$/, '');
    const names = [];
    let offset = 0;
    do {
      const batch = await vault.call(method, { path, offset, limit: 100 });
      for (const entry of batch.results)
        names.push(
          entry.path.slice(path ? path.length + 1 : 0) +
            (entry.type === 'folder' ? '/' : ''),
        );
      offset = batch.nextOffset;
    } while (offset !== null);
    return names;
  }
  if (method === 'search_simple') return vault.searchSimple(args);
  if (method === 'vault_append' && args.ifNoneMatch === '*')
    return vault.call('vault_write', args);
  return vault.call(method, args);
}

export function createMarkdownRouter({ local, remote }) {
  const sources = new Map();
  return async (name, args) => {
    const [, service, method] =
      /^(obsidian|logseq-reading|logseq-tech-learning)_(.+)$/.exec(name);
    const requiresGateway = nativeOnly(service, method, args);
    if (!sources.has(service)) {
      const files = await openFiles(service);
      if (files && requiresGateway && method === 'vault_patch')
        throw new Error(
          'Read the remote document map before a structured patch, or use a local versioned vault_write.',
        );
      sources.set(service, requiresGateway ? undefined : files);
    }
    const files = sources.get(service);
    if (!files) return remote(name, args);
    if (requiresGateway)
      throw new Error(
        'This operation needs the gateway. This session is pinned to local files. Start a new connection with the required tool or use versioned file reads and writes.',
      );
    const value = await files(method, args);
    if (method === 'search_simple') {
      const result = local(name, value.items);
      if (value.skipped || value.omitted)
        result.content.push({
          type: 'text',
          text:
            'Skipped unreadable files: ' +
            value.skipped +
            '. Omitted matches: ' +
            value.omitted +
            '.',
        });
      return result;
    }
    return local(name, value);
  };
}

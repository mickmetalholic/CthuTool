// Keep AnkiConnect v1 sessions and string IDs private to this adapter.
const writes = new Set([
  'add_note',
  'update_note_fields',
  'add_tags',
  'remove_tags',
  'change_deck',
]);
function numeric(id) {
  const value = Number(id);
  if (!Number.isSafeInteger(value) || value <= 0)
    throw new Error('Anki ID cannot be represented safely.');
  return value;
}
const strings = (ids) => ids.map((id) => String(numeric(id)));
const ref = (name) => ({ name });

function edit(method, a) {
  switch (method) {
    case 'add_note':
      return [
        'notes.create',
        {
          deck: ref(a.deck_name),
          noteType: ref(a.model_name),
          fields: a.fields,
          tags: a.tags ?? [],
        },
      ];
    case 'update_note_fields':
      return [
        'notes.update',
        { id: String(numeric(a.note_id)), patch: { fields: a.fields } },
      ];
    case 'add_tags':
    case 'remove_tags':
      return [
        method === 'add_tags' ? 'tags.add' : 'tags.remove',
        {
          noteIds: strings(a.notes),
          tags: a.tags.split(/\s+/).filter(Boolean),
        },
      ];
    case 'change_deck':
      return ['cards.move', { ids: strings(a.cards), deck: ref(a.deck) }];
  }
}

async function query(read, method, a) {
  async function search(kind, query) {
    const ids = [],
      seen = new Set();
    let cursor;
    do {
      if (seen.has(cursor)) throw new Error('Repeated Anki cursor.');
      seen.add(cursor);
      const page = await read(kind + '.search', {
        query,
        ...(cursor ? { cursor } : {}),
      });
      ids.push(...page.ids.map(numeric));
      cursor = page.nextCursor;
    } while (cursor);
    return ids;
  }
  async function records(kind, ids) {
    const result = [];
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100);
      const { items } = await read(kind + '.getMany', { ids: strings(chunk) });
      if (items.length !== chunk.length)
        throw new Error('Incomplete Anki result.');
      for (const item of items) {
        if (!item.result)
          throw new Error(item.error?.message ?? 'Missing Anki record.');
        result.push(item.result);
      }
    }
    return result;
  }
  switch (method) {
    case 'get_api_version':
      return 1;
    case 'get_deck_names':
      return (await read('decks.list')).map((d) => d.name);
    case 'get_model_names':
      return (await read('noteTypes.list')).map((m) => m.name);
    case 'get_model_field_names':
      return (
        await read('noteTypes.get', { noteType: ref(a.model_name) })
      ).fields.map((f) => f.name);
    case 'get_all_tags':
      return read('tags.list');
    case 'find_notes':
      return search('notes', a.query);
    case 'find_cards':
      return search('cards', a.query);
    case 'get_notes_info':
      return (await records('notes', a.notes)).map((note) => ({
        noteId: numeric(note.id),
        modelName: note.noteType.name,
        tags: note.tags,
        cards: note.cardIds.map(numeric),
        fields: Object.fromEntries(
          Object.entries(note.fields).map(([name, value], order) => [
            name,
            { value, order },
          ]),
        ),
      }));
    case 'get_cards_info': {
      const cards = await records('cards', a.cards);
      const noteIds = [...new Set(cards.map((card) => numeric(card.noteId)))];
      const notes = await query(read, 'get_notes_info', { notes: noteIds });
      const byId = new Map(notes.map((note) => [note.noteId, note]));
      return cards.map((card) => {
        const note = byId.get(numeric(card.noteId));
        if (!note) throw new Error('Missing card note.');
        return {
          ...card,
          cardId: numeric(card.id),
          note: note.noteId,
          deckName: card.deck.name,
          modelName: note.modelName,
          fields: note.fields,
          ord: card.templateIndex,
        };
      });
    }
    case 'cards_to_notes':
      return [
        ...new Set(
          (await records('cards', a.cards)).map((c) => numeric(c.noteId)),
        ),
      ];
    case 'are_suspended':
      return (await records('cards', a.cards)).map(
        (c) => c.scheduling.queue === 'suspended',
      );
    case 'are_due': {
      const due = new Set();
      for (let i = 0; i < a.cards.length; i += 100) {
        const ids = strings(a.cards.slice(i, i + 100));
        const matches = await search(
          'cards',
          'cid:' +
            ids.join(',') +
            ' (is:due OR is:new) -is:suspended -is:buried',
        );
        for (const id of matches) due.add(id);
      }
      return a.cards.map((id) => due.has(id));
    }
    default:
      throw new Error('Unsupported Anki method.');
  }
}

function payload(reply) {
  return reply.structuredContent ?? JSON.parse(reply.content[0].text);
}
export function createAnkiRouter({ local, remote }) {
  let client, op;
  async function select() {
    const endpoint = process.env.CTHU_TOOLKIT_ANKI_LOCAL_URL;
    if (endpoint) {
      const { createLocalAnki } = await import('../anki-local/server.mjs');
      client ??= createLocalAnki({
        endpoint,
        deferSync: true,
        includeMedia: true,
      });
      const start = await client('anki_local_begin');
      if (start.status === 'ready')
        return { operation_id: start.operation_id, profile: start.profile };
      if (start.status !== 'unavailable')
        throw new Error(
          start.detail || 'AnkiConnect could not select a profile.',
        );
    }
    return {};
  }
  function run(action, method, params) {
    return client('anki_local_' + action, {
      operation_id: op.operation_id,
      method,
      params,
    });
  }
  async function status() {
    op.ready = false;
    // v1 has no status-only API. Require a verified normal sync before reads.
    const result = op.operation_id
      ? local('anki_get_sync_status', { required: 1, profile: op.profile })
      : await remote('anki_get_sync_status', {});
    const value = payload(result);
    const required = value.required ?? value.result?.required;
    if (required !== 0 && required !== 1 && required !== 2)
      throw new Error('Unknown Anki sync status.');
    op.required = required;
    op.ready = required === 0 && !op.pending;
    return result;
  }
  async function sync() {
    op.ready = false;
    op.pending = true;
    let result;
    if (op.operation_id) {
      const state = await run('sync');
      if (state.status !== 'synced')
        throw new Error(state.detail || state.status);
      result = local(
        'anki_sync',
        {
          status: 'completed',
          collection: { outcome: 'merged', local_data_replaced: false },
          media: { checked: null, added: null, removed: null },
          server_message:
            'AnkiConnect confirmed collection sync. It does not report change counts or direction. Media ' +
            (state.mediaComplete ? 'completed.' : 'not confirmed.'),
        },
        { 'cthu/mediaComplete': state.mediaComplete },
      );
    } else {
      await status();
      if (op.required === 2)
        throw new Error(
          'Full sync required. Resolve it in Anki before continuing.',
        );
      result = await remote('anki_sync', {});
      const value = payload(result);
      const outcome = (value.result ?? value).collection?.outcome;
      if (!['merged', 'no_changes'].includes(outcome))
        throw new Error(
          'Unverified or full Anki sync: ' +
            String(outcome) +
            '. Check the collection.',
        );
    }
    op.ready = true;
    op.pending = false;
    op.uncertain = false;
    op.required = 0;
    return result;
  }
  return async (name, args) => {
    const method = name.slice(5);
    // A status check after a write must not switch collections during verification.
    if (method === 'get_sync_status' && !op?.pending && !op?.justWrote)
      op = undefined;
    if (op) op.justWrote = false;
    op ??= await select();
    if (method === 'get_sync_status') return status();
    if (method === 'sync') return sync();
    const writing = writes.has(method);
    if (op.pending && (!op.uncertain || writing))
      throw new Error(
        'Resolve the previous Anki sync with anki_sync. Do not retry the write.',
      );
    if (!op.ready && !op.pending) {
      if (!op.operation_id && op.required === undefined) await status();
      if (op.required === 2)
        throw new Error('Full sync required. Resolve it in Anki.');
      if (!op.ready) await sync();
    }
    if (!writing)
      return op.operation_id
        ? local(name, await query((m, p) => run('read', m, p), method, args))
        : remote(name, args);

    const request = op.operation_id ? edit(method, args) : null;
    op.pending = true;
    op.ready = false;
    op.uncertain = true;
    let change;
    try {
      change = request
        ? await run('write', ...request)
        : await remote(name, args);
      if (change.write === 'uncertain') throw new Error(change.detail);
    } catch (error) {
      throw new Error(
        'Anki write uncertain. Inspect the same collection before syncing. Do not replay. ' +
          error.message,
      );
    }
    op.uncertain = false;
    try {
      if (!request) await sync();
      else if (change.synchronization?.status !== 'synced')
        throw new Error(change.synchronization?.detail || 'Sync unverified.');
    } catch (error) {
      const id = change.mutation?.noteId ?? change.structuredContent?.result;
      throw new Error(
        'Anki write returned ' +
          String(id ?? 'a result') +
          '. Retry only anki_sync. ' +
          error.message,
      );
    }
    op.pending = false;
    op.ready = true;
    op.justWrote = true;
    if (!request)
      return {
        ...change,
        _meta: { ...change._meta, 'cthu/synchronized': true },
      };
    if (change.mutation?.items?.some((item) => item.error))
      throw new Error(
        'Anki batch completed with item errors. Inspect affected IDs before further edits.',
      );
    return local(
      name,
      method === 'add_note' ? numeric(change.mutation.noteId) : true,
      { 'cthu/synchronized': true },
    );
  };
}

import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const defaultEndpoint = 'http://127.0.0.1:8765/api/v1';
const protocol = '2025-06-18';
export const readMethods = [
  'decks.list', 'noteTypes.list', 'noteTypes.get', 'notes.search',
  'notes.getMany', 'cards.search', 'cards.getMany', 'tags.list',
];
export const writeMethods = [
  'notes.create', 'notes.update', 'tags.add', 'tags.remove', 'cards.move',
];

const schema = (properties, required = []) => ({
  type: 'object', properties, required, additionalProperties: false,
});
const string = { type: 'string', minLength: 1 };
const operationId = { operation_id: string };
const tools = [
  {
    name: 'anki_local_begin',
    description: 'Check the local AnkiConnect service and sync the active collection before using it. Only status unavailable allows automatic fallback to the remote Toolkit Anki MCP.',
    inputSchema: schema({ profile: string }),
  },
  {
    name: 'anki_local_read',
    description: 'Read the collection selected by anki_local_begin using an allowlisted AnkiConnect v1 method.',
    inputSchema: schema({
      ...operationId,
      method: { enum: readMethods },
      params: { type: 'object' },
    }, ['operation_id', 'method']),
  },
  {
    name: 'anki_local_write',
    description: 'Apply one allowlisted change to the selected collection and immediately sync it. Inspect uncertain results before retrying any write.',
    inputSchema: schema({
      ...operationId,
      method: { enum: writeMethods },
      params: { type: 'object' },
    }, ['operation_id', 'method', 'params']),
  },
  {
    name: 'anki_local_sync',
    description: 'Check or resume synchronization of this local operation without repeating its write. After an uncertain write, reconcile the collection before using this tool.',
    inputSchema: schema(operationId, ['operation_id']),
  },
];

function localClient(fetchFn, endpoint) {
  const url = new URL(endpoint);
  if (
    url.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.username || url.password || url.search || url.hash
  ) throw new Error('Local Anki requires a loopback HTTP endpoint.');
  let id = 0;
  return async (method, params = {}, timeout = 5000) => {
    const requestId = ++id;
    const response = await fetchFn(url.href, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: requestId, method, params }),
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });
    if (response.status === 404)
      throw new Error('This AnkiConnect installation does not expose API v1. Update the add-on, or explicitly use remote Anki.');
    if (!response.ok)
      throw new Error(`AnkiConnect v1 returned HTTP ${response.status}.`);
    const reply = await response.json().catch(() => null);
    if (reply?.id !== requestId || reply.jsonrpc !== '2.0')
      throw new Error('AnkiConnect v1 is required for verified local synchronization.');
    if (reply.error)
      throw Object.assign(
        new Error(reply.error.message || 'AnkiConnect rejected the operation.'),
        { rejected: true },
      );
    if (!Object.hasOwn(reply, 'result'))
      throw new Error('AnkiConnect did not return a result.');
    return reply.result;
  };
}

export function createLocalAnki({
  fetchFn = fetch,
  endpoint = process.env.CTHU_TOOLKIT_ANKI_LOCAL_URL || defaultEndpoint,
  pollDelay = 500,
  pollLimit = 60,
  deferSync = false,
  includeMedia = false,
} = {}) {
  const request = localClient(fetchFn, endpoint);
  let active;

  async function sync(operation) {
    operation.synced = false;
    if (operation.untrackedSync)
      throw new Error('Check the sync result in Anki before starting another sync. The previous request did not return an operation ID.');
    if (!operation.syncId) {
      // A timed-out request can still launch a sync in Anki.
      operation.untrackedSync = true;
      let handle;
      try {
        handle = await request('collection.sync', {
          session: operation.session,
          includeMedia,
        });
      } catch (error) {
        if (error.rejected) operation.untrackedSync = false;
        throw error;
      }
      if (typeof handle?.operationId !== 'string' || !handle.operationId)
        throw new Error('Anki did not return a sync operation ID.');
      operation.syncId = handle.operationId;
      operation.untrackedSync = false;
    }
    for (let attempt = 0; attempt < pollLimit; attempt += 1) {
      const state = await request('operations.get', { operationId: operation.syncId });
      if (state.method !== 'collection.sync' || state.session !== operation.session)
        throw new Error('The returned sync operation does not match the selected collection.');
      if (state.state === 'waitingForUser')
        return { status: 'waiting_for_user', detail: 'Review the sync prompt in the local Anki app.' };
      if (state.state === 'succeeded' || state.state === 'failed' || state.state === 'cancelled') {
        operation.syncId = undefined;
        if (state.state !== 'succeeded' || state.result?.collectionComplete !== true)
          return { status: 'unverified', detail: state.error?.message || 'Anki did not confirm collection synchronization.' };
        // Completing a full sync can replace the collection and invalidate v1 sessions.
        if (deferSync) {
          const current = await request('collection.get', {});
          if (current?.session !== operation.session || current.profile !== operation.profile)
            return { status: 'unverified', detail: 'Anki changed collections during sync. Reconnect and verify the profile and affected IDs.' };
        }
        operation.synced = true;
        operation.needsSync = false;
        return { status: 'synced', ...(includeMedia ? { mediaComplete: state.result.mediaComplete === true } : {}) };
      }
      if (!['queued', 'running'].includes(state.state))
        throw new Error('Anki returned an unknown sync state.');
      if (attempt + 1 < pollLimit) await delay(pollDelay);
    }
    return { status: 'pending', detail: 'Sync is still running. Check it again with the same operation ID.' };
  }

  const describe = (operation) => ({
    operation_id: operation.id,
    profile: operation.profile,
  });
  const syncResult = async (operation) => {
    try {
      return await sync(operation);
    } catch (error) {
      return { status: 'unverified', detail: error.message };
    }
  };

  async function begin(args) {
    if (active?.needsSync || active?.syncId || active?.untrackedSync)
      return { ...describe(active), status: 'blocked', detail: 'Resolve the current local operation before starting another.' };
    let collection;
    try {
      collection = await request('collection.get', {}, 2000);
    } catch (error) {
      if (error.cause?.code === 'ECONNREFUSED')
        return { status: 'unavailable', detail: 'Local AnkiConnect is not listening.' };
      return { status: 'blocked', detail: error.message };
    }
    if (typeof collection?.profile !== 'string' || typeof collection?.session !== 'string')
      return { status: 'blocked', detail: 'AnkiConnect did not identify the active collection.' };
    if (args.profile && args.profile !== collection.profile)
      return { status: 'blocked', detail: `Anki has the profile ${collection.profile} open.` };
    active = {
      id: randomUUID(), profile: collection.profile, session: collection.session,
      synced: false, needsSync: false,
    };
    if (deferSync) return { ...describe(active), status: 'ready' };
    return { ...describe(active), ...await syncResult(active) };
  }

  return async (name, args = {}) => {
    if (name === 'anki_local_begin') return begin(args);
    const operation = active;
    if (!operation || args.operation_id !== operation.id)
      throw new Error('Start a local Anki operation to get its current operation ID.');
    if (name === 'anki_local_sync')
      return { ...describe(operation), ...await syncResult(operation) };

    const reading = name === 'anki_local_read' && readMethods.includes(args.method);
    const writing = name === 'anki_local_write' && writeMethods.includes(args.method);
    if (!reading && !writing) throw new Error('The requested Anki method is not allowed.');
    if (!operation.synced && !(reading && operation.needsSync))
      throw new Error('Complete and verify local synchronization before continuing.');
    const params = { ...args.params, session: operation.session };
    // Field updates and note creation each have their own narrowly scoped tool path.
    if (args.method === 'notes.update')
      params.patch = { fields: params.patch?.fields };
    if (reading) return request(args.method, params);

    operation.needsSync = true;
    operation.synced = false;
    let mutation;
    try {
      mutation = await request(args.method, params, 15000);
    } catch (error) {
      return { ...describe(operation), write: 'uncertain', detail: error.message };
    }
    const synchronization = await syncResult(operation);
    return { ...describe(operation), mutation, synchronization };
  };
}

async function serve() {
  const run = createLocalAnki();
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of input) {
  if (!line.trim()) continue;
  let message;
  let result;
  let error;
  try {
    message = JSON.parse(line);
    if (!Object.hasOwn(message, 'id')) continue;
    switch (message.method) {
      case 'initialize':
        result = {
          protocolVersion: ['2024-11-05', '2025-03-26', protocol, '2025-11-25']
            .includes(message.params?.protocolVersion) ? message.params.protocolVersion : protocol,
          capabilities: { tools: {} },
          serverInfo: { name: 'CthuAgent Anki Local', version: '1.0.0' },
        };
        break;
      case 'ping':
        result = {};
        break;
      case 'tools/list':
        result = { tools };
        break;
      case 'tools/call': {
        const tool = tools.find(({ name }) => name === message.params?.name);
        if (!tool) throw new Error('Unknown local Anki tool.');
        try {
          const value = await run(tool.name, message.params.arguments);
          result = { content: [{ type: 'text', text: JSON.stringify(value) }] };
        } catch (cause) {
          result = { content: [{ type: 'text', text: cause.message }], isError: true };
        }
        break;
      }
      default:
        error = { code: -32601, message: 'Method not found.' };
    }
  } catch (cause) {
    error = { code: message ? -32602 : -32700, message: cause.message };
  }
  process.stdout.write(`${JSON.stringify({
    jsonrpc: '2.0', id: message?.id ?? null, ...(error ? { error } : { result }),
  })}\n`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await serve();

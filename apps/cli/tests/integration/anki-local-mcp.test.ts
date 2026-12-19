import { expect, test } from 'bun:test';
import { createLocalAnki } from '../../../../ai-toolkit/mcp/anki-local/server.mjs';

test('local Anki uses the configured loopback URL without an API key', async () => {
  const run = createLocalAnki({
    endpoint: 'http://127.0.0.1:8766/api/v1',
    async fetchFn(url, options) {
      expect(url).toBe('http://127.0.0.1:8766/api/v1');
      expect(new Headers(options.headers).has('Authorization')).toBe(false);
      throw new TypeError('fetch failed', {
        cause: Object.assign(new Error(), { code: 'ECONNREFUSED' }),
      });
    },
  });
  expect(await run('anki_local_begin')).toMatchObject({
    status: 'unavailable',
  });
});

function fixture({
  disconnect = false,
  rejectVersion = false,
  writeTimeout = false,
  waitingForUser = false,
} = {}) {
  const calls: { method: string; params: Record<string, unknown> }[] = [];
  let waiting = waitingForUser;
  const run = createLocalAnki({
    pollDelay: 0,
    async fetchFn(url: string, options: RequestInit) {
      expect(url).toBe('http://127.0.0.1:8765/api/v1');
      const { id, method, params } = JSON.parse(String(options.body));
      calls.push({ method, params });
      if (disconnect)
        throw new TypeError('fetch failed', {
          cause: Object.assign(new Error(), { code: 'ECONNREFUSED' }),
        });
      if (rejectVersion) return new Response(null, { status: 404 });
      if (writeTimeout && method === 'notes.create')
        throw new Error('Write response timed out');
      const result = {
        'collection.get': { profile: 'Test profile', session: 'local-session' },
        'collection.sync': { operationId: 'sync-id' },
        'operations.get': {
          method: 'collection.sync',
          session: 'local-session',
          state: waiting ? 'waitingForUser' : 'succeeded',
          result: { collectionComplete: true },
        },
        'notes.create': { id: '123' },
        'notes.getMany': { items: [{ id: '123' }] },
      }[method as string];
      return Response.json({ jsonrpc: '2.0', id, result });
    },
  });
  return {
    run,
    calls,
    finishUserSync: () => {
      waiting = false;
    },
  };
}

test('only an absent local listener allows automatic remote fallback', async () => {
  const offline = fixture({ disconnect: true });
  expect(await offline.run('anki_local_begin')).toMatchObject({
    status: 'unavailable',
  });
  const legacy = fixture({ rejectVersion: true });
  expect(await legacy.run('anki_local_begin')).toMatchObject({
    status: 'blocked',
  });
  const otherProfile = fixture();
  expect(
    await otherProfile.run('anki_local_begin', { profile: 'Other' }),
  ).toMatchObject({ status: 'blocked' });
  expect(otherProfile.calls.map(({ method }) => method)).toEqual([
    'collection.get',
  ]);
});

test('pins the local collection and confirms preflight and post-write sync', async () => {
  const { run, calls } = fixture();
  const operation = await run('anki_local_begin', { profile: 'Test profile' });
  expect(operation.status).toBe('synced');
  const response = await run('anki_local_write', {
    operation_id: operation.operation_id,
    method: 'notes.create',
    params: { session: 'different-session' },
  });
  expect(response).toMatchObject({
    mutation: { id: '123' },
    synchronization: { status: 'synced' },
  });
  expect(calls.map(({ method }) => method)).toEqual([
    'collection.get',
    'collection.sync',
    'operations.get',
    'notes.create',
    'collection.sync',
    'operations.get',
  ]);
  expect(calls[3]?.params.session).toBe('local-session');
  await expect(
    run('anki_local_write', {
      operation_id: operation.operation_id,
      method: 'notes.delete',
    }),
  ).rejects.toThrow('not allowed');
});

test('a native sync prompt pauses activity and resumes the same operation', async () => {
  const { run, calls, finishUserSync } = fixture({ waitingForUser: true });
  const operation = await run('anki_local_begin');
  expect(operation.status).toBe('waiting_for_user');
  const operation_id = operation.operation_id;
  await expect(
    run('anki_local_write', { operation_id, method: 'notes.create' }),
  ).rejects.toThrow('synchronization');
  finishUserSync();
  expect(await run('anki_local_sync', { operation_id })).toMatchObject({
    status: 'synced',
  });
  expect(
    calls.filter(({ method }) => method === 'collection.sync'),
  ).toHaveLength(1);
});

test('an uncertain local write can be read back without repeating the write', async () => {
  const { run, calls } = fixture({ writeTimeout: true });
  const { operation_id } = await run('anki_local_begin');
  const create = { operation_id, method: 'notes.create' };
  expect(await run('anki_local_write', create)).toMatchObject({
    write: 'uncertain',
  });
  await expect(run('anki_local_write', create)).rejects.toThrow(
    'synchronization',
  );
  expect(
    await run('anki_local_read', {
      operation_id,
      method: 'notes.getMany',
      params: { ids: ['123'] },
    }),
  ).toMatchObject({ items: [{ id: '123' }] });
  expect(await run('anki_local_sync', { operation_id })).toMatchObject({
    status: 'synced',
  });
  expect(calls.filter(({ method }) => method === 'notes.create')).toHaveLength(
    1,
  );
});

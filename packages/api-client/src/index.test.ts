import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { type ClientEvent, createApiClient } from './index';

function fixture(name: string) {
  return JSON.parse(
    readFileSync(
      new URL(
        '../../../contracts/openapi/examples/' + name + '.json',
        import.meta.url,
      ),
      'utf8',
    ),
  );
}
it('preserves the operational request body, headers and typed error payload', async () => {
  const body: ClientEvent = fixture('event');
  const api = createApiClient('http://localhost', async (input) => {
    const r = input as Request;
    if (r.method === 'POST') {
      expect(new URL(r.url).pathname).toBe('/api/client-events');
      expect(await r.json()).toEqual(body);
      return Response.json(
        { accepted: true, requestId: 'trace' },
        { status: 202 },
      );
    }
    expect(r.headers.get('X-Request-ID')).toBe('trace');
    return Response.json(fixture('unavailable'), { status: 503 });
  });
  expect((await api.POST('/api/client-events', { body })).data?.accepted).toBe(
    true,
  );
  const res = await api.GET('/health/ready', {
    headers: { 'X-Request-ID': 'trace' },
  });
  expect(res.error?.checks.database?.status).toBe('unavailable');
});

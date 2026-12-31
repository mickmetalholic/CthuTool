import { afterEach, expect, it, vi } from 'vitest';
import { readStatus, report } from './api.server';
import { append, summary, unavailable } from './status';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('bounds history, avoids duplicate SSR entries and retains recovery', () => {
  let history: ReturnType<typeof unavailable>[] = [];
  for (let i = 1; i <= 40; i++)
    history = append(history, { ...unavailable(), checkedAt: i });
  expect(history).toHaveLength(36);
  expect(append(history, history[35])).toBe(history);
  expect(history[0].checkedAt).toBe(5);
  expect(summary(history[0])).toContain('无法连接');
});
it('keeps request IDs isolated across concurrent server calls and hides upstream failures', async () => {
  const ids: string[] = [];
  vi.stubGlobal('fetch', async (r: Request) => {
    ids.push(r.headers.get('x-request-id') ?? '');
    if (r.url.endsWith('ready'))
      return Response.json(
        {
          status: 'unavailable',
          checks: { database: { status: 'unavailable' } },
          private: 'secret',
        },
        { status: 503 },
      );
    return Response.json({ status: 'ok' });
  });
  const [a, b] = await Promise.all([readStatus('a'), readStatus('.bad', 'b')]);
  expect(a.id).toBe('a');
  expect(b.id).toBe('b');
  expect(ids.sort()).toEqual(['a', 'a', 'b', 'b']);
  expect(summary(a)).toBe('数据库不可用');
  expect(JSON.stringify(a)).not.toContain('secret');
});
it('handles timeouts and distinguishes an unconfigured database', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new Error('timeout');
  });
  expect((await readStatus()).live).toBe('failed');
  vi.stubGlobal('fetch', async (r: Request) =>
    Response.json(
      r.url.endsWith('ready')
        ? { status: 'ready', checks: {} }
        : { status: 'ok' },
    ),
  );
  expect(summary(await readStatus())).toBe('API 服务运行正常');
});
it('only forwards opt-in fixed events for same-origin requests', async () => {
  const fetcher = vi.fn(async () =>
    Response.json({ accepted: true }, { status: 202 }),
  );
  vi.stubGlobal('fetch', fetcher);
  const post = (origin: string) =>
    report(
      new Request('https://web/api/diagnostics', {
        method: 'POST',
        headers: { origin, 'X-CthuTool-Event': 'refresh' },
      }),
    );
  vi.stubEnv('WEB_DIAGNOSTICS', '0');
  expect((await post('https://web')).status).toBe(204);
  vi.stubEnv('WEB_DIAGNOSTICS', '1');
  expect((await post('https://untrusted')).status).toBe(403);
  expect(fetcher).not.toHaveBeenCalled();
  expect((await post('https://web')).status).toBe(202);
});

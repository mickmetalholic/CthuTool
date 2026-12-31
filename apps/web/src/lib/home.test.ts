import { afterEach, expect, it, vi } from 'vitest';
import { layout, match, placeholders } from './catalog';
import { links, resources } from './home.server';

vi.mock('@tanstack/react-start/server', () => ({ setResponseHeader: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
});
it('keeps duplicate names on separate hosts and accepts extra groups', () => {
  expect(match(placeholders, 'Hermes')).toHaveLength(4);
  expect(match(placeholders, 'hermes k3s')[0].group).toBe('CTHULHU');
  expect(match(placeholders, '阅读')).toHaveLength(5);
  expect(match(placeholders, 'not-a-service')).toHaveLength(0);
  const groups = layout([
    ...placeholders,
    { ...placeholders[0], group: 'EXTRA' },
  ]).flat();
  expect(groups).toHaveLength(9);
  expect(groups.at(-1)?.group).toBe('EXTRA');
});
it('forwards the window, drops internal fields and rejects executable links', async () => {
  const good = {
    name: 'Media',
    group: 'Media',
    state: 'reachable',
    href: 'https://example.invalid',
    monitor: 'secret',
  };
  vi.stubGlobal('fetch', async (req: Request) => {
    const url = new URL(req.url);
    if (url.pathname === '/api/v1/home')
      return Response.json([good, { ...good, href: 'javascript:alert(1)' }]);
    expect(url.searchParams.get('minutes')).toBe('15');
    return Response.json({
      host: 'LOCAL',
      hosts: ['LOCAL'],
      history: [],
      pods: [],
      cores: [],
      current: { time: 1, cpu: 0 },
      internal: true,
    });
  });
  const result = await links();
  expect(result.services).toHaveLength(1);
  expect(result.services?.[0]).not.toHaveProperty('monitor');
  const snapshot = await resources({ minutes: 15 });
  expect(snapshot.report?.current?.cpu).toBe(0);
  expect(snapshot.report).not.toHaveProperty('internal');
});
it('returns safe fallbacks when the API fails or its schema changes', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ unexpected: true }));
  expect((await links()).services).toBeNull();
  expect((await resources({})).report).toBeNull();
  vi.stubGlobal('fetch', async () => {
    throw Error('no connection');
  });
  expect((await links()).services).toBeNull();
  expect((await resources({})).report).toBeNull();
});

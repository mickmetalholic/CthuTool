import { describe, expect, test } from 'bun:test';
import { probeGateway } from '../../src/domain/doctor-mcp';
import type { HttpFetch } from '../../src/infra/dotfiles/system';

const url = 'https://gateway.test/mcp';
const allowed = ['anki_read', 'obsidian_read'];

function gateway(second: string[], nextCursor?: string) {
  const methods: string[] = [];
  const request: HttpFetch = async (_, init) => {
    if (init?.method === 'DELETE') {
      methods.push('DELETE');
      return new Response(null, { status: 204 });
    }
    const { id, method, params } = JSON.parse(String(init?.body));
    methods.push(method);
    if (method === 'initialize') {
      return Response.json(
        {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2025-06-18',
            capabilities: { tools: {} },
          },
        },
        { headers: { 'Mcp-Session-Id': 'session' } },
      );
    }
    const headers = new Headers(init?.headers);
    if (
      headers.get('mcp-session-id') !== 'session' ||
      headers.has('authorization')
    )
      throw Error('Unexpected session headers');
    if (method === 'notifications/initialized')
      return new Response(null, { status: 202 });
    if (method !== 'tools/list') throw Error('Only discovery is allowed');
    if (!params.cursor)
      return Response.json({
        jsonrpc: '2.0',
        id,
        result: {
          tools: [{ name: allowed[0] }],
          nextCursor: 'p2',
        },
      });
    const reply = {
      jsonrpc: '2.0',
      id,
      result: { tools: second.map((name) => ({ name })), nextCursor },
    };
    return new Response(`data: ${JSON.stringify(reply)}\n\n`, {
      headers: { 'content-type': 'text/event-stream' },
    });
  };
  return { request, methods };
}

describe('Cthu gateway discovery', () => {
  test('compares the full paginated inventory and closes the session without tool calls', async () => {
    const { request, methods } = gateway(['obsidian_read']);
    expect(await probeGateway(url, request, allowed)).toMatchObject({
      tools: allowed,
      verified: 'tools/list',
    });
    expect(methods).toEqual([
      'initialize',
      'notifications/initialized',
      'tools/list',
      'tools/list',
      'DELETE',
    ]);
  });
  test('rejects mismatched tools and repeated cursors and still closes sessions', async () => {
    for (const { request, methods } of [
      gateway([]),
      gateway(['anki_read', 'obsidian_read']),
      gateway(['obsidian_read', 'anki_write']),
      gateway(['obsidian_read'], 'p2'),
    ]) {
      expect(await probeGateway(url, request, allowed)).toBe('incompatible');
      expect(methods.at(-1)).toBe('DELETE');
    }
  });
  test('reports a login challenge separately from a verified inventory', async () => {
    const challenge = async () =>
      new Response(null, {
        status: 401,
        headers: {
          'www-authenticate':
            'Bearer resource_metadata="https://gateway.test/metadata"',
        },
      });
    expect(await probeGateway(url, challenge, allowed)).toBe('oauth_required');
    expect(
      await probeGateway(
        url,
        async () => new Response(null, { status: 403 }),
        allowed,
      ),
    ).toBe('auth_required');
  });
});

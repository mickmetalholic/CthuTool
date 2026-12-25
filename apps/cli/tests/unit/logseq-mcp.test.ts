import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkBearerMcp,
  readBearerCredential,
  removeBearerCredential,
  storeBearerCredential,
} from '../../src/domain/bearer-mcp.mjs';
import {
  logseqServers,
  logseqSettings,
  normalizeLogseqUrl,
} from '../../src/domain/logseq-mcp';
import { readObsidianCredential } from '../../src/domain/obsidian-mcp.mjs';

test('Logseq accepts HTTPS endpoints and rejects embedded authentication and query parameters', () => {
  expect(normalizeLogseqUrl('https://notes.example.org')).toBe(
    'https://notes.example.org/mcp',
  );
  for (const url of [
    'http://notes.example.org/mcp',
    'https:notes.example.org/mcp',
    'https://user:pass@notes.example.org/mcp',
    'https://notes.example.org/mcp?token=private',
    'https://notes.example.org/mcp#private',
  ])
    expect(() => normalizeLogseqUrl(url)).toThrow('HTTPS');
  expect(() =>
    logseqSettings(logseqServers[0], { mcp: { logseq: { reading: false } } }),
  ).toThrow('mcp.logseq.reading.url');
});

test('MCP discovery honors session IDs, SSE and pagination, rejects missing tools and never executes a graph operation', async () => {
  const observed: string[] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const part of req) chunks.push(part);
    const { id, method, params } = JSON.parse(Buffer.concat(chunks).toString());
    observed.push(method);
    if (req.headers.authorization !== 'Bearer test-key') {
      res.writeHead(401).end('private-error-content');
      return;
    }
    const envelope = (result: unknown) =>
      JSON.stringify({ jsonrpc: '2.0', id, result });
    if (method === 'initialize') {
      res
        .writeHead(200, {
          'Content-Type': 'application/json',
          'Mcp-Session-Id': 'fixture-session',
        })
        .end(
          envelope({
            protocolVersion: '2025-06-18',
            capabilities: { tools: {} },
          }),
        );
      return;
    }
    if (
      req.headers['mcp-session-id'] !== 'fixture-session' ||
      req.headers['mcp-protocol-version'] !== '2025-06-18'
    ) {
      res.writeHead(400).end();
      return;
    }
    if (method === 'notifications/initialized') {
      res.writeHead(202).end();
      return;
    }
    if (method !== 'tools/list') {
      res.writeHead(405).end();
      return;
    }
    const result =
      req.url === '/empty'
        ? { tools: [] }
        : params.cursor === 'next'
          ? { tools: [{ name: 'page_lookup' }] }
          : { tools: [{ name: 'graph_search' }], nextCursor: 'next' };
    res
      .writeHead(200, { 'Content-Type': 'text/event-stream' })
      .end(`event: message\ndata: ${envelope(result)}\n\n`);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const { port } = server.address() as AddressInfo;
    const profile = {
      label: 'Logseq Reading',
      command: 'chc config set mcp.logseq.reading.apiKey',
      url: `http://127.0.0.1:${port}/mcp`,
      listTools: true as const,
    };
    expect(await checkBearerMcp(profile, 'test-key')).toEqual([
      'graph_search',
      'page_lookup',
    ]);
    expect(observed).toEqual([
      'initialize',
      'notifications/initialized',
      'tools/list',
      'tools/list',
    ]);
    await expect(checkBearerMcp(profile, 'invalid-token')).rejects.toThrow(
      'rejected the API key',
    );
    await expect(
      checkBearerMcp(
        { ...profile, url: profile.url.replace('/mcp', '/empty') },
        'test-key',
      ),
    ).rejects.toThrow('no tools');
    expect(observed).not.toContain('tools/call');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test.skipIf(process.platform !== 'win32')(
  'credential storage isolates graphs even if they share an endpoint, and preserves Obsidian isolation',
  async () => {
    const home = await mkdtemp(join(tmpdir(), 'cthu-logseq-'));
    const url = 'https://notes.example.invalid/mcp';
    const [reading, tech] = logseqServers.map((server) =>
      logseqSettings(server, {
        mcp: { logseq: { [server.profile]: { url } } },
      }),
    );
    try {
      await storeBearerCredential(home, reading, 'fixture-reading-key');
      expect(await readBearerCredential(home, reading, true)).toBe(true);
      expect(await readBearerCredential(home, tech)).toBeUndefined();
      expect(await readObsidianCredential(home, { url })).toBeUndefined();
      expect(
        await readBearerCredential(home, { ...reading, url: `${url}/other` }),
      ).toBeUndefined();
      await storeBearerCredential(home, tech, 'fixture-tech-key');
      await removeBearerCredential(home, reading);
      expect(await readBearerCredential(home, reading)).toBeUndefined();
      expect(await readBearerCredential(home, tech)).toBe('fixture-tech-key');
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  },
);

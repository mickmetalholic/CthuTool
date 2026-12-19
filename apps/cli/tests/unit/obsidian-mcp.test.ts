import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdtemp, rename, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkObsidianConnection,
  normalizeObsidianRemoteUrl,
  normalizeObsidianUrl,
  obsidianLocalSettings,
  obsidianRemoteSettings,
  readObsidianCredential,
  storeObsidianCredential,
} from '../../src/domain/obsidian-mcp.mjs';

test('Obsidian remote uses the default endpoint unless the user saves an override', () => {
  const expected = 'https://obsidian-mcp.shadowsnexus.com/mcp/';
  expect(obsidianRemoteSettings(undefined)).toEqual({
    url: expected,
    remote: true,
    configuredUrl: false,
  });
  expect(
    obsidianRemoteSettings({
      mcp: {
        obsidian: { remote: { url: 'https://alternative.example.invalid/' } },
      },
    }),
  ).toEqual({
    url: 'https://alternative.example.invalid/mcp/',
    remote: true,
    configuredUrl: true,
  });
  expect(() =>
    normalizeObsidianRemoteUrl('http://example.invalid/mcp/'),
  ).toThrow(/HTTPS/);
});

test('Obsidian defaults to the HTTP MCP endpoint and normalizes loopback base URLs', () => {
  expect(obsidianLocalSettings({}).url).toBe('http://127.0.0.1:27123/mcp/');
  expect(normalizeObsidianUrl('http://127.0.0.1:27123/')).toBe(
    'http://127.0.0.1:27123/mcp/',
  );
  expect(normalizeObsidianUrl('http://localhost:27123')).toBe(
    'http://127.0.0.1:27123/mcp/',
  );
  expect(normalizeObsidianUrl('http://[::1]:27123/mcp')).toBe(
    'http://[::1]:27123/mcp/',
  );
  expect(normalizeObsidianUrl('https://localhost:27124/mcp/')).toBe(
    'https://127.0.0.1:27124/mcp/',
  );
  for (const url of [
    'http://192.168.1.5:27123/',
    'https://example.invalid/mcp/',
    'http://user:token@127.0.0.1:27123/',
    'http://127.0.0.1:27123/vault/',
  ])
    expect(() => normalizeObsidianUrl(url)).toThrow(/loopback/);
});

test('HTTP MCP authentication uses the loopback endpoint without certificate configuration', async () => {
  const messages: string[] = [];
  const server = createServer(async (request, response) => {
    if (
      request.headers.authorization !== 'Bearer fixture-key' ||
      request.url !== '/mcp/'
    ) {
      response.writeHead(401).end();
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    const message = JSON.parse(Buffer.concat(chunks).toString());
    messages.push(message.method);
    if (message.id === undefined) {
      response.writeHead(202).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'fixture', version: '1' },
        },
      }),
    );
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address() as AddressInfo;
    await checkObsidianConnection(
      {
        url: `http://127.0.0.1:${port}/`,
      },
      'fixture-key',
    );
    expect(messages).toEqual(['initialize', 'notifications/initialized']);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('legacy Vault values are only used for credential compatibility', () => {
  const config = { obsidian: { vault: 'legacy' } };
  expect(obsidianLocalSettings(config)).toEqual({
    legacyVault: 'legacy',
    url: 'http://127.0.0.1:27123/mcp/',
    configuredUrl: false,
  });
});

// Windows credentials use DPAPI-encrypted files inside the supplied test home.
// Other platforms use the real system keyring, so this test avoids writing there.
test.skipIf(process.platform !== 'win32')(
  'Obsidian credentials are endpoint scoped and can read the previous Vault-scoped format',
  async () => {
    const home = await mkdtemp(join(tmpdir(), 'chc-obsidian-credential-'));
    try {
      const httpsUrl = 'https://127.0.0.1:27124/mcp/';
      const settings = obsidianLocalSettings({
        mcp: { obsidian: { local: { url: httpsUrl } } },
      });
      const defaultHttp = obsidianLocalSettings({});
      const key = 'fixture-credential';
      await storeObsidianCredential(home, settings, key);
      expect(await readObsidianCredential(home, settings)).toBe(key);
      expect(await readObsidianCredential(home, defaultHttp)).toBeUndefined();
      expect(
        await readObsidianCredential(home, {
          ...settings,
          legacyVault: join(home, 'another-vault'),
        }),
      ).toBe(key);
      expect(
        await readObsidianCredential(home, {
          ...settings,
          url: 'https://127.0.0.1:27125/mcp/',
        }),
      ).toBeUndefined();

      const vault = join(home, 'previous-vault');
      const newId = createHash('sha256').update(settings.url).digest('hex');
      const legacyId = createHash('sha256')
        .update(vault.toLowerCase())
        .update('\0')
        .update(settings.url)
        .digest('hex');
      const credentialFile = (id: string) =>
        join(home, '.cthutool', 'credentials', `cthutool-obsidian-local-${id}`);
      await rename(credentialFile(newId), credentialFile(legacyId));
      const clearedVault = obsidianLocalSettings({
        obsidian: { vault },
        mcp: { obsidian: { local: { url: httpsUrl, vault: null } } },
      });
      expect(await readObsidianCredential(home, clearedVault, true)).toBe(true);
      expect(await readObsidianCredential(home, clearedVault)).toBe(key);
      await storeObsidianCredential(
        home,
        clearedVault,
        'new-endpoint-credential',
      );
      expect(await readObsidianCredential(home, settings)).toBe(
        'new-endpoint-credential',
      );
      expect(await readObsidianCredential(home, clearedVault)).toBe(
        'new-endpoint-credential',
      );
      await storeObsidianCredential(
        home,
        defaultHttp,
        'http-endpoint-credential',
      );
      expect(await readObsidianCredential(home, defaultHttp)).toBe(
        'http-endpoint-credential',
      );
      expect(await readObsidianCredential(home, settings)).toBe(
        'new-endpoint-credential',
      );
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  },
);

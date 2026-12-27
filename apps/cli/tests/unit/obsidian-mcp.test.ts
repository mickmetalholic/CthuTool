import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  normalizeObsidianRemoteUrl,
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

test.skipIf(process.platform !== 'win32')(
  'Remote credentials stay URL scoped after retiring local HTTP',
  async () => {
    const home = await mkdtemp(join(tmpdir(), 'ob-remote-'));
    try {
      const settings = obsidianRemoteSettings({});
      await storeObsidianCredential(home, settings, 'fixture-key');
      expect(await readObsidianCredential(home, settings)).toBe('fixture-key');
      expect(
        await readObsidianCredential(home, {
          url: 'https://example.invalid/mcp/',
        }),
      ).toBeUndefined();
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  },
);

import { afterEach, describe, expect, test } from 'bun:test';
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readObsidianAgentsConfig } from '../../src/domain/obsidian-agents-config';
import { createObsidianAgentsDataPaths } from '../../src/infra/obsidian-agents-paths';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'cthutool-config-'));
  roots.push(root);
  return { root, paths: createObsidianAgentsDataPaths({ dataRoot: root }) };
}

describe('Obsidian path configuration', () => {
  test('resolves the Windows local data root', () => {
    const homeRoot = resolve('home');
    expect(
      createObsidianAgentsDataPaths({ homeRoot, platform: 'win32', env: {} })
        .dataRoot,
    ).toBe(resolve(homeRoot, 'AppData', 'Roaming', 'CthuTool', 'chc'));
  });
  test('reuses a single Vault from duplicate version 2 aliases without rewriting', async () => {
    const { root, paths } = await fixture();
    const vaultPath = join(root, 'vault');
    await mkdir(vaultPath);
    const alias = join(root, 'alias');
    await symlink(
      vaultPath,
      alias,
      process.platform === 'win32' ? 'junction' : 'dir',
    );
    const old = JSON.stringify({
      version: 2,
      defaultProfile: 'unused',
      profiles: {
        first: { vaultPath, sourcePath: join(vaultPath, 'Agents') },
        second: { vaultPath: alias, sourcePath: join(alias, 'Agents') },
      },
    });
    await writeFile(paths.configPath, old);
    const canonical = await realpath(vaultPath);
    expect((await readObsidianAgentsConfig(paths))?.vaults).toEqual([
      { vaultPath: canonical, sourcePath: join(canonical, 'Agents') },
    ]);
    expect(await readFile(paths.configPath, 'utf8')).toBe(old);
  });
  test('rejects conflicting version 2 sources without rewriting', async () => {
    const { root, paths } = await fixture();
    const vaultPath = join(root, 'missing');
    const raw = JSON.stringify({
      version: 2,
      profiles: {
        a: { vaultPath, sourcePath: join(vaultPath, 'Agents') },
        b: { vaultPath, sourcePath: join(vaultPath, 'Other') },
      },
    });
    await writeFile(paths.configPath, raw);
    await expect(readObsidianAgentsConfig(paths)).rejects.toThrow(
      /Conflicting sources.*Agents.*Other/,
    );
    expect(await readFile(paths.configPath, 'utf8')).toBe(raw);
  });
  test('rejects version 1 with the config path and preserves missing entries', async () => {
    const { root, paths } = await fixture();
    await writeFile(
      paths.configPath,
      JSON.stringify({ version: 1, profiles: {} }),
    );
    await expect(readObsidianAgentsConfig(paths)).rejects.toThrow(
      /chc config set obsidian.vault.*Configuration:/,
    );
    const vaultPath = join(root, 'unavailable');
    await writeFile(
      paths.configPath,
      JSON.stringify({
        version: 3,
        vaults: [{ vaultPath, sourcePath: join(vaultPath, 'Agents') }],
      }),
    );
    expect((await readObsidianAgentsConfig(paths))?.vaults[0]?.vaultPath).toBe(
      vaultPath,
    );
  });
});

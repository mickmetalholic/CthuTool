import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readObsidianVault } from './chc-config-store';

const pluginId = 'obsidian-enhancer';
const assets = [
  ['main.bundle.cjs', 'main.js'],
  ['manifest.json', 'manifest.json'],
  ['styles.css', 'styles.css'],
  ['versions.json', 'versions.json'],
] as const;

async function optionalFile(path: string) {
  return readFile(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
}

export async function inspectObsidianEnhancer(home: string) {
  const vault = await readObsidianVault(home);
  if (!vault) return { configured: false as const };
  if (
    !(
      await stat(join(vault, '.obsidian')).catch(() => undefined)
    )?.isDirectory()
  )
    throw new Error(
      'The configured Vault does not contain a .obsidian directory.',
    );
  const directory = join(vault, '.obsidian', 'plugins', pluginId);
  const manifest = await optionalFile(join(directory, 'manifest.json'));
  const installed = manifest
    ? JSON.parse(manifest.toString('utf8'))
    : undefined;
  if (installed && installed.id !== pluginId)
    throw new Error(`Unexpected plugin manifest in ${directory}.`);
  return {
    configured: true as const,
    vault,
    directory,
    installed: Boolean(
      installed && (await optionalFile(join(directory, 'main.js'))),
    ),
    version:
      typeof installed?.version === 'string'
        ? (installed.version as string)
        : undefined,
  };
}

export async function installObsidianEnhancer(home: string, repoRoot: string) {
  const state = await inspectObsidianEnhancer(home);
  if (!state.configured)
    throw new Error(
      'Configure the Vault first with chc config set obsidian.vaultPath <path>.',
    );
  const source = join(repoRoot, 'packages', 'obsidian-enhancer');
  const files = await Promise.all(
    assets.map(
      async ([from, to]) => [to, await readFile(join(source, from))] as const,
    ),
  );
  const manifest = JSON.parse(
    files.find(([name]) => name === 'manifest.json')![1].toString('utf8'),
  );
  if (manifest.id !== pluginId || typeof manifest.version !== 'string')
    throw new Error('The bundled Obsidian Enhancer manifest is invalid.');
  await mkdir(state.directory, { recursive: true });
  for (const [name, content] of files) {
    const path = join(state.directory, name);
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, content, { flag: 'wx' });
      await rename(temporary, path);
    } finally {
      await rm(temporary, { force: true });
    }
  }
  return { directory: state.directory, version: manifest.version as string };
}

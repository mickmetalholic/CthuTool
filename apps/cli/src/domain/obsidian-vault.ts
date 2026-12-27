import { lstat, readdir, readFile, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join, parse, resolve } from 'node:path';

export function registryPath(home: string, platform = process.platform) {
  const env = resolve(home) === resolve(homedir()) ? process.env : {};
  const dir =
    platform === 'win32'
      ? env.APPDATA || join(home, 'AppData', 'Roaming')
      : platform === 'darwin'
        ? join(home, 'Library', 'Application Support')
        : env.XDG_CONFIG_HOME || join(home, '.config');
  return join(dir, 'obsidian', 'obsidian.json');
}

export async function validateVault(path: string) {
  if (!isAbsolute(path) || resolve(path) === parse(resolve(path)).root)
    throw new Error('Enter an absolute Obsidian Vault directory.');
  const root = await realpath(path);
  if (
    !(await lstat(path)).isDirectory() ||
    !(await lstat(join(root, '.obsidian'))).isDirectory()
  )
    throw new Error('Invalid Vault directory.');
  await readdir(root);
  return root;
}

export async function locateVault(
  home: string,
  configured?: string,
  file = registryPath(home),
) {
  if (configured !== undefined) {
    try {
      return { root: await validateVault(configured), saved: true };
    } catch {
      return {
        saved: true,
        reason: 'Configured Vault unavailable or missing .obsidian',
      };
    }
  }
  let registry: { vaults?: Record<string, { path?: string }> };
  try {
    registry = JSON.parse(
      (await readFile(file, 'utf8')).replace(/^\uFEFF/, ''),
    );
  } catch (error) {
    return {
      reason:
        (error as NodeJS.ErrnoException).code === 'ENOENT'
          ? 'No local Vault detected'
          : 'Cannot read Obsidian registry',
    };
  }
  if (!registry?.vaults || typeof registry.vaults !== 'object')
    return { reason: 'Invalid Obsidian registry' };
  const roots = new Set<string>();
  for (const entry of Object.values(registry.vaults)) {
    if (typeof entry?.path !== 'string' || !isAbsolute(entry.path)) continue;
    const root = await validateVault(entry.path).catch(() => undefined);
    if (root) roots.add(root);
    if (roots.size > 1) return { reason: 'Multiple local Vaults detected' };
  }
  const [root] = roots;
  return root ? { root, saved: false } : { reason: 'No local Vault detected' };
}

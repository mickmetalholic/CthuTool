import { randomUUID } from 'node:crypto';
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { toolkitRecord } from '../domain/ai-toolkit';

export function toolkitMissing(error: unknown) {
  return (error as NodeJS.ErrnoException).code === 'ENOENT';
}

export async function readToolkitRecord(path: string) {
  try {
    return toolkitRecord(JSON.parse(await readFile(path, 'utf8')));
  } catch (error) {
    if (toolkitMissing(error)) return undefined;
    throw error;
  }
}

export async function writeToolkitFile(
  path: string,
  data: string | Uint8Array,
  mode?: number,
) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(temporary, data, { mode });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

export function toolkitJson(value: unknown) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

// Windows scanners can briefly hold a handle on a just-written plugin tree.
async function renameToolkitDirectory(source: string, destination: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(source, destination);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (
        process.platform !== 'win32' ||
        attempt >= 5 ||
        (code !== 'EPERM' && code !== 'EBUSY')
      )
        throw error;
      await delay(20 * 2 ** attempt);
    }
  }
}

export async function replaceToolkitDirectory(
  target: string,
  populate: (directory: string) => Promise<unknown>,
  stagingParent = dirname(target),
) {
  await mkdir(dirname(target), { recursive: true });
  const work = await mkdtemp(join(stagingParent, '.cthu-ai-toolkit-'));
  const next = join(work, 'next');
  const previous = join(work, 'previous');
  let backedUp = false;
  try {
    await mkdir(next);
    await populate(next);
    try {
      await renameToolkitDirectory(target, previous);
      backedUp = true;
    } catch (error) {
      if (!toolkitMissing(error)) throw error;
    }
    try {
      await renameToolkitDirectory(next, target);
    } catch (error) {
      if (backedUp) {
        await renameToolkitDirectory(previous, target);
        backedUp = false;
      }
      throw error;
    }
    backedUp = false;
  } finally {
    // Keep the previous directory available if rollback itself failed.
    if (!backedUp) await rm(work, { recursive: true, force: true });
  }
}

export async function deployToolkitDirectory(
  source: string,
  destination: string,
  prepare?: (directory: string) => Promise<void>,
) {
  if (await toolkitDirectoryMatches(destination, await toolkitFiles(source))) {
    await prepare?.(destination);
    return;
  }
  return replaceToolkitDirectory(
    destination,
    async (staging) => {
      await cp(source, staging, { recursive: true });
      await prepare?.(staging);
    },
    dirname(dirname(destination)),
  );
}

export async function toolkitFiles(
  root: string,
  prefix = '',
): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  const directory = join(root, prefix);
  if (!(await lstat(directory)).isDirectory())
    throw new Error(`Expected ordinary directory: ${directory}`);
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [name, bytes] of await toolkitFiles(root, path))
        files.set(name, bytes);
    } else if (entry.isFile()) {
      files.set(path, await readFile(join(root, path)));
    } else {
      throw new Error(`Unsupported entry in toolkit directory: ${path}`);
    }
  }
  return files;
}

export async function toolkitDirectoryMatches(
  directory: string,
  expected: ReadonlyMap<string, Uint8Array>,
) {
  try {
    const current = await toolkitFiles(directory);
    return (
      current.size === expected.size &&
      [...expected].every(([path, bytes]) => current.get(path)?.equals(bytes))
    );
  } catch (error) {
    if (toolkitMissing(error)) return false;
    throw error;
  }
}

// On Windows a host can hold the directory open while still allowing file replacement.
export async function updateToolkitFiles(
  source: string,
  destination: string,
  manifest: string,
  id: string,
) {
  const previous = await toolkitFiles(destination);
  if (JSON.parse(previous.get(manifest)?.toString() ?? '{}').name !== id) {
    throw new Error(`The installed directory does not belong to ${id}`);
  }
  const next = await toolkitFiles(source);
  const changed: string[] = [];
  const paths = new Set([...previous.keys(), ...next.keys()]);
  paths.delete(manifest);
  paths.add(manifest);
  const apply = async (file: string, data: Buffer | undefined) => {
    const path = join(destination, file);
    if (data) {
      // Native MCP manifests can contain local credentials. Replacing them
      // must retain private file permissions during updates and rollbacks.
      const privateConfig = [
        '.mcp.json',
        'mcp_config.json',
        'cordis.patch.yml',
      ].includes(file);
      await writeToolkitFile(path, data, privateConfig ? 0o600 : undefined);
    } else await rm(path, { force: true });
  };
  try {
    for (const file of paths) {
      const data = next.get(file);
      if (data && previous.get(file)?.equals(data)) continue;
      await apply(file, data);
      changed.push(file);
    }
  } catch (error) {
    for (const file of changed.reverse()) await apply(file, previous.get(file));
    throw error;
  }
}

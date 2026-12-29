import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { inspectPath, isSystemName } from './nas-import-paths.mjs';

// Traverse only the requested subtree. Resolve each child before touching it.
export async function inventory(
  source,
  resolve,
  { nasOnly = false, skipDirectory = () => false } = {},
) {
  const root = resolve(source, 'source');
  if (
    (nasOnly && !root.share) ||
    root.native === path.parse(root.native).root ||
    (root.share && !path.relative(root.share, root.native))
  )
    throw new Error(
      'Select a specific folder below the NAS share or a local source below the drive root.',
    );
  const files = [],
    skipped = [];
  async function visit(entry, parts) {
    const info = await inspectPath(entry.native);
    if (info?.isFile() && (parts.length || !nasOnly)) {
      files.push({ ...entry, info, parts });
      return;
    }
    if (!info?.isDirectory())
      throw new Error('Expected a readable directory or regular source file.');
    if (parts.length && skipDirectory(parts.at(-1))) {
      skipped.push(entry.canonical);
      return;
    }
    for (const name of (await readdir(entry.native)).sort()) {
      if (/[\\/]/.test(name)) throw new Error('Ambiguous filename in source.');
      const child = (entry.share ? path.win32 : path).join(
        entry.canonical,
        name,
      );
      if (isSystemName(name)) {
        skipped.push(child);
        continue;
      }
      await visit(resolve(child, 'source'), [...parts, name]);
    }
  }
  await visit(root, []);
  return { files, skipped, root };
}

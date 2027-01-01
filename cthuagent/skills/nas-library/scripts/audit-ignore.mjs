import path from 'node:path';
import { inspectPath } from './nas-import-paths.mjs';
import { textFile } from './media-io.mjs';

export async function ignoreAudit(files, skipped, root, resolve) {
  const markers = [],
    inherited = [];
  // Read only these known marker paths, never enumerate a share or sibling.
  const components = root.canonical.split('\\');
  if (components[3]?.startsWith('03.')) {
    for (let i = 4; i < components.length; i++) {
      for (const name of ['.ignore', '.nomedia', '.plexignore']) {
        const entry = resolve(
          path.win32.join(components.slice(0, i).join('\\'), name),
          'source',
        );
        const info = await inspectPath(entry.native);
        if (info?.isFile()) inherited.push({ ...entry, info });
      }
    }
  }
  for (const file of [...inherited, ...files]) {
    const name = path.win32.basename(file.canonical).toLowerCase();
    if (!['.ignore', '.nomedia', '.plexignore'].includes(name)) continue;
    const row = {
      Path: file.canonical,
      Marker: name,
      Ancestor: inherited.includes(file),
    };
    if (name === '.plexignore') {
      try {
        row.Rules = (await textFile(file, 65536))
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter((x) => x && !x.startsWith('#'));
        row.ReviewEmptyRules = !row.Rules.length;
      } catch (e) {
        row.Error = e.message;
      }
    }
    markers.push(row);
  }
  return {
    Markers: markers,
    Skipped: skipped,
    EffectiveExclusion:
      'Unverified. Compare expected exclusions with each server export.',
  };
}

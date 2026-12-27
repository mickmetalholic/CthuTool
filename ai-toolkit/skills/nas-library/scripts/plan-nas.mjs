import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createNasPathResolver, inspectPath } from './nas-import-paths.mjs';
import { hashFile, runImport } from './import-nas.mjs';
import { inventory } from './walk-nas.mjs';

export async function planImport(options, factory = createNasPathResolver) {
  const resolve = factory();
  if (
    !options.source?.length ||
    options.source.length !== options.destination?.length
  )
    throw new Error('Pair each --source with one --destination in order.');
  const manifest = resolve(options['plan-path'], 'plan');
  if (await inspectPath(manifest.native))
    throw new Error('Use a new local plan file.');
  const Items = [],
    Skipped = [];
  for (const [i, source] of options.source.entries()) {
    const destination = resolve(options.destination[i], 'destination');
    const { root, files, skipped } = await inventory(source, resolve);
    const relative = path.relative(root.native, manifest.native);
    if (
      !relative ||
      (!path.isAbsolute(relative) &&
        relative !== '..' &&
        !relative.startsWith('..' + path.sep))
    )
      throw new Error('Keep the plan outside source folders.');
    Skipped.push(...skipped);
    if (!files.length) throw new Error('No files in the selected source.');
    for (const file of files) {
      const target = resolve(
        path.win32.join(destination.canonical, ...file.parts),
        'destination',
      );
      const Bytes = Number(file.info.size);
      if (!Number.isSafeInteger(Bytes))
        throw new Error('File size exceeds supported range.');
      Items.push({
        Action: 'Copy',
        Source: file.canonical,
        Destination: target.canonical,
        Bytes,
        LastWriteTimeUtc: new Date(Number(file.info.mtimeNs / 1000000n))
          .toISOString()
          .replace(
            'Z',
            String(file.info.mtimeNs % 1000000n).padStart(6, '0') + 'Z',
          ),
        ...(options.hash ? { SourceSha256: await hashFile(file.native) } : {}),
      });
    }
  }
  const plan = { SchemaVersion: 1, Note: options.note ?? '', Skipped, Items };
  await writeFile(manifest.native, JSON.stringify(plan, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  });
  const { result, code } = await runImport(
    { 'plan-path': manifest.native },
    factory,
  );
  return {
    code,
    result: {
      PlanPath: manifest.native,
      Skipped,
      TotalBytes: Items.reduce((n, f) => n + f.Bytes, 0),
      ...result,
    },
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const multiple = { type: 'string', multiple: true };
    const { values } = parseArgs({
      options: {
        source: multiple,
        destination: multiple,
        'plan-path': { type: 'string' },
        hash: { type: 'boolean' },
        note: { type: 'string' },
      },
    });
    const { result, code } = await planImport(values);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = code;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

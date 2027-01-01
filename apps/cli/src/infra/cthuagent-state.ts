import { lstat, readFile, rename } from 'node:fs/promises';
import { join, sep } from 'node:path';
import {
  type ToolkitPaths,
  toolkitId,
  toolkitTargets,
} from '../domain/cthuagent';
import { toolkitMissing, writeToolkitFile } from './cthuagent-files';

const legacyRoot = (home: string) => join(home, '.cthutool', 'ai-toolkit');

async function entry(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if (!toolkitMissing(error)) throw error;
  }
}

// Inspect the previous installation without triggering migration from status or doctor.
export async function installedState(paths: ToolkitPaths) {
  const legacy = legacyRoot(paths.home);
  if (
    paths.state !== join(paths.home, '.cthutool', toolkitId) ||
    (await entry(paths.state)) ||
    !(await entry(legacy))?.isDirectory()
  )
    return paths;
  return { ...paths, state: legacy };
}

// Keep historical artifacts, Git repositories and publication receipts byte-for-byte.
// Only live result paths and directory marketplace registrations need rebasing.
export async function migrateAgentState({ home, state }: ToolkitPaths) {
  const legacy = legacyRoot(home);
  if (state !== join(home, '.cthutool', toolkitId)) return;
  const previous = await entry(legacy);
  if (!previous) return;
  if (!previous.isDirectory() || (await entry(state)))
    throw new Error(
      `Cannot move ${legacy} to ${state}. Check both paths before retrying.`,
    );

  const edits: { path: string; before: string; after: string; mode: number }[] =
    [];
  async function plan(path: string, update: (text: string) => string) {
    const file = await entry(path);
    if (!file) return;
    if (!file.isFile()) throw new Error(`Expected a regular file: ${path}`);
    const before = await readFile(path, 'utf8');
    const after = update(before);
    if (after === before) return;
    JSON.parse(after.replace(/^\uFEFF/, ''));
    edits.push({ path, before, after, mode: file.mode & 0o777 });
  }
  const results = join(legacy, 'results');
  const dir = await entry(results);
  if (dir && !dir.isDirectory())
    throw new Error(`Invalid result directory: ${results}`);
  const prefix = (root: string) => JSON.stringify(root + sep).slice(0, -1);
  for (const target of toolkitTargets) {
    await plan(join(results, `${target}.json`), (text) =>
      text
        .replaceAll(prefix(legacy), () => prefix(state))
        .replaceAll('chc ai-toolkit ', 'chc agent '),
    );
  }
  const market = `claude-code-marketplace-${toolkitId}`;
  for (const name of ['settings.json', 'plugins/known_marketplaces.json']) {
    await plan(join(home, '.claude', name), (text) =>
      text.replaceAll(JSON.stringify(join(legacy, market)), () =>
        JSON.stringify(join(state, market)),
      ),
    );
  }
  await plan(join(home, '.agents', 'plugins', 'marketplace.json'), (text) =>
    text.replace(
      /"\.\/\.cthutool\/ai-toolkit\/artifacts\/(\d+\.\d+\.\d+\/chatgpt-desktop\/codex\/plugins\/cthuagent)"/g,
      '"./.cthutool/cthuagent/artifacts/$1"',
    ),
  );

  const written: typeof edits = [];
  try {
    for (const edit of edits) {
      if ((await readFile(edit.path, 'utf8')) !== edit.before)
        throw new Error(`File changed during migration: ${edit.path}`);
      await writeToolkitFile(edit.path, edit.after, edit.mode);
      written.push(edit);
    }
    if (await entry(state))
      throw new Error(`Destination already exists: ${state}`);
    await rename(legacy, state);
  } catch (error) {
    for (const edit of written.reverse())
      if ((await readFile(edit.path, 'utf8')) === edit.after)
        await writeToolkitFile(edit.path, edit.before, edit.mode);
    throw error;
  }
}

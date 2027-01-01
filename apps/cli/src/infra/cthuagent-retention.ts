import { createHash } from 'node:crypto';
import { lstat, readdir, rmdir, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  isToolkitReleaseVersion,
  type ToolkitPaths,
  type ToolkitTarget,
  toolkitId,
} from '../domain/cthuagent';
import { createCodexConfigPaths } from './codex-config-paths';
import {
  readToolkitRecord,
  toolkitFiles,
  toolkitJson,
  toolkitMissing,
  writeToolkitFile,
} from './cthuagent-files';

async function snapshot(root: string, version: string, target: ToolkitTarget) {
  const parent = join(root, version);
  for (const dir of [root, parent]) {
    if (!(await lstat(dir)).isDirectory())
      throw new Error('Invalid artifact directory');
  }
  const directory = join(parent, target);
  const files = await toolkitFiles(directory);
  const hash = createHash('sha256');
  for (const [name, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    hash.update(JSON.stringify([name, bytes.length])).update(bytes);
  }
  return { directory, files, digest: hash.digest('hex') };
}

async function referenced(
  paths: ToolkitPaths,
  target: ToolkitTarget,
  version: string,
) {
  if (target === 'chatgpt-desktop') {
    // Cached hooks still point to the release's original staging directory.
    const { cacheRoot } = createCodexConfigPaths({
      homeRoot: paths.home,
      repoRoot: paths.state,
    });
    try {
      await lstat(join(cacheRoot, toolkitId, version));
      return true;
    } catch (error) {
      if (toolkitMissing(error)) return false;
      throw error;
    }
  }
  if (target === 'chatgpt-web') {
    const receipt = await readToolkitRecord(
      join(paths.state, 'chatgpt-publication.json'),
    );
    return (
      !isToolkitReleaseVersion(receipt?.version) || receipt.version === version
    );
  }
  if (target === 'deepseek-harness') {
    // A different profile can still install from this local tarball.
    const profiles = join(
      process.env.DSH_HOME || join(paths.home, '.dsh'),
      'profiles',
    );
    for (const entry of await readdir(profiles, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      if (entry.isSymbolicLink()) return true;
      if (!entry.isDirectory()) continue;
      const data = await readToolkitRecord(
        join(profiles, entry.name, 'package.json'),
      );
      if (
        data &&
        [toolkitId, 'cthu-ai-toolkit'].some((id) =>
          JSON.stringify(data).includes(`${id}-${version}.tgz`),
        )
      )
        return true;
    }
  }
  return false;
}

// Only rotate successful builds for this target. Never infer ownership from a
// semver directory alone, or remove a whole release shared with another host.
export async function retainToolkitArtifacts(
  paths: ToolkitPaths,
  target: ToolkitTarget,
  version: string,
) {
  if (!isToolkitReleaseVersion(version)) return;
  const root = join(paths.state, 'artifacts');
  const index = join(paths.state, 'history', `${target}.json`);
  const current = await snapshot(root, version, target).catch((error) => {
    if (toolkitMissing(error)) return undefined;
    throw error;
  });
  if (!current?.files.size) return;
  const history = (await readToolkitRecord(index)) ?? {};
  const previous = Object.keys(history).filter(
    (v) => isToolkitReleaseVersion(v) && v !== version,
  );
  const keep: Record<string, unknown> = { [version]: current.digest };
  for (const [i, old] of previous.entries()) {
    keep[old] = history[old];
    if (i === 0) continue;
    try {
      if (await referenced(paths, target, old)) continue;
      const prior = await snapshot(root, old, target);
      if (prior.digest !== history[old]) continue;
      // Unlink exactly the verified files. Leave unexpected additions alone.
      const dirs = new Set([prior.directory]);
      for (const name of prior.files.keys()) {
        const file = join(prior.directory, name);
        await unlink(file);
        for (
          let dir = dirname(file);
          dir !== prior.directory;
          dir = dirname(dir)
        )
          dirs.add(dir);
      }
      for (const dir of [...dirs].sort((a, b) => b.length - a.length))
        await rmdir(dir);
      delete keep[old];
      await rmdir(dirname(prior.directory)).catch(() => {});
    } catch {
      // A busy directory, missing permission or unverifiable reference must
      // never turn a successful deployment into an installation failure.
    }
  }
  await writeToolkitFile(index, toolkitJson(keep));
}

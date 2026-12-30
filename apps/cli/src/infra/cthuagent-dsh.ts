import { join } from 'node:path';
import { type ToolkitPaths, toolkitRecord } from '../domain/cthuagent';
import { readToolkitRecord } from './cthuagent-files';

// DSH binds its account UI to the official bundle's package name. Installing
// that bundle also lets DSH keep its OAuth grant across CthuAgent upgrades.
export const dshNotion = '@deepseek-ai/dsh-notion';
export const dshNotionSpec = `${dshNotion}@0.4.0-rc.2`;

export async function readDshBundle(
  paths: ToolkitPaths,
  id: string,
  profile = paths.dshProfile,
) {
  const root = join(
    process.env.DSH_HOME || join(paths.home, '.dsh'),
    'profiles',
    profile,
  );
  const directory = join(root, 'node_modules', id);
  const manifest = await readToolkitRecord(join(root, 'package.json'));
  const installed = await readToolkitRecord(join(directory, 'package.json'));
  if (!manifest || !installed || typeof installed.version !== 'string') return;
  const bundles = toolkitRecord(toolkitRecord(manifest.dsh)?.profile)?.bundles;
  return {
    directory,
    version: installed.version,
    enabled: Array.isArray(bundles) && bundles.includes(id),
  };
}

export async function dshNotionStatus(paths: ToolkitPaths) {
  const installed = await readDshBundle(paths, dshNotion);
  return !installed
    ? 'Missing'
    : installed.enabled
      ? 'Configured (OAuth)'
      : 'Disabled';
}

import { lstat, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  isToolkitReleaseVersion,
  type ToolkitPaths,
  toolkitId,
  toolkitRecord,
} from '../domain/ai-toolkit';
import {
  readToolkitRecord,
  toolkitDirectoryMatches,
  toolkitFiles,
  toolkitMissing,
} from './ai-toolkit-files';

export const workSyncHint =
  'Open Claude Work, then run chc ai-toolkit status to recheck synchronization.';

// Claude 3P stores the Work inventory under two opaque profile directories.
// Read only the inventory and the known org plugin, never session contents or
// an arbitrary installPath supplied by an inventory.
async function directories(root: string) {
  if (!(await lstat(root)).isDirectory()) return [];
  return (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, entry.name));
}

export async function claudeWorkSynced(paths: ToolkitPaths, version: unknown) {
  if (!paths.claudeRoot || !isToolkitReleaseVersion(version)) return false;
  const base =
    process.platform === 'darwin'
      ? join(paths.home, 'Library', 'Application Support')
      : (process.platform === 'win32' &&
          paths.home === homedir() &&
          process.env.LOCALAPPDATA) ||
        join(paths.home, 'AppData', 'Local');
  const sessions = join(base, 'Claude-3p', 'local-agent-mode-sessions');
  const deployed = join(paths.claudeRoot, toolkitId);
  try {
    const manifest = await readToolkitRecord(
      join(deployed, '.claude-plugin', 'plugin.json'),
    );
    if (manifest?.name !== toolkitId || manifest.version !== version)
      return false;
    let matched = false;
    for (const account of await directories(sessions)) {
      for (const profile of await directories(account)) {
        const root = join(profile, 'cowork_plugins');
        const info = await lstat(root).catch((error) => {
          if (toolkitMissing(error)) return undefined;
          throw error;
        });
        if (!info?.isDirectory()) continue;
        const inventory = await readToolkitRecord(
          join(root, 'installed_plugins.json'),
        );
        const entries = toolkitRecord(inventory?.plugins)?.[
          `${toolkitId}@org-provisioned`
        ];
        if (!entries) continue;
        // Conflicting profiles or versions do not prove which one is active.
        if (!Array.isArray(entries) || entries.length !== 1) return false;
        const entry = toolkitRecord(entries[0]);
        const copy = join(root, 'org', 'org-provisioned', toolkitId);
        if (
          entry?.version !== version ||
          entry.disabled === true ||
          entry.enabled === false ||
          typeof entry.installPath !== 'string' ||
          resolve(entry.installPath) !== resolve(copy)
        )
          return false;
        for (const dir of [
          join(root, 'org'),
          join(root, 'org', 'org-provisioned'),
        ]) {
          if (!(await lstat(dir)).isDirectory()) return false;
        }
        const files = await toolkitFiles(copy);
        const marker = files.get('.org-plugin-version');
        if (!marker || JSON.parse(marker.toString()).version !== version)
          return false;
        files.delete('.org-plugin-version');
        if (!(await toolkitDirectoryMatches(deployed, files))) return false;
        matched = true;
      }
    }
    return matched;
  } catch {
    // Claude can rewrite its inventory while starting or syncing.
    return false;
  }
}

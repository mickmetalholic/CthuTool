import { execFile } from 'node:child_process';
import { chmod, chown, lstat, mkdir, readdir } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { toolkitId } from '../domain/ai-toolkit';
import { deployToolkitDirectory, toolkitMissing } from './ai-toolkit-files';

const execute = promisify(execFile);
export const macClaudeWorkRoot =
  '/Library/Application Support/Claude/org-plugins';

export function claudeWorkRoot(platform = process.platform) {
  if (platform === 'win32')
    return join(
      process.env.ProgramFiles || 'C:\\Program Files',
      'Claude',
      'org-plugins',
    );
  if (platform === 'darwin') return macClaudeWorkRoot;
  return null;
}

function administratorRequired() {
  return Object.assign(
    new Error('Administrator access is required for Claude Work.'),
    { code: 'EACCES' },
  );
}

async function protectMacPath(
  path: string,
  change: boolean,
  directoryOnly = false,
  reader?: string,
) {
  const info = await lstat(path);
  if (!info.isDirectory() && (directoryOnly || !info.isFile()))
    throw new Error(
      `Expected an ordinary Claude plugin file or directory: ${path}`,
    );
  const privateConfig = info.isFile() && basename(path) === '.mcp.json';
  if (change) {
    await chown(path, 0, 0);
    await chmod(
      path,
      privateConfig
        ? 0o600
        : info.isDirectory() || info.mode & 0o111
          ? 0o755
          : 0o644,
    );
    if (privateConfig) {
      // The organization manifest contains the installing user's MCP credentials.
      // Keep it root-owned and grant read access only to that desktop user.
      await execute('/bin/chmod', ['-N', path]);
      if (reader)
        await execute('/bin/chmod', [
          '+a',
          `user:${reader} allow read,readattr,readextattr,readsecurity`,
          path,
        ]);
    }
  } else if (
    info.uid !== 0 ||
    (info.mode & 0o022) !== 0 ||
    (privateConfig && (info.mode & 0o077) !== 0)
  ) {
    throw administratorRequired();
  }
  return info.isDirectory();
}

async function protectMacTree(path: string, change: boolean, reader?: string) {
  if (await protectMacPath(path, change, false, reader)) {
    for (const entry of await readdir(path))
      await protectMacTree(join(path, entry), change, reader);
  }
}

export async function deployMacClaudeWork(
  source: string,
  destination: string,
  readerUid = process.getuid?.(),
) {
  const root = macClaudeWorkRoot;
  if (destination !== join(root, toolkitId))
    throw new Error('Unexpected macOS Claude Work destination.');
  const administrative = process.geteuid?.() === 0;
  let reader: string | undefined;
  if (administrative && readerUid !== undefined && readerUid !== 0) {
    if (!Number.isSafeInteger(readerUid) || readerUid < 0)
      throw new Error('Invalid desktop user UID.');
    reader = (
      await execute('/usr/bin/id', ['-nu', String(readerUid)])
    ).stdout.trim();
    if (!/^[a-zA-Z0-9_.-]+$/.test(reader))
      throw new Error('Could not resolve the desktop user.');
  }
  // Only the Claude-owned directories are provisioned or reprotected.
  for (const directory of [dirname(root), root]) {
    try {
      await protectMacPath(directory, administrative, true);
    } catch (error) {
      if (!toolkitMissing(error)) throw error;
      if (!administrative) throw administratorRequired();
      await mkdir(directory, { mode: 0o755 });
      await protectMacPath(directory, true, true);
    }
  }
  try {
    await protectMacPath(destination, false, true);
    if (!administrative) await protectMacTree(destination, false);
  } catch (error) {
    if (
      !toolkitMissing(error) &&
      !(administrative && (error as NodeJS.ErrnoException).code === 'EACCES')
    )
      throw error;
    if (!administrative) throw administratorRequired();
  }
  await deployToolkitDirectory(
    source,
    destination,
    administrative
      ? (staging) => protectMacTree(staging, true, reader)
      : undefined,
  );
}

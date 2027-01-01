import { lstat, readFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { isToolkitReleaseVersion, toolkitId } from './domain/cthuagent';
import {
  deployMacClaudeWork,
  macClaudeWorkRoot,
} from './infra/claude-work-directory';
import {
  deployToolkitDirectory,
  toolkitMissing,
} from './infra/cthuagent-files';

// This entry point is launched elevated only for the Claude Work directory copy.
async function deploy() {
  const [encoded, programFiles] = process.argv.slice(2);
  if (
    !encoded ||
    (process.platform !== 'darwin' &&
      (process.platform !== 'win32' ||
        !programFiles ||
        !isAbsolute(programFiles)))
  )
    throw new Error('Invalid Claude Work deployment request.');
  const request = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
  const { source, version } = request;
  if (
    typeof source !== 'string' ||
    !isAbsolute(source) ||
    !isToolkitReleaseVersion(version) ||
    basename(source) !== toolkitId ||
    basename(dirname(source)) !== 'claude-3p' ||
    basename(dirname(dirname(source))) !== version ||
    basename(dirname(dirname(dirname(source)))) !== 'artifacts'
  )
    throw new Error('Invalid staged CthuAgent directory.');
  const manifest = JSON.parse(
    await readFile(join(source, '.claude-plugin', 'plugin.json'), 'utf8'),
  );
  if (manifest.name !== toolkitId || manifest.version !== version)
    throw new Error('Unexpected CthuAgent manifest.');
  if (process.platform === 'darwin') {
    if (process.geteuid?.() !== 0)
      throw new Error('Administrator access is required.');
    if (!Number.isSafeInteger(request.readerUid) || request.readerUid < 1)
      throw new Error('Invalid desktop user UID.');
    await deployMacClaudeWork(
      source,
      join(macClaudeWorkRoot, toolkitId),
      request.readerUid,
    );
    return;
  }
  const claude = join(programFiles, 'Claude');
  const root = join(claude, 'org-plugins');
  const destination = join(root, toolkitId);
  for (const directory of [programFiles, claude, root, destination]) {
    try {
      if (!(await lstat(directory)).isDirectory())
        throw new Error('Expected an ordinary Claude plugin directory.');
    } catch (error) {
      if (!toolkitMissing(error)) throw error;
    }
  }
  await deployToolkitDirectory(source, destination);
}

try {
  await deploy();
} catch {
  process.exitCode = 1;
}

import { lstat, readFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { isToolkitReleaseVersion, toolkitId } from './domain/ai-toolkit';
import {
  deployToolkitDirectory,
  toolkitMissing,
} from './infra/ai-toolkit-files';

// This entry point is launched elevated only for the Claude Work directory copy.
async function deploy() {
  const [encoded, programFiles] = process.argv.slice(2);
  if (
    process.platform !== 'win32' ||
    !encoded ||
    !programFiles ||
    !isAbsolute(programFiles)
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
    throw new Error('Invalid staged Toolkit directory.');
  const manifest = JSON.parse(
    await readFile(join(source, '.claude-plugin', 'plugin.json'), 'utf8'),
  );
  if (manifest.name !== toolkitId || manifest.version !== version)
    throw new Error('Unexpected Toolkit manifest.');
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

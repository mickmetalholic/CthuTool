import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { processOutput } from '../runtime/output';
import { resolveNodeCommand } from './node-command';

const packageName = '@opentui/core';
const version = '0.9.19';
const execute = promisify(execFile);

async function resolveCore(from: string): Promise<string | undefined> {
  try {
    const entry = createRequire(from).resolve(packageName);
    const manifest = JSON.parse(
      await readFile(join(dirname(entry), 'package.json'), 'utf8'),
    );
    return manifest.version === version ? entry : undefined;
  } catch {
    return undefined;
  }
}

// A linked CLI checkout may have no node_modules. Install just the native UI
// runtime into a versioned user cache, leaving the committed CLI bundle portable.
export async function loadOpenTui(
  allowInstall = true,
): Promise<typeof import('@opentui/core')> {
  const local = await resolveCore(import.meta.url);
  if (local) return import(pathToFileURL(local).href);

  const cache = join(homedir(), '.cthutool', 'runtime', 'opentui');
  const directory = join(cache, version);
  const resolveCached = () => resolveCore(join(directory, 'package.json'));
  const cached = await resolveCached();
  if (cached) return import(pathToFileURL(cached).href);
  if (!allowInstall)
    throw new Error('OpenTUI is not installed in the local runtime cache.');

  await mkdir(cache, { recursive: true });
  const staging = await mkdtemp(join(cache, 'install-'));
  processOutput.stderr.write('Preparing the interactive terminal interface…\n');
  try {
    const command = resolveNodeCommand('npm', [
      'install',
      '--prefix',
      staging,
      '--no-save',
      '--no-package-lock',
      '--ignore-scripts',
      '--omit=dev',
      '--include=optional',
      '--no-audit',
      '--no-fund',
      `${packageName}@${version}`,
    ]);
    await execute(command.command, command.args, {
      windowsHide: true,
      timeout: 120_000,
    });
    if (!(await resolveCore(join(staging, 'package.json'))))
      throw new Error('The OpenTUI installation is incomplete.');
    try {
      await rename(staging, directory);
    } catch (error) {
      if (!(await resolveCached())) throw error;
    }
  } finally {
    if (dirname(resolve(staging)) === resolve(cache))
      await rm(staging, { recursive: true, force: true });
  }
  const entry = await resolveCached();
  if (!entry) throw new Error('The OpenTUI runtime could not be located.');
  return import(pathToFileURL(entry).href);
}

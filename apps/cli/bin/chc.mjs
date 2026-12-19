#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const cliRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const entrypoint = join(cliRoot, 'dist', 'index.js');
const args = process.argv.slice(2);
const interactiveTui =
  (args[0] === 'doctor' ||
    (args[0] === 'config' &&
      (!args[1] || args[1].startsWith('-') || args[1] === 'menu')) ||
    (args[0] === 'ai-toolkit' && ['status', 'distribute'].includes(args[1]))) &&
  process.stdin.isTTY &&
  process.stdout.isTTY &&
  process.env.TERM !== 'dumb' &&
  !args.some((arg) =>
    /^(?:--json|--quiet|--no-interactive)(?:=true)?$/.test(arg),
  );

const [major, minor] = process.versions.node.split('.').map(Number);
if (major !== 26 || minor < 4) {
  process.stderr.write(
    `CHC requires Node 26.4 or later in the 26.x release line; found ${process.version}. Upgrade Node and rerun the installer.\n`,
  );
  process.exitCode = 1;
} else if (!existsSync(entrypoint)) {
  process.stderr.write(
    'Failed to start chc. Missing apps/cli/dist/index.js; run pnpm --filter @cthutool/cli build first.\n',
  );
  process.exitCode = 1;
} else if (interactiveTui && !process.execArgv.includes('--experimental-ffi')) {
  const child = spawn(
    process.execPath,
    [
      ...process.execArgv,
      '--experimental-ffi',
      '--disable-warning=ExperimentalWarning',
      process.argv[1],
      ...args,
    ],
    { stdio: 'inherit' },
  );
  // The child owns the terminal, including cleanup on Ctrl+C and termination.
  const ignoreInterrupt = () => {};
  process.on('SIGINT', ignoreInterrupt);
  try {
    process.exitCode = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) =>
        resolve(code ?? (signal === 'SIGINT' ? 130 : 1)),
      );
    });
  } finally {
    process.off('SIGINT', ignoreInterrupt);
  }
} else {
  if (interactiveTui && process.execArgv.includes('--experimental-ffi')) {
    // Let Node emit its FFI warning before OpenTUI attaches terminal listeners.
    await import('node:ffi').catch(() => {});
    await new Promise((resolve) => setImmediate(resolve));
  }
  await import(pathToFileURL(entrypoint).href);
}

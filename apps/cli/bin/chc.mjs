#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const cliRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const entrypoint = join(cliRoot, 'dist', 'index.js');
const args = process.argv.slice(2);
const json = args.includes('--json') || args.includes('--json=true');
const interactiveTui =
  (args[0] === 'doctor' ||
    (args[0] === 'dotfiles' && (!args[1] || args[1].startsWith('-'))) ||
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
function startupError(code, message) {
  if (json)
    process.stdout.write(
      `${JSON.stringify({ ok: false, error: { code, message } })}\n`,
    );
  else process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

if (major !== 26 || minor < 4) {
  startupError(
    'unsupported_node',
    `CHC requires Node 26.4 or later in the 26.x release line; found ${process.version}. Upgrade Node and rerun the installer.`,
  );
} else if (!existsSync(entrypoint)) {
  startupError(
    'missing_bundle',
    'Failed to start chc. Missing apps/cli/dist/index.js; run pnpm --filter @cthutool/cli build first.',
  );
} else if (interactiveTui && !process.execArgv.includes('--experimental-ffi')) {
  const child = spawn(
    process.execPath,
    [...process.execArgv, '--experimental-ffi', process.argv[1], ...args],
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
  if (interactiveTui) {
    // Prime FFI synchronously before OpenTUI captures warnings in its console.
    // Limit the filter to this one built-in and restore it before running CHC.
    const emitWarning = process.emitWarning;
    process.emitWarning = function (message, type, ...rest) {
      if (
        type === 'ExperimentalWarning' &&
        message ===
          'FFI is an experimental feature and might change at any time'
      )
        return;
      return emitWarning.call(this, message, type, ...rest);
    };
    try {
      process.getBuiltinModule('node:ffi');
    } finally {
      process.emitWarning = emitWarning;
    }
  }
  await import(pathToFileURL(entrypoint).href);
}

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { lstatSync, mkdirSync, realpathSync, unlinkSync } from 'node:fs';
import { createConnection, createServer } from 'node:net';
import { text } from 'node:stream/consumers';

const windows = process.platform === 'win32';
const root = realpathSync(process.cwd());
const key = createHash('sha256').update(root.toLowerCase()).digest('hex');
const endpoint = windows
  ? `\\\\.\\pipe\\cthutool-${key}`
  : '.turbo/dev-stack.sock';
const stopCommand = 'X';

// Only the launcher owns the child process. A second terminal never kills a
// saved PID or assumes that a process listening on a default port is ours.
async function request(action) {
  const client = createConnection(endpoint);
  try {
    await once(client, 'connect');
  } catch (error) {
    if (error.code === 'ENOENT') return;
    if (!windows && error.code === 'ECONNREFUSED') {
      // A crashed Unix launcher can leave its socket behind.
      if (
        ['start', 'restart'].includes(action) &&
        lstatSync(endpoint).isSocket()
      ) {
        unlinkSync(endpoint);
      }
      return;
    }
    throw error;
  }
  client.write(action === 'stop' || action === 'restart' ? stopCommand : '?');
  const reply = await text(client);
  if (!reply || reply.startsWith('Error:')) {
    throw new Error(reply || 'Lost connection to the stack launcher.');
  }
  return reply;
}

function stopWatchers(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (windows) {
    const result = spawnSync(
      'taskkill',
      ['/PID', String(child.pid), '/T', '/F'],
      {
        windowsHide: true,
        encoding: 'utf8',
      },
    );
    if (result.status !== 0) throw result.error ?? new Error(result.stderr);
  } else {
    process.kill(-child.pid, 'SIGINT');
  }
}

async function start() {
  let phase;
  let watchers;
  let stopping = false;
  const finished = Promise.withResolvers();

  function stop() {
    if (stopping) return;
    // Let database preparation and migrations finish before taking it down.
    if (watchers) stopWatchers(watchers);
    stopping = true;
  }

  const server = createServer((socket) => {
    socket.on('error', () => socket.destroy());
    socket.once('data', (data) => {
      if (data.toString() !== stopCommand) {
        socket.end(stopping ? 'Stopping stack' : phase);
        return;
      }
      try {
        stop();
        finished.promise.then((reply) => socket.end(reply));
      } catch (error) {
        socket.end('Error: ' + error.message);
      }
    });
  });
  if (!windows) mkdirSync('.turbo', { recursive: true });
  server.listen(endpoint);
  await once(server, 'listening');
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  async function run(script, description) {
    phase = description;
    const child = spawn('pnpm ' + script, {
      shell: true,
      stdio: 'inherit',
      detached: !windows,
      windowsHide: true,
    });
    if (script === 'dev:web') watchers = child;
    const [code] = await once(child, 'exit');
    watchers = undefined;
    if (code !== 0 && !(stopping && script === 'dev:web')) {
      throw new Error(`pnpm ${script} failed. Check the stack terminal.`);
    }
  }

  async function runStack() {
    await run('db:start', 'Starting PostgreSQL');
    try {
      if (!stopping) await run('db:migrate', 'Applying migrations');
      if (!stopping) await run('dev:web', 'Running Web and API watchers');
    } finally {
      await run('db:down', 'Stopping PostgreSQL');
    }
  }

  try {
    await runStack();
    finished.resolve('Stack stopped.');
  } catch (error) {
    finished.resolve('Error: ' + error.message);
    throw error;
  } finally {
    server.close();
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
  }
}

async function main(action) {
  if (!['start', 'restart', 'stop', 'status'].includes(action)) {
    throw new Error('Expected start, restart, stop or status.');
  }
  const launch = action === 'start' || action === 'restart';
  const current = await request(action);
  if (current) console.log(current);
  if (!launch) {
    if (!current) console.log('No managed stack running in this worktree.');
    return;
  }
  if (action === 'start' && current) return;
  await start();
}

main(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

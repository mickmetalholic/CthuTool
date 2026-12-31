import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseEnv, promisify } from 'node:util';
import { afterEach, expect, it, vi } from 'vitest';
import { prepareLocalDatabase } from '../../scripts/prepare-dev-stack.mjs';

const temporary: string[] = [];
function checkout() {
  const dir = mkdtempSync(join(tmpdir(), 'cthutool-dev-'));
  temporary.push(dir);
  copyFileSync('apps/api/.env.example', join(dir, '.env.example'));
  return dir;
}
afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true });
});

it('initializes private settings once and isolates database volumes between worktrees', () => {
  const a = checkout();
  const b = checkout();
  prepareLocalDatabase(a, {});
  prepareLocalDatabase(b, {});
  const first = readFileSync(join(a, '.env'), 'utf8');
  const left = parseEnv(first);
  const right = parseEnv(readFileSync(join(b, '.env'), 'utf8'));
  expect(left.POSTGRES_PASSWORD).toMatch(/^[a-f0-9]{48}$/);
  expect(left.POSTGRES_PASSWORD).not.toBe(right.POSTGRES_PASSWORD);
  expect(left.COMPOSE_PROJECT_NAME).toMatch(/^cthutool-[a-f0-9]+$/);
  expect(left.COMPOSE_PROJECT_NAME).not.toBe(right.COMPOSE_PROJECT_NAME);
  prepareLocalDatabase(a, {});
  expect(readFileSync(join(a, '.env'), 'utf8')).toBe(first);
});

it('leaves custom settings intact and stops before migrating an external database', () => {
  const dir = checkout();
  const path = join(dir, '.env');
  const database = 'postgres://example.invalid/custom';
  prepareLocalDatabase(dir, {});
  expect(() => prepareLocalDatabase(dir, { DATABASE_URL: database })).toThrow(
    'dev:stack',
  );
  expect(() => prepareLocalDatabase(dir, { POSTGRES_PORT: '5433' })).toThrow(
    'dev:stack',
  );
  const custom = readFileSync(path, 'utf8').replace(
    /^DATABASE_URL=.*$/m,
    'DATABASE_URL=' + database,
  );
  writeFileSync(path, custom);
  expect(() => prepareLocalDatabase(dir, {})).toThrow('dev:stack');
  expect(readFileSync(path, 'utf8')).toBe(custom);
});

it('refuses an unedited sample password', () => {
  const dir = checkout();
  copyFileSync(join(dir, '.env.example'), join(dir, '.env'));
  expect(() => prepareLocalDatabase(dir, {})).toThrow('POSTGRES_PASSWORD');
});

it('provides English Codex actions backed by repository scripts', () => {
  const file = readFileSync('.codex/environments/environment.toml', 'utf8');
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  const actions = file.split('[[actions]]').slice(1);
  expect(actions.map((entry) => entry.match(/name = "(.+)"/)?.[1])).toEqual([
    'Start Stack',
    'Stop Stack',
    'Restart Stack',
    'Stack Status',
    'Start Database',
    'Stop Database',
  ]);
  for (const entry of actions) {
    const command = entry.match(/command = "pnpm (.+)"/)?.[1];
    expect(scripts[command ?? '']).toBeTruthy();
  }
});

it('controls only this worktree and waits for shutdown before restarting', async () => {
  const dir = checkout();
  const other = checkout();
  const launcher = resolve('scripts/dev-stack.mjs');
  const log = join(dir, 'steps');
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({
      private: true,
      scripts: Object.fromEntries(
        ['db:start', 'db:migrate', 'dev:web', 'db:down'].map((name) => [
          name,
          'node fixture.cjs ' + name,
        ]),
      ),
    }),
  );
  writeFileSync(
    join(dir, 'fixture.cjs'),
    `
    const fs = require('node:fs');
    fs.appendFileSync('steps', process.argv[2] + '\\n');
    if (process.argv[2] === 'dev:web') setInterval(() => {}, 500);
  `,
  );
  const control = async (action: string, cwd = dir) => {
    const result = await promisify(execFile)(
      process.execPath,
      [launcher, action],
      { cwd },
    );
    return result.stdout;
  };
  const launch = (action: string) => {
    const child = spawn(process.execPath, [launcher, action], {
      cwd: dir,
      stdio: 'inherit',
    });
    return once(child, 'exit');
  };
  const cycle = 'db:start\ndb:migrate\ndev:web\n';
  const waitForLog = (expected: string) =>
    vi.waitFor(
      () => {
        expect(readFileSync(log, 'utf8')).toBe(expected);
      },
      { timeout: 15000, interval: 100 },
    );
  try {
    const first = launch('start');
    await waitForLog(cycle);
    expect(await control('stop', other)).toContain('No managed stack');
    expect(await control('status')).toContain('Running Web and API');
    expect(await control('start')).toContain('Running Web and API');
    const second = launch('restart');
    await waitForLog(cycle + 'db:down\n' + cycle);
    expect((await first)[0]).toBe(0);
    expect(await control('stop')).toContain('Stack stopped');
    expect((await second)[0]).toBe(0);
    expect(readFileSync(log, 'utf8')).toBe((cycle + 'db:down\n').repeat(2));
    expect(await control('stop')).toContain('No managed stack');
  } finally {
    await control('stop');
  }
}, 45000);

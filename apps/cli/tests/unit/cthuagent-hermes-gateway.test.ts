import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withHermesGatewayPaused } from '../../src/infra/cthuagent-hermes-gateway';
import type { Run } from '../../src/infra/cthuagent-installers';

let profile: string;
beforeEach(async () => {
  profile = await mkdtemp(join(tmpdir(), 'hermes gateway '));
});
afterEach(async () => {
  await rm(profile, { recursive: true, force: true });
});

async function fixture(
  initial = 'enabled',
  running = true,
  fail: string[] = [],
) {
  const events: string[] = [];
  const pidFile = join(profile, 'gateway.pid');
  const start = () =>
    writeFile(
      pidFile,
      JSON.stringify({
        kind: 'hermes-gateway',
        pid: process.pid,
        hermes_home: profile,
      }),
    );
  if (running) await start();
  const run: Run = async (command, args) => {
    const task = command === 'powershell.exe';
    if (!task) expect([command, args[0]]).toEqual(['hermes', 'gateway']);
    const action = task
      ? args.at(-1)?.match(/\$action = '(\w+)'/)?.[1]
      : args[1];
    if (!action) throw new Error('Unknown action');
    events.push(action);
    if (fail.includes(action))
      return { code: 1, stdout: '', stderr: `failed ${action}` };
    if (action === 'stop' && !fail.includes('still running')) await rm(pidFile);
    if (action === 'start' && !fail.includes('still stopped')) await start();
    const stdout =
      action === 'status'
        ? initial
        : action === 'pause'
          ? 'disabled'
          : 'enabled';
    return { code: 0, stdout, stderr: '' };
  };
  const apply = async () => {
    events.push('install');
    if (fail.includes('install')) throw new Error('failed install');
    return 'installed';
  };
  const upgrade = (watchdogProfile = profile) =>
    withHermesGatewayPaused(profile, run, apply, undefined, {
      watchdogProfile,
      timeoutMs: 0,
    });
  return { events, upgrade, pidFile };
}

test('watchdog stays paused through Gateway recovery, even on install failure', async () => {
  for (const fail of [[], ['install']]) {
    const { events, upgrade } = await fixture('enabled', true, fail);
    if (fail.length) await expect(upgrade()).rejects.toThrow('failed install');
    else expect(await upgrade()).toBe('installed');
    expect(events).toEqual([
      'status',
      'pause',
      'stop',
      'install',
      'start',
      'resume',
    ]);
  }
});

test('leave a stopped Gateway and absent or disabled watchdog alone', async () => {
  for (const initial of ['absent', 'disabled', 'enabled']) {
    const { events, upgrade } = await fixture(initial, false);
    await upgrade();
    expect(events).toEqual(
      initial === 'enabled'
        ? ['status', 'pause', 'install', 'resume']
        : ['status', 'install'],
    );
  }
});

test('other profiles do not touch the Windows watchdog', async () => {
  const { events, upgrade } = await fixture();
  await upgrade(join(profile, 'other'));
  expect(events).toEqual(['stop', 'install', 'start']);
});

test('do not replace the plugin when the watchdog or Gateway cannot be paused', async () => {
  for (const failure of ['status', 'pause', 'stop', 'still running']) {
    const { events, upgrade } = await fixture('enabled', true, [failure]);
    await expect(upgrade()).rejects.toThrow();
    expect(events).not.toContain('install');
    expect(events).not.toContain('start');
    if (failure === 'pause') expect(events).not.toContain('stop');
    if (failure !== 'status') expect(events.at(-1)).toBe('resume');
  }
});

test('report failed startup checks and restore the watchdog independently', async () => {
  const { events, upgrade } = await fixture('enabled', true, ['still stopped']);
  await expect(upgrade()).rejects.toThrow(
    'Timed out verifying hermes gateway start',
  );
  expect(events.at(-1)).toBe('resume');
  const combined = await fixture('enabled', true, [
    'install',
    'start',
    'resume',
  ]);
  await expect(combined.upgrade()).rejects.toThrow(
    /failed install.*failed start.*failed resume/,
  );
});

test('reject unrelated PID records and overlapping maintenance', async () => {
  const { events, upgrade, pidFile } = await fixture();
  await writeFile(
    pidFile,
    JSON.stringify({
      kind: 'hermes-gateway',
      pid: process.pid,
      hermes_home: join(profile, 'other'),
    }),
  );
  await expect(upgrade()).rejects.toThrow('ownership');
  expect(events).not.toContain('stop');
  await rm(pidFile);
  await withHermesGatewayPaused(
    profile,
    async () => {
      throw new Error('Unexpected command');
    },
    async () => {
      await expect(upgrade()).rejects.toThrow('already in progress');
    },
  );
});

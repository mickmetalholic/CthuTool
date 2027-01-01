import { mkdir, rmdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { readToolkitRecord } from './cthuagent-files';
import type { Run } from './cthuagent-installers';

const taskName = 'HermesGatewayWatchdog';

// The machine watchdog owns the default Windows profile only. Its hidden
// launcher waits for the check to finish, so GetInstances also covers a tick
// that started immediately before we disabled its trigger.
async function watchdog(run: Run, action: 'status' | 'pause' | 'resume') {
  const script = String.raw`
$ErrorActionPreference = 'Stop'
$action = '${action}'
$scheduler = New-Object -ComObject Schedule.Service
$scheduler.Connect()
$root = $scheduler.GetFolder('\')
$task = $root.GetTasks(1) | Where-Object { $_.Name -eq '${taskName}' }
if (-not $task) {
  if ($action -eq 'status') { 'absent'; exit 0 }
  throw 'Watchdog disappeared'
}
if ($action -ne 'status') {
  $task.Enabled = ($action -eq 'resume')
  $task = $root.GetTask('${taskName}')
  if ($task.Enabled -ne ($action -eq 'resume')) { throw 'Watchdog state did not change' }
}
if (-not $task.Enabled) {
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  while ($task.GetInstances(0).Count -gt 0) {
    if ([DateTime]::UtcNow -ge $deadline) { throw 'Watchdog is still running' }
    Start-Sleep -Milliseconds 500
  }
}
if ($task.Enabled) { 'enabled' } else { 'disabled' }
`;
  const result = await run('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    script,
  ]);
  const state = result.stdout.trim();
  const expected = action === 'pause' ? 'disabled' : 'enabled';
  if (
    result.code !== 0 ||
    (action === 'status'
      ? !['enabled', 'disabled', 'absent'].includes(state)
      : state !== expected)
  )
    throw new Error(
      `${taskName} ${action} failed. ${result.stderr.trim() || state}`,
    );
  return state;
}

async function gatewayRunning(profile: string) {
  const record = await readToolkitRecord(join(profile, 'gateway.pid'));
  if (!record) return false;
  const pid = record.pid;
  if (
    record.kind !== 'hermes-gateway' ||
    typeof pid !== 'number' ||
    !Number.isSafeInteger(pid) ||
    pid <= 0 ||
    (typeof record.hermes_home === 'string' &&
      relative(profile, record.hermes_home))
  )
    throw new Error(`Cannot verify Hermes Gateway ownership in ${profile}`);
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false;
    throw error;
  }
}

async function changeGateway(
  profile: string,
  run: Run,
  action: 'stop' | 'start',
  timeoutMs: number,
) {
  const result = await run('hermes', ['gateway', action]);
  if (result.code !== 0)
    throw new Error(
      `hermes gateway ${action} failed. ${(result.stderr || result.stdout).trim().slice(-800)}`,
    );
  const deadline = performance.now() + timeoutMs;
  while ((await gatewayRunning(profile)) !== (action === 'start')) {
    if (performance.now() >= deadline)
      throw new Error(`Timed out verifying hermes gateway ${action}`);
    await delay(300);
  }
}

export async function withHermesGatewayPaused<T>(
  profile: string,
  run: Run,
  upgrade: () => Promise<T>,
  progress?: (phase: string) => void,
  options: { watchdogProfile?: string; timeoutMs?: number } = {},
): Promise<T> {
  const watchdogProfile =
    options.watchdogProfile ??
    (process.platform === 'win32' && process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, 'hermes')
      : undefined);
  const timeout = options.timeoutMs ?? 30_000;
  const lock = join(profile, '.cthuagent-upgrade.lock');
  try {
    await mkdir(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new Error(`Hermes upgrade already in progress. Check ${lock}`);
    throw error;
  }
  let resumeWatchdog = false;
  let restartGateway = false;
  let result!: T;
  const failures: string[] = [];
  const message = (error: unknown) =>
    error instanceof Error ? error.message : String(error);
  // Allow an interrupted installer to unwind before exiting with a disabled task.
  const interrupted = () => {
    if (!failures.length) failures.push('Hermes upgrade interrupted');
  };
  process.on('SIGINT', interrupted);
  process.on('SIGTERM', interrupted);
  try {
    if (
      watchdogProfile &&
      !relative(profile, watchdogProfile) &&
      (await watchdog(run, 'status')) === 'enabled'
    ) {
      progress?.('Pausing Hermes watchdog');
      resumeWatchdog = true;
      await watchdog(run, 'pause');
    }
    if (!failures.length && (await gatewayRunning(profile))) {
      progress?.('Stopping Hermes Gateway');
      restartGateway = true;
      await changeGateway(profile, run, 'stop', timeout);
    }
    if (!failures.length) {
      progress?.('Upgrading Hermes plugin');
      result = await upgrade();
    }
  } catch (error) {
    failures.push(message(error));
  } finally {
    try {
      if (restartGateway && !(await gatewayRunning(profile))) {
        try {
          progress?.('Restoring Hermes Gateway');
        } catch (error) {
          failures.push(message(error));
        }
        await changeGateway(profile, run, 'start', timeout);
      }
    } catch (error) {
      failures.push(
        `Could not restore Hermes Gateway. ${message(error)}. Check hermes gateway status.`,
      );
    }
    try {
      if (resumeWatchdog) await watchdog(run, 'resume');
    } catch (error) {
      failures.push(`Check ${taskName} in Task Scheduler. ${message(error)}`);
    } finally {
      process.off('SIGINT', interrupted);
      process.off('SIGTERM', interrupted);
      await rmdir(lock);
    }
  }
  if (failures.length) throw new Error(failures.join(' '));
  return result;
}

import { execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { type ToolkitPlan, toolkitId } from '../domain/ai-toolkit';
import { getCliRuntimeRoot } from '../domain/self-update-manager';
import { deployToolkitDirectory } from './ai-toolkit-files';
import { claudeWorkRoot, deployMacClaudeWork } from './claude-work-directory';

const execute = promisify(execFile);
const quotePowerShell = (value: string) => `'${value.replaceAll("'", "''")}'`;
const encodedCommand = (value: string) =>
  Buffer.from(value, 'utf16le').toString('base64');

export function isClaudeWorkProtectedDestination(destination: string) {
  const root = claudeWorkRoot();
  if (!root) return false;
  const expected = join(root, toolkitId);
  return process.platform === 'win32'
    ? resolve(destination).toLowerCase() === resolve(expected).toLowerCase()
    : resolve(destination) === expected;
}

async function deployWorkDirectory(source: string, destination: string) {
  if (
    process.platform === 'darwin' &&
    isClaudeWorkProtectedDestination(destination)
  )
    return deployMacClaudeWork(source, destination);
  return deployToolkitDirectory(source, destination);
}

export async function deployClaudeWork(
  plan: ToolkitPlan,
  allowElevation: boolean,
  reportProgress?: (message: string) => void,
  operations = {
    deploy: deployWorkDirectory,
    elevate: elevateClaudeWorkDeployment,
    isProtected: isClaudeWorkProtectedDestination,
  },
) {
  try {
    await operations.deploy(plan.directory, plan.destination);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (
      !allowElevation ||
      !['EACCES', 'EPERM'].includes(code ?? '') ||
      !operations.isProtected(plan.destination)
    )
      throw error;
    reportProgress?.('Claude Work · waiting for administrator approval');
    await operations.elevate(plan);
  }
}

export async function elevateClaudeWorkDeployment(plan: ToolkitPlan) {
  if (
    plan.target !== 'claude-3p' ||
    !isClaudeWorkProtectedDestination(plan.destination)
  )
    throw new Error(
      'Administrator deployment requires the standard Claude Work plugin directory.',
    );
  const helper = join(
    getCliRuntimeRoot(),
    'apps',
    'cli',
    'dist',
    'claude-work-deploy.js',
  );
  const payload = Buffer.from(
    JSON.stringify({
      source: plan.directory,
      version: plan.version,
      readerUid: process.platform === 'darwin' ? process.getuid?.() : undefined,
    }),
  ).toString('base64');
  if (process.platform === 'darwin') {
    // Use the system authentication dialog without elevating CHC, Code, or the TUI.
    const script = [
      'on run argv',
      'set deployCommand to "/usr/bin/env -u NODE_OPTIONS -u NODE_PATH " & quoted form of (item 1 of argv) & " " & quoted form of (item 2 of argv) & " " & quoted form of (item 3 of argv)',
      'do shell script deployCommand with administrator privileges',
      'end run',
    ].join('\n');
    try {
      await execute('/usr/bin/osascript', [
        '-e',
        script,
        process.execPath,
        helper,
        payload,
      ]);
    } catch (error) {
      if (/\(-128\)/.test(String((error as { stderr?: unknown }).stderr ?? '')))
        throw new Error(
          'Administrator approval was declined. Retry Claude Work when ready.',
        );
      throw new Error(
        'Administrator deployment failed. Check the Claude Work organization plugin directory and retry.',
      );
    }
    await deployWorkDirectory(plan.directory, plan.destination);
    return;
  }
  const powershell = join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const script = [
    "$ErrorActionPreference='Stop'",
    'Remove-Item Env:NODE_OPTIONS,Env:NODE_PATH -ErrorAction SilentlyContinue',
    '$programFiles=[Environment]::GetFolderPath([Environment+SpecialFolder]::ProgramFiles)',
    `& ${quotePowerShell(process.execPath)} ${quotePowerShell(helper)} ${quotePowerShell(payload)} $programFiles`,
    'exit $LASTEXITCODE',
  ].join('; ');
  const launcher = [
    "$ErrorActionPreference='Stop'",
    `try { $p=Start-Process -FilePath ${quotePowerShell(powershell)} -ArgumentList ${quotePowerShell(`-NoProfile -NonInteractive -EncodedCommand ${encodedCommand(script)}`)} -Verb RunAs -WindowStyle Hidden -Wait -PassThru } catch { $e=$_.Exception; while ($e) { if ($e -is [ComponentModel.Win32Exception] -and $e.NativeErrorCode -eq 1223) { exit 2 }; $e=$e.InnerException }; exit 3 }`,
    'if ($p.ExitCode -ne 0) { exit 4 }; exit 0',
  ].join('; ');
  try {
    await execute(
      powershell,
      [
        '-NoProfile',
        '-NonInteractive',
        '-EncodedCommand',
        encodedCommand(launcher),
      ],
      { windowsHide: true },
    );
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    if (code === 2)
      throw new Error(
        'Administrator approval was declined. Retry Claude Work when ready.',
      );
    if (code === 4)
      throw new Error(
        'Administrator deployment failed. Check the Claude Work organization plugin directory and retry.',
      );
    throw new Error(
      'Could not start the administrator deployment. Retry Claude Work when ready.',
    );
  }
  // The ordinary process verifies the resulting contents before reporting success.
  await deployWorkDirectory(plan.directory, plan.destination);
}

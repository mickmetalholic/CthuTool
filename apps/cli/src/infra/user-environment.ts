import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { parseEnv, promisify } from 'node:util';
import { type DotfilesSystem, readOptional } from './dotfiles/system';

export const credentialNames = [
  'GLM_API_KEY',
  'DEEPSEEK_API_KEY',
  'PERPLEXITY_API_KEY',
  'TAVILY_API_KEY',
  'NOTION_TOKEN',
  'ANYSUB_TOKEN',
] as const;
export const environmentNames = [...credentialNames, 'HERMES_HOME'] as const;
export type EnvironmentName = (typeof environmentNames)[number];
export type UserState = 'absent' | 'empty' | 'match' | 'different';

export function environmentSource(system: DotfilesSystem) {
  if (system.os === 'windows') return 'HKCU\\Environment';
  return system.os === 'darwin'
    ? '~/.config/ai-cli/environment'
    : '~/.config/environment.d/60-ai-cli.conf';
}

async function windowsStates(env: NodeJS.ProcessEnv) {
  // Compare in the child so neither the command line nor stdout contains values.
  const script = `
    $ErrorActionPreference = 'Stop'
    $result = @{}
    foreach ($key in '${environmentNames.join("','")}') {
      $saved = [Environment]::GetEnvironmentVariable($key, 'User')
      $current = [Environment]::GetEnvironmentVariable($key, 'Process')
      $result[$key] = if ($null -eq $saved) { 'absent' }
        elseif ([string]::IsNullOrWhiteSpace($saved)) { 'empty' }
        elseif ([string]::Equals($saved, $current, [StringComparison]::Ordinal)) { 'match' }
        else { 'different' }
    }
    ConvertTo-Json -Compress -InputObject $result
  `;
  const exe = join(
    process.env.SystemRoot || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const { stdout } = await promisify(execFile)(
    exe,
    ['-NoProfile', '-NonInteractive', '-Command', script],
    {
      env,
      windowsHide: true,
      timeout: 5000,
      encoding: 'utf8',
    },
  );
  const result = JSON.parse(stdout);
  if (
    !environmentNames.every((name) =>
      ['absent', 'empty', 'match', 'different'].includes(result[name]),
    )
  ) {
    throw new Error('Unexpected user environment response');
  }
  return result as Record<EnvironmentName, UserState>;
}

export async function readUserStates(
  system: DotfilesSystem,
): Promise<Record<EnvironmentName, UserState>> {
  const env = system.environment ?? process.env;
  if (system.os === 'windows') return windowsStates(env);
  // Only parse the shared assignments. Never evaluate shell startup files.
  const path = join(system.home, environmentSource(system).slice(2));
  const saved = parseEnv((await readOptional(path)) ?? '');
  const states = {} as Record<EnvironmentName, UserState>;
  for (const name of environmentNames) {
    const value = saved[name];
    states[name] =
      value === undefined
        ? 'absent'
        : !value.trim()
          ? 'empty'
          : value === env[name]
            ? 'match'
            : 'different';
  }
  return states;
}

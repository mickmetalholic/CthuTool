import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
export const supportedCompletionShells = ['powershell', 'zsh'] as const;
export type CompletionShell = (typeof supportedCompletionShells)[number];

const powershellProfileEnv = 'CHC_COMPLETION_POWERSHELL_PROFILE';
const zshProfileEnv = 'CHC_COMPLETION_ZSH_PROFILE';
const powershellCompletionLoadLine =
  'chc completion powershell | Out-String | Invoke-Expression';
const powershellCompletionReloadHint = `Restart PowerShell to load it, or run: ${powershellCompletionLoadLine}`;
const legacyPowerShellCompletionComment = '# CthuTool CLI completion';
const completionStartMarker = '# >>> cthutool chc completion >>>';
const completionEndMarker = '# <<< cthutool chc completion <<<';
const powershellCompletionBlock = `${completionStartMarker}
${powershellCompletionLoadLine}
${completionEndMarker}`;
const zshCompletionLoadLine = 'source <(chc completion zsh)';
const zshCompletionBlock = `${completionStartMarker}
if (( ! $+functions[compdef] )); then
  autoload -Uz compinit
  compinit
fi
${zshCompletionLoadLine}
${completionEndMarker}`;
const execFileAsync = promisify(execFile);

export function isCompletionShell(value: string): value is CompletionShell {
  return supportedCompletionShells.some((shell) => shell === value);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function removeManagedCompletionBlock(content: string): {
  readonly content: string;
  readonly removed: boolean;
} {
  const pattern = new RegExp(
    `${escapeRegExp(completionStartMarker)}\\r?\\n[\\s\\S]*?\\r?\\n${escapeRegExp(completionEndMarker)}\\r?\\n?`,
    'g',
  );
  const nextContent = content.replace(pattern, '');
  return { content: nextContent, removed: nextContent !== content };
}

function removeLegacyCompletionBlock(content: string): string {
  const legacyBlockPattern = new RegExp(
    `${escapeRegExp(legacyPowerShellCompletionComment)}\\r?\\n${escapeRegExp(powershellCompletionLoadLine)}\\r?\\n?`,
    'g',
  );
  return content.replace(legacyBlockPattern, '');
}

function removeLegacyZshCompletionLine(content: string): string {
  const legacyLinePattern = new RegExp(
    `^${escapeRegExp(zshCompletionLoadLine)}\\r?\\n?`,
    'gm',
  );
  return content.replace(legacyLinePattern, '');
}

async function readTextIfExists(path: string): Promise<string> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return '';
    }
    throw error;
  }
}

async function resolvePowerShellProfilePath(): Promise<string> {
  const override = process.env[powershellProfileEnv]?.trim();
  if (override) {
    return override;
  }

  for (const executable of ['pwsh', 'powershell']) {
    try {
      const { stdout } = await execFileAsync(executable, [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '$PROFILE.CurrentUserCurrentHost',
      ]);
      const profilePath = stdout.trim();
      if (profilePath.length > 0) {
        return profilePath;
      }
    } catch {}
  }

  if (platform() === 'win32') {
    return join(
      process.env.USERPROFILE || homedir(),
      'Documents',
      'PowerShell',
      'Microsoft.PowerShell_profile.ps1',
    );
  }

  return join(
    homedir(),
    '.config',
    'powershell',
    'Microsoft.PowerShell_profile.ps1',
  );
}

function resolveZshProfilePath(): string {
  const override = process.env[zshProfileEnv]?.trim();
  if (override) {
    return override;
  }

  const zdotdir = process.env.ZDOTDIR?.trim();
  return join(zdotdir || homedir(), '.zshrc');
}

export type CompletionProfileState = {
  shell: CompletionShell;
  path: string;
  enabled: boolean;
  reloadHint: string;
};

async function loadCompletionProfile(shell: CompletionShell) {
  const path =
    shell === 'powershell'
      ? await resolvePowerShellProfilePath()
      : resolveZshProfilePath();
  const content = await readTextIfExists(path);
  const state: CompletionProfileState = {
    shell,
    path,
    enabled:
      content.includes(completionStartMarker) &&
      content.includes(completionEndMarker),
    reloadHint:
      shell === 'powershell'
        ? powershellCompletionReloadHint
        : `Restart zsh to load it, or run: source ${path}`,
  };
  return { state, content };
}

export async function readCompletionProfile(
  shell: CompletionShell,
): Promise<CompletionProfileState> {
  return (await loadCompletionProfile(shell)).state;
}

export async function setCompletionProfile(
  shell: CompletionShell,
  enabled: boolean,
) {
  const { state, content } = await loadCompletionProfile(shell);
  const cleaned = removeManagedCompletionBlock(content);
  if (!enabled) {
    if (cleaned.removed) await writeFile(state.path, cleaned.content);
  } else {
    const migrated =
      shell === 'powershell'
        ? removeLegacyCompletionBlock(cleaned.content)
        : removeLegacyZshCompletionLine(cleaned.content);
    const prefix =
      migrated.length === 0 || migrated.endsWith('\n')
        ? migrated
        : `${migrated}\n`;
    const block =
      shell === 'powershell' ? powershellCompletionBlock : zshCompletionBlock;
    const next = `${prefix}${block}\n`;
    if (next !== content) {
      await mkdir(dirname(state.path), { recursive: true });
      await writeFile(state.path, next);
    }
  }
  return { ...state, previouslyEnabled: state.enabled, enabled };
}

import { basename } from 'node:path';
import pc from 'picocolors';
import type {
  ObsidianAgentsStatus,
  ObsidianAgentsStatusReport,
} from '../domain/obsidian-agents-service';

import {
  displayWidth,
  wrapTerminalText as wrap,
} from '../runtime/terminal-text';

export { displayWidth } from '../runtime/terminal-text';

export function quoteVaultPath(
  path: string,
  platform: NodeJS.Platform = process.platform,
): string {
  // PowerShell on Windows; POSIX shell elsewhere. Always quote supplied paths.
  return platform === 'win32'
    ? `'${path.replaceAll("'", "''")}'`
    : `'${path.replaceAll("'", "'\\''")}'`;
}

export function formatObsidianAgentsStatus(
  report: ObsidianAgentsStatusReport,
  options: {
    columns?: number;
    color?: boolean;
    platform?: NodeJS.Platform;
  } = {},
): string[] {
  const colors = pc.createColors(options.color ?? false);
  const width = Math.max(20, Math.min(options.columns ?? 80, 96));
  const lines: string[] = [colors.bold(colors.cyan('Obsidian Agents'))];
  const { total, healthy, needsAttention } = report.summary;
  if (total === 0) {
    lines.push('', 'No vaults configured.', 'Run: chc obsidian agents setup');
    return lines.flatMap((line) =>
      options.color ? [line] : wrap(line, width),
    );
  }
  const summary = `${total} ${total === 1 ? 'vault' : 'vaults'}  /  ${healthy} ready  /  ${needsAttention} needs attention`;
  lines.push(...wrap(summary, width).map(colors.dim));

  function detail(label: string, value: string) {
    const prefix = `  ${label.padEnd(9)}`;
    const continuation = ' '.repeat(prefix.length);
    wrap(value, width - prefix.length).forEach((line, index) => {
      lines.push((index === 0 ? colors.dim(prefix) : continuation) + line);
    });
  }

  for (const vault of report.vaults) {
    lines.push('');
    const title = basename(vault.vaultPath) || vault.vaultPath;
    const badge = vault.healthy ? 'READY' : 'NEEDS ATTENTION';
    const styledBadge = vault.healthy
      ? colors.green(badge)
      : colors.yellow(badge);
    if (width >= 48 && displayWidth(title) + badge.length + 3 <= width) {
      lines.push(
        colors.bold(title) +
          ' '.repeat(width - displayWidth(title) - badge.length) +
          styledBadge,
      );
    } else {
      lines.push(...wrap(title, width).map(colors.bold), styledBadge);
    }
    lines.push(colors.dim('-'.repeat(width)));
    detail('Vault', vault.vaultPath);
    if (vault.configured) {
      detail('Source', vault.sourcePath);
      detail('Link', vault.agentsPath);
      if (vault.link.resolvedTarget || vault.link.target) {
        detail('', `-> ${vault.link.resolvedTarget ?? vault.link.target}`);
      }
      if (vault.link.status !== 'correct')
        detail('Status', vault.link.status.replaceAll('_', ' '));
      detail(
        'Type',
        vault.link.type === 'junction'
          ? 'Directory junction'
          : vault.link.type === 'symbolic_link'
            ? 'Symbolic link'
            : 'No link',
      );
      detail('Claude', vault.claudeSkillsPath);
      detail(
        '',
        `-> ${vault.claudeLink.resolvedTarget ?? vault.claudeLink.target ?? vault.claudeLink.expectedTarget ?? 'unavailable'}`,
      );
      detail('Status', vault.claudeLink.status.replaceAll('_', ' '));
      detail(
        'Type',
        vault.claudeLink.type === 'junction'
          ? 'Directory junction'
          : vault.claudeLink.type === 'symbolic_link'
            ? 'Symbolic link'
            : 'No link',
      );
      detail(
        'Codex',
        `${vault.codexConfigPath} (${vault.paths.codexConfigExists ? 'present' : 'missing or invalid'})`,
      );
      detail(
        'Contents',
        `Skills ${vault.paths.skillsExists ? 'OK' : 'MISSING'}  /  State ${vault.paths.stateExists ? 'OK' : 'MISSING'}`,
      );
    }
    if (!vault.healthy) {
      lines.push('');
      vault.issues.forEach((issue, index) => {
        detail(index === 0 ? 'Issue' : '', issue);
      });
      detail('Action', actionForVault(vault));
      detail(
        '',
        `chc obsidian agents setup --vault ${quoteVaultPath(vault.vaultPath, options.platform)}`,
      );
    }
  }
  return lines;
}

function actionForVault(vault: ObsidianAgentsStatus): string {
  if (!vault.configured) return 'Configure this vault:';
  if (!vault.paths.vaultExists)
    return 'Restore the vault at this path, then rerun setup:';
  if (vault.link.status === 'not_link' || vault.link.status === 'unsupported') {
    return 'Relocate the occupied .agents path manually, then rerun setup:';
  }
  if (
    vault.issues.some((issue) =>
      issue.startsWith('The Claude parent path must be a real directory:'),
    )
  )
    return 'Relocate the occupied .claude path manually, then rerun setup:';
  if (
    vault.claudeLink.status === 'not_link' ||
    vault.claudeLink.status === 'unsupported'
  )
    return 'Relocate the occupied .claude/skills path manually, then rerun setup:';
  if (
    vault.issues.some(
      (issue) =>
        issue.startsWith('The Codex parent path must be a real directory:') ||
        issue.startsWith('The Codex config path must be a regular file:'),
    )
  )
    return 'Relocate the occupied Codex config path manually, then rerun setup:';
  if (!vault.paths.sourceInsideVault)
    return 'Choose a visible source inside the vault during setup:';
  if (vault.source.kind !== 'absent' && vault.source.kind !== 'directory') {
    return 'Relocate the occupied source path manually, then rerun setup:';
  }
  return 'Create or repair the local directories and link:';
}

import { homedir } from 'node:os';
import pc from 'picocolors';
import type { CliSourceInventory } from '../domain/cli-source-manager';
import type { CliInstallationStatus } from '../domain/self-update-manager';
import type { CliContext } from '../runtime/cli-context';
import { type CliOutput, processOutput } from '../runtime/output';
import {
  abbreviateHomePath,
  presentCliSourceCandidate,
} from './source-presentation';

export type SourceStatusRendererDeps = {
  readonly output: CliOutput;
  readonly home: () => string;
  readonly isOutputTty: () => boolean;
  readonly isColorSupported: () => boolean;
};

const defaultDeps: SourceStatusRendererDeps = {
  output: processOutput,
  home: homedir,
  isOutputTty: () => process.stdout.isTTY === true,
  isColorSupported: () => pc.isColorSupported,
};

function formatCommitTime(value: string): string {
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/,
  );
  return match ? `${match[1]} ${match[2]} ${match[3]}` : value;
}

function boundMessage(value: string): string {
  const characters = Array.from(value.replaceAll(/\s+/g, ' ').trim());
  return characters.length <= 120
    ? characters.join('')
    : `${characters.slice(0, 119).join('')}…`;
}

export function renderSourceStatus(
  context: CliContext,
  status: CliInstallationStatus,
  inventory: CliSourceInventory | undefined,
  explicit: boolean,
  deps: SourceStatusRendererDeps = defaultDeps,
): void {
  if (context.json || context.quiet) return;

  const colors = pc.createColors(deps.isOutputTty() && deps.isColorSupported());
  const home = deps.home();
  const mode =
    status.mode === 'local' ? colors.magenta('LOCAL') : colors.blue('REMOTE');
  const sourceKind = status.sourceKind.toUpperCase();
  const sourceLabel = explicit ? 'Selected' : 'Active';
  const checkout =
    status.dirty === undefined ? undefined : status.dirty ? 'dirty' : 'clean';
  const ref = status.detached ? 'detached' : status.ref;
  const bundle = status.bundlePresent
    ? colors.green('✓ present')
    : colors.yellow('! missing');
  const row = (label: string, value: string) =>
    `  ${colors.dim(label.padEnd(11))}${value}`;
  const lines = [
    `${colors.bold(colors.cyan('◆ CthuTool'))}  ${colors.dim(`v${status.version}`)}  ${mode} ${colors.dim('·')} ${sourceKind}`,
    '',
    `  ${colors.green('●')} ${colors.bold(sourceLabel)}  ${colors.bold(status.sourceId)}`,
    `    ${[ref, checkout].filter(Boolean).join(' · ')}`,
    `    ${colors.dim(abbreviateHomePath(status.installDir, home))}`,
    '',
    row(
      'Commit',
      [
        status.commit ? colors.yellow(status.commit) : 'unavailable',
        status.commitTime
          ? colors.dim(`· ${formatCommitTime(status.commitTime)}`)
          : undefined,
      ]
        .filter(Boolean)
        .join(' '),
    ),
  ];
  if (status.commitMessage) {
    lines.push(
      `  ${' '.repeat(11)}${colors.dim(boundMessage(status.commitMessage))}`,
    );
  }
  lines.push(
    row('Repository', status.repo),
    row('Bundle', bundle),
    `  ${' '.repeat(11)}${colors.dim(abbreviateHomePath(status.bundlePath, home))}`,
  );

  if (inventory) {
    const alternatives = inventory.candidates.filter(
      (candidate) => !candidate.active && candidate.id !== status.sourceId,
    );
    lines.push('', `  ${colors.bold('Other sources')}`);
    if (alternatives.length === 0) {
      lines.push(`  ${colors.dim('No other sources found.')}`);
    }
    for (const candidate of alternatives) {
      const presentation = presentCliSourceCandidate(candidate, home);
      const marker =
        presentation.state === 'unavailable'
          ? colors.yellow('×')
          : presentation.state === 'not installed'
            ? colors.dim('◌')
            : colors.cyan('○');
      const state =
        presentation.state === 'unavailable'
          ? colors.yellow(presentation.state)
          : presentation.state === 'ready'
            ? colors.green(presentation.state)
            : colors.dim(presentation.state);
      const details = [
        presentation.kind,
        presentation.ref,
        candidate.dirty === undefined
          ? undefined
          : candidate.dirty
            ? 'dirty'
            : 'clean',
        state,
      ].filter(Boolean);
      lines.push(
        `  ${marker} ${colors.bold(presentation.selector)}  ${details.join(' · ')}`,
        `    ${colors.dim(presentation.displayPath)}`,
      );
      if (presentation.hint) {
        lines.push(`    ${colors.yellow(presentation.hint)}`);
      }
    }
    if (alternatives.length > 0) {
      lines.push(
        '',
        `  ${colors.dim('Switch: chc config set chc.source <selector>')}`,
      );
    }
  }

  deps.output.stdout.write(`${lines.join('\n')}\n`);
}

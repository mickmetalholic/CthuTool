import pc from 'picocolors';
import {
  type ToolkitRelease,
  type ToolkitTarget,
  toolkitName,
} from '../domain/ai-toolkit';
import {
  displayWidth,
  terminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';

const targetLabels: Record<ToolkitTarget, string> = {
  codex: 'Codex',
  chatgpt: 'ChatGPT Desktop / ChatGPT Web',
  antigravity: 'Antigravity',
  hermes: 'Hermes',
  'claude-3p': 'Claude Desktop (3P)',
  'deepseek-harness': 'DeepSeek Harness',
};

const statuses = {
  installed: ['● Installed', 'green'],
  published: ['● Published', 'green'],
  pending_publication: ['◐ Awaiting publication', 'yellow'],
  pending_sync: ['◐ Awaiting sync', 'yellow'],
  pending_install: ['◐ Awaiting install', 'yellow'],
  not_distributed: ['○ Not distributed', 'dim'],
  failed: ['! Failed', 'red'],
} as const;

type StatusRow = { target: ToolkitTarget; result: Record<string, unknown> };
type StatusSource = { release: ToolkitRelease } | { error: string };
type Style = (value: string) => string;
const plain: Style = (value) => value;

export function formatToolkitStatus(
  rows: readonly StatusRow[],
  source: StatusSource,
  options: { columns?: number; color?: boolean; details?: boolean } = {},
): string {
  const c = pc.createColors(
    options.color ?? (process.stdout.isTTY === true && pc.isColorSupported),
  );
  const width = Math.max(
    16,
    Math.min(options.columns || process.stdout.columns || 96, 104),
  );
  const headings = ['Target', 'Last result', 'Version', 'Current package'];
  const targetWidth = Math.max(
    ...Object.values(targetLabels).map(displayWidth),
  );
  const widths = [targetWidth, 23, 9, width - targetWidth - 38];
  const wide = widths[3] >= displayWidth(headings[3]);
  const release = 'release' in source ? source.release : undefined;
  const lines = [
    ...wrapTerminalText(toolkitName, width).map(c.bold),
    ...wrapTerminalText(
      release
        ? `Source release ${release.version}`
        : 'Source release unavailable',
      width,
    ).map(c.dim),
    '',
  ];
  const details: string[] = [];

  const tableRow = (values: string[], styles: Style[]) => {
    const cells = values.map((value, index) =>
      wrapTerminalText(value, widths[index]),
    );
    const height = Math.max(...cells.map((cell) => cell.length));
    for (let line = 0; line < height; line++) {
      lines.push(
        cells
          .map((cell, index) => {
            const value = cell[line] ?? '';
            const padding =
              index === cells.length - 1
                ? ''
                : ' '.repeat(widths[index] - displayWidth(value));
            return styles[index](value) + padding;
          })
          .join('  ')
          .trimEnd(),
      );
    }
  };
  const writeDetail = (value: string) =>
    value
      .split(/\r?\n/)
      .flatMap((line) =>
        wrapTerminalText(terminalText(line), width - 2).map(
          (text) => `  ${text}`,
        ),
      );

  if (wide) {
    tableRow(
      headings,
      headings.map(() => c.bold),
    );
    lines.push(c.dim('─'.repeat(width)));
  }
  for (const [index, { target, result }] of rows.entries()) {
    const status = String(result.status);
    const [label, tone] = Object.hasOwn(statuses, status)
      ? statuses[status as keyof typeof statuses]
      : (['? Unknown', 'dim'] as const);
    const version =
      typeof result.version === 'string' ? terminalText(result.version) : '—';
    const name = targetLabels[target];
    const skills = release?.skills.filter((skill) =>
      skill.targets.includes(target),
    ).length;
    const mcp = release?.mcp.filter((server) =>
      server.targets.includes(target),
    ).length;
    const contents = [
      ...(skills ? [`${skills} ${skills === 1 ? 'skill' : 'skills'}`] : []),
      ...(mcp ? [`${mcp} MCP`] : []),
    ].join(' · ');
    const packageLabel = release ? contents || 'No package' : '—';
    if (wide) {
      tableRow(
        [name, label, version, packageLabel],
        [c.bold, c[tone], plain, contents ? plain : c.dim],
      );
    } else {
      if (index > 0) lines.push('');
      lines.push(...wrapTerminalText(name, width).map(c.bold));
      lines.push(
        ...wrapTerminalText(`  ${label}  ${version}`, width).map(c[tone]),
      );
      lines.push(
        ...wrapTerminalText(`  Package  ${packageLabel}`, width).map(c.dim),
      );
    }

    const pending =
      status.startsWith('pending_') &&
      (!release || (contents.length > 0 && result.version === release.version));
    const actionable = pending || status === 'failed';
    const fields: string[] = [];
    if ((actionable || options.details) && typeof result.detail === 'string')
      fields.push(result.detail);
    if (
      (options.details || (pending && status !== 'pending_sync')) &&
      typeof result.artifact === 'string'
    )
      fields.push(`Artifact  ${result.artifact}`);
    if (options.details && typeof result.destination === 'string')
      fields.push(`Destination  ${result.destination}`);
    if (fields.length)
      details.push(
        '',
        ...wrapTerminalText(name, width).map(c.bold),
        ...fields.flatMap(writeDetail),
      );
  }

  if ('error' in source)
    details.push('', c.bold('Toolkit source'), ...writeDetail(source.error));
  return [...lines, ...details].join('\n');
}

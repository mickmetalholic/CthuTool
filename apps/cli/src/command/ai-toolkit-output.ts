import pc from 'picocolors';
import {
  selectedToolkitHooks,
  type ToolkitRelease,
  type ToolkitTarget,
  toolkitName,
  toolkitRecord,
  toolkitTargetLabels,
} from '../domain/ai-toolkit';
import { processOutput } from '../runtime/output';
import {
  displayWidth,
  terminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';

const statuses = {
  planned: ['○ Planned', 'cyan'],
  installed: ['● Installed', 'green'],
  published: ['● Published', 'green'],
  pending_publication: ['◐ Awaiting publication', 'yellow'],
  pending_sync: ['◐ Awaiting sync', 'yellow'],
  pending_install: ['◐ Awaiting install', 'yellow'],
  not_distributed: ['○ Not distributed', 'dim'],
  failed: ['! Failed', 'red'],
} as const;

export async function withToolkitProgress<T>(
  enabled: boolean,
  label: string,
  action: (reportPhase: (phase: string) => void) => Promise<T>,
  intervalMs = 10_000,
): Promise<T> {
  if (!enabled) return action(() => {});

  processOutput.stderr.write(`→ ${label}\n`);
  const started = performance.now();
  let phase = '';
  const timer = setInterval(() => {
    const elapsed = Math.floor((performance.now() - started) / 1000);
    const detail = phase ? ` · ${phase}` : '';
    processOutput.stderr.write(`  ${label}${detail} · ${elapsed}s elapsed\n`);
  }, intervalMs);
  timer.unref();

  try {
    return await action((value) => {
      phase = value;
    });
  } finally {
    clearInterval(timer);
  }
}

type StatusRow = { target: ToolkitTarget; result: Record<string, unknown> };
type StatusSource = { release: ToolkitRelease } | { error: string };
export type DistributionRow = Record<string, unknown> & {
  target: ToolkitTarget;
  status: string;
};
type FormatOptions = { columns?: number; color?: boolean; details?: boolean };
type Style = (value: string) => string;
const plain: Style = (value) => value;
const targetWidth = Math.max(
  ...Object.values(toolkitTargetLabels).map(displayWidth),
);

function terminalLayout(options: FormatOptions) {
  const c = pc.createColors(
    options.color ?? (process.stdout.isTTY === true && pc.isColorSupported),
  );
  const width = Math.max(
    16,
    Math.min(options.columns || process.stdout.columns || 96, 104),
  );
  const title = (subtitle: string) => [
    ...wrapTerminalText(toolkitName, width).map(c.bold),
    ...wrapTerminalText(subtitle, width).map(c.dim),
    '',
  ];
  const detail = (value: string) =>
    value
      .split(/\r?\n/)
      .flatMap((line) =>
        wrapTerminalText(terminalText(line), width - 2).map(
          (text) => `  ${text}`,
        ),
      );
  return { c, width, title, detail };
}

function tableRow(widths: number[], values: string[], styles: Style[]) {
  const cells = values.map((value, index) =>
    wrapTerminalText(value, widths[index]),
  );
  const height = Math.max(...cells.map((cell) => cell.length));
  return Array.from({ length: height }, (_, line) =>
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

function statusLabel(status: string) {
  return Object.hasOwn(statuses, status)
    ? statuses[status as keyof typeof statuses]
    : (['? Unknown', 'dim'] as const);
}

function packageContents(skills: number, mcp: number, hooks: number) {
  return [
    ...(skills ? [`${skills} ${skills === 1 ? 'skill' : 'skills'}`] : []),
    ...(mcp ? [`${mcp} MCP`] : []),
    ...(hooks ? [`${hooks} ${hooks === 1 ? 'hook' : 'hooks'}`] : []),
  ].join(' · ');
}

function claudeSurfaceFields(
  result: Record<string, unknown>,
  details: boolean,
  preview: boolean,
) {
  const surfaces = toolkitRecord(result.surfaces);
  if (!surfaces) return [];
  const fields: string[] = [];
  for (const [name, value] of [
    ['Desktop', surfaces.desktop],
    ['Code', surfaces.code],
  ] as const) {
    const surface = toolkitRecord(value);
    if (!surface) continue;
    const label = statusLabel(String(surface.status))[0];
    const version =
      typeof surface.version === 'string' ? ` · ${surface.version}` : '';
    fields.push(`${name}  ${label}${version}`);
    if (
      typeof surface.detail === 'string' &&
      (details ||
        surface.status === 'failed' ||
        String(surface.status).startsWith('pending_'))
    )
      fields.push(`  ${surface.detail}`);
    if (details || preview) {
      if (typeof surface.artifact === 'string')
        fields.push(`  Artifact  ${surface.artifact}`);
      if (typeof surface.destination === 'string')
        fields.push(`  Destination  ${surface.destination}`);
      if (typeof surface.marketplace === 'string')
        fields.push(`  Marketplace  ${surface.marketplace}`);
    }
  }
  return fields;
}

export function formatToolkitStatus(
  rows: readonly StatusRow[],
  source: StatusSource,
  options: FormatOptions = {},
): string {
  const { c, width, title, detail } = terminalLayout(options);
  const headings = ['Target', 'Last result', 'Version', 'Current package'];
  const widths = [targetWidth, 23, 9, width - targetWidth - 38];
  const wide = widths[3] >= displayWidth(headings[3]);
  const release = 'release' in source ? source.release : undefined;
  const lines = title(
    release
      ? `Source release ${release.version}`
      : 'Source release unavailable',
  );
  const details: string[] = [];

  if (wide) {
    lines.push(
      ...tableRow(
        widths,
        headings,
        headings.map(() => c.bold),
      ),
      c.dim('─'.repeat(width)),
    );
  }
  for (const [index, { target, result }] of rows.entries()) {
    const status = String(result.status);
    const [label, tone] = statusLabel(status);
    const version =
      typeof result.version === 'string' ? terminalText(result.version) : '—';
    const name = toolkitTargetLabels[target];
    const skills = release?.skills.filter((skill) =>
      skill.targets.includes(target),
    ).length;
    const hooks = release ? selectedToolkitHooks(release, target) : [];
    const mcp = new Set([
      ...(release?.mcp ?? [])
        .filter((server) => server.targets.includes(target))
        .map(({ name }) => name),
      ...hooks
        .map(({ feedback }) => feedback)
        .filter((feedback) => feedback !== 'markdown'),
    ]);
    const contents = packageContents(skills ?? 0, mcp.size, hooks.length);
    const packageLabel = release ? contents || 'No package' : '—';
    if (wide) {
      lines.push(
        ...tableRow(
          widths,
          [name, label, version, packageLabel],
          [c.bold, c[tone], plain, contents ? plain : c.dim],
        ),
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
    if (
      target !== 'claude-3p' &&
      (actionable || options.details) &&
      typeof result.detail === 'string'
    )
      fields.push(result.detail);
    if (target === 'claude-3p')
      fields.push(
        ...claudeSurfaceFields(result, Boolean(options.details), false),
      );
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
        ...fields.flatMap(detail),
      );
  }

  if ('error' in source)
    details.push('', c.bold('Toolkit source'), ...detail(source.error));
  return [...lines, ...details].join('\n');
}

export function formatToolkitDistribution(
  rows: readonly DistributionRow[],
  version: string,
  options: FormatOptions & { dryRun?: boolean } = {},
): string {
  const { c, width, title, detail } = terminalLayout(options);
  const lines = title(
    `${options.dryRun ? 'Preview' : 'Distribution'} · ${version}`,
  );
  const tableWidth = Math.min(width, 72);
  const widths = [targetWidth, 23, tableWidth - targetWidth - 27];
  const headings = ['Target', 'Result', 'Contents'];
  const wide = widths[2] >= displayWidth(headings[2]);
  const active = rows.filter(({ status }) => status !== 'skipped');
  const skipped = rows.filter(({ status }) => status === 'skipped');
  const actions: string[] = [];

  if (wide && active.length) {
    lines.push(
      ...tableRow(
        widths,
        headings,
        headings.map(() => c.bold),
      ),
      c.dim('─'.repeat(tableWidth)),
    );
  }
  for (const row of active) {
    const name = toolkitTargetLabels[row.target];
    const [label, tone] = statusLabel(row.status);
    const skills = Array.isArray(row.skills) ? row.skills : [];
    const mcp = Array.isArray(row.bindings) ? row.bindings : [];
    const hooks = Array.isArray(row.hooks) ? row.hooks : [];
    const contents =
      packageContents(skills.length, mcp.length, hooks.length) || '—';
    if (wide) {
      lines.push(
        ...tableRow(widths, [name, label, contents], [c.bold, c[tone], plain]),
      );
    } else {
      lines.push(...wrapTerminalText(name, width).map(c.bold));
      lines.push(...detail(label).map(c[tone]), ...detail(contents));
    }

    const pending = row.status.startsWith('pending_');
    const fields: string[] = [];
    if (
      row.target !== 'claude-3p' &&
      (pending || row.status === 'installed') &&
      typeof row.detail === 'string'
    )
      fields.push(row.detail);
    if (row.target === 'claude-3p')
      fields.push(
        ...claudeSurfaceFields(
          row,
          Boolean(options.details),
          Boolean(options.dryRun),
        ),
      );
    if (row.status === 'planned' || options.details) {
      if (skills.length)
        fields.push(`Skills  ${skills.map(({ name }) => name).join(', ')}`);
      if (mcp.length) fields.push(`MCP  ${mcp.join(', ')}`);
      if (hooks.length) fields.push(`Hooks  ${hooks.join(', ')}`);
    }
    const needsArtifact =
      row.status === 'pending_publication' || row.status === 'pending_install';
    if (
      row.target !== 'claude-3p' &&
      (options.details || needsArtifact) &&
      typeof row.artifact === 'string'
    )
      fields.push(`Artifact  ${row.artifact}`);
    if (
      row.target !== 'claude-3p' &&
      options.details &&
      typeof row.destination === 'string'
    )
      fields.push(`Destination  ${row.destination}`);
    if (options.details && Array.isArray(row.files) && row.files.length)
      fields.push(`Files  ${row.files.join(', ')}`);
    const update = toolkitRecord(row.chatgptUpdate);
    if (
      row.status === 'pending_publication' &&
      Array.isArray(update?.deletePaths) &&
      update.deletePaths.length
    )
      fields.push(`Verify and remove  ${update.deletePaths.join(', ')}`);
    if (fields.length)
      actions.push(
        '',
        ...wrapTerminalText(name, width).map(c.bold),
        ...fields.flatMap(detail),
      );
  }

  if (skipped.length) {
    if (active.length) lines.push('');
    lines.push(
      ...wrapTerminalText(
        `Skipped (${skipped.length}) · No package selected`,
        width,
      ).map(c.dim),
      ...detail(
        skipped.map(({ target }) => toolkitTargetLabels[target]).join(' · '),
      ),
    );
  }
  return [...lines, ...actions].join('\n');
}

export function formatDistributionFailures(
  rows: readonly DistributionRow[],
  options: FormatOptions = {},
) {
  const { c, width, detail } = terminalLayout({
    ...options,
    color:
      options.color ?? (process.stderr.isTTY === true && pc.isColorSupported),
  });
  return rows
    .filter(({ status }) => status === 'failed')
    .flatMap(({ target, detail: reason }) => [
      ...wrapTerminalText(toolkitTargetLabels[target], width).map(c.red),
      ...detail(typeof reason === 'string' ? reason : 'Distribution failed.'),
    ])
    .join('\n');
}

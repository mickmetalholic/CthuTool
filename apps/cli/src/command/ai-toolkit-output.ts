import { stripVTControlCharacters } from 'node:util';
import pc from 'picocolors';
import {
  planToolkitTarget,
  type ToolkitPaths,
  type ToolkitRelease,
  type ToolkitTarget,
  toolkitName,
  toolkitRecord,
  toolkitTargetLabels,
  toolkitTargets,
} from '../domain/ai-toolkit';
import type {
  SkillDependencies,
  SkippedComponent,
} from '../domain/ai-toolkit-dependencies';
import { readBearerCredential } from '../domain/bearer-mcp.mjs';
import { readObsidianCredential } from '../domain/obsidian-mcp.mjs';
import { inspectNotionMcp } from '../infra/ai-toolkit-notion-status';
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

export type StatusRow = {
  target: ToolkitTarget;
  result: Record<string, unknown>;
};
type Contents = {
  skills: {
    name: string;
    description?: string;
    dependencies?: SkillDependencies;
  }[];
  skipped?: SkippedComponent[];
  mcp: string[];
  hooks: string[];
  codeMcp?: string[];
};
type StatusPlan = (Contents | { error: string }) & { notionMcp?: string };
export type StatusSource =
  | { version: string; plans: Map<ToolkitTarget, StatusPlan> }
  | { error: string };

export function dependencyLabel(deps?: SkillDependencies) {
  if (!deps) return '';
  const { requiresSkills, requires, requiresAny, whenAny } = deps;
  return [
    requiresSkills.length && `Skills · ${requiresSkills.join(', ')}`,
    requires.length && `MCP · ${requires.join(' + ')}`,
    requiresAny.length && `MCP · ${requiresAny.join(' or ')}`,
    whenAny.length && `When available · ${whenAny.join(' or ')}`,
  ]
    .filter(Boolean)
    .join('   ');
}

// Only check credential presence. Reuse each lookup across targets and discard
// private bindings, paths and generated files before constructing the view.
export async function toolkitStatusSource(
  release: ToolkitRelease,
  paths: ToolkitPaths,
  planner: typeof planToolkitTarget = planToolkitTarget,
): Promise<StatusSource> {
  const plans = new Map<ToolkitTarget, StatusPlan>();
  const checked = new Map<string, Promise<string | undefined>>();
  function configured(id: string, check: () => Promise<true | undefined>) {
    let pending = checked.get(id);
    if (!pending) {
      pending = check().then((present) => (present ? 'configured' : undefined));
      checked.set(id, pending);
    }
    return pending;
  }
  for (const target of toolkitTargets) {
    const notionMcp = await inspectNotionMcp(release, target, paths);
    try {
      const plan = await planner(
        release,
        target,
        paths,
        (home, settings) =>
          configured(`obsidian:${settings.url}`, () =>
            readObsidianCredential(home, settings, true),
          ),
        (home, settings) =>
          configured(`${settings.service}:${settings.url}`, () =>
            readBearerCredential(home, settings, true),
          ),
      );
      const codeMcp =
        target === 'claude-3p'
          ? plan.bindings.filter((name) => {
              const server = release.mcp.find((entry) => entry.name === name);
              return (
                (name === 'cthu' || server?.auth !== 'oauth') &&
                server?.claudeCode !== false
              );
            })
          : undefined;
      plans.set(target, {
        notionMcp,
        codeMcp: codeMcp?.length !== plan.bindings.length ? codeMcp : undefined,
        skipped: plan.skipped,
        skills: plan.skills.map(({ name, description, dependencies }) => ({
          name,
          description,
          dependencies,
        })),
        mcp: plan.bindings.map((name) =>
          target === 'chatgpt-web' && name === 'cthu'
            ? 'cthu (Cthu MCP app · OAuth)'
            : name,
        ),
        hooks: plan.hooks.map(({ name }) => name),
      });
    } catch (error) {
      plans.set(target, {
        notionMcp,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { version: release.version, plans };
}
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

function terminalLayout(options: FormatOptions, maxWidth = 104) {
  const c = pc.createColors(
    options.color ?? (process.stdout.isTTY === true && pc.isColorSupported),
  );
  const width = Math.max(
    16,
    Math.min(options.columns || process.stdout.columns || 96, maxWidth),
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

function wrapComponentNames(names: readonly string[], width: number): string[] {
  if (!names.length) return ['—'];
  const lines: string[] = [];
  let line = '';
  for (const name of names) {
    const next = line ? `${line} · ${name}` : name;
    if (displayWidth(next) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    const wrapped = wrapTerminalText(name, width);
    lines.push(...wrapped.slice(0, -1));
    line = wrapped.at(-1) ?? '';
  }
  if (line) lines.push(line);
  return lines;
}

type TerminalCard = {
  header: string[];
  body: string[];
  footer?: string[];
};

function visibleWidth(value: string) {
  return displayWidth(stripVTControlCharacters(value));
}

function cardHeader(
  name: string,
  value: string,
  width: number,
  nameStyle: Style,
  valueStyle: Style,
) {
  const gap = width - displayWidth(name) - displayWidth(value);
  if (gap >= 2) return [nameStyle(name) + ' '.repeat(gap) + valueStyle(value)];
  return [
    ...wrapTerminalText(name, width).map(nameStyle),
    ...wrapTerminalText(value, width).map(valueStyle),
  ];
}

function renderTerminalCard(
  card: TerminalCard,
  width: number,
  border: Style,
  height = 0,
) {
  const horizontal = (left: string, right: string) =>
    border(left + '─'.repeat(width - 2) + right);
  const row = (value: string) =>
    border('│') +
    ' ' +
    value +
    ' '.repeat(Math.max(0, width - 4 - visibleWidth(value))) +
    ' ' +
    border('│');
  const lines = [
    horizontal('╭', '╮'),
    ...card.header.map(row),
    horizontal('├', '┤'),
    ...card.body.map(row),
  ];
  if (card.footer?.length)
    lines.push(horizontal('├', '┤'), ...card.footer.map(row));
  while (lines.length + 1 < height) lines.push(row(''));
  lines.push(horizontal('╰', '╯'));
  return lines;
}

function statusSummary(
  rows: readonly StatusRow[],
  width: number,
  c: ReturnType<typeof pc.createColors>,
) {
  const counts = new Map<string, number>();
  for (const { result } of rows) {
    const status = String(result.status);
    const group = status.startsWith('pending_') ? 'pending' : status;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  const labels = [
    ['installed', '●', 'installed', c.green],
    ['published', '●', 'published', c.green],
    ['pending', '◐', 'pending', c.yellow],
    ['failed', '!', 'failed', c.red],
    ['not_distributed', '○', 'not distributed', c.dim],
  ] as const;
  const sections: [string, Style][] = [[`${rows.length} targets`, c.bold]];
  for (const [status, icon, label, style] of labels) {
    const count = counts.get(status);
    if (count) sections.push([`${icon} ${count} ${label}`, style]);
  }
  const lines: string[] = [];
  let line = '';
  for (const [label, style] of sections) {
    for (const part of wrapTerminalText(label, width)) {
      const separator = line ? c.dim('  ·  ') : '';
      const next = line + separator + style(part);
      if (visibleWidth(next) > width) {
        lines.push(line);
        line = style(part);
      } else {
        line = next;
      }
    }
  }
  if (line) lines.push(line);
  return lines;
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
    ['Work', surfaces.desktop],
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

export function toolkitStatusView(
  rows: readonly StatusRow[],
  source: StatusSource,
  details = false,
) {
  const current = 'plans' in source ? source : undefined;
  const agents = rows.map(({ target, result }) => {
    const status = String(result.status);
    const [label, tone] = statusLabel(status);
    const version =
      typeof result.version === 'string'
        ? terminalText(result.version)
        : undefined;
    const plan = current?.plans.get(target);
    const notionMcp = plan?.notionMcp
      ? target === 'claude-3p'
        ? `Notion MCP · Work: ${plan.notionMcp} · Code: Agent-managed`
        : `Notion MCP · ${plan.notionMcp}`
      : undefined;
    const planError = plan && 'error' in plan ? plan.error : undefined;
    const contents = plan && 'skills' in plan ? plan : undefined;
    const { skills = [], mcp = [], hooks = [], codeMcp } = contents ?? {};
    const hasContents = skills.length > 0 || mcp.length > 0 || hooks.length > 0;
    const pending =
      status.startsWith('pending_') &&
      (!current || (hasContents && result.version === current.version));
    const fields: string[] = [];
    if (Array.isArray(result.skills)) {
      const saved = result.skills
        .map((item) =>
          typeof item === 'string' ? item : toolkitRecord(item)?.name,
        )
        .filter((name): name is string => typeof name === 'string');
      fields.push(
        `Recorded skills (${saved.length})  ${saved.map(terminalText).join(', ') || 'None'}`,
      );
    } else if (status !== 'not_distributed') {
      fields.push('Recorded skill list unavailable');
    }
    for (const [key, group] of [
      ['bindings', 'MCP'],
      ['hooks', 'hooks'],
    ] as const) {
      const names = result[key];
      if (Array.isArray(names))
        fields.push(
          `Recorded ${group}  ${
            names
              .filter((name) => typeof name === 'string')
              .map(terminalText)
              .join(', ') || 'None'
          }`,
        );
    }
    if (target === 'claude-3p') {
      fields.push(...claudeSurfaceFields(result, details, false));
    } else if (
      (pending || status === 'failed' || details) &&
      typeof result.detail === 'string'
    ) {
      fields.unshift(result.detail);
    }
    if (
      (details || (pending && status !== 'pending_sync')) &&
      typeof result.artifact === 'string'
    )
      fields.push(`Artifact  ${result.artifact}`);
    if (details && typeof result.destination === 'string')
      fields.push(`Destination  ${result.destination}`);
    return {
      target,
      name: toolkitTargetLabels[target],
      status,
      label,
      tone,
      version,
      skills,
      mcp,
      notionMcp,
      planError,
      codeMcp,
      hooks,
      hasContents,
      skipped: contents?.skipped ?? [],
      fields,
    };
  });
  return {
    agents,
    releaseVersion: current?.version,
    error: 'error' in source ? source.error : undefined,
  };
}

export type ToolkitStatusView = ReturnType<typeof toolkitStatusView>;

export function formatToolkitStatus(
  rows: readonly StatusRow[],
  source: StatusSource,
  options: FormatOptions = {},
): string {
  const { c, width } = terminalLayout(options, 144);
  const view = toolkitStatusView(rows, source, options.details);
  const banner: TerminalCard = {
    header: cardHeader(
      toolkitName,
      view.releaseVersion
        ? `Source release ${view.releaseVersion}`
        : 'Source release unavailable',
      width - 4,
      c.bold,
      c.cyan,
    ),
    body: [
      ...wrapTerminalText(
        view.releaseVersion
          ? 'Current plan · Last recorded distribution'
          : 'Last recorded distribution',
        width - 4,
      ).map(c.dim),
      ...statusSummary(rows, width - 4, c),
    ],
  };
  const lines = renderTerminalCard(banner, width, c.cyan);
  const twoColumns = width >= 120;
  const leftWidth = twoColumns ? Math.floor((width - 2) / 2) : width;
  const rightWidth = width - 2 - leftWidth;
  const cards: TerminalCard[] = [];

  for (const [index, agent] of view.agents.entries()) {
    const cardWidth = twoColumns && index % 2 === 1 ? rightWidth : leftWidth;
    const innerWidth = cardWidth - 4;
    const body: string[] = [];
    const {
      name,
      label,
      tone,
      version,
      skills,
      mcp,
      codeMcp,
      hooks,
      hasContents,
      fields,
    } = agent;
    const resultLabel = `${label}${version ? ` · ${version}` : ''}`;
    const header = cardHeader(name, resultLabel, innerWidth, c.bold, c[tone]);
    if (agent.notionMcp)
      body.push(...wrapTerminalText(agent.notionMcp, innerWidth).map(c.cyan));
    if (view.releaseVersion)
      body.push(
        ...wrapTerminalText(
          `Current plan · ${view.releaseVersion}`,
          innerWidth,
        ).map(c.dim),
      );
    if (agent.planError) {
      body.push(
        ...wrapTerminalText(terminalText(agent.planError), innerWidth).map(
          c.yellow,
        ),
      );
    } else if (view.releaseVersion && hasContents) {
      const groups: [string, string[]][] = [
        ['Skills', skills.map(({ name }) => name)],
        ['MCP', mcp],
        ['Hooks', hooks],
      ];
      if (codeMcp)
        groups.splice(1, 1, ['MCP (Work)', mcp], ['MCP (Code)', codeMcp]);
      const labelWidth = Math.max(...groups.map(([label]) => label.length));
      const indent = labelWidth + 2;
      for (const [group, names] of groups) {
        if (
          group === 'Skills' &&
          skills.some(({ description }) => description)
        ) {
          const stacked = innerWidth - indent < 16;
          const nameIndent = stacked ? 2 : indent;
          const available = innerWidth - nameIndent;
          if (stacked)
            body.push(...wrapTerminalText(group, innerWidth).map(c.cyan));
          let first = true;
          for (const { name, description, dependencies } of skills) {
            for (const line of wrapTerminalText(
              terminalText(name),
              available,
            )) {
              const prefix =
                first && !stacked
                  ? `${c.cyan(group.padEnd(labelWidth))}  `
                  : ' '.repeat(nameIndent);
              body.push(`${prefix}${c.bold(line)}`);
              first = false;
            }
            const dependency = dependencyLabel(dependencies);
            if (dependency)
              body.push(
                ...wrapTerminalText(
                  terminalText(dependency),
                  available - 2,
                ).map((line) => ' '.repeat(nameIndent + 2) + c.cyan(line)),
              );
            if (description)
              body.push(
                ...description
                  .split(/\r?\n/)
                  .flatMap((line) =>
                    wrapTerminalText(terminalText(line), available - 2),
                  )
                  .map((line) => `${' '.repeat(nameIndent + 2)}${c.dim(line)}`),
              );
          }
          continue;
        }
        const nameStyle = names.length ? plain : c.dim;
        if (innerWidth - indent < 16) {
          body.push(...wrapTerminalText(group, innerWidth).map(c.cyan));
          body.push(
            ...wrapComponentNames(names, innerWidth - 2).map(
              (line) => `  ${nameStyle(line)}`,
            ),
          );
        } else {
          body.push(
            ...wrapComponentNames(names, innerWidth - indent).map((line, i) =>
              i === 0
                ? `${c.cyan(group.padEnd(labelWidth))}  ${nameStyle(line)}`
                : `${' '.repeat(indent)}${nameStyle(line)}`,
            ),
          );
        }
      }
    } else {
      body.push(
        ...wrapTerminalText(
          view.releaseVersion ? 'No package' : 'Package contents unavailable',
          innerWidth,
        ).map(c.dim),
      );
    }

    if (agent.skipped.length) {
      body.push(c.yellow(`Skipped (${agent.skipped.length})`));
      for (const { name, kind, reason } of agent.skipped) {
        const detail = `${kind === 'skill' ? 'Skill' : 'MCP'} · ${name} — ${reason}`;
        body.push(
          ...wrapTerminalText(terminalText(detail), innerWidth - 2).map(
            (line) => `  ${c.dim(line)}`,
          ),
        );
      }
    }
    const history = fields.length
      ? ['Last recorded distribution', ...fields]
      : [];
    const footer = history.flatMap((field) =>
      field
        .split(/\r?\n/)
        .flatMap((line) => wrapTerminalText(terminalText(line), innerWidth)),
    );
    cards.push({ header, body, footer });
  }

  for (let index = 0; index < cards.length; index += twoColumns ? 2 : 1) {
    const left = cards[index];
    const right = twoColumns ? cards[index + 1] : undefined;
    lines.push('');
    if (!right) {
      lines.push(...renderTerminalCard(left, leftWidth, c.dim));
      continue;
    }
    const cardHeight = ({ header, body, footer }: TerminalCard) =>
      3 +
      header.length +
      body.length +
      (footer?.length ? footer.length + 1 : 0);
    const height = Math.max(cardHeight(left), cardHeight(right));
    const paddedLeft = renderTerminalCard(left, leftWidth, c.dim, height);
    const paddedRight = renderTerminalCard(right, rightWidth, c.dim, height);
    lines.push(
      ...paddedLeft.map((line, row) => `${line}  ${paddedRight[row]}`),
    );
  }

  if (view.error !== undefined) {
    lines.push(
      '',
      ...renderTerminalCard(
        {
          header: wrapTerminalText('Toolkit source', width - 4).map(c.bold),
          body: view.error
            .split(/\r?\n/)
            .flatMap((line) => wrapTerminalText(terminalText(line), width - 4)),
        },
        width,
        c.yellow,
      ),
    );
  }
  return lines.join('\n');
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

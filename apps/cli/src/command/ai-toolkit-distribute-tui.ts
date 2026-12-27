import {
  type ToolkitTarget,
  toolkitRecord,
  toolkitTargetLabels,
} from '../domain/ai-toolkit';
import type { DistributionRow } from './ai-toolkit-output';
import type {
  DashboardLine,
  DashboardTone,
  DashboardView,
} from './dashboard-tui';

export type DistributionProgress = {
  target?: ToolkitTarget;
  message: string;
  skip?: () => void;
};

const outcomes: Record<
  string,
  { marker: string; label: string; tone: DashboardTone }
> = {
  queued: { marker: '○', label: 'Queued', tone: 'muted' },
  running: { marker: '◉', label: 'Running', tone: 'accent' },
  planned: { marker: '○', label: 'Planned', tone: 'cyan' },
  installed: { marker: '●', label: 'Installed', tone: 'green' },
  published: { marker: '●', label: 'Published', tone: 'green' },
  pending_publication: {
    marker: '◐',
    label: 'Awaiting publication',
    tone: 'yellow',
  },
  pending_sync: { marker: '◐', label: 'Awaiting sync', tone: 'yellow' },
  pending_install: { marker: '◐', label: 'Awaiting install', tone: 'yellow' },
  skipped: { marker: '○', label: 'Skipped', tone: 'muted' },
  failed: { marker: '!', label: 'Failed', tone: 'red' },
};
const labelFor = (status: string) =>
  outcomes[status] ?? { marker: '?', label: status, tone: 'muted' as const };

function resultLines(row: DistributionRow, details: boolean): DashboardLine[] {
  const status = labelFor(row.status);
  const lines: DashboardLine[] = [
    {
      text: `${status.marker} ${status.label} · ${String(row.version ?? '')}`,
      tone: status.tone,
    },
  ];
  const surfaces = toolkitRecord(row.surfaces);
  if (surfaces) {
    for (const [name, result] of [
      ['Work', surfaces.desktop],
      ['Code', surfaces.code],
    ] as const) {
      const surface = toolkitRecord(result);
      if (!surface) continue;
      const outcome = labelFor(String(surface.status));
      lines.push(
        { text: '' },
        {
          text: `${name}  ${outcome.marker} ${outcome.label}`,
          tone: outcome.tone,
        },
      );
      if (typeof surface.detail === 'string')
        lines.push({ text: surface.detail });
      if (details) {
        for (const key of ['artifact', 'destination', 'marketplace']) {
          if (typeof surface[key] === 'string')
            lines.push({ text: `${key}  ${surface[key]}`, tone: 'muted' });
        }
      }
    }
  } else if (typeof row.detail === 'string') {
    lines.push({ text: '' }, { text: row.detail });
  }

  if (
    Array.isArray(row.skills) ||
    Array.isArray(row.bindings) ||
    Array.isArray(row.hooks)
  ) {
    const groups = [
      [
        'Skills',
        Array.isArray(row.skills)
          ? row.skills
              .map((skill) => toolkitRecord(skill)?.name)
              .filter((name): name is string => typeof name === 'string')
          : [],
      ],
      [
        'MCP',
        Array.isArray(row.bindings)
          ? row.bindings.filter(
              (name): name is string => typeof name === 'string',
            )
          : [],
      ],
      [
        'Hooks',
        Array.isArray(row.hooks)
          ? row.hooks.filter((name): name is string => typeof name === 'string')
          : [],
      ],
    ] as const;
    for (const [label, names] of groups) {
      if (!names.length) continue;
      lines.push(
        { text: '' },
        { text: `${label} · ${names.length}`, tone: 'accent' },
      );
      for (const name of names) lines.push({ text: `•  ${name}` });
    }
  }
  if (
    details ||
    row.status === 'pending_publication' ||
    row.status === 'pending_install'
  ) {
    if (typeof row.artifact === 'string')
      lines.push(
        { text: '' },
        { text: 'Artifact', tone: 'muted' },
        { text: row.artifact },
      );
  }
  if (details && typeof row.destination === 'string') {
    lines.push(
      { text: '' },
      { text: 'Destination', tone: 'muted' },
      { text: row.destination },
    );
  }
  const update = toolkitRecord(row.chatgptUpdate);
  if (
    row.status === 'pending_publication' &&
    Array.isArray(update?.deletePaths) &&
    update.deletePaths.length
  ) {
    lines.push({ text: '' }, { text: 'Verify and remove', tone: 'yellow' });
    for (const path of update.deletePaths) lines.push({ text: String(path) });
  }
  if (details && Array.isArray(row.files) && row.files.length) {
    lines.push({ text: '' }, { text: 'Packaged files', tone: 'muted' });
    for (const file of row.files) lines.push({ text: String(file) });
  }
  return lines;
}

export function distributionDashboard(
  targets: readonly ToolkitTarget[],
  rows: readonly DistributionRow[],
  progress: DistributionProgress,
  version: string | undefined,
  options: { dryRun: boolean; details: boolean; done: boolean },
): DashboardView {
  const { dryRun, details, done } = options;
  const failed = rows.filter((row) => row.status === 'failed').length;
  const pending = rows.filter((row) =>
    row.status.startsWith('pending_'),
  ).length;
  return {
    title: 'Cthu AI Toolkit',
    subtitle: `${dryRun ? 'Distribution preview' : 'Distribution'}${version ? ` · ${version}` : ''}`,
    summary: [
      { text: `${rows.length}/${targets.length} complete`, tone: 'muted' },
      ...(pending
        ? [{ text: `◐ ${pending} pending`, tone: 'yellow' as const }]
        : []),
      ...(failed ? [{ text: `! ${failed} failed`, tone: 'red' as const }] : []),
      ...(!done
        ? [
            {
              text: progress.target
                ? toolkitTargetLabels[progress.target]
                : progress.message,
              tone: 'accent' as const,
            },
          ]
        : []),
    ],
    busy: !done,
    skipWait: done ? undefined : progress.skip,
    detailsOnly: true,
    sections: targets.map((target) => {
      const result = rows.find((row) => row.target === target);
      const state = labelFor(
        result?.status ?? (progress.target === target ? 'running' : 'queued'),
      );
      return {
        id: target,
        label: toolkitTargetLabels[target],
        marker: state.marker,
        tone: state.tone,
        subtitle:
          !done && progress.skip && progress.target === target
            ? 'Waiting for exit'
            : state.label,
        rows: [
          {
            id: target,
            label: toolkitTargetLabels[target],
            lines: result
              ? resultLines(result, details)
              : [
                  { text: `${state.marker} ${state.label}`, tone: state.tone },
                  { text: '' },
                  {
                    text:
                      progress.target === target || !progress.target
                        ? progress.message
                        : 'Waiting for distribution…',
                    tone: 'muted',
                  },
                ],
          },
        ],
      };
    }),
  };
}

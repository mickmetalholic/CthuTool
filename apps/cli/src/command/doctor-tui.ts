import {
  type DoctorCheck,
  type DoctorProgress,
  doctorGroups,
  summarizeDoctor,
} from '../domain/doctor';
import type {
  DashboardRow,
  DashboardTone,
  DashboardView,
} from './dashboard-tui';
import { doctorLabel } from './doctor-output';

const statuses = {
  ok: { marker: '✓', label: 'Passed', tone: 'green' },
  update: { marker: '↑', label: 'Update', tone: 'cyan' },
  warning: { marker: '!', label: 'Warning', tone: 'yellow' },
  error: { marker: '✕', label: 'Failed', tone: 'red' },
  skipped: { marker: '○', label: 'Skipped', tone: 'muted' },
} as const satisfies Record<
  string,
  { marker: string; label: string; tone: DashboardTone }
>;

export function doctorDashboard(
  checks?: readonly DoctorCheck[],
  offline = false,
  progress?: DoctorProgress,
): DashboardView {
  const items = checks ?? progress?.items ?? [];
  const finished = items.filter(
    (item): item is DoctorCheck => item.status !== 'pending',
  );
  const remaining = items.length - finished.length;
  const summary = summarizeDoctor(finished);
  return {
    title: 'CHC Doctor',
    subtitle: offline ? 'Offline checks' : 'Health checks',
    busy: !checks,
    notice: checks
      ? undefined
      : 'Checking configuration, connections and installation…',
    summary: [
      ...(!checks
        ? [
            {
              text: `${finished.length}/${items.length} checked${remaining ? ` · ${remaining} checking` : ''}`,
              tone: 'accent' as const,
            },
          ]
        : []),
      ...Object.entries(statuses).flatMap(([id, status]) => {
        const count = summary[id as keyof typeof summary];
        return count
          ? [
              {
                text: `${status.marker} ${count} ${status.label.toLowerCase()}`,
                tone: status.tone,
              },
            ]
          : [];
      }),
    ],
    sections: doctorGroups.map((group) => {
      const groupItems = items.filter((check) => check.group === group);
      const itemsDone = groupItems.filter(
        (item): item is DoctorCheck => item.status !== 'pending',
      );
      const problem =
        itemsDone.find(({ status }) => status === 'error') ??
        itemsDone.find(({ status }) => status === 'warning') ??
        itemsDone.find(({ status }) => status === 'update');
      const groupStatus =
        problem?.status ??
        (itemsDone.some(({ status }) => status === 'ok') ? 'ok' : 'skipped');
      return {
        id: group,
        label: group,
        wrapValues: group === 'Configuration',
        loading: groupItems.some(({ status }) => status === 'pending'),
        ...(groupItems.length && groupItems.length === itemsDone.length
          ? {
              marker: statuses[groupStatus].marker,
              tone: statuses[groupStatus].tone,
            }
          : {}),
        rows: groupItems.map((check, index) => {
          const heading =
            check.category !== groupItems[index - 1]?.category
              ? check.category
              : undefined;
          const row: DashboardRow =
            check.status === 'pending'
              ? {
                  id: check.id,
                  label: doctorLabel(check),
                  loading: true,
                  tone: 'accent' as const,
                  value: 'Checking',
                  lines: [
                    { text: 'Check in progress', tone: 'muted' as const },
                  ],
                }
              : {
                  id: check.id,
                  label: doctorLabel(check),
                  marker: statuses[check.status].marker,
                  tone: statuses[check.status].tone,
                  value: statuses[check.status].label,
                  lines: [
                    { text: check.message, tone: statuses[check.status].tone },
                    ...(check.detail
                      ? [
                          { text: '' },
                          ...check.detail.split('\n').map((text) => ({ text })),
                        ]
                      : []),
                    ...(check.action
                      ? [
                          { text: '' },
                          { text: 'Suggested action', tone: 'muted' as const },
                          { text: check.action, tone: 'accent' as const },
                        ]
                      : []),
                  ],
                };
          if (!check.key) return row;
          return {
            ...row,
            heading,
            value: check.key,
            valueTone: 'muted' as const,
            valueSource: {
              pending: 'Checking',
              ok: check.message,
              warning: 'Unset',
              error: 'Unavailable',
              skipped:
                check.message === 'Not configured' ? 'Unset' : 'Disabled',
              update: 'Update',
            }[check.status],
            lines: [{ text: check.key, tone: 'accent' as const }, ...row.lines],
          };
        }),
      };
    }),
  };
}

import { basename } from 'node:path';
import {
  editMerge,
  type FileChange,
  type FileChoice,
  fileChoices,
  type MergeDraft,
} from '../domain/dotfiles/configuration';
import {
  actionable,
  type Change,
  defaults,
  executePlan,
  type Options,
  type Outcome,
  type Plan,
  planChanges,
} from '../domain/dotfiles/workflow';
import type { DotfilesSystem } from '../infra/dotfiles/system';
import type { CliContext } from '../runtime/cli-context';
import { terminalText } from '../runtime/terminal-text';
import { promptConfigValue } from './config-tui';
import {
  type DashboardRow,
  type DashboardView,
  openDashboard,
} from './dashboard-tui';
import { type DiffMode, diffPreview } from './file-diff';

const previous = { id: 'previous', label: '←' };
const next = { id: 'next', label: '→' };
const layout = { id: 'layout', label: 'D View' };
const names: Record<FileChoice, string> = {
  apply: 'Use repo',
  merge: 'Manual merge',
  import: 'Use local',
};
function fileLabel(row: FileChange, value: FileChoice) {
  if (value === 'apply' && row.status === 'create') return 'Create';
  if (value === 'merge' && row.draft) return 'Draft ready';
  return names[value];
}
function decision(
  row: FileChange,
  choices: ReadonlyMap<string, FileChoice>,
): FileChoice {
  return choices.get(row.id) ?? fileChoices(row)[0] ?? 'apply';
}
export function updateSelection(
  item: Change,
  action: string,
  selected: Set<string>,
  choices: Map<string, FileChoice>,
) {
  if (item.kind === 'config') {
    if (!fileChoices(item).length) return;
    const current = decision(item, choices);
    if (action !== 'toggle') {
      choices.set(
        item.id,
        cycleChoice(item, current, action === 'previous' ? -1 : 1),
      );
      return;
    }
    choices.set(item.id, current);
  } else if (action !== 'toggle' || !actionable(item)) return;
  if (selected.has(item.id)) selected.delete(item.id);
  else selected.add(item.id);
}

export function cycleChoice(
  row: FileChange,
  current: FileChoice,
  step: number,
) {
  const items = fileChoices(row);
  if (items.length < 2) return items[0] ?? current;
  return items[(items.indexOf(current) + step + items.length) % items.length];
}

function fileRow(
  row: FileChange,
  selected: Set<string>,
  choices: ReadonlyMap<string, FileChoice>,
  mode: DiffMode,
  result?: Outcome,
): DashboardRow {
  const done = result?.status === 'done';
  const available = fileChoices(row);
  const choice = decision(row, choices);
  const canChoose = !done && available.length > 0;
  const canCycle = canChoose && available.length > 1;
  const label = terminalText(row.name);
  const lines: DashboardRow['lines'] = [];
  const draft = choice === 'merge' ? row.draft : undefined;
  const repositoryWrite =
    choice === 'import' || (draft && draft.destination !== 'local');
  const repositoryOnly =
    choice === 'import' || draft?.destination === 'repository';
  const repositoryPatch = draft?.repositoryDetail ?? row.repositoryDetail;
  const patch = repositoryOnly
    ? repositoryPatch
    : (draft?.detail ?? row.detail);
  const diff = patch
    ? diffPreview(
        patch,
        mode,
        draft ? 'Draft' : repositoryOnly ? 'Local' : 'Repository',
        repositoryOnly ? 'Repository' : 'Local',
      )
    : undefined;
  const secondDiff =
    draft?.destination === 'both' && repositoryPatch
      ? diffPreview(repositoryPatch, mode, 'Draft', 'Repository')
      : undefined;
  const explanation = {
    apply:
      row.status === 'create'
        ? 'Create a local file from the repository.'
        : 'Repository → Local · Back up and replace the local file.',
    merge: draft
      ? `Draft → ${draft.destination === 'both' ? 'Local + Repository' : draft.destination === 'local' ? 'Local' : 'Repository'} · T Target · M Edit`
      : 'M Open editor · repository on the left, editable local draft on the right.',
    import:
      'Local → Repository · Back up and update the Git file. Review with git diff.',
  }[choice];
  if (result)
    lines.push({
      text: terminalText(result.detail),
      tone: done ? 'green' : 'red',
    });
  if (!done) {
    lines.push({
      text: `${row.status.toUpperCase()}   ·   ${canChoose ? available.map((m) => (m === choice ? `[ ${fileLabel(row, m)} ]` : fileLabel(row, m))).join('    ') : 'Manual review'}`,
      tone: row.status === 'conflict' ? 'yellow' : 'accent',
    });
    lines.push({
      text: canChoose
        ? explanation
        : 'No automatic changes. Review the file manually.',
      tone: 'muted',
    });
    if (canChoose && repositoryWrite && row.repositoryPath?.endsWith('.tmpl'))
      lines.push({
        text: 'Replaces the entire shared template, including its logic.',
        tone: 'yellow',
      });
    if (canChoose && repositoryWrite && row.repositoryPath)
      lines.push({ text: terminalText(row.repositoryPath), tone: 'muted' });
    if (!selected.has(row.id) && canChoose)
      lines.push({
        text: 'Not selected · Space to include this file.',
        tone: 'muted',
      });
    if (repositoryOnly && !diff)
      lines.push({
        text: 'Repository content already matches.',
        tone: 'muted',
      });
    else if (patch && !diff)
      for (const line of patch.split(/\r?\n/))
        lines.push({ text: terminalText(line), tone: 'muted' });
  }
  return {
    id: row.id,
    label,
    value: result?.status ?? (canChoose ? fileLabel(row, choice) : row.status),
    marker: done ? '✓' : canChoose ? (selected.has(row.id) ? '☑' : '☐') : '·',
    tone: row.status === 'conflict' ? 'yellow' : 'muted',
    valueTone:
      result?.status === 'failed'
        ? 'red'
        : done
          ? 'green'
          : selected.has(row.id)
            ? 'cyan'
            : 'muted',
    lines,
    diff: done ? undefined : diff,
    secondDiff: done ? undefined : secondDiff,
    arrows: canCycle ? { left: previous, right: next } : undefined,
    actions: [
      ...(canChoose ? [toggle] : []),
      ...(canCycle ? [{ ...next, label: 'Next' }] : []),
      ...(canChoose && available.includes('merge') ? [edit] : []),
      ...(draft?.repositoryDetail && !done ? [targetAction] : []),
      ...(diff && !done ? [layout] : []),
      review,
      refresh,
    ],
  };
}
const targetAction = { id: 'target', label: 'T Target' };
const edit = { id: 'edit', label: 'M Edit' };
const toggle = { id: 'toggle', label: 'Toggle' };
const review = { id: 'review', label: 'Review' };
const refresh = { id: 'refresh', label: 'Refresh' };
const upgrade = { id: 'upgrade', label: 'Updates' };
function changeRow(
  row: Extract<Change, { kind: 'tools' }>,
  selected: Set<string>,
  result?: Outcome,
): DashboardRow {
  const label = terminalText(row.name);
  const checked = selected.has(row.id);
  const lines: DashboardRow['lines'] = [];
  if (result)
    lines.push({
      text: terminalText(result.detail),
      tone: result.status === 'done' ? 'green' : 'red',
    });
  if (row.kind === 'tools') {
    lines.push({
      text: [row.method, row.pkg].filter(Boolean).join(' · ') || 'Manual check',
      tone: 'accent',
    });
    if (row.action)
      lines.push({
        text: [row.action.command, ...row.action.args].join(' '),
        tone: 'cyan',
      });
    if (row.status === 'extra')
      lines.push({
        text: 'Installed outside the device list. Kept locally.',
        tone: 'muted',
      });
  }
  if (row.depends.length)
    lines.push({ text: `Requires ${row.depends.join(', ')}`, tone: 'muted' });
  for (const text of row.detail.split(/\r?\n/)) {
    lines.push({ text: terminalText(text) });
  }
  return {
    id: row.id,
    label,
    value: result?.status ?? row.status,
    marker:
      result?.status === 'done'
        ? '✓'
        : actionable(row)
          ? checked
            ? '☑'
            : '☐'
          : '·',
    valueTone:
      result?.status === 'failed'
        ? 'red'
        : result?.status === 'done' || row.status === 'ready'
          ? 'green'
          : checked
            ? 'cyan'
            : 'yellow',
    lines,
    actions: [
      ...(actionable(row) && result?.status !== 'done' ? [toggle] : []),
      review,
      refresh,
    ],
  };
}
export function dotfilesView(
  plan: Plan,
  selected: Set<string>,
  results: Outcome[] = [],
  notice?: string,
  choices: ReadonlyMap<string, FileChoice> = new Map(),
  mode: DiffMode = 'auto',
): DashboardView {
  const sections: DashboardView['sections'] = [];
  const byId = new Map(results.map((r) => [r.id, r]));
  for (const kind of ['tools', 'config'] as const) {
    const rows = plan.changes
      .filter((r) => r.kind === kind)
      .map((r) =>
        r.kind === 'config'
          ? fileRow(r, selected, choices, mode, byId.get(r.id))
          : changeRow(r, selected, byId.get(r.id)),
      );
    const error = plan.errors[kind];
    if (error)
      rows.push({
        id: `error:${kind}`,
        label: 'Unavailable',
        tone: 'red',
        lines: [{ text: terminalText(error), tone: 'red' }],
        actions: [refresh],
      });
    if (!rows.length)
      rows.push({
        id: `empty:${kind}`,
        label: kind === 'config' ? 'In sync' : 'No tools',
        tone: 'green',
        lines: [{ text: 'No pending changes.' }],
        actions: [refresh],
      });
    sections.push({
      id: kind,
      label: kind === 'config' ? 'Config' : 'Dev Tools',
      subtitle: `${rows.length} items`,
      rows,
    });
  }
  const failed = results.filter((t) => t.status !== 'done').length;
  return {
    title: 'Dotfiles',
    subtitle: [
      plan.device?.name,
      basename(plan.source),
      plan.branch,
      plan.profile,
    ]
      .filter(Boolean)
      .join('  ·  '),
    summary: [
      { text: plan.source, tone: 'muted' },
      {
        text:
          selected.size +
          ' selected' +
          (results.length
            ? '   ·   ' +
              (results.length - failed) +
              ' verified   ·   ' +
              failed +
              ' pending'
            : ''),
        tone: failed ? 'yellow' : 'accent',
      },
    ],
    sections,
    notice,
    diffNavigation: true,
    shortcuts: {
      space: toggle,
      m: edit,
      t: targetAction,
      a: review,
      r: refresh,
      u: upgrade,
      d: layout,
    },
    hint: 'Space Toggle  A Review  U Updates  R Refresh  Esc Exit',
  };
}

export async function showDotfiles(
  context: CliContext,
  system: DotfilesSystem,
  options: Options,
) {
  let choosingDevice = false;
  const loading: DashboardView = {
    title: 'Dotfiles',
    busy: true,
    sections: [
      { id: 'tools', label: 'Dev Tools', rows: [], loading: true },
      { id: 'config', label: 'Config', rows: [], loading: true },
    ],
  };
  let plan: Plan;
  let selected = new Set<string>();
  const choices = new Map<string, FileChoice>();
  let mode: DiffMode = 'auto';
  let results: Outcome[] = [];
  const view = (notice?: string) =>
    dotfilesView(plan, selected, results, notice, choices, mode);
  let dashboard: Awaited<ReturnType<typeof openDashboard>>;
  async function reload() {
    const ui = dashboard;
    if (!ui) return;
    ui.update(loading);
    plan = await planChanges(system, options, async (editor) => {
      choosingDevice = true;
      try {
        return await promptConfigValue(ui.ui, ui.renderer, editor);
      } finally {
        choosingDevice = false;
      }
    });
    results = [];
    choices.clear();
    selected = defaults(plan);
    if (plan.errors.tools) selected.clear();
    ui.update(
      view(
        Object.values(plan.errors).join(' · ') ||
          (options.upgrade
            ? 'Updates checked · select changes to include them'
            : undefined),
      ),
    );
  }
  dashboard = await openDashboard(context, loading, async (action, row) => {
    const ui = dashboard;
    if (!ui || choosingDevice) return;
    if (action.id === 'refresh' || action.id === 'upgrade') {
      if (
        plan.changes.some(
          (r) =>
            r.kind === 'config' &&
            r.draft &&
            !results.some((t) => t.id === r.id && t.status === 'done'),
        )
      ) {
        const discard = await promptConfigValue(ui.ui, ui.renderer, {
          title: 'Discard staged merge drafts?',
          description:
            'Refreshing builds a new preview and clears draft edits.',
          current: 'cancel',
          choices: [
            { label: 'Return to preview', value: 'cancel' },
            { label: 'Discard drafts and refresh', value: 'discard' },
          ],
        });
        if (discard !== 'discard') return;
      }
      if (action.id === 'upgrade') options.upgrade = !options.upgrade;
      await reload();
      return;
    }
    if (action.id === 'layout') {
      if (ui.renderer.width < 124) {
        ui.update(view('Widen the terminal to 124 columns for split view.'));
        return;
      }
      mode = mode === 'unified' ? 'split' : 'unified';
      ui.update(view());
      return;
    }
    const item = plan.changes.find((r) => r.id === row.id);
    async function chooseDestination(file: FileChange, draft: MergeDraft) {
      if (!ui || !draft.repositoryDetail || !file.repositoryPath) return;
      const destination = await promptConfigValue(ui.ui, ui.renderer, {
        title: 'Merge destination',
        description: [
          terminalText(file.name),
          terminalText(file.repositoryPath),
          file.repositoryPath.endsWith('.tmpl')
            ? 'Writing to the repository replaces the entire shared template.'
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
        current: draft.destination,
        choices: [
          { value: 'local', label: 'Local only' },
          { value: 'repository', label: 'Repository only' },
          { value: 'both', label: 'Local + Repository' },
        ],
      });
      if (
        destination === 'local' ||
        destination === 'repository' ||
        destination === 'both'
      )
        draft.destination = destination;
    }
    async function editFile(file: FileChange) {
      if (!plan.profile || !fileChoices(file).includes('merge')) return;
      ui?.update({
        ...view('Edit the right side, then save and close the comparison tab.'),
        busy: true,
      });
      try {
        const draft = await editMerge(system, plan.source, plan.profile, file);
        if (draft) {
          file.draft = draft;
          choices.set(file.id, 'merge');
          ui?.update(view());
          await chooseDestination(file, draft);
        }
        ui?.update(
          view(
            draft
              ? selected.has(file.id)
                ? 'Draft ready · A Review'
                : 'Draft ready · Space to include this file.'
              : 'Editor closed without changes.',
          ),
        );
      } catch (error) {
        ui?.update(
          view(
            error instanceof Error
              ? terminalText(error.message)
              : 'Editor failed.',
          ),
        );
      }
    }
    const finished = results.some(
      (r) => r.id === row.id && r.status === 'done',
    );
    if (
      action.id === 'target' &&
      item?.kind === 'config' &&
      item.draft &&
      decision(item, choices) === 'merge' &&
      !finished
    ) {
      await chooseDestination(item, item.draft);
      ui.update(view());
      return;
    }
    if (action.id === 'edit' && item?.kind === 'config' && !finished) {
      await editFile(item);
      return;
    }
    if (
      item &&
      !finished &&
      ['toggle', 'previous', 'next'].includes(action.id)
    ) {
      updateSelection(item, action.id, selected, choices);
    } else if (action.id === 'review') {
      const changes = plan.changes.filter((r) => selected.has(r.id));
      if (!changes.length) {
        ui.update(view('Select a change first.'));
        return;
      }
      const pending = changes.find(
        (r): r is FileChange =>
          r.kind === 'config' && decision(r, choices) === 'merge' && !r.draft,
      );
      if (pending) {
        ui.update(
          view(
            `Press M to edit the selected file before review: ${terminalText(pending.name)}`,
          ),
        );
        return;
      }
      const answer = await promptConfigValue(ui.ui, ui.renderer, {
        title: `Apply ${changes.length} changes?`,
        description: [
          ...Object.values(plan.errors),
          ...changes.map((r) => {
            if (r.kind === 'tools')
              return `${r.method} · ${terminalText(r.name)}`;
            const choice = decision(r, choices);
            const name = terminalText(r.name);
            if (choice === 'apply')
              return r.status === 'create'
                ? `Create local · ${name}`
                : `Use repo · Repository → Local · ${name}`;
            const destination =
              choice === 'import' ? 'repository' : r.draft?.destination;
            const lines: string[] = [];
            if (destination !== 'repository')
              lines.push(`Draft → Local · ${name}`);
            if (destination !== 'local' && r.repositoryPath) {
              const label = r.repositoryPath.endsWith('.tmpl')
                ? 'Replace entire template'
                : 'Repository';
              lines.push(
                `${choice === 'import' ? 'Local' : 'Draft'} → ${label} · ${terminalText(r.repositoryPath)}`,
              );
            }
            return lines.join('\n');
          }),
        ].join('\n'),
        current: 'cancel',
        choices: [
          { label: 'Return to preview', value: 'cancel' },
          { label: 'Apply selected changes', value: 'apply' },
        ],
      });
      if (answer !== 'apply') return;
      const updates = await executePlan(
        system,
        plan,
        selected,
        (name) =>
          ui.update({
            ...view(`Applying ${terminalText(name)}`),
            busy: true,
          }),
        choices,
      );
      results = [...results.filter((r) => !selected.has(r.id)), ...updates];
      for (const r of updates) if (r.status === 'done') selected.delete(r.id);
    }
    ui.update(
      view(
        results.length ? 'A Review remaining   ·   R Check again' : undefined,
      ),
    );
  });
  if (!dashboard) return false;
  try {
    await reload();
    await dashboard.wait();
  } finally {
    if (!dashboard.renderer.isDestroyed) await dashboard.close();
  }
  return true;
}

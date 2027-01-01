import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { redactSecrets } from '../../infra/dotfiles/notion-http';
import { installedSource } from '../../infra/dotfiles/source';
import { checkedRun, type DotfilesSystem } from '../../infra/dotfiles/system';
import { ensureDotfilesTools } from '../../infra/dotfiles/tooling';
import { readDevice } from '../chc-config-store';
import {
  applyTarget,
  type FileChange,
  type FileChoice,
  fileChanges,
  fileChoices,
  templateProfile,
} from './configuration';
import { type Device, deviceCatalog, type Picker, type Tool } from './live';
import { inventory, type SoftwareChange } from './software';

function codeCommand(s: DotfilesSystem, extension?: string) {
  if (
    extension !== undefined &&
    !/^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*$/i.test(extension)
  )
    throw new Error('Invalid VS Code extension ID');
  const args = extension
    ? ['--install-extension', extension]
    : ['--list-extensions'];
  return s.os === 'windows'
    ? {
        command: 'powershell.exe',
        args: [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          `& code.cmd ${args.join(' ')}; exit $LASTEXITCODE`,
        ],
      }
    : { command: 'code', args };
}
async function installedExtensions(s: DotfilesSystem) {
  const { command, args } = codeCommand(s);
  const output = await checkedRun(s, command, args, {
    cwd: s.home,
    timeoutMs: 30000,
  });
  return new Set(
    output
      .toLowerCase()
      .split(/\r?\n/)
      .map((v) => v.trim()),
  );
}
export async function extensionChanges(
  s: DotfilesSystem,
  source: string,
  ready: boolean,
): Promise<SoftwareChange[]> {
  const ids: unknown = JSON.parse(
    await readFile(
      join(source, 'dotfiles/preferences/vscode/extensions.json'),
      'utf8',
    ),
  );
  if (!Array.isArray(ids) || ids.some((v) => typeof v !== 'string'))
    throw new Error('Invalid VS Code extension list');
  const installed = ready
    ? await installedExtensions(s).catch(() => undefined)
    : new Set<string>();
  const rows: SoftwareChange[] = [];
  for (const pkg of new Set<string>(ids)) {
    const action = codeCommand(s, pkg);
    if (
      installed?.has(pkg.toLowerCase()) ||
      (s.os !== 'windows' && pkg === 'ms-vscode-remote.remote-wsl')
    )
      continue;
    rows.push({
      kind: 'tools',
      id: `extension:${pkg}`,
      name: `VS Code · ${pkg}`,
      method: 'VS Code',
      pkg,
      checks: [],
      aliases: [],
      status: installed ? 'missing' : 'manual',
      depends: ['visual-studio-code'],
      detail: installed
        ? 'Missing extension'
        : 'Cannot list extensions. Check the code command in PATH.',
      action: installed ? action : undefined,
    });
  }
  return rows;
}

export type Change = SoftwareChange | FileChange;
export type Options = { only?: 'tools' | 'config'; upgrade?: boolean };
export type Plan = {
  source: string;
  branch?: string;
  profile?: string;
  device?: Device;
  changes: Change[];
  errors: Partial<Record<Change['kind'], string>>;
};
export type Outcome = {
  id: string;
  name: string;
  status: 'done' | 'skipped' | 'failed';
  detail: string;
};
function reason(err: unknown) {
  return redactSecrets(err instanceof Error ? err.message : 'Operation failed');
}
export function actionable(row: Change) {
  return row.kind === 'tools'
    ? !!row.action
    : !!row.detail && ['create', 'modify'].includes(row.status);
}
export function defaults(plan: Plan, upgrade = false) {
  const ids = new Set<string>();
  const unavailable = new Set<string>();
  for (const row of plan.changes) {
    const enabled =
      actionable(row) &&
      (row.kind === 'config'
        ? row.status === 'create'
        : row.status === 'missing' || upgrade);
    if (enabled && !row.depends.some((d) => unavailable.has(d)))
      ids.add(row.id);
    else if (row.kind === 'tools' && row.status !== 'ready')
      unavailable.add(row.name);
  }
  return ids;
}

export async function planChanges(
  s: DotfilesSystem,
  opts: Options = {},
  prompt?: Picker,
  source = installedSource(),
): Promise<Plan> {
  const plan: Plan = { source, errors: {}, changes: [] };
  const git = await s
    .run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: source })
    .catch(() => undefined);
  if (git?.code === 0) plan.branch = git.stdout.trim();
  if (opts.only !== 'config') {
    try {
      const { device, tools } = await deviceCatalog(s, source, prompt);
      plan.device = device;
      plan.changes.push(...(await inventory(s, tools, opts.upgrade)));
      const code = plan.changes.find(
        (r) =>
          r.kind === 'tools' &&
          r.name === 'visual-studio-code' &&
          r.status !== 'extra',
      );
      if (code)
        plan.changes.push(
          ...(await extensionChanges(s, source, code.status !== 'missing')),
        );
      if (
        opts.only !== 'tools' &&
        !(await s.which('chezmoi')) &&
        !plan.changes.some((r) => r.name === 'chezmoi')
      ) {
        plan.changes.unshift({
          kind: 'tools',
          name: 'chezmoi',
          id: 'prerequisite:chezmoi',
          method: 'CHC prerequisite',
          pkg: 'chezmoi',
          checks: ['chezmoi'],
          aliases: [],
          status: 'missing',
          depends: [],
          detail: 'Install chezmoi and refresh to preview home files.',
          action: { command: 'bootstrap', args: ['chezmoi'] },
        });
      }
    } catch (error) {
      plan.errors.tools = reason(error);
    }
  }
  if (opts.only !== 'tools') {
    try {
      plan.profile = await templateProfile(s, source);
      if (!(await s.which('chezmoi')))
        throw new Error(
          'chezmoi is required. Install it, then refresh the preview.',
        );
      const linked =
        plan.device && !plan.errors.tools
          ? new Set(
              plan.changes
                .filter((row) => row.kind === 'tools' && row.status !== 'extra')
                .map((row) => row.name),
            )
          : undefined;
      const files = await fileChanges(
        s,
        source,
        plan.profile,
        !!prompt,
        linked,
      );
      plan.changes.push(...files);
    } catch (error) {
      plan.errors.config = reason(error);
    }
  }
  return plan;
}

async function install(s: DotfilesSystem, row: SoftwareChange) {
  const action = row.action;
  if (!action) throw new Error('Manual installation required');
  if (row.id === 'prerequisite:chezmoi') {
    const [tool] = await ensureDotfilesTools(s, undefined, ['chezmoi']);
    return tool.path;
  }
  await checkedRun(s, action.command, action.args, {
    cwd: s.home,
    timeoutMs: 900000,
  });
  if (row.id.startsWith('extension:')) {
    if (!(await installedExtensions(s)).has(row.pkg.toLowerCase()))
      throw new Error('Extension verification failed.');
    return 'Verified extension';
  }
  const tool: Tool = {
    id: row.id,
    name: row.name,
    selected: true,
    method: row.method,
    pkg: row.pkg,
    checks: row.checks,
    aliases: row.aliases,
    runtime: '',
  };
  const [verified] = await inventory(s, [tool], row.status === 'upgrade');
  if (verified?.status !== 'ready')
    throw new Error(
      'Verification failed. Refresh PATH and retry. ' +
        (verified?.detail ?? ''),
    );
  return verified.detail;
}
export async function executePlan(
  s: DotfilesSystem,
  plan: Plan,
  selected: ReadonlySet<string>,
  progress?: (name: string) => void,
  decisions: ReadonlyMap<string, FileChoice> = new Map(),
) {
  const outcomes: Outcome[] = [];
  const blocked = new Set(
    plan.changes
      .filter(
        (r) =>
          r.kind === 'tools' &&
          ['missing', 'manual', 'extra', 'blocked', 'version'].includes(
            r.status,
          ),
      )
      .map((r) => r.name),
  );
  const pending = plan.changes.filter((row) => selected.has(row.id));
  // Recheck the device before writing the confirmed cross-section plan.
  if (plan.device && (await readDevice(s.home)) !== plan.device.id)
    return pending.map((row) => ({
      id: row.id,
      name: row.name,
      status: 'failed' as const,
      detail: 'Device binding changed. Refresh the plan.',
    }));
  for (const row of pending) {
    progress?.(row.name);
    const record = (status: Outcome['status'], detail: string) => {
      outcomes.push({ id: row.id, name: row.name, status, detail });
      if (row.kind === 'tools') {
        if (status === 'done') blocked.delete(row.name);
        else blocked.add(row.name);
      }
    };
    const choice = row.kind === 'config' ? decisions.get(row.id) : undefined;
    const missing =
      choice === 'import' ||
      (choice === 'merge' &&
        row.kind === 'config' &&
        row.draft?.destination === 'repository')
        ? []
        : row.depends.filter((dep) => blocked.has(dep));
    if (row.kind === 'config' && blocked.has('chezmoi'))
      missing.push('chezmoi');
    if (missing.length) {
      record('skipped', `Requires ${missing.join(', ')}`);
      continue;
    }
    const allowed =
      choice && row.kind === 'config'
        ? fileChoices(row).includes(choice)
        : actionable(row);
    if (!allowed) {
      record('skipped', 'Manual review required');
      continue;
    }
    try {
      if (row.kind === 'tools') {
        if (!plan.device || plan.errors.tools)
          throw new Error('Dev Tools unavailable. Refresh the plan.');
        record('done', await install(s, row));
      } else {
        if (!plan.profile || plan.errors.config)
          throw new Error('Template profile unavailable.');
        const backup = await applyTarget(
          s,
          plan.source,
          plan.profile,
          row,
          choice,
        );
        record('done', backup ? `Verified · backup ${backup}` : 'Verified');
      }
    } catch (error) {
      record('failed', reason(error));
    }
  }
  return outcomes;
}

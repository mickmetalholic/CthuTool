import { randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  open,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
} from 'node:fs/promises';
import { hostname } from 'node:os';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import { createTwoFilesPatch } from 'diff';
import { parse as parseYaml } from 'yaml';
import {
  assertNoLinks,
  privateDirectory,
  privateWrite,
} from '../../infra/dotfiles/private-store';
import { digest } from '../../infra/dotfiles/source';
import { checkedRun, type DotfilesSystem } from '../../infra/dotfiles/system';
import {
  preferences,
  projectPreferences,
  validatePreferences,
} from './preferences';

export async function chezmoi(
  system: DotfilesSystem,
  source: string,
  host: string,
  args: string[],
  options?: Parameters<DotfilesSystem['run']>[2] & { force?: boolean },
) {
  const shim = await system.which('chezmoi');
  const executable =
    system.os === 'windows' &&
    shim &&
    /[\\/]mise[\\/]shims[\\/]chezmoi(?:\.cmd)?$/i.test(shim)
      ? (
          await checkedRun(system, 'mise', ['which', 'chezmoi'], {
            cwd: source,
          })
        ).trim()
      : (shim ?? 'chezmoi');
  return checkedRun(
    system,
    executable,
    [
      '--source',
      source,
      '--destination',
      system.home,
      '--override-data',
      JSON.stringify({ local: { host, chc: true } }),
      options?.force ? '--force' : '--force=false',
      '--interactive=false',
      '--no-pager',
      ...(!options?.terminal ? ['--no-tty'] : []),
      ...args,
    ],
    options,
  );
}
export async function managedTargets(
  system: DotfilesSystem,
  source: string,
  host: string,
): Promise<string[]> {
  return (
    await chezmoi(system, source, host, [
      'managed',
      '--include',
      'files,symlinks',
      '--path-style',
      'absolute',
      '--nul-path-separator',
    ])
  )
    .split('\0')
    .filter(Boolean);
}
export const stateRoot = (s: DotfilesSystem, source: string) =>
  join(s.home, '.cthutool/state/dotfiles', digest(source).slice(0, 24));
function validateTarget(path: string, s: DotfilesSystem) {
  const target = resolve(path.replace(/^~(?=\/|\\|$)/, s.home));
  const rel = relative(s.home, target);
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel))
    throw new Error(
      'Select explicit files under home; do not import the home directory',
    );
  const normalized = rel.replaceAll('\\', '/').toLowerCase();
  if (
    normalized.startsWith('.ssh/') ||
    /(^|\/)(\.cthutool|\.aws|\.gnupg|\.kube|\.git|\.gitconfig|\.netrc|\.npmrc|\.env(?:\..*)?|credentials?|secrets?|id_[^/]+)(\/|$)/.test(
      normalized,
    ) ||
    /\.(pem|key|p12|pfx)$/.test(normalized)
  )
    throw new Error(`Sensitive configuration is excluded: ${rel}`);
  return target;
}
async function fileState(path: string) {
  try {
    const info = await lstat(path);
    if (info.isSymbolicLink())
      return { text: await readlink(path), mode: info.mode, link: true };
    if (!info.isFile())
      throw new Error(
        `Only explicit regular files or links can be reviewed: ${path}`,
      );
    return { text: await readFile(path, 'utf8'), mode: info.mode, link: false };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      return { text: undefined, mode: 0, link: false };
    throw e;
  }
}
async function backupTarget(target: string, source: string, s: DotfilesSystem) {
  const state = await fileState(target);
  if (state.text === undefined) return undefined;
  const path = join(
    stateRoot(s, source),
    'backups',
    `${Date.now()}-${digest(target).slice(0, 16)}.json`,
  );
  await privateWrite(path, JSON.stringify({ target, ...state }), s);
  return path;
}
async function requireCheckout(s: DotfilesSystem, source: string) {
  const root = join(source, 'dotfiles/home');
  await assertNoLinks(root, source);
  const gitRoot = (
    await checkedRun(s, 'git', ['rev-parse', '--show-toplevel'], {
      cwd: source,
    })
  ).trim();
  if ((await realpath(gitRoot)) !== (await realpath(source)))
    throw new Error(
      'Use chc config set chc.source to select a Git checkout before adding files.',
    );
  return root;
}

async function requireManualGit(
  s: DotfilesSystem,
  source: string,
  host: string,
) {
  const config = JSON.parse(
    await chezmoi(s, source, host, ['dump-config', '--format', 'json']),
  );
  if (config.git?.autoadd || config.git?.autocommit || config.git?.autopush)
    throw new Error(
      'Disable chezmoi git.autoAdd, git.autoCommit and git.autoPush before dotfiles add; source changes must remain available for Git review.',
    );
}

async function replaceReviewedFile(
  target: string,
  content: string,
  mode: number,
  verify: () => Promise<unknown>,
) {
  const temporary = `${target}.chc-${randomUUID()}`;
  const file = await open(temporary, 'wx', mode & 0o777);
  try {
    try {
      await file.writeFile(content);
      if (process.platform !== 'win32') await file.chmod(mode & 0o777);
      await file.sync();
    } finally {
      await file.close();
    }
    await verify();
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}

// Let chezmoi own source path attributes, templates, conflict state and merge tools.
export async function adoptFiles(
  s: DotfilesSystem,
  source: string,
  host: string,
  paths: string[],
  interactive: boolean,
) {
  if (!paths.length) throw new Error('Usage: chc dotfiles add <home-path...>');
  const targets = [...new Set(paths.map((p) => validateTarget(p, s)))];
  const root = await requireCheckout(s, source);
  const canonical = (path: string) =>
    s.os === 'windows' ? resolve(path).toLowerCase() : resolve(path);
  const managed = new Set(
    (await managedTargets(s, source, host)).map(canonical),
  );
  const operations: { target: string; command: 'add' | 'merge' }[] = [];
  for (const target of targets) {
    const key = relative(s.home, target).replaceAll('\\', '/').toLowerCase();
    if (
      key === '.config/git/config' ||
      preferences(s.os).some((p) => p.name.toLowerCase() === key)
    )
      throw new Error(
        'Cannot import an entire application settings file. Review shared preferences in chc dotfiles.',
      );
    await assertNoLinks(dirname(target), s.home);
    const local = await fileState(target);
    if (local.text === undefined)
      throw new Error(`Adoption target does not exist: ${target}`);
    if (local.link) throw new Error(`Select a regular home file: ${target}`);
    let template = false;
    if (managed.has(canonical(target))) {
      const path = (
        await chezmoi(s, source, host, ['source-path', '--', target])
      ).trim();
      await assertNoLinks(path, root);
      template = path.toLowerCase().endsWith('.tmpl');
    }
    if (template && !interactive)
      throw new Error(
        `Template reconciliation requires an interactive terminal: ${target}. Run chc dotfiles add without --json or --no-interactive to open the configured chezmoi merge tool.`,
      );
    operations.push({ target, command: template ? 'merge' : 'add' });
  }
  await requireManualGit(s, source, host);
  const backups = await Promise.all(
    targets.map((target) => backupTarget(target, source, s)),
  );
  for (const operation of operations) {
    await chezmoi(
      s,
      source,
      host,
      [
        operation.command,
        ...(operation.command === 'add'
          ? ['--recursive=false', '--secrets=error']
          : []),
        '--',
        operation.target,
      ],
      { terminal: operation.command === 'merge' },
    );
  }
  return {
    reviewed: targets,
    source,
    operations,
    backups,
    notice:
      'chezmoi updated source files. Review dotfiles/home with Git, then run chc dotfiles diff. No configuration was applied by chc.',
  };
}
export async function templateProfile(
  s: DotfilesSystem,
  source: string,
  machine = hostname(),
) {
  const { hosts } = parseYaml(
    await readFile(
      join(source, 'dotfiles/home/.chezmoidata/hosts.yaml'),
      'utf8',
    ),
  ) as {
    hosts: Record<string, { os: string; aliases?: string[]; purpose: string }>;
  };
  const compatible = Object.entries(hosts).filter(
    ([, h]) => h.os === s.os && h.purpose.includes('wsl') === s.wsl,
  );
  const exact = compatible.filter(([id, h]) =>
    [id, ...(h.aliases ?? [])].some(
      (n) => n.toLowerCase() === machine.toLowerCase(),
    ),
  );
  const candidates = exact.length ? exact : compatible;
  if (
    !candidates.length ||
    new Set(
      candidates.map(([, h]) =>
        JSON.stringify(h, (k, v) =>
          k === 'aliases' || k === 'purpose' ? undefined : v,
        ),
      ),
    ).size > 1
  )
    throw new Error(
      'No unique Git template profile for ' +
        machine +
        '. Check aliases in dotfiles/home/.chezmoidata/hosts.yaml.',
    );
  return candidates[0][0];
}

export type FileChoice = 'apply' | 'merge' | 'import';
export function fileChoices(row: FileChange): FileChoice[] {
  if (!row.revision || !row.detail || row.status === 'remove') return [];
  if (row.status === 'create') return ['apply'];
  const options: FileChoice[] =
    row.status === 'conflict' ? ['merge', 'apply'] : ['apply', 'merge'];
  if (row.repositoryPath) options.push('import');
  return options;
}
export type MergeDestination = 'local' | 'repository' | 'both';
export type MergeDraft = {
  content: string;
  detail: string;
  revision: string;
  destination: MergeDestination;
  repositoryDetail?: string;
};
function repositoryContent(path: string, content: string) {
  return path.toLowerCase().endsWith('.tmpl')
    ? content.replaceAll('{{', '{{"{{"}}')
    : content;
}
function repositoryPatch(
  path: string,
  original: string,
  content: string,
  to: string,
) {
  return createTwoFilesPatch(
    'Repository',
    to,
    original,
    repositoryContent(path, content),
    '',
    '',
    { context: 3 },
  );
}
export type FileChange = {
  draft?: MergeDraft;
  repositoryPath?: string;
  repositoryDetail?: string;
  kind: 'config';
  id: string;
  name: string;
  target: string;
  status: 'create' | 'modify' | 'conflict' | 'remove';
  detail: string;
  depends: string[];
  revision: string;
};
const managed = ['--include', 'files,symlinks'];
function dependencies(name: string) {
  if (name.startsWith('.config/git/')) return ['git'];
  if (name.startsWith('.config/zellij/')) return ['zellij'];
  if (name === '.wezterm.lua') return ['wezterm'];
  if (name.startsWith('.config/mise/')) return ['mise'];
  if (name.startsWith('.config/ghostty/')) return ['ghostty'];
  if (name.startsWith('.config/wezterm/')) return ['wezterm'];
  if (name.includes('PowerShell/')) return ['powershell'];
  if (name.startsWith('.config/nvim/')) return ['neovim'];
  if (name.startsWith('.config/direnv/')) return ['direnv'];
  if (name === '.config/starship.toml') return ['starship'];
  if (name.endsWith('.zshrc')) return ['zsh'];
  return [];
}
function preference(s: DotfilesSystem, target: string) {
  return preferences(s.os).find(
    (p) => p.name === relative(s.home, target).replaceAll('\\', '/'),
  );
}
async function inspectPreferences(
  s: DotfilesSystem,
  source: string,
  target: string,
  asset: string,
) {
  const repositoryPath = `dotfiles/preferences/${asset}`;
  const path = join(source, repositoryPath);
  await assertNoLinks(path, source);
  await assertNoLinks(target, s.home);
  const original = await fileState(path);
  const raw = await fileState(target);
  if (original.text === undefined)
    throw new Error(`Missing preferences: ${asset}`);
  const view = projectPreferences(raw.text, original.text);
  const detail = view.changed
    ? createTwoFilesPatch(
        'Local',
        'Repository',
        view.local,
        view.rendered,
        '',
        '',
        { context: 3 },
      )
    : '';
  const revision = digest(JSON.stringify([target, raw, original]));
  return {
    detail,
    revision,
    state: {
      ...raw,
      text: raw.text === undefined ? undefined : view.importable,
    },
    repositoryPath,
    original,
    raw,
    view,
  };
}
async function inspectTarget(
  s: DotfilesSystem,
  source: string,
  host: string,
  target: string,
) {
  await assertNoLinks(dirname(target), s.home);
  const pref = preference(s, target);
  if (pref) return inspectPreferences(s, source, target, pref.asset);
  const diff = await chezmoi(s, source, host, [
    'diff',
    ...managed,
    '--',
    target,
  ]);
  const state = await fileState(target);
  // The rendered diff does not capture changes to comments or inactive template branches.
  let repositoryPath: string | undefined;
  let original: Awaited<ReturnType<typeof fileState>> | undefined;
  if (state.text !== undefined && !state.link && diff.trim()) {
    const path = (
      await chezmoi(s, source, host, ['source-path', '--', target])
    ).trim();
    if (path) {
      await assertNoLinks(path, source);
      original = await fileState(path);
      if (original.text !== undefined)
        repositoryPath = relative(source, path).replaceAll('\\', '/');
    }
  }
  const revision = digest(
    JSON.stringify([state, diff, repositoryPath, original]),
  );
  return {
    detail: diff,
    revision,
    state,
    repositoryPath,
    original,
    raw: undefined,
    view: undefined,
  };
}

async function checkedPreview(
  s: DotfilesSystem,
  source: string,
  host: string,
  row: FileChange,
) {
  const target = validateTarget(row.target, s);
  const preview = await inspectTarget(s, source, host, target);
  if (
    preview.state.link ||
    preview.revision !== row.revision ||
    preview.repositoryPath !== row.repositoryPath ||
    preview.detail !== row.detail
  )
    throw new Error(
      'File or template changed after preview. Refresh the plan.',
    );
  return {
    ...preview.state,
    original: preview.original,
    raw: preview.raw,
    view: preview.view,
  };
}

async function openMergeEditor(s: DotfilesSystem, left: string, right: string) {
  // A Windows .cmd launcher cannot be spawned directly by Node. Keep paths
  // separate from the command string and wait for the comparison tab to close.
  const windows = s.os === 'windows';
  for (const name of ['code', 'code-insiders', 'cursor']) {
    const editor = await s.which(windows ? `${name}.cmd` : name);
    if (!editor) continue;
    const options = { cwd: s.home, timeoutMs: 24 * 60 * 60 * 1000 };
    if (windows) {
      await checkedRun(
        s,
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          '& $env:CHC_DIFF_EDITOR --wait --diff $env:CHC_DIFF_LEFT $env:CHC_DIFF_RIGHT; exit $LASTEXITCODE',
        ],
        {
          ...options,
          env: {
            ...(s.environment ?? process.env),
            CHC_DIFF_EDITOR: editor,
            CHC_DIFF_LEFT: left,
            CHC_DIFF_RIGHT: right,
          },
        },
      );
    } else
      await checkedRun(s, editor, ['--wait', '--diff', left, right], options);
    return;
  }
  throw new Error(
    'Install the VS Code or Cursor command in PATH, then retry M.',
  );
}

export async function editMerge(
  s: DotfilesSystem,
  source: string,
  host: string,
  row: FileChange,
): Promise<MergeDraft | undefined> {
  if (!fileChoices(row).includes('merge'))
    throw new Error('Select an existing text file to merge.');
  const preview = await checkedPreview(s, source, host, row);
  const local = preview.text;
  if (local === undefined || local.includes('\0') || local.includes('\ufffd'))
    throw new Error('Manual merge requires an existing UTF-8 text file.');
  const rendered =
    preview.view?.rendered ??
    (await chezmoi(s, source, host, ['cat', '--', row.target]));
  if (rendered.includes('\0') || rendered.includes('\ufffd'))
    throw new Error('The repository template must render UTF-8 text.');
  const base = join(stateRoot(s, source), 'merge', randomUUID());
  const name = basename(row.target);
  const left = join(base, 'Repository', name);
  const right = join(base, 'Local draft', name);
  const draft = row.draft?.content ?? local;
  await privateDirectory(base, s);
  try {
    await privateWrite(left, rendered, s);
    await privateWrite(right, draft, s);
    await openMergeEditor(s, left, right);
    await assertNoLinks(left, s.home);
    await assertNoLinks(right, s.home);
    if ((await fileState(left)).text !== rendered)
      throw new Error(
        'The reference was edited. Use the right-hand Local draft to merge.',
      );
    const edited = (await fileState(right)).text;
    if (edited === undefined)
      throw new Error('Draft removed. Reopen Manual merge.');
    if (edited === draft) return row.draft;
    await checkedPreview(s, source, host, row);
    return prepareDraft(row, local, edited, preview.original?.text);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}
export function prepareDraft(
  row: FileChange,
  local: string,
  edited: string,
  repository?: string,
): MergeDraft {
  if (edited.includes('\0') || edited.includes('\ufffd'))
    throw new Error('The merge result must be UTF-8 text.');
  if (!edited.trim())
    throw new Error('Empty result. Keep at least one line or cancel.');
  const normalized = edited.replaceAll('\r\n', '\n');
  const content = local.includes('\r\n')
    ? normalized.replaceAll('\n', '\r\n')
    : normalized;
  if (content === local)
    throw new Error(
      'The draft matches the local file. Clear its checkbox to skip.',
    );
  const detail = createTwoFilesPatch('Local', 'Draft', local, content, '', '', {
    context: 3,
  });
  const repositoryDetail =
    row.repositoryPath && repository !== undefined
      ? repositoryPatch(row.repositoryPath, repository, content, 'Draft')
      : undefined;
  return {
    content,
    detail,
    revision: row.revision,
    destination: row.draft?.destination ?? 'local',
    repositoryDetail,
  };
}
export async function fileChanges(
  s: DotfilesSystem,
  source: string,
  host: string,
  interactive = false,
  tools?: ReadonlySet<string>,
) {
  const enabled = async (name: string) => {
    if (tools) return tools.has(name);
    const commands: Record<string, string> = {
      'visual-studio-code': 'code',
      'windows-terminal': 'wt',
      neovim: 'nvim',
      powershell: 'pwsh',
    };
    return !!(await s.which(commands[name] ?? name));
  };
  const status = await chezmoi(s, source, host, [
    'status',
    ...managed,
    '--path-style',
    'absolute',
  ]);
  const rows: FileChange[] = [];
  for (const line of status.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const path = line.slice(3);
    // A create-only SSH config is intentionally excluded from review and import.
    if (relative(s.home, path).replaceAll('\\', '/') === '.ssh/config')
      continue;
    const target = validateTarget(path, s);
    const name = relative(s.home, target).replaceAll('\\', '/');
    if (preference(s, target))
      throw new Error(`Remove duplicate whole-file ownership of ${name}`);
    const dependency = dependencies(name)[0];
    if (
      dependency &&
      !['powershell', 'zsh'].includes(dependency) &&
      !(await enabled(dependency))
    )
      continue;
    if (
      name === '.config/git/config' &&
      (await fileState(target)).text !== undefined
    )
      continue;
    const operation = line[1];
    const state = await fileState(target);
    let status: FileChange['status'] = 'conflict';
    if (operation === 'D') status = 'remove';
    else if (line[0] === ' ') {
      if (operation === 'A' && state.text === undefined) status = 'create';
      if (operation === 'M') status = 'modify';
    }
    if (state.link) {
      rows.push({
        kind: 'config',
        id: `file:${name}`,
        name,
        target,
        status: 'conflict',
        depends: [],
        detail: 'Symbolic link. Review manually.',
        revision: '',
      });
      continue;
    }
    const {
      detail,
      revision,
      repositoryPath,
      original,
      state: local,
    } = await inspectTarget(s, source, host, target);
    rows.push({
      kind: 'config',
      id: `file:${name}`,
      name,
      target,
      status,
      depends: dependencies(name),
      repositoryPath,
      repositoryDetail:
        interactive &&
        repositoryPath &&
        original?.text !== undefined &&
        local.text !== undefined
          ? repositoryPatch(repositoryPath, original.text, local.text, 'Local')
          : undefined,
      detail,
      revision,
    });
  }
  for (const { tool, name, asset } of preferences(s.os)) {
    if (!(await enabled(tool))) continue;
    const target = join(s.home, name);
    let p: Awaited<ReturnType<typeof inspectPreferences>>;
    try {
      p = await inspectPreferences(s, source, target, asset);
    } catch (error) {
      rows.push({
        kind: 'config',
        id: `file:${name}`,
        name,
        target,
        status: 'conflict',
        depends: [tool],
        revision: '',
        detail:
          error instanceof Error ? error.message : 'Check local preferences.',
      });
      continue;
    }
    if (!p.detail) continue;
    rows.push({
      kind: 'config',
      id: `file:${name}`,
      name,
      target,
      status: p.raw.text === undefined ? 'create' : 'conflict',
      depends: [tool],
      repositoryPath: p.repositoryPath,
      revision: p.revision,
      detail: p.detail,
      repositoryDetail:
        interactive &&
        p.state.text !== undefined &&
        p.original.text !== undefined
          ? repositoryPatch(
              p.repositoryPath,
              p.original.text,
              p.state.text,
              'Local',
            )
          : undefined,
    });
  }
  return rows;
}

// Stage the exact candidate for chezmoi's secret check without touching either destination.
async function checkRepositoryWrite(
  s: DotfilesSystem,
  source: string,
  host: string,
  row: FileChange,
  content: string,
  draft: boolean,
) {
  await requireCheckout(s, source);
  await requireManualGit(s, source, host);
  const staging = draft
    ? join(stateRoot(s, source), 'review', randomUUID())
    : undefined;
  const target = staging
    ? join(staging, relative(s.home, row.target))
    : row.target;
  try {
    if (staging) await privateWrite(target, content, s);
    await chezmoi(
      staging ? { ...s, home: staging } : s,
      source,
      host,
      [
        '--dry-run',
        'add',
        ...(row.repositoryPath?.endsWith('.tmpl') ? ['--template'] : []),
        '--recursive=false',
        '--secrets=error',
        '--',
        target,
      ],
      { force: true },
    );
  } finally {
    if (staging) await rm(staging, { recursive: true, force: true });
  }
}

type ReviewedWrite = {
  path: string;
  root: string;
  before: string;
  after: string;
  mode: number;
};
async function writeReviewedCopies(
  s: DotfilesSystem,
  source: string,
  host: string,
  row: FileChange,
  local: Awaited<ReturnType<typeof checkedPreview>>,
  content: string,
  destination: MergeDestination,
  draft: boolean,
) {
  if (local.text === undefined) throw new Error('Missing local file.');
  const shared = local.raw !== undefined;
  if (shared && local.original?.text !== undefined)
    validatePreferences(content, local.original.text);
  const writes: ReviewedWrite[] = [];
  if (destination !== 'local') {
    if (!row.repositoryPath || local.original?.text === undefined)
      throw new Error('Missing repository file.');
    const path = join(source, row.repositoryPath);
    const root = join(
      source,
      shared ? 'dotfiles/preferences' : 'dotfiles/home',
    );
    await assertNoLinks(path, root);
    if (shared) await requireCheckout(s, source);
    else await checkRepositoryWrite(s, source, host, row, content, draft);
    writes.push({
      path,
      root,
      before: local.original.text,
      after: repositoryContent(row.repositoryPath, content),
      mode: local.original.mode,
    });
  }
  if (destination !== 'repository') {
    writes.push({
      path: row.target,
      root: s.home,
      before: local.raw?.text ?? local.text,
      after: shared
        ? projectPreferences(local.raw?.text, content).apply()
        : content,
      mode: local.mode,
    });
  }
  const backups: string[] = [];
  const completed: ReviewedWrite[] = [];
  async function verify(file: ReviewedWrite, expected: string) {
    await assertNoLinks(file.path, file.root);
    const current = await fileState(file.path);
    if (current.link || current.text !== expected || current.mode !== file.mode)
      throw new Error(`File changed during apply: ${file.path}`);
  }
  for (const file of writes) {
    await verify(file, file.before);
    const backup = await backupTarget(file.path, source, s);
    if (!backup) throw new Error('Missing file backup.');
    backups.push(backup);
  }
  await checkedPreview(s, source, host, row);
  try {
    for (const file of writes) {
      await replaceReviewedFile(file.path, file.after, file.mode, () =>
        verify(file, file.before),
      );
      completed.push(file);
    }
    for (const file of writes) await verify(file, file.after);
    if (destination !== 'local' && !shared) {
      const rendered = await chezmoi(s, source, host, [
        'cat',
        '--',
        row.target,
      ]);
      if (rendered !== content)
        throw new Error('Repository does not render the reviewed content.');
    }
    return backups.join(' · backup ');
  } catch (error) {
    const failed: string[] = [];
    for (const file of completed.reverse()) {
      try {
        await replaceReviewedFile(file.path, file.before, file.mode, () =>
          verify(file, file.after),
        );
      } catch {
        failed.push(file.path);
      }
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      [
        detail,
        ...failed.map((p) => `Restore manually: ${p}`),
        ...backups.map((b) => `backup ${b}`),
      ].join(' · '),
    );
  }
}

export async function applyTarget(
  s: DotfilesSystem,
  source: string,
  host: string,
  row: FileChange,
  resolution?: FileChoice,
) {
  const target = validateTarget(row.target, s);
  if ((await fileState(target)).link)
    throw new Error('Linked targets require manual review.');
  const choice = resolution ?? 'apply';
  if (
    !fileChoices(row).includes(choice) ||
    (!['create', 'modify'].includes(row.status) && !resolution)
  )
    throw new Error(
      'Review this change and choose a resolution in chc dotfiles.',
    );
  const fresh = () => checkedPreview(s, source, host, row);
  const state = await fresh();
  if (choice === 'merge') {
    const draft = row.draft;
    if (!draft || draft.revision !== row.revision || state.text === undefined)
      throw new Error(
        'Open Manual merge with M and save a draft before applying.',
      );
    const reviewed = prepareDraft(
      row,
      state.text,
      draft.content,
      state.original?.text,
    );
    if (
      reviewed.content !== draft.content ||
      reviewed.detail !== draft.detail ||
      reviewed.repositoryDetail !== draft.repositoryDetail
    )
      throw new Error('Draft changed after review. Reopen the editor.');
    return writeReviewedCopies(
      s,
      source,
      host,
      row,
      state,
      draft.content,
      draft.destination,
      true,
    );
  }
  if (choice === 'import') {
    if (state.text === undefined) throw new Error('Missing local file.');
    return writeReviewedCopies(
      s,
      source,
      host,
      row,
      state,
      state.text,
      'repository',
      false,
    );
  }
  if (state.view) {
    if (state.text !== undefined)
      return writeReviewedCopies(
        s,
        source,
        host,
        row,
        state,
        state.view.rendered,
        'local',
        false,
      );
    const content = state.view.apply();
    await mkdir(dirname(target), { recursive: true });
    await fresh();
    const file = await open(target, 'wx', 0o600);
    try {
      await file.writeFile(content);
      await file.sync();
    } finally {
      await file.close();
    }
    if ((await inspectTarget(s, source, host, target)).detail)
      throw new Error('Preferences changed during create.');
    return;
  }
  const force = row.status === 'conflict';
  const args = [
    ...(!force ? ['--error-on-conflict'] : []),
    'apply',
    '--recursive=false',
    ...managed,
    '--',
    target,
  ];
  await chezmoi(s, source, host, ['--dry-run', ...args], { force });
  const backup = await backupTarget(target, source, s);
  try {
    await fresh();
    await chezmoi(s, source, host, args, { force });
    if ((await inspectTarget(s, source, host, target)).detail.trim())
      throw new Error('Configuration still differs after apply.');
    return backup;
  } catch (error) {
    if (backup && error instanceof Error)
      throw new Error(`${error.message} · backup ${backup}`);
    throw error;
  }
}

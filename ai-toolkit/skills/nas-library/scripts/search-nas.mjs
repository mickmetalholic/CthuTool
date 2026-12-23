import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix } from 'node:path';
import { parseArgs } from 'node:util';

const systemDirectories = [
  '#recycle',
  '.snapshot',
  '@eaDir',
  '.git',
  '.caltrash',
  '.calnotes',
  '.yacreaderlibrary',
];
const blockedRoot = '00.Sports/P';
const lower = (value) => value.toLowerCase();
const within = (path, root) =>
  lower(path) === lower(root) || lower(path).startsWith(`${lower(root)}/`);
const isSystemPath = (path) =>
  path
    .split('/')
    .some((part) =>
      systemDirectories.some((name) => lower(part) === lower(name)),
    );

function relativePath(value) {
  if (
    !value ||
    value
      .split('/')
      .some(
        (part) =>
          !part ||
          part === '.' ||
          part === '..' ||
          /[\\<>:"|?*\x00-\x1f]|[ .]$/.test(part),
      )
  ) {
    throw new Error(
      'Use a share-relative path, for example 05.Language/English.',
    );
  }
  return value;
}

function allowed(path) {
  if (within(path, blockedRoot) || isSystemPath(path)) return false;
  if (within(path, '00.Sports')) {
    return (
      within(path, '00.Sports/Basketball') || within(path, '00.Sports/Riding')
    );
  }
  return true;
}

const { values: options } = parseArgs({
  options: {
    root: { type: 'string', multiple: true },
    keyword: { type: 'string', multiple: true },
    exclude: { type: 'string', multiple: true },
    suffix: { type: 'string' },
    limit: { type: 'string', default: '200' },
    'direct-only': { type: 'boolean' },
  },
});

const installPath = join(
  homedir(),
  '.local',
  'bin',
  process.platform === 'win32' ? 'unc.exe' : 'unc',
);
const executable = existsSync(installPath) ? installPath : 'unc';

function invoke(args, keyword) {
  const command = [...args, '--format', 'json', '--timeout', '15'];
  if (keyword !== undefined) command.push('--', keyword);
  const processResult = spawnSync(executable, command, {
    encoding: 'utf8',
    timeout: 45000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
  if (processResult.error?.code === 'ENOENT') {
    const install =
      process.platform === 'win32'
        ? "$env:UNC_NO_SKILLS='1'; $installer=Join-Path $env:TEMP 'unc-install.ps1'; Invoke-WebRequest https://cli.ugnas.com/install.ps1 -OutFile $installer; & $installer"
        : 'curl -fsSL https://cli.ugnas.com/install.sh | UNC_NO_SKILLS=1 sh';
    throw new Error(
      `unc is required. Install it with: ${install}\nThen open a new terminal and run: unc auth login`,
    );
  }
  if (processResult.error) throw processResult.error;
  let response;
  try {
    response = JSON.parse(processResult.stdout);
  } catch {
    throw new Error(
      `unc ${args.slice(0, 2).join(' ')} returned no valid JSON. Check unc version and unc auth status.`,
    );
  }
  if (processResult.status !== 0 || !response.success) {
    throw new Error(
      response.error ||
        response.message ||
        `unc ${args.slice(0, 2).join(' ')} failed`,
    );
  }
  return response;
}

function search() {
  const roots = [...new Set((options.root ?? []).map(relativePath))];
  const keywords = [...new Set(options.keyword ?? [])];
  const excluded = [blockedRoot, ...(options.exclude ?? []).map(relativePath)];
  const limit = Number(options.limit);
  if (
    !roots.length ||
    !keywords.length ||
    keywords.some((word) => !word.trim()) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 10000
  ) {
    throw new Error(
      'Specify --root and --keyword (repeatable), and --limit from 1 to 10000.',
    );
  }
  for (const root of roots) {
    if (!allowed(root) || excluded.some((path) => within(root, path))) {
      throw new Error(
        `Excluded search root: ${root}. Choose an allowed subdirectory.`,
      );
    }
  }
  if (!invoke(['auth', 'status']).authenticated)
    throw new Error('unc is not authorized. Run unc auth login first.');

  const shares = invoke([
    'file',
    'ls-root',
    '--root',
    'shared',
    '--limit',
    '1000',
  ]).data?.data?.file_list;
  if (
    !Array.isArray(shares?.files) ||
    Number(shares.total) > shares.files.length
  )
    throw new Error('Incomplete NAS share listing.');
  function resolve(path) {
    const [name, ...parts] = path.split('/');
    const share = shares.files.find(
      (entry) => lower(entry.name) === lower(name),
    );
    if (
      !share ||
      !/^\/volume\d+\//.test(share.path) ||
      share.path.split('/').length !== 3 ||
      lower(posix.basename(share.path)) !== lower(name)
    ) {
      throw new Error(`Share not available on the authenticated NAS: ${name}`);
    }
    return {
      relative: [share.name, ...parts].join('/'),
      nas: [share.path, ...parts].join('/'),
    };
  }

  const scopes = roots.map(resolve);
  const excludePaths = new Set();
  for (const scope of scopes) {
    for (const path of excluded.filter((path) => within(path, scope.relative)))
      excludePaths.add(resolve(path).nas);
    for (const name of systemDirectories)
      excludePaths.add(`${scope.nas}/${name}`);
  }
  const pathArgs = scopes.flatMap((scope) => ['--path', scope.nas]);
  const excludeArgs = [...excludePaths].flatMap((path) => [
    '--exclude-path',
    path,
  ]);
  const matches = new Map();
  const reasons = new Set(['IndexCoverageUnverified']);
  const errors = [];

  for (const keyword of keywords) {
    if (matches.size >= limit) break;
    const count = limit - matches.size + 1;
    const args = [
      'search',
      'title',
      ...pathArgs,
      ...excludeArgs,
      '--limit',
      String(Math.min(count, 100)),
      '--max-results',
      String(count),
      '--stream-timeout',
      '30',
    ];
    if (!options['direct-only']) args.push('-R');
    if (options.suffix)
      args.push('--suffix', options.suffix.replace(/^\./, ''));
    let task;
    try {
      task = invoke(args, keyword).data;
      let page = task.results;
      let next = task.next_offset;
      if (task.status !== 'TASK_STATUS_COMPLETED' || page.error)
        reasons.add('SearchIncomplete');
      while (page) {
        for (const entry of page.ordered_items ?? []) {
          const scope = scopes.find(
            (candidate) =>
              within(entry.file_path, candidate.nas) &&
              lower(entry.file_path) !== lower(candidate.nas),
          );
          if (!scope) {
            reasons.add('UnexpectedSearchPath');
            continue;
          }
          const relative = `${scope.relative}${entry.file_path.slice(scope.nas.length)}`;
          if (
            !allowed(relative) ||
            excluded.some((path) => within(relative, path))
          ) {
            reasons.add('ExcludedIndexEntry');
            continue;
          }
          try {
            relativePath(relative);
          } catch {
            reasons.add('UnexpectedSearchPath');
            continue;
          }
          if (matches.size >= limit && !matches.has(lower(relative))) {
            reasons.add('ResultLimit');
            break;
          }
          matches.set(lower(relative), { relative, nas: entry.file_path });
        }
        if (matches.size >= limit || next == null) break;
        const previous = next;
        page = invoke([
          'search',
          'results',
          task.task_id,
          '--offset',
          String(next),
          '--limit',
          String(Math.min(limit - matches.size + 1, 100)),
        ]).data;
        next = page.next_offset;
        if (next === previous) {
          reasons.add('SearchIncomplete');
          break;
        }
      }
      if (matches.size >= limit || Number(task.results.total_count) >= count)
        reasons.add('ResultLimit');
    } catch (error) {
      errors.push({ Keyword: keyword, Error: error.message });
    } finally {
      if (task?.task_id && !task.task_removed) {
        try {
          invoke(['search', 'rm', task.task_id]);
        } catch (error) {
          errors.push({ Error: error.message });
        }
      }
    }
  }

  const candidates = [...matches.values()];
  const results = [];
  for (let offset = 0; offset < candidates.length; offset += 50) {
    const batch = candidates.slice(offset, offset + 50);
    try {
      const response = invoke([
        'file',
        'stat',
        ...batch.map((entry) => entry.nas),
      ]);
      for (const candidate of batch) {
        const stat = response.items?.find(
          (item) => item.path === candidate.nas && item.success,
        )?.data?.stat;
        if (
          !stat ||
          !['FILE_TYPE_FILE', 'FILE_TYPE_DIR', 'FILE_TYPE_DIRECTORY'].includes(
            stat.type,
          )
        ) {
          errors.push({
            Path: candidate.relative,
            Error: 'File metadata could not be verified.',
          });
          continue;
        }
        const directory = stat.type !== 'FILE_TYPE_FILE';
        results.push({
          Path: `\\\\KAELTHAS\\${candidate.relative.replaceAll('/', '\\')}`,
          NasPath: candidate.nas,
          SmbUrl: `smb://KAELTHAS/${candidate.relative.split('/').map(encodeURIComponent).join('/')}`,
          Kind: directory ? 'Directory' : 'File',
          Bytes: directory ? null : stat.size,
          Extension: directory ? null : posix.extname(candidate.relative),
          LastWriteTimeUtc: new Date(Number(stat.mtime) * 1000).toISOString(),
        });
      }
    } catch (error) {
      errors.push({ Error: error.message });
    }
  }
  console.log(
    JSON.stringify(
      {
        SearchBackend: 'unc',
        Roots: scopes.map((scope) => scope.relative),
        Keywords: keywords,
        ExcludedNasPaths: [...excludePaths],
        Limit: limit,
        CompleteWithinDeclaredScope: false,
        StopReasons: [...reasons],
        Errors: errors,
        Results: results,
      },
      null,
      2,
    ),
  );
  if (errors.length) process.exitCode = 1;
}

try {
  search();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

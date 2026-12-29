import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { validateRelative, systemDirectories } from './nas-import-paths.mjs';

const endpoint = 'https://nas.shadowsnexus.com';
const lower = (value) => value.normalize('NFC').toLowerCase();
const within = (path, root) =>
  lower(path) === lower(root) || lower(path).startsWith(lower(root) + '/');
const normalized = (value) =>
  lower(value.normalize('NFKC'))
    .replace(/[\p{P}\p{S}\s]+/gu, ' ')
    .trim();
const video = /^\.(?:mkv|mp4|mov|m4v|avi|ts|m2ts|webm|wmv|mpg|mpeg|iso)$/i;
const attachment = /^\.(?:srt|ass|ssa|vtt|idx|sub|sup|nfo|jpg|jpeg|png|webp)$/i;
function rank(entry, terms) {
  const file = posix.basename(entry.NasPath);
  const stem = normalized(
    entry.Kind === 'File'
      ? file.slice(0, file.length - entry.Extension.length)
      : file,
  );
  const match = terms.some((t) => stem === t)
    ? 0
    : terms.some((t) => stem.startsWith(t + ' '))
      ? 1
      : terms.some((t) => stem.includes(t))
        ? 2
        : 3;
  const kind =
    entry.Kind === 'Directory'
      ? 0
      : video.test(entry.Extension)
        ? 1
        : attachment.test(entry.Extension)
          ? 3
          : 2;
  return [kind === 3 ? 1 : 0, match, kind];
}

function parseOptions() {
  return parseArgs({
    options: {
      root: { type: 'string', multiple: true },
      keyword: { type: 'string', multiple: true },
      alias: { type: 'string', multiple: true },
      exclude: { type: 'string', multiple: true },
      suffix: { type: 'string' },
      limit: { type: 'string', default: '200' },
      'direct-only': { type: 'boolean' },
    },
  }).values;
}

const installPath = join(
  homedir(),
  '.local',
  'bin',
  process.platform === 'win32' ? 'unc.exe' : 'unc',
);
const executable = existsSync(installPath) ? installPath : 'unc';

function invoke(args, keyword) {
  const command = [...args, '--format', 'json', '--timeout', '15'];
  if (args[0] !== 'auth') command.push('--server-url', endpoint);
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

export function search(options, invokeUnc = invoke) {
  const roots = [
    ...new Set((options.root ?? []).map((path) => validateRelative(path))),
  ];
  const keywords = [
    ...new Set(
      [...(options.keyword ?? []), ...(options.alias ?? [])].map((t) =>
        t.trim(),
      ),
    ),
  ];
  const excluded = (options.exclude ?? []).map((path) =>
    validateRelative(path, 'exclude'),
  );
  const limit = Number(options.limit ?? 200);
  if (
    !roots.length ||
    !options.keyword?.length ||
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
    if (excluded.some((path) => within(root, path))) {
      throw new Error(
        `Excluded search root: ${root}. Choose an allowed subdirectory.`,
      );
    }
  }
  const auth = invokeUnc(['auth', 'status']);
  if (auth.authenticated !== true || auth.token_valid !== true)
    throw new Error('unc is not authorized. Run unc auth login first.');

  if (
    !/^https:\/\/nas\.shadowsnexus\.com(?::443)?\/?$/i.test(
      auth.server_url ?? '',
    )
  )
    throw new Error(
      'Unexpected NAS server. Check unc auth status for KAELTHAS.',
    );
  const shares = invokeUnc([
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
    const count = Math.max(100, limit + 1);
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
      task = invokeUnc(args, keyword).data;
      let page = task.results;
      let next = task.next_offset ?? page?.next_offset;
      let seen = 0,
        offset = 0;
      if (task.status !== 'TASK_STATUS_COMPLETED' || !page || page.error)
        reasons.add('SearchIncomplete');
      while (page) {
        if (
          page.error ||
          (page.total_count > 0 && !Array.isArray(page.ordered_items))
        )
          reasons.add('SearchIncomplete');
        for (const entry of page.ordered_items ?? []) {
          seen++;
          if (typeof entry?.file_path !== 'string') {
            reasons.add('UnexpectedSearchPath');
            continue;
          }
          const scope = scopes.find(
            (candidate) =>
              entry.file_path.startsWith(candidate.nas + '/') &&
              (!options['direct-only'] ||
                posix.dirname(entry.file_path) === candidate.nas) &&
              lower(entry.file_path) !== lower(candidate.nas),
          );
          if (!scope) {
            reasons.add('UnexpectedSearchPath');
            continue;
          }
          const relative = `${scope.relative}${entry.file_path.slice(scope.nas.length)}`;
          if (excluded.some((path) => within(relative, path))) {
            reasons.add('ExcludedIndexEntry');
            continue;
          }
          try {
            validateRelative(relative);
          } catch {
            reasons.add('UnexpectedSearchPath');
            continue;
          }
          const key = lower(relative);
          const candidate = matches.get(key) ?? {
            relative,
            nas: entry.file_path,
            terms: new Set(),
          };
          candidate.terms.add(keyword);
          matches.set(key, candidate);
        }
        if (next == null) break;
        if (seen >= count) {
          reasons.add('ResultLimit');
          break;
        }
        if (
          !task.task_id ||
          !Number.isSafeInteger(Number(next)) ||
          Number(next) <= offset ||
          !page.ordered_items?.length
        ) {
          reasons.add('SearchIncomplete');
          break;
        }
        offset = Number(next);
        const response = invokeUnc([
          'search',
          'results',
          task.task_id,
          '--offset',
          String(offset),
          '--limit',
          String(Math.min(count - seen, 100)),
        ]).data;
        page = response?.results ?? response;
        next = response?.next_offset ?? page?.next_offset;
        if (!page || response?.error) reasons.add('SearchIncomplete');
      }
      const total = Number(page?.total_count ?? task.results?.total_count);
      if (seen >= count || total >= count) reasons.add('ResultLimit');
      else if (total > seen) reasons.add('SearchIncomplete');
    } catch (error) {
      errors.push({ Keyword: keyword, Error: error.message });
    } finally {
      if (task?.task_id && !task.task_removed) {
        try {
          invokeUnc(['search', 'rm', task.task_id]);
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
      const response = invokeUnc([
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
          MatchedKeywords: [...candidate.terms],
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
  const terms = keywords.map(normalized).filter(Boolean);
  const ranked = results.map((entry) => ({ entry, score: rank(entry, terms) }));
  ranked.sort(
    (a, b) =>
      a.score[0] - b.score[0] ||
      a.score[1] - b.score[1] ||
      a.score[2] - b.score[2] ||
      a.entry.NasPath.localeCompare(b.entry.NasPath, 'en', { numeric: true }),
  );
  if (results.length > limit) reasons.add('ResultLimit');
  return {
    SearchBackend: 'unc',
    Roots: scopes.map((scope) => scope.relative),
    Keywords: keywords,
    ExcludedNasPaths: [...excludePaths],
    Limit: limit,
    CompleteWithinDeclaredScope: false,
    StopReasons: [...reasons],
    Errors: errors,
    Results: ranked.slice(0, limit).map((item) => item.entry),
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const result = search(parseOptions());
    console.log(JSON.stringify(result, null, 2));
    if (result.Errors.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

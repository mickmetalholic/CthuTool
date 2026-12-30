import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { validateRelative } from './nas-import-paths.mjs';
import { invoke, listShares, resolveShare } from './unc-client.mjs';

const normalize = (s) => s.normalize('NFC').toLowerCase();
const directory = (type) =>
  type === 'FILE_TYPE_DIR' || type === 'FILE_TYPE_DIRECTORY';
const largestFirst = (a, b) =>
  b.Bytes - a.Bytes || a.Path.localeCompare(b.Path);

function numberOption(value, min, max) {
  if (
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < min ||
    Number(value) > max
  )
    throw new Error('Expected an integer from ' + min + ' to ' + max + '.');
  return Number(value);
}

// No user-supplied paths. Only this walker may append one literal #recycle.
function shareName(name) {
  if (typeof name !== 'string' || name.includes('/') || name.trim() !== name)
    throw new Error(
      'Supply one shared folder name per --share, without a path.',
    );
  return validateRelative(name);
}

function errorKind(error) {
  const message = error?.message ?? '';
  if (/HTTP 429|rate limit exceeded/i.test(message)) return 'RateLimited';
  if (/Permission.?Denied|scope_denied|HTTP 403/i.test(message))
    return 'AccessDenied';
  if (/Not.?Found|HTTP 404/i.test(message)) return 'NotFound';
  if (/ETIMEDOUT|timeout/i.test(message)) return 'Timeout';
  if (/ENOBUFS/.test(message)) return 'ResponseTooLarge';
  return 'ReadFailed';
}

const sleep = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// A token can hit its per-minute quota midway through a multi-path listing.
// Only retry paths from the original request. Stop sending requests if the
// server still throttles this run after a full cooldown.
function withBackoff(invokeUnc, wait) {
  const delays = [5000, 15000, 40000];
  let exhausted = false;
  return (args) => {
    if (exhausted) throw new Error('HTTP 429');
    const listing = args[0] === 'file' && args[1] === 'ls';
    const end = listing ? args.indexOf('--limit') : 0;
    const completed = [];
    let pending = args;
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        response = invokeUnc(pending);
      } catch (error) {
        if (errorKind(error) !== 'RateLimited' || attempt === delays.length) {
          if (errorKind(error) === 'RateLimited') exhausted = true;
          if (!completed.length) throw error;
          return {
            items: [
              ...completed,
              ...pending
                .slice(2, pending.indexOf('--limit'))
                .map((path) => ({
                  path,
                  success: false,
                  error: error.message,
                })),
            ],
          };
        }
        wait(delays[attempt]);
        continue;
      }
      if (!listing || !Array.isArray(response.items)) return response;
      const retry = new Set(
        response.items
          .filter(
            (item) =>
              item.success === false &&
              errorKind(new Error(item.error)) === 'RateLimited',
          )
          .map((item) => item.path),
      );
      if (!retry.size || attempt === delays.length) {
        if (retry.size) exhausted = true;
        return { items: [...completed, ...response.items] };
      }
      const paths = pending.slice(2, pending.indexOf('--limit'));
      if (
        paths.length !== response.items.length ||
        !paths.every((path) =>
          response.items.some((item) => item.path === path),
        )
      )
        throw new Error('Unexpected listing.');
      completed.push(...response.items.filter((item) => !retry.has(item.path)));
      pending = [
        'file',
        'ls',
        ...paths.filter((path) => retry.has(path)),
        ...args.slice(end),
      ];
      wait(delays[attempt]);
    }
  };
}

// Batch verified siblings to avoid launching a process for every folder.
// The queue grows only after the caller has checked each parent listing.
function* listings(call, queue) {
  for (let start = 0; start < queue.length; ) {
    const batch = [];
    let length = 0;
    while (start < queue.length && batch.length < 24) {
      const next = queue[start];
      if (batch.length && length + next.path.length > 20000) break;
      length += next.path.length + 3;
      batch.push(next);
      start++;
    }
    let items;
    try {
      const args = [
        'file',
        'ls',
        ...batch.map((dir) => dir.path),
        '--limit',
        '0',
        '--stream-timeout',
        '30',
      ];
      items = call(args).items;
      if (
        !Array.isArray(items) ||
        items.length !== batch.length ||
        new Set(items.map((item) => item.path)).size !== batch.length
      )
        throw new Error('Unexpected listing.');
    } catch (error) {
      for (const dir of batch) yield { ...dir, reason: errorKind(error) };
      continue;
    }
    for (const dir of batch) {
      const item = items.find((entry) => entry.path === dir.path);
      // unc omits entries for an empty directory.
      const entries = item?.entries === undefined ? [] : item.entries;
      if (item?.success !== true)
        yield { ...dir, reason: errorKind(new Error(item?.error)) };
      else if (
        !Array.isArray(entries) ||
        item.truncated ||
        item.has_more ||
        item.error
      )
        yield { ...dir, reason: 'IncompleteListing' };
      else yield { ...dir, entries };
    }
  }
}

function inspectShare(call, share, limits) {
  const bin = share.nas + '/#recycle';
  const relative = (path) => share.relative + path.slice(share.nas.length);
  const issues = [];
  const totals = {
    Share: share.relative,
    Status: 'Complete',
    FileCount: 0,
    Bytes: 0,
    DirectoryCount: 0,
    ItemCount: 0,
    IssueCount: 0,
    Issues: issues,
  };
  const files = [],
    groups = [];
  function issue(path, reason) {
    totals.Status = 'Partial';
    if (issues.length < 10)
      issues.push({ Path: relative(path), Reason: reason });
    totals.IssueCount++;
  }
  function unavailable() {
    return {
      totals: {
        Share: share.relative,
        Status: 'Unavailable',
        IssueCount: totals.IssueCount,
        Issues: issues,
      },
      files,
      groups,
    };
  }
  // Validate the share before touching the bin. Never recurse on the server.
  for (const path of [share.nas, bin]) {
    try {
      const { items } = call(['file', 'stat', path]);
      const item = items?.[0];
      if (!item?.success) throw new Error(item?.error);
      const stat = item.data?.stat;
      if (
        items.length !== 1 ||
        item.path !== path ||
        stat?.path !== path ||
        !directory(stat.type)
      ) {
        issue(path, 'UnsafeOrUnexpectedDirectory');
      }
    } catch (error) {
      issue(path, errorKind(error));
    }
    if (issues.length) return unavailable();
  }

  const queue = [{ path: bin }];
  let scanned = 0;
  for (const { path, group, entries, reason } of listings(call, queue)) {
    if (reason) {
      issue(path, reason);
      if (!group) return unavailable();
      group.Partial = true;
      continue;
    }
    scanned++;
    const seen = new Set();
    for (const entry of entries) {
      const name = entry?.name;
      // Validate only the tail, keeping the ordinary #recycle path guard intact.
      try {
        if (
          typeof name !== 'string' ||
          name.includes('/') ||
          entry.path !== path + '/' + name ||
          seen.has(name)
        )
          throw new Error();
        validateRelative(share.relative + '/' + name);
        seen.add(name);
      } catch {
        issue(path, 'ExcludedOrUnexpectedEntry');
        if (group) group.Partial = true;
        continue;
      }
      const isDir = directory(entry.type);
      if (!isDir && entry.type !== 'FILE_TYPE_FILE') {
        issue(path, 'LinkOrUnknownType');
        if (group) group.Partial = true;
        continue;
      }
      const current = group ?? {
        Path: relative(entry.path),
        Kind: isDir ? 'Directory' : 'File',
        FileCount: 0,
        Bytes: 0,
        Partial: false,
      };
      if (!group) groups.push(current);
      if (isDir) {
        totals.DirectoryCount++;
        if (queue.length >= limits.maxDirs) {
          current.Partial = true;
          issue(path, 'DirectoryLimit');
        } else queue.push({ path: entry.path, group: current });
        continue;
      }
      const bytes = Number(entry.size);
      if (
        !['number', 'string'].includes(typeof entry.size) ||
        !/^\d+$/.test(entry.size) ||
        !Number.isSafeInteger(totals.Bytes + bytes)
      ) {
        issue(path, 'InvalidSize');
        current.Partial = true;
        continue;
      }
      totals.Bytes += bytes;
      totals.FileCount++;
      current.Bytes += bytes;
      current.FileCount++;
      if (bytes >= limits.minBytes) {
        files.push({ Path: relative(entry.path), Bytes: bytes });
        if (files.length >= 2 * limits.top)
          files.sort(largestFirst).length = limits.top;
      }
    }
  }
  totals.ItemCount = groups.length;
  totals.ScannedDirectories = scanned;
  return { totals, files, groups };
}

export function inventoryRecycleBins(
  options,
  invokeUnc = invoke,
  wait = sleep,
) {
  const call = withBackoff(invokeUnc, wait);
  const names = (options.share ?? []).map(shareName);
  if (Boolean(options.all) === Boolean(names.length))
    throw new Error('Choose --share <name> (repeatable) or --all.');
  const limits = {
    top: numberOption(options.top ?? '20', 1, 500),
    minBytes: numberOption(
      options['min-bytes'] ?? '0',
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    maxDirs: numberOption(options['max-dirs'] ?? '2000', 1, 10000),
  };
  const shares = listShares(call);
  const results = [],
    excluded = [],
    files = [],
    groups = [];
  const seen = new Set();
  for (const name of options.all ? shares.map((s) => s.name) : names) {
    if (typeof name !== 'string') throw new Error('Malformed share list.');
    const key = normalize(name);
    if (seen.has(key)) continue;
    seen.add(key);
    if (key === '00.sports') {
      excluded.push({ Share: name, Reason: 'ProtectedShare' });
      continue;
    }
    let share;
    try {
      share = resolveShare(shares, shareName(name));
      if (shares.filter((s) => normalize(s.name) === key).length !== 1)
        throw new Error('Ambiguous share.');
    } catch {
      results.push({
        Share: name,
        Status: 'Unavailable',
        IssueCount: 1,
        Issues: [{ Reason: 'ShareUnavailable' }],
      });
      continue;
    }
    const bin = inspectShare(call, share, limits);
    results.push(bin.totals);
    files.push(...bin.files.sort(largestFirst).slice(0, limits.top));
    groups.push(
      ...bin.groups
        .filter((g) => g.Bytes >= limits.minBytes)
        .sort(largestFirst)
        .slice(0, limits.top),
    );
  }
  const bytes = results.reduce((sum, s) => sum + (s.Bytes ?? 0), 0);
  if (!Number.isSafeInteger(bytes))
    throw new Error('Inventory exceeds safe byte range.');
  return {
    CompleteWithinDeclaredScope:
      results.length > 0 && results.every((s) => s.Status === 'Complete'),
    ExcludedShares: excluded,
    Shares: results.sort((a, b) => (b.Bytes ?? 0) - (a.Bytes ?? 0)),
    FileCount: results.reduce((sum, s) => sum + (s.FileCount ?? 0), 0),
    Bytes: bytes,
    LargestItems: groups.sort(largestFirst).slice(0, limits.top),
    LargestFiles: files.sort(largestFirst).slice(0, limits.top),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const { values } = parseArgs({
      options: {
        share: { type: 'string', multiple: true },
        all: { type: 'boolean' },
        top: { type: 'string' },
        'min-bytes': { type: 'string' },
        'max-dirs': { type: 'string' },
      },
    });
    const result = inventoryRecycleBins(values);
    console.log(JSON.stringify(result, null, 2));
    if (!result.CompleteWithinDeclaredScope) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

import { createHash } from 'node:crypto';
import { parseArgs, isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { validateRelative } from './nas-import-paths.mjs';
import { key } from './media-io.mjs';

const services = ['Emby', 'Jellyfin', 'Plex'];
const fields = [
  'Bytes',
  'Coverage',
  'Part',
  'Title',
  'Year',
  'DurationMs',
  'SummaryHash',
  'ImageHash',
  'ProviderIds',
  'Audio',
  'Subtitles',
  'Locked',
  'Watch',
  'Group',
  'EntryIds',
];
const unordered = ['Coverage', 'Subtitles', 'ProviderIds', 'EntryIds'];
function check(ok, message) {
  if (!ok) throw new Error(message);
}
function scopeName(value) {
  check(
    typeof value === 'string' && value.trim() && !/[\x00-\x1f]/.test(value),
    'Invalid Scope',
  );
  return validateRelative(value);
}
function relative(value) {
  check(typeof value === 'string', 'Missing relative Path');
  const f = value.replaceAll('\\', '/');
  // These are labels only. Never resolve paths from an export.
  validateRelative('Media/' + f);
  return f;
}

export function template(audit) {
  check(
    typeof audit.Root === 'string' && Array.isArray(audit.Videos),
    'Expected a work audit',
  );
  const root = audit.Root.replaceAll('\\', '/');
  check(
    /^\/\/KAELTHAS\/[^/]+\/.+/i.test(root),
    'Expected a work folder on KAELTHAS',
  );
  const Scope = scopeName(root.slice('//KAELTHAS/'.length));
  const Expected = audit.Videos.map((v) => {
    const file = v.Path.replaceAll('\\', '/');
    check(file.startsWith(root + '/'), 'Video outside work');
    const row = { Path: relative(file.slice(root.length + 1)), Bytes: v.Bytes };
    if (v.Part !== null && v.Part !== undefined) row.Part = v.Part;
    if (v.Season !== null && v.Episodes.length)
      row.Coverage = v.Episodes.map(
        (n) =>
          'S' +
          String(v.Season).padStart(2, '0') +
          'E' +
          String(n).padStart(2, '0'),
      );
    return row;
  });
  return {
    Scope,
    Expected,
    Excluded: [],
    Current: { Emby: null, Jellyfin: null, Plex: null },
  };
}

function digest(text) {
  return createHash('sha256').update(text).digest('hex');
}
function observed(item, plex) {
  const values = {};
  const summary = plex ? item.summary : item.Overview;
  if (typeof summary === 'string')
    values.SummaryHash = digest(
      summary.replace(/\r\n?/g, '\n').trim().normalize('NFC'),
    );
  const year = plex ? item.year : item.ProductionYear;
  if (year != null && Number(year) > 0) values.Year = Number(year);
  if (!plex && typeof item.LockData === 'boolean')
    values.Locked = item.LockData;
  const data = plex ? item : item.UserData;
  const keys = plex
    ? ['viewCount', 'viewOffset', 'lastViewedAt', 'userRating']
    : [
        'Played',
        'PlayCount',
        'PlaybackPositionTicks',
        'LastPlayedDate',
        'IsFavorite',
        'Rating',
      ];
  if (data && keys.some((k) => Object.hasOwn(data, k)))
    values.Watch = digest(JSON.stringify(keys.map((k) => data[k] ?? null)));
  return values;
}

// Normalize only fields that the export actually supplies. Never infer observed
// episode coverage from the filename that produced the expectations.
export function normalizeExport({ Scope, Service, Root, Items }) {
  scopeName(Scope);
  check(
    services.includes(Service) && Array.isArray(Items),
    'Expected Service and Items',
  );
  check(
    typeof Root === 'string' && /^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(Root),
    'Absolute server work Root required',
  );
  const root = Root.replaceAll('\\', '/').replace(/\/+$/, '');
  check(
    root && !root.split('/').some((v) => v === '..' || v === '.'),
    'Invalid server work Root',
  );
  const files = new Map(),
    watches = new Map(),
    itemIds = new Set();
  for (const item of Items) {
    const plex = Service === 'Plex',
      id = plex ? item.ratingKey : item.Id;
    check(
      (typeof id === 'string' && id.trim()) || Number.isSafeInteger(id),
      'Missing item ID',
    );
    check(!itemIds.has(String(id)), 'Repeated item ID');
    itemIds.add(String(id));
    const meta = observed(item, plex);
    const season = plex ? item.parentIndex : item.ParentIndexNumber;
    const first = plex ? item.index : item.IndexNumber;
    const last = (plex ? item.indexEnd : item.IndexNumberEnd) ?? first;
    const coverage = [];
    if (season != null && first != null) {
      check(
        [season, first, last].every((n) => /^\d{1,4}$/.test(n)) &&
          +last >= +first &&
          last - first < 500,
        'Invalid episode coordinates',
      );
      for (let n = +first; n <= +last; n++)
        coverage.push(
          'S' +
            String(+season).padStart(2, '0') +
            'E' +
            String(n).padStart(2, '0'),
        );
    }
    const versions = plex
      ? item.Media
      : item.MediaSources?.length
        ? item.MediaSources
        : [item];
    check(Array.isArray(versions) && versions.length, 'Missing media versions');
    for (const version of versions) {
      const parts = plex ? version.Part : [version];
      check(Array.isArray(parts) && parts.length, 'Missing parts');
      for (const [i, part] of parts.entries()) {
        const raw = plex ? part.file : part.Path;
        check(
          typeof raw === 'string' &&
            raw.replaceAll('\\', '/').startsWith(root + '/'),
          'Media outside server work Root',
        );
        const Path = relative(raw.replaceAll('\\', '/').slice(root.length + 1));
        const size = plex ? part.size : part.Size;
        const ms = plex
          ? part.duration
          : part.RunTimeTicks == null
            ? null
            : Math.round(Number(part.RunTimeTicks) / 10000);
        const title = plex ? item.title : item.Name;
        const row = files.get(Path) ?? { Path, EntryIds: [] };
        check(
          !row.EntryIds.includes(String(id)),
          'Repeated media path in one item',
        );
        row.EntryIds.push(String(id));
        if (coverage.length)
          row.Coverage = [...new Set([...(row.Coverage ?? []), ...coverage])];
        if (size != null) {
          check(
            row.Bytes === undefined || row.Bytes === Number(size),
            'Conflicting sizes',
          );
          row.Bytes = Number(size);
        }
        if (ms != null && +ms > 0) {
          check(
            row.DurationMs === undefined || row.DurationMs === Number(ms),
            'Conflicting durations for ' + Path,
          );
          row.DurationMs = Number(ms);
        }
        if (title && row.EntryIds.length === 1) row.Title = title;
        if (row.EntryIds.length === 1) Object.assign(row, meta);
        else
          for (const field of ['Title', 'SummaryHash', 'Year', 'Locked'])
            delete row[field];
        if (meta.Watch) {
          if (!watches.has(Path)) watches.set(Path, []);
          watches.get(Path).push(JSON.stringify([String(id), meta.Watch]));
        }
        if (parts.length > 1) {
          check(
            row.Part === undefined || row.Part === i + 1,
            'Conflicting part numbers for ' + Path,
          );
          row.Part = i + 1;
        }
        const group = plex ? id : item.PrimaryVersionId || id;
        if (row.EntryIds.length === 1) row.Group = String(group);
        else delete row.Group;
        files.set(Path, row);
      }
    }
  }
  for (const [file, states] of watches)
    files.get(file).Watch = digest(JSON.stringify(states.sort()));
  const Files = [...files.values()];
  inventory(Files, Service);
  return { Scope, Service, Files };
}

function validateField(field, value) {
  if (unordered.includes(field) || field === 'Audio') {
    check(
      Array.isArray(value) &&
        value.every((v) => typeof v === 'string' && v.trim()),
      'Invalid array ' + field,
    );
    if (field === 'Coverage' || field === 'EntryIds')
      check(
        value.length > 0 && new Set(value).size === value.length,
        'Empty or repeated ' + field,
      );
  } else if (['Bytes', 'DurationMs', 'Year', 'Part'].includes(field)) {
    check(
      Number.isSafeInteger(value) && value >= (field === 'Bytes' ? 0 : 1),
      'Invalid number ' + field,
    );
  } else if (field === 'Locked')
    check(typeof value === 'boolean', 'Invalid lock state');
  else check(typeof value === 'string' && value.trim(), 'Invalid ' + field);
}
function inventory(rows, label) {
  check(Array.isArray(rows), label + ' must be an array');
  const byPath = new Map(),
    groups = new Map();
  for (const row of rows) {
    check(row && typeof row === 'object', label + ' invalid row');
    for (const f of Object.keys(row)) {
      if (f !== 'Path') {
        check(fields.includes(f), 'Unsupported field ' + f);
        validateField(f, row[f]);
      }
    }
    const Path = relative(row.Path),
      k = key(Path);
    check(!byPath.has(k), label + ' has a repeated or ambiguous path: ' + Path);
    const copy = { ...row, Path };
    for (const f of unordered) if (copy[f]) copy[f] = [...copy[f]].sort();
    byPath.set(k, copy);
    if (row.Group) {
      if (!groups.has(row.Group)) groups.set(row.Group, []);
      groups.get(row.Group).push(k);
    }
  }
  for (const group of groups.values()) group.sort();
  // Compare group membership rather than unrelated server-generated IDs.
  for (const row of byPath.values())
    if (row.Group) row.Group = groups.get(row.Group);
  return byPath;
}

function equal(field, a, b) {
  if (field === 'DurationMs' && a != null && b != null)
    return Math.abs(a - b) <= 2000;
  return isDeepStrictEqual(a, b);
}

export function compare(input) {
  const Scope = scopeName(input.Scope),
    expected = inventory(input.Expected, 'Expected');
  const excluded = inventory(
    (input.Excluded ?? []).map((Path) => ({ Path })),
    'Excluded',
  );
  check(expected.size + excluded.size > 0, 'Empty expectation');
  for (const k of excluded.keys())
    check(!expected.has(k), 'Conflicting exclusion ' + k);
  const findings = [],
    verified = [],
    counts = {};
  const snapshot = (value, service, label = service) => {
    check(
      value?.Service === undefined || value.Service === service,
      label + ' service mismatch',
    );
    check(value?.Scope === Scope, label + ' scope mismatch');
    return inventory(value.Files, label);
  };
  function record(Service, Path, Issue, Field = '', Expected, Actual) {
    findings.push({ Service, Path, Issue, Field, Expected, Actual });
  }
  for (const service of services) {
    const report = (...args) => record(service, ...args);
    const current = input.Current?.[service],
      previous = input.Before?.[service];
    if (!current) {
      report('', 'Missing export');
      continue;
    }
    const files = snapshot(current, service);
    const old = previous
      ? snapshot(previous, service, 'Before ' + service)
      : null;
    if (input.Before && !old) report('', 'Missing baseline');
    counts[service] = {
      Files: files.size,
      DistinctEpisodeLabels: new Set(
        [...files.values()].flatMap((r) => r.Coverage ?? []),
      ).size,
    };
    for (const [k, row] of files) {
      if (excluded.has(k)) report(row.Path, 'Excluded file indexed');
      else if (!expected.has(k)) report(row.Path, 'Unexpected file');
    }
    for (const [k, want] of expected) {
      const now = files.get(k),
        prior = old?.get(k);
      if (!now) {
        report(want.Path, 'Missing file');
        continue;
      }
      if (want.Path !== now.Path)
        report(want.Path, 'Path spelling differs', 'Path', want.Path, now.Path);
      for (const field of fields) {
        if (want[field] === undefined) continue;
        if (now[field] === undefined)
          report(want.Path, 'Missing evidence', field);
        else if (!equal(field, want[field], now[field])) {
          const stale =
            prior?.[field] !== undefined &&
            equal(field, prior[field], now[field]);
          report(
            want.Path,
            stale ? 'Still mismatched' : 'Mismatch',
            field,
            want[field],
            now[field],
          );
        } else if (
          prior?.[field] !== undefined &&
          !equal(field, want[field], prior[field])
        ) {
          verified.push({ Service: service, Path: want.Path, Field: field });
        }
      }
      if (old && !prior)
        verified.push({ Service: service, Path: want.Path, Field: 'New path' });
    }
    if (old)
      for (const [k, prior] of old) {
        const now = files.get(k);
        if (!now) {
          report(prior.Path, 'Removed baseline path');
          for (const field of fields)
            if (prior[field] !== undefined)
              report(
                prior.Path,
                field === 'Watch'
                  ? 'Check history on removed path'
                  : 'Removed baseline field',
                field,
              );
          continue;
        }
        for (const field of fields) {
          if (field !== 'Watch' && expected.get(k)?.[field] !== undefined)
            continue;
          if (prior[field] === undefined && field !== 'Watch') continue;
          if (!equal(field, prior[field], now[field]))
            report(
              now.Path,
              now[field] === undefined
                ? 'Missing baseline evidence'
                : 'Baseline changed',
              field,
              prior[field],
              now[field],
            );
        }
      }
  }
  const incomplete = findings.some(
    (r) => r.Issue.startsWith('Missing ') && r.Issue !== 'Missing file',
  );
  return {
    Scope,
    Status: incomplete ? 'Incomplete' : findings.length ? 'Review' : 'Matched',
    ExpectedFiles: expected.size,
    ExcludedFiles: excluded.size,
    Counts: counts,
    Findings: findings,
    VerifiedChanges: verified,
  };
}

const cell = (v) =>
  String(v ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replaceAll('|', '\\|')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function markdown(result) {
  const rows = [
    '# Media audit — ' + cell(result.Scope),
    '',
    result.Status +
      ' · ' +
      result.ExpectedFiles +
      ' expected files · ' +
      result.ExcludedFiles +
      ' excluded',
    '',
    '| Server | Files | Distinct episode labels |',
    '|---|---:|---:|',
  ];
  for (const [service, r] of Object.entries(result.Counts))
    rows.push(
      '| ' + service + ' | ' + r.Files + ' | ' + r.DistinctEpisodeLabels + ' |',
    );
  rows.push('', '| Server | Path | Observation | Field |', '|---|---|---|---|');
  for (const r of [...result.Findings, ...result.VerifiedChanges])
    rows.push(
      '| ' +
        [r.Service, r.Path, r.Issue ?? 'Verified change', r.Field]
          .map(cell)
          .join(' | ') +
        ' |',
    );
  rows.push(
    '',
    'Only supplied fields were compared. Check playback and unreported state separately.',
  );
  return rows.join('\n');
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const { values } = parseArgs({
      options: {
        template: { type: 'boolean' },
        export: { type: 'boolean' },
        markdown: { type: 'boolean' },
      },
    });
    check(
      Object.values(values).filter(Boolean).length <= 1,
      'Choose one output mode',
    );
    let text = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      text += chunk;
      check(text.length <= 32 * 1024 * 1024, 'Split large exports by work');
    }
    const input = JSON.parse(text.replace(/^\uFEFF/, ''));
    const result = values.template
      ? template(input)
      : values.export
        ? normalizeExport(input)
        : compare(input);
    console.log(
      values.markdown ? markdown(result) : JSON.stringify(result, null, 2),
    );
    if (!values.template && !values.export && result.Status !== 'Matched')
      process.exitCode = 2;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

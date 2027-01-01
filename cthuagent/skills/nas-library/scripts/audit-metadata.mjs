import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { key, stem, textFile } from './media-io.mjs';

const reader = fileURLToPath(new URL('./nfo-reader.py', import.meta.url));
function parse(batch) {
  const cmd = process.platform === 'win32' ? 'python' : 'python3';
  const r = spawnSync(cmd, ['-I', '-B', reader], {
    input: JSON.stringify(batch),
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (r.status !== 0)
    return batch.map(() => ({
      error:
        'XML check unavailable: ' + (r.error?.code ?? 'Python 3 reader failed'),
    }));
  return JSON.parse(r.stdout);
}
export async function metadata(files, Videos, root, movie) {
  const issues = [],
    records = [],
    names = new Map(),
    expected = new Map(),
    owners = new Map();
  const flag = (Path, Issue) => issues.push({ Path, Issue });
  for (const file of files) {
    const name = key(file.canonical);
    if (names.has(name)) flag(file.canonical, 'Normalized name collision');
    names.set(name, file);
  }
  const join = path.win32.join;
  const expect = (f, type, video) => {
    const k = key(f);
    if (!names.has(k)) flag(f, 'Missing ' + type + ' NFO');
    else expected.set(k, { type, video });
  };
  function art(bases, label) {
    const images = bases
      .flatMap((b) =>
        ['.jpg', '.jpeg', '.png', '.webp'].map((ext) =>
          names.get(key(b + ext)),
        ),
      )
      .filter(Boolean);
    if (!images.length) flag(bases[0], 'Check local ' + label);
    else if (images.every((i) => !i.info.size))
      flag(bases[0], 'Empty ' + label);
  }
  const scope = root.canonical;
  if (!movie) expect(join(scope, 'tvshow.nfo'), 'tvshow');
  art([join(scope, 'poster'), join(scope, 'folder')], 'poster');
  art([join(scope, 'fanart'), join(scope, 'backdrop')], 'background');
  const seasons = new Set();
  const shared = join(scope, 'movie.nfo');
  if (movie && names.has(key(shared))) expect(shared, 'movie');
  for (const video of Videos) {
    const f = video.Path,
      base = stem(names.get(key(f))),
      dir = path.win32.dirname(f);
    if (movie) {
      if (names.has(key(base + '.nfo')) || !names.has(key(shared)))
        expect(base + '.nfo', 'movie', video);
      if (
        names.has(key(base + '.nfo')) &&
        names.has(key(shared)) &&
        key(base + '.nfo') !== key(shared)
      )
        flag(f, 'Review both movie.nfo and file NFO');
    } else {
      expect(base + '.nfo', 'episodedetails', video);
      art([base + '-thumb', base + '-poster'], 'episode image');
      if (
        !seasons.has(dir) &&
        /^(season\s*\d+|specials)$/i.test(path.win32.basename(dir))
      ) {
        seasons.add(dir);
        expect(join(dir, 'season.nfo'), 'season');
        const suffix =
          video.Season === 0
            ? 'specials'
            : String(video.Season).padStart(2, '0');
        art(
          [join(dir, 'poster'), join(scope, 'season' + suffix + '-poster')],
          'season poster',
        );
      }
    }
  }
  function inspect(file, result) {
    const f = file.canonical,
      link = expected.get(key(f)),
      v = link?.video;
    if (!link) flag(f, 'Unlinked or auxiliary NFO');
    if (result.error) {
      flag(f, result.error);
      return;
    }
    const seen = new Set();
    for (const row of result.records) {
      records.push({ Path: f, ...row });
      if (link && row.type !== link.type) flag(f, 'Unexpected NFO type');
      if (!row.title) flag(f, 'Empty title');
      if (!row.plot) flag(f, 'Empty plot');
      if (row.year && !/^\d{4}$/.test(row.year)) flag(f, 'Invalid year');
      if (
        row.year &&
        (row.aired || row.premiered) &&
        !(row.aired || row.premiered).startsWith(row.year)
      )
        flag(f, 'Check year against date');
      if (['movie', 'tvshow'].includes(row.type)) {
        if (!row.year) flag(f, 'Missing year');
        if (!Object.values(row.ids).some((ids) => ids.length))
          flag(f, 'No known external ID');
      }
      if (row.type === 'episodedetails') {
        if (!/^\d+$/.test(row.season) || !/^\d+$/.test(row.episode))
          flag(f, 'Missing or invalid episode coordinates');
        else {
          if (seen.has(+row.episode)) flag(f, 'Repeated episode record');
          seen.add(+row.episode);
          if (
            v &&
            (v.Season !== +row.season || !v.Episodes.includes(+row.episode))
          )
            flag(f, 'Filename and episode disagree');
        }
      }
      for (const [provider, ids] of Object.entries(row.ids)) {
        if (ids.length > 1) flag(f, 'Conflicting ' + provider + ' IDs');
        if (!link || !['movie', 'episodedetails'].includes(row.type)) continue;
        for (const id of ids) {
          const identity = movie
            ? 'movie'
            : Number(row.season) + '/' + Number(row.episode);
          const idKey = provider + '/' + id,
            workKey = provider + '@' + identity;
          if (owners.has(idKey) && owners.get(idKey) !== identity)
            flag(f, 'Review shared ' + provider + ' ID across episodes');
          if (owners.has(workKey) && owners.get(workKey) !== id)
            flag(f, 'Review different ' + provider + ' IDs across versions');
          owners.set(idKey, identity);
          owners.set(workKey, id);
        }
      }
    }
    if (v?.Episodes.some((e) => !seen.has(e)))
      flag(f, 'Check combined episode coverage');
  }
  let batch = [],
    size = 0;
  function flush() {
    if (!batch.length) return;
    const results = parse(batch.map((x) => x.text));
    batch.forEach(({ file }, i) => inspect(file, results[i]));
    batch = [];
    size = 0;
  }
  for (const file of files.filter((f) => f.ext === '.nfo')) {
    let text;
    try {
      text = await textFile(file);
    } catch (e) {
      flag(file.canonical, e.message);
      continue;
    }
    if (size + text.length > 1024 * 1024 || batch.length >= 64) flush();
    batch.push({ file, text });
    size += text.length;
  }
  flush();
  return { Records: records, Issues: issues };
}

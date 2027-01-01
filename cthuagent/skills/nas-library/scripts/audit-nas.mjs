import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createNasPathResolver } from './nas-import-paths.mjs';
import { inventory } from './walk-nas.mjs';
import { hashFile } from './import-nas.mjs';

import { key, stem } from './media-io.mjs';
import { metadata } from './audit-metadata.mjs';
import { subtitleAudit } from './audit-subtitles.mjs';
import { ignoreAudit } from './audit-ignore.mjs';
import { healthAudit } from './audit-media-health.mjs';
const video =
  /^\.(mkv|mp4|mov|m4v|avi|ts|m2ts|webm|wmv|mpg|mpeg|iso|rm|rmvb|flv)$/i;
const subtitle = /^\.(srt|ass|ssa|vtt|idx|sub|sup)$/i;
const extra =
  /^(extras?|trailers?|featurettes?|behind the scenes|deleted scenes|interviews|samples?|bdmv|video_ts)$/i;
function episodeNumbers(name) {
  const hits = [
    ...name.matchAll(
      /(?:^|[^a-z0-9])S(\d{1,4})E(\d{1,4})((?:E\d{1,4})*)(?![a-z0-9])/gi,
    ),
  ];
  if (hits.length !== 1) return;
  const [match, season, first, rest] = hits[0];
  const tail = name.slice(hits[0].index + match.length);
  const range = /^[-–]E?(\d{1,4})(?![a-z0-9]|[-–]\s*[ES]?\d)/i.exec(tail);
  if (/^[-–]\s*(?:[ES]?\d)/i.test(tail) && !range) return;
  let numbers = [Number(first), ...rest.split(/E/i).slice(1).map(Number)];
  if (range) {
    const count = Number(range[1]) - Number(first) + 1;
    if (rest || count < 2 || count > 500) return;
    numbers = Array.from({ length: count }, (_, i) => Number(first) + i);
  }
  if (
    (numbers.includes(0) && numbers.length > 1) ||
    new Set(numbers).size !== numbers.length
  )
    return;
  return { season: Number(season), numbers };
}

export async function audit(options, factory = createNasPathResolver) {
  const checks = new Set(options.checks?.split(',') ?? []);
  for (const check of checks)
    if (!['metadata', 'subtitles', 'health', 'ignore'].includes(check))
      throw new Error('Unknown check: ' + check);
  if (
    options.level !== undefined &&
    (!checks.has('health') ||
      !['probe', 'deep', 'decode'].includes(options.level))
  )
    throw new Error('Use --level probe, deep or decode with the health check');
  const expected =
    options.episodes !== undefined || options.season !== undefined;
  const season = Number(options.season),
    count = Number(options.episodes);
  if (
    expected &&
    (options.movie ||
      !/^\d{1,4}$/.test(options.season) ||
      !/^\d{1,4}$/.test(options.episodes) ||
      count < 1)
  )
    throw new Error(
      'Provide a verified --season and --episodes together for a series.',
    );
  const resolve = factory();
  const { files, skipped, root } = await inventory(options.root, resolve, {
    nasOnly: true,
    skipDirectory: (name) =>
      extra.test(name) || /^(Inbox|待核实\d*|资料)$/i.test(name),
  });
  const videos = [],
    subtitles = [],
    Attachments = [],
    Unclassified = [];
  for (const file of files) {
    file.ext = key(path.win32.extname(file.canonical));
    if (video.test(file.ext)) {
      if (
        /[-. ]sample$/i.test(stem(file)) ||
        (/[-. ](?:extra|trailer|featurette)$/i.test(stem(file)) &&
          !episodeNumbers(path.win32.basename(stem(file))))
      )
        skipped.push(file.canonical);
      else videos.push(file);
    } else if (subtitle.test(file.ext)) subtitles.push(file);
    else Attachments.push(file.canonical);
  }
  const Videos = [];
  const episodes = new Map(),
    groups = new Map();
  for (const file of videos) {
    const parsed = episodeNumbers(path.win32.basename(stem(file)));
    const part =
      options.movie &&
      /(?:^|[ ._-])(?:cd|disc|disk|part|pt)[ ._-]?([1-9]\d?)$/i.exec(
        path.win32.basename(stem(file)),
      );
    Videos.push({
      Path: file.canonical,
      Bytes: Number(file.info.size),
      Season: parsed?.season ?? null,
      Episodes: parsed?.numbers ?? [],
      Part: part ? Number(part[1]) : null,
    });
    if (part) continue;
    if (options.movie && !parsed) {
      if (!groups.has('movie')) groups.set('movie', []);
      groups.get('movie').push(file);
    } else if (!parsed || options.movie) Unclassified.push(file.canonical);
    else
      for (const n of parsed.numbers) {
        const id =
          'S' +
          String(parsed.season).padStart(2, '0') +
          'E' +
          String(n).padStart(2, '0');
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(file);
        if (!episodes.has(parsed.season))
          episodes.set(parsed.season, new Set());
        episodes.get(parsed.season).add(n);
      }
  }
  const VersionCandidates = [],
    hashes = new Map();
  for (const [id, group] of groups) {
    if (group.length < 2) continue;
    const paths = [];
    for (const file of group) {
      if (
        options['verify-duplicates'] &&
        group.some(
          (other) => other !== file && file.info.size === other.info.size,
        ) &&
        !hashes.has(file.canonical)
      )
        hashes.set(file.canonical, await hashFile(file.native));
      paths.push({
        Path: file.canonical,
        Bytes: Number(file.info.size),
        Sha256: hashes.get(file.canonical),
      });
    }
    VersionCandidates.push({ Id: id, Files: paths });
  }
  const OrphanSubtitles = [],
    UnpairedSubtitles = [],
    linked = new Set();
  const links = new Map();
  const names = new Set(subtitles.map((f) => key(f.canonical)));
  const videoStems = new Map();
  for (const file of videos) {
    const base = key(stem(file));
    if (!videoStems.has(base)) videoStems.set(base, []);
    videoStems.get(base).push(file.canonical);
  }
  for (const file of subtitles) {
    const base = key(stem(file));
    // Prefer the longest stem in the same directory, including all containers.
    let candidate = base;
    const folder = base.lastIndexOf('\\');
    while (!videoStems.has(candidate) && candidate.lastIndexOf('.') > folder)
      candidate = candidate.slice(0, candidate.lastIndexOf('.'));
    const matches = videoStems.get(candidate);
    links.set(file.canonical, matches ?? []);
    if (matches) for (const path of matches) linked.add(path);
    else OrphanSubtitles.push(file.canonical);
    if (
      (file.ext === '.idx' || file.ext === '.sub') &&
      !names.has(base + (file.ext === '.idx' ? '.sub' : '.idx'))
    )
      UnpairedSubtitles.push(file.canonical);
  }
  const optional = {};
  if (checks.has('ignore'))
    optional.Exclusions = await ignoreAudit(files, skipped, root, resolve);
  if (checks.has('metadata'))
    optional.Metadata = await metadata(files, Videos, root, options.movie);
  if (checks.has('health'))
    optional.Health = await healthAudit(videos, options.level ?? 'probe');
  if (checks.has('subtitles'))
    optional.Subtitles = await subtitleAudit(subtitles, links, optional.Health);
  const found = episodes.get(season) ?? new Set();
  return {
    Root: root.canonical,
    ...optional,
    VideoCount: videos.length,
    Videos,
    SubtitleCount: subtitles.length,
    Episodes: Object.fromEntries(
      [...episodes].map(([s, set]) => [s, [...set].sort((a, b) => a - b)]),
    ),
    Expected: expected ? { Season: season, Episodes: count } : null,
    MissingCandidates: expected
      ? Array.from({ length: count }, (_, i) => i + 1).filter(
          (n) => !found.has(n),
        )
      : null,
    VersionCandidates,
    Unclassified,
    OrphanSubtitles,
    UnpairedSubtitles,
    NoExternalSubtitle: videos
      .filter((f) => !linked.has(f.canonical))
      .map((f) => f.canonical),
    Attachments,
    Skipped: skipped,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const { values } = parseArgs({
      options: {
        root: { type: 'string' },
        checks: { type: 'string' },
        level: { type: 'string' },
        season: { type: 'string' },
        episodes: { type: 'string' },
        movie: { type: 'boolean' },
        'verify-duplicates': { type: 'boolean' },
      },
    });
    console.log(JSON.stringify(await audit(values), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

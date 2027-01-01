import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createNasPathResolver } from './nas-import-paths.mjs';
import { inventory } from './walk-nas.mjs';
import { key, textFile } from './media-io.mjs';

const descriptors = /\.(cue|gdi|m3u8?)$/i;
const courses =
  /\.(mp3|m4a|m4b|flac|wav|mkv|mp4|flv|mov|avi|webm|wmv|m4v|ts)$/i;
const comics = /\.(pdf|cbz|cbr|zip|rar|7z|cb7|epub)$/i;
const modes = {
  lesson: [/^(\d{1,5})(?=$|[ ._-])/, courses],
  issue: [/#(\d{1,5})(?=$|[ _-])/, comics],
  volume: [/第\s*(\d{1,5})\s*[卷册]/, comics],
  chapter: [/第\s*(\d{1,5})\s*[话話]/, comics],
};
function add(map, k, v) {
  if (!map.has(k)) map.set(k, []);
  map.get(k).push(v);
}

function references(name, text) {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (/\.m3u8?$/i.test(name)) return lines.filter((s) => !s.startsWith('#'));
  const cue = /\.cue$/i.test(name);
  if (
    !cue &&
    (!/^\d+$/.test(lines[0]) || Number(lines.shift()) !== lines.length)
  )
    throw new Error('Invalid GDI count');
  const refs = [];
  for (const line of lines) {
    if (cue && !/^FILE\b/i.test(line)) continue;
    const match = cue
      ? /^FILE\s+(?:"([^"]+)"|(\S+))\s+\S+$/i.exec(line)
      : /^\d+\s+\d+\s+\d+\s+\d+\s+(?:"([^"]+)"|(\S+))\s+\d+$/.exec(line);
    if (!match) throw new Error('Unrecognized descriptor syntax');
    refs.push(match[1] ?? match[2]);
  }
  return refs;
}

// References are labels. Only look up entries already inventoried, never open a target.
async function games(files) {
  const known = new Map(),
    issues = [];
  let checked = 0;
  for (const f of files) add(known, key(f.relative), f.relative);
  for (const file of files.filter((f) => descriptors.test(f.relative))) {
    const Path = file.relative;
    try {
      const refs = references(Path, await textFile(file, 1024 * 1024));
      if (!refs.length) throw new Error('No reference entries');
      for (const raw of refs) {
        checked++;
        const label = raw.replaceAll('\\', '/');
        const target = path.posix.join(path.posix.dirname(Path), label);
        const hits = known.get(key(target)) ?? [];
        let Issue;
        if (
          /^\/|:|[\x00-\x1f]/.test(label) ||
          target === '..' ||
          target.startsWith('../')
        )
          Issue = 'External';
        else if (!hits.length) Issue = 'Missing';
        else if (hits.length !== 1) Issue = 'Ambiguous';
        else if (hits[0] !== target) Issue = 'Spelling differs';
        else if (target === Path) Issue = 'Self reference';
        if (Issue) issues.push({ Path, Reference: raw, Issue });
      }
    } catch (e) {
      issues.push({ Path, Issue: e.message });
    }
  }
  return { ReferencesChecked: checked, Issues: issues };
}

export async function collection(options, factory = createNasPathResolver) {
  const { kind } = options;
  if (kind !== 'game' && !Object.hasOwn(modes, kind))
    throw new Error('Choose game, lesson, issue, volume or chapter');
  const range = options.first !== undefined || options.last !== undefined;
  if (
    range &&
    (kind === 'game' ||
      ![options.first, options.last].every((x) => /^\d{1,5}$/.test(x)) ||
      +options.first > +options.last ||
      +options.last - +options.first > 10000)
  )
    throw new Error('Give a verified inclusive range up to 10001 numbers');
  const { root, files, skipped } = await inventory(options.root, factory(), {
    nasOnly: true,
  });
  for (const f of files) f.relative = f.parts.join('/');
  const base = {
    Root: root.canonical,
    Kind: kind,
    Skipped: skipped,
    FileCount: files.length,
  };
  if (kind === 'game') return { ...base, ...(await games(files)) };
  const [pattern, extension] = modes[kind];
  const numbers = new Map(),
    unclassified = [],
    other = [];
  for (const f of files) {
    const name = path.posix.parse(f.relative);
    if (!extension.test(name.ext)) {
      other.push(f.relative);
      continue;
    }
    const match = pattern.exec(name.name);
    // Keep ranges, fractions and named extras for a human to classify.
    if (
      !match ||
      /\d\s*(?:[-–~～、+&]\s*\d|[.]\d)|(?:卷|册|话|話)\s*[-–~～、+&]\s*(?:第|\d)|(?:年刊|番外|特典|合订|合集|annual|special|extra|preview|trailer)/i.test(
        name.name,
      ) ||
      (kind !== 'lesson' &&
        Array.from(name.name.matchAll(/#\d+|第\s*\d+\s*[卷册话話]/g)).length !==
          1)
    ) {
      unclassified.push(f.relative);
      continue;
    }
    add(numbers, +match[1], f.relative);
  }
  const ordered = [...numbers.keys()].sort((a, b) => a - b);
  return {
    ...base,
    Numbers: Object.fromEntries(numbers),
    OverlapCandidates: ordered.filter((n) => numbers.get(n).length > 1),
    MissingCandidates: range
      ? Array.from(
          { length: +options.last - +options.first + 1 },
          (_, i) => i + +options.first,
        ).filter((n) => !numbers.has(n))
      : null,
    OutOfRange: range
      ? ordered.filter((n) => n < +options.first || n > +options.last)
      : [],
    Unclassified: unclassified,
    Other: other,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const string = { type: 'string' };
    const { values } = parseArgs({
      options: { root: string, kind: string, first: string, last: string },
    });
    console.log(JSON.stringify(await collection(values), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

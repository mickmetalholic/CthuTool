import { textFile, stem, key } from './media-io.mjs';

const timestamp = (value) => {
  const m = /^(\d+):([0-5]\d):([0-5]\d)[,.](\d{1,3})$/.exec(value.trim());
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + Number('0.' + m[4]) : NaN;
};
export function timing(text, ext) {
  let last = 0,
    count = 0,
    invalid = 0;
  for (const line of text.split(/\r?\n/)) {
    let pair;
    if (['.ass', '.ssa'].includes(ext)) {
      if (!/^Dialogue:/i.test(line)) continue;
      pair = line.split(',', 3).slice(1);
    } else {
      if (!line.includes('-->')) continue;
      pair = line.trim().split(/\s*-->\s*/);
      pair[1] = pair[1].split(/\s/)[0];
    }
    if (ext === '.vtt')
      pair = pair.map((t) => (t.split(':').length === 2 ? '00:' + t : t));
    const [a, b] = pair.map(timestamp);
    if (!(b > a)) {
      invalid++;
      continue;
    }
    count++;
    last = Math.max(last, b);
  }
  return { Cues: count, Invalid: invalid, LastSeconds: last };
}
export async function subtitleAudit(subtitles, links, health) {
  const durations = new Map(health?.map((r) => [r.Path, r.DurationSeconds]));
  const results = [];
  for (const file of subtitles) {
    const matches = links.get(file.canonical) ?? [];
    const issues = [];
    const row = { Path: file.canonical, Videos: matches, Issues: issues };
    results.push(row);
    if (!matches.length) issues.push('No matching video');
    if (matches.length > 1) issues.push('Shared stem: check cut and timing');
    if (matches.length) {
      const prefix = matches[0].replace(/\.[^.]+$/, '');
      const tags = key(stem(file))
        .slice(key(prefix).length + 1)
        .split('.');
      row.Tags = tags.filter(Boolean);
      if (
        !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(tags[0]) ||
        ['sdh', 'cc', 'hi'].includes(tags[0])
      )
        issues.push('Review language suffix');
    }
    if (!file.info.size) {
      issues.push('Empty file');
      continue;
    }
    if (!['.srt', '.ass', '.ssa', '.vtt'].includes(file.ext)) {
      row.Timing = 'Not parsed';
      continue;
    }
    try {
      const text = await textFile(file);
      if (/[\u0000\ufffd]|\?{5,}/.test(text))
        issues.push('Check encoding or lost text');
      Object.assign(row, timing(text, file.ext));
      if (!row.Cues || row.Invalid) issues.push('Review cue syntax');
      row.EndDifferenceSeconds = {};
      for (const f of matches) {
        const duration = durations.get(f);
        if (!row.Cues || !(duration > 0)) continue;
        const diff = row.LastSeconds - duration;
        row.EndDifferenceSeconds[f] = Math.round(diff * 1000) / 1000;
        if (Math.abs(diff) >= 300)
          issues.push(
            diff > 0
              ? 'Last cue overrun candidate'
              : 'Early last cue candidate',
          );
      }
    } catch (e) {
      issues.push(e.message);
    }
  }
  return results;
}

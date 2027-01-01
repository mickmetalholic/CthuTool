import { type Cue, validateCues } from './subtitles';

type Repeat = {
  retry?: { projectId: string; accepted: boolean };
  startMs: number;
  endMs: number;
  period: number;
  cycles: number;
  removed: number;
};

// Whisper can split one hallucinated sentence over multiple consecutive cues.
// Match whole cycles locally, never the same phrase across a break in speech.
function findRepeats(track: Cue[], offsetMs: number) {
  const keys = track.map((c) =>
    c.text.toLowerCase().replace(/[\s\p{P}]+/gu, ''),
  );
  const repeats: Repeat[] = [];
  const kept: Cue[] = [];
  for (let i = 0; i < track.length; ) {
    let next = i + 1;
    for (
      let period = 1;
      period <= 6 && i + 3 * period <= track.length;
      period++
    ) {
      let j = i + 1;
      while (
        j < track.length &&
        track[j].startUs - track[j - 1].endUs <= 3_000_000 &&
        keys[j] &&
        keys[j] === keys[i + ((j - i) % period)]
      )
        j++;
      const cycles = Math.floor((j - i) / period);
      if (cycles < 3) continue;
      const block = track.slice(i, i + period);
      const short = keys.slice(i, i + period).join('').length < 12;
      // Keep ordinary short chants and emphatic repetition.
      if (
        short &&
        cycles < 5 &&
        !track.slice(i, j).some((c) => c.endUs <= c.startUs)
      )
        continue;
      next = i + cycles * period;
      repeats.push({
        startMs: offsetMs + Math.round(track[i].startUs / 1000),
        endMs:
          offsetMs +
          Math.round(
            Math.min(track[next - 1].endUs, track[next]?.startUs ?? Infinity) /
              1000,
          ),
        period,
        cycles,
        removed: (cycles - 1) * period,
      });
      kept.push(...block);
      break;
    }
    if (next === i + 1) kept.push(track[i]);
    i = next;
  }
  return { kept, repeats };
}

export function cleanTrack(raw: Cue[], duration?: number, offsetSeconds = 0) {
  const limit =
    duration === undefined ? Number.MAX_SAFE_INTEGER : duration * 1e6;
  const track: Cue[] = [];
  let clipped = 0,
    dropped = 0,
    repaired = 0,
    nonPositive = 0;
  for (const { startUs, endUs, text } of raw) {
    if (
      !Number.isSafeInteger(startUs) ||
      !Number.isSafeInteger(endUs) ||
      typeof text !== 'string' ||
      !text.trim()
    )
      throw new Error('Malformed Anysub cue.');
    const start = Math.max(0, Math.round(startUs / 1000) * 1000);
    const end = Math.min(limit, Math.round(endUs / 1000) * 1000);
    if (end <= start) nonPositive++;
    if (start >= limit || endUs < 0) {
      dropped++;
      continue;
    }
    if (startUs < 0 || endUs > limit) clipped++;
    track.push({ startUs: start, endUs: end, text: text.trim() });
  }
  track.sort((a, b) => a.startUs - b.startUs);
  const { kept, repeats } = findRepeats(track, offsetSeconds * 1000);
  // Resolve coincident starts first, so trimming always uses a distinct
  // next timestamp. A valid interval wins over a zero-length placeholder.
  const unique: Cue[] = [];
  for (const cue of kept) {
    const previous = unique.at(-1);
    if (previous?.startUs !== cue.startUs) unique.push(cue);
    else {
      if (previous.endUs <= previous.startUs && cue.endUs > cue.startUs)
        unique[unique.length - 1] = cue;
      dropped++;
    }
  }
  const fixed = unique.map((cue, i) => {
    const next = unique[i + 1]?.startUs ?? limit;
    const proposed =
      cue.endUs > cue.startUs ? cue.endUs : cue.startUs + 1000000;
    const endUs = Math.min(proposed, next);
    if (endUs !== cue.endUs) repaired++;
    return { ...cue, endUs };
  });
  const cues = validateCues(fixed, duration);
  return {
    cues,
    quality: {
      input: raw.length,
      nonPositive,
      clipped,
      repaired,
      dropped,
      repeats,
    },
  };
}

// Only replace a loop with a more diverse track inside the same bounds.
// Never retry a retry or duplicate adjacent cues at rounded cut points.
export async function recheckLoops(
  cleaned: ReturnType<typeof cleanTrack>,
  offsetSeconds: number,
  retry: (
    start: number,
    duration: number,
  ) => Promise<{ projectId: string; raw: Cue[] }>,
) {
  let attempts = 0;
  for (const loop of cleaned.quality.repeats) {
    const length = loop.endMs - loop.startMs;
    if (length < 10000 || length > 120000 || attempts >= 5) continue;
    attempts++;
    const start = Math.floor(loop.startMs / 1000);
    const duration = Math.ceil(loop.endMs / 1000) - start;
    const { projectId, raw } = await retry(start, duration);
    loop.retry = { projectId, accepted: false };
    if (!raw.some((c) => c.startUs < duration * 1e6 && c.endUs >= 0)) continue;
    const candidate = cleanTrack(raw, duration);
    if (candidate.quality.repeats.length) continue;
    const from = loop.startMs - offsetSeconds * 1000;
    const to = loop.endMs - offsetSeconds * 1000;
    const delta = (start - offsetSeconds) * 1000;
    const replacement = candidate.cues
      .map((c) => ({
        start: Math.max(from, c.start + delta),
        end: Math.min(to, c.end + delta),
        text: c.text,
      }))
      .filter((c) => c.start < c.end);
    const unique = new Set(
      replacement.map((c) => c.text.toLowerCase().replace(/[\s\p{P}]+/gu, '')),
    );
    if (unique.size <= loop.period) continue;
    // A retry that starts in a long crowd break can pin the first few
    // words to the cut. Bound their display time near the next phrase.
    const first = replacement[0];
    if (
      first.start === from &&
      first.end - first.start > 12000 &&
      first.text.length < 50
    )
      first.start = first.end - 4000;
    const before = cleaned.cues.filter((c) => c.start < from);
    const after = cleaned.cues.filter((c) => c.start >= to);
    if ((before.at(-1)?.end ?? 0) > replacement[0].start) continue;
    cleaned.cues = [...before, ...replacement, ...after];
    loop.retry.accepted = true;
  }
}

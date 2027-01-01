export type Line = { start: number; end: number; text: string };

// Anysub may wrap text mid-phrase. Keep pauses and sentence endings, but
// don't interpret a period in an initialism as an end of sentence.
export function sentences(cues: Line[]) {
  const groups: Line[][] = [];
  for (const cue of cues) {
    const group = groups.at(-1);
    const prev = group?.at(-1);
    const stop =
      prev &&
      /[.!?]["”']?$/.test(prev.text) &&
      !/(?:\b[A-Z]\.|\b(?:Mr|Dr|Ms|Mrs|St)\.)$/.test(prev.text);
    if (
      !group ||
      !prev ||
      stop ||
      cue.start - prev.end > 500 ||
      cue.end - group[0].start > 20000 ||
      group.length >= 16
    )
      groups.push([cue]);
    else group.push(cue);
  }
  return groups;
}

// Word-level times are estimates only within the original cue. Preserve
// the service's exact times on either side of each cue boundary.
function timedWords(cue: Line) {
  const words = cue.text.split(' ');
  let pos = 0;
  const time = (index: number) =>
    cue.start + Math.round(((cue.end - cue.start) * index) / cue.text.length);
  return words.map((text, i) => {
    const start = time(pos);
    pos += text.length + (i === words.length - 1 ? 0 : 1);
    return { text, start, end: time(pos) };
  });
}

function breakCost(left: string, right: string) {
  if (/[,;:!?]$/.test(left)) return -7;
  if (
    /^(try|one|figures|going|double-team|triple-team|similar|attempt|times|even|not|be)$/i.test(
      left,
    )
  )
    return 8;
  if (/^(yesterday|today|tonight)$/i.test(left)) return -4;
  if (/^(from|at|in|to|for|during|against|versus|with|or)$/i.test(right))
    return 0;
  if (
    /^(and|but|while|because|so|when|who|which|if|since|how|keeping|harassing)$/i.test(
      right,
    )
  )
    return -4;
  if (
    /^(a|an|the|at|of|from|for|to|by|with|in|on|as|than|or|and|but|up|against|versus|when|because|their|his|your|our|it's|will|would|he|she|they|we|is|has|that|how|can|only)$/i.test(
      left,
    )
  )
    return 16;
  if (/[A-Z]/.test(left[0]) && /^["“]?[A-Z]/.test(right)) return 24;
  return 2;
}

// Choose breaks for the entire sentence together. A greedy first line
// often leaves an isolated surname or a few words flashing on screen.
export function phraseLines(group: Line[], corrected: string): Line[] {
  const words = group.flatMap(timedWords);
  const parts = corrected.split(' ');
  if (parts.length !== words.length)
    throw new Error('NBA spelling changes must preserve word count.');
  const n = words.length;
  const end = words[n - 1].end;
  if (corrected.length <= 76 && end - words[0].start <= 5500)
    return [{ start: words[0].start, end, text: corrected }];
  const cost = Array<number>(n + 1).fill(Infinity);
  const next = Array<number>(n);
  cost[n] = 0;
  for (let i = n - 1; i >= 0; i--) {
    let length = 0;
    for (let j = i + 1; j <= n; j++) {
      length += parts[j - 1].length + (j > i + 1 ? 1 : 0);
      if (length > 88 && j > i + 1) break;
      const duration = (words[j - 1].end - words[i].start) / 1000;
      if (duration <= 0 || !Number.isFinite(cost[j])) continue;
      const score =
        cost[j] +
        12 +
        Math.max(0, length - 56) ** 2 / 30 +
        Math.max(0, duration - 5.3) ** 2 * 4 +
        Math.max(0, 1.35 - duration) ** 2 * 16 +
        Math.max(0, 23 - length) * 0.65 +
        (j === n ? 0 : breakCost(parts[j - 1], parts[j]));
      if (score < cost[i]) {
        cost[i] = score;
        next[i] = j;
      }
    }
  }
  const result: Line[] = [];
  if (!Number.isFinite(cost[0]))
    return [
      {
        start: group[0].start,
        end: group.at(-1)?.end ?? group[0].end,
        text: corrected,
      },
    ];
  for (let i = 0; i < n; i = next[i]) {
    const j = next[i];
    result.push({
      start: words[i].start,
      end: words[j - 1].end,
      text: parts.slice(i, j).join(' '),
    });
  }
  return result;
}

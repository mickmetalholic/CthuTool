import { type Line, phraseLines, sentences } from './phrases';

// Restrict spelling fixes to specific full names, not ambiguous surnames.
const spellings: [RegExp, string][] = [
  [/\bMike Fertetto\b/gi, 'Mike Fratello'],
  [/\bVlade Divas\b/gi, 'Vlade Divac'],
  [/\bIrvin ["“]?Magic["”]? Johnson\b/gi, 'Earvin "Magic" Johnson'],
  [/\bScotty (?:Pippen|Biffman)\b/gi, 'Scottie Pippen'],
  [/\bHorace (?:Gritts|Grinch)\b/gi, 'Horace Grant'],
  [/\bJohn Paxton\b/gi, 'John Paxson'],
];

export function nbaLines(
  cues: Line[],
  loopStarts = new Set<number>(),
  useLegacyNames = true,
) {
  // Omit only a sub-300 ms remnant of a detected recognition loop.
  const kept = cues.filter(
    (c) => c.end - c.start >= 300 || !loopStarts.has(c.start),
  );
  const result: Line[] = [];
  const units: string[] = [];
  const corrections: Record<string, number> = {};
  for (const group of sentences(kept.length ? kept : cues)) {
    let text = group
      .map((c) => c.text)
      .join(' ')
      .replace(/\b(?:Head|And) (forward|guard) (?=from\b)/gi, 'At $1 ')
      .replace(/\bhead (?:guard|coach), (?=\d'\d)/gi, 'at guard, ')
      .replace(/^Cut (?=\d'\d)/i, 'A ');
    for (const [pattern, name] of useLegacyNames ? spellings : []) {
      text = text.replace(pattern, () => {
        corrections[name] = (corrections[name] ?? 0) + 1;
        return name;
      });
    }
    const phrases = phraseLines(group, text);
    result.push(...phrases);
    units.push(phrases.map((p) => p.text.replaceAll('|', '/')).join(' | '));
  }
  return { cues: result, corrections, units };
}

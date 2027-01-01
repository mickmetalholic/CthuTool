import * as v from 'valibot';
import type { Line } from './phrases';

const field = (max: number) =>
  v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(max),
    v.regex(/^[^\r\n\0]+$/),
  );
const mapping = v.record(field(160), field(256));
const schema = v.strictObject({
  domain: v.optional(field(80)),
  description: v.optional(field(600)),
  style: v.optional(field(400)),
  glossary: v.optional(mapping, {}),
  corrections: v.optional(mapping, {}),
});
export type SubtitleContext = v.InferOutput<typeof schema>;

export function parseContext(content: string) {
  if (content.length > 65536)
    throw new Error('--context exceeds 65536 characters.');
  try {
    const data = JSON.parse(content.trim());
    const parsed = v.parse(schema, data);
    if (!Object.keys(data).length) throw new Error();
    return parsed;
  } catch {
    // Never print untrusted context data in errors.
  }
  throw new Error(
    'Invalid --context JSON. Use domain, description, style, glossary and corrections.',
  );
}

// Match literals once, longest first. A correction must not change part of
// a Latin identifier or trigger another correction in its replacement.
function literal(key: string) {
  const word = '[\\p{Script=Latin}\\p{N}_]';
  const start = /^[\p{Script=Latin}\p{N}_]/u.test(key) ? `(?<!${word})` : '';
  const end = /[\p{Script=Latin}\p{N}_]$/u.test(key) ? `(?!${word})` : '';
  return start + key.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + end;
}

export function correctSource(cues: Line[], context: SubtitleContext) {
  const keys = Object.keys(context.corrections).sort(
    (a, b) => b.length - a.length,
  );
  const changed: number[] = [];
  if (!keys.length) return { cues, changed };
  const pattern = new RegExp(keys.map(literal).join('|'), 'gu');
  const corrected = cues.map((cue, i) => {
    const text = cue.text.replace(pattern, (key) => context.corrections[key]);
    if (text !== cue.text) changed.push(i + 1);
    return { ...cue, text };
  });
  return { cues: corrected, changed };
}

function glossaryEntries(context: SubtitleContext) {
  return Object.entries(context.glossary).map(([key, target]) => ({
    key,
    target,
    pattern: new RegExp(literal(key), 'iu'),
  }));
}

// Advisory only. Numbers can move within a sentence and names can be shortened.
export function reviewTranslation(
  cues: Line[],
  translations: string[],
  context: SubtitleContext,
) {
  const terms = glossaryEntries(context);
  const missingNumbers: number[] = [];
  const repeated: number[] = [];
  const terminology: number[] = [];
  const longLines: number[] = [];
  for (const [i, { text }] of cues.entries()) {
    const draft = translations[i];
    const digits: string[] = draft.match(/\d+/g) ?? [];
    if (text.match(/\d+/g)?.some((n) => !digits.includes(n)))
      missingNumbers.push(i + 1);
    if (i && draft === translations[i - 1] && text !== cues[i - 1].text)
      repeated.push(i + 1);
    if (
      terms.some(
        ({ pattern, target }) => pattern.test(text) && !draft.includes(target),
      )
    )
      terminology.push(i + 1);
    if (
      Array.from(draft).length >
      (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(draft)
        ? 22
        : 84)
    )
      longLines.push(i + 1);
  }
  return { missingNumbers, repeated, terminology, longLines };
}

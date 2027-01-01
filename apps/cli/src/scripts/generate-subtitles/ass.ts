import * as v from 'valibot';
import type { Line } from './phrases';

const color = v.pipe(v.string(), v.regex(/^#[0-9A-Fa-f]{6}$/));
const font = v.pipe(
  v.string(),
  v.trim(),
  v.nonEmpty(),
  v.maxLength(100),
  v.regex(/^[^,{}\\\p{Cc}\p{Zl}\p{Zp}]+$/u),
);
const integer = (min: number, max: number) =>
  v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max));
const schema = v.strictObject({
  font: v.optional(font),
  secondaryFont: v.optional(font),
  size: v.optional(integer(20, 100), 56),
  secondarySize: v.optional(integer(16, 100)),
  color: v.optional(color, '#FFFFFF'),
  secondaryColor: v.optional(color, '#FFE9AB'),
  outline: v.optional(integer(0, 8), 3),
  shadow: v.optional(integer(0, 8), 1),
  position: v.optional(v.picklist(['bottom', 'top']), 'bottom'),
  margin: v.optional(integer(0, 420), 64),
  gap: v.optional(integer(0, 48), 4),
});
export function parseStyle(json: string) {
  try {
    const data = JSON.parse(json.trim());
    if (Array.isArray(data)) throw new Error();
    return v.parse(schema, data);
  } catch {
    throw new Error(
      'Invalid --style JSON. Check font names, #RRGGBB colors, position and size limits.',
    );
  }
}
type Style = v.InferOutput<typeof schema>;

// Use display aspect ratio, including anamorphic recordings and rotated phones.
export function videoAspect(stream?: {
  width?: number;
  height?: number;
  display_aspect_ratio?: string;
  side_data_list?: { rotation?: number }[];
}) {
  if (!stream?.width || !stream.height) return undefined;
  const [w, h] = (stream.display_aspect_ratio ?? '').split(':').map(Number);
  const ratio = w > 0 && h > 0 ? w / h : stream.width / stream.height;
  return stream.side_data_list?.some(
    (item) => Math.abs(item.rotation ?? 0) % 180 === 90,
  )
    ? 1 / ratio
    : ratio;
}
export function canvas(
  aspect: number,
  origin: 'override' | 'video' | 'default',
) {
  if (!Number.isFinite(aspect) || aspect < 0.2 || aspect > 8)
    throw new Error('Use a display aspect ratio between 1:5 and 8:1.');
  return { width: Math.round(1080 * aspect), height: 1080, origin };
}

const fonts: Record<string, string> = {
  zh: 'Microsoft YaHei',
  ja: 'Meiryo',
  ko: 'Malgun Gothic',
};
function face(language: string) {
  return fonts[language.split('-')[0]] ?? 'Segoe UI';
}
function assColor(rgb: string) {
  return `&H00${rgb.slice(5, 7)}${rgb.slice(3, 5)}${rgb.slice(1, 3)}`;
}
function time(cs: number) {
  const two = (n: number) => String(n % 60).padStart(2, '0');
  return `${Math.floor(cs / 360000)}:${two(Math.floor(cs / 6000))}:${two(Math.floor(cs / 100))}.${String(cs % 100).padStart(2, '0')}`;
}

// Keep untrusted text out of ASS override blocks, line breaks and drawing mode.
function literal(text: string) {
  return text
    .replaceAll('\\', '\\\u2060')
    .replaceAll('{', '｛')
    .replaceAll('}', '｝');
}

const wide =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}、。！？，：；（）「」『』]/u;
function measure(text: string) {
  let width = 0;
  for (const c of text) {
    if (/\p{Mark}|\u200d/u.test(c)) continue;
    width += wide.test(c)
      ? 1
      : /\s/.test(c)
        ? 0.3
        : /[ilI.,!':;]/.test(c)
          ? 0.32
          : /[A-ZMWmw]/.test(c)
            ? 0.76
            : 0.56;
  }
  return width;
}

const segments = new Map<string, Intl.Segmenter>();
function segmenter(language: string, granularity: 'word' | 'grapheme') {
  const key = language + granularity;
  let segmenter = segments.get(key);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(language.split('-')[0], { granularity });
    segments.set(key, segmenter);
  }
  return segmenter;
}

// Balance rows at word boundaries, favor clauses, and avoid splitting names.
function wrap(text: string, language: string, limit: number) {
  if (measure(text) <= limit) return [text];
  const tokens = Array.from(
    segmenter(language, 'word').segment(text),
    (s) => s.segment,
  ).flatMap((word) =>
    measure(word) <= limit
      ? [word]
      : Array.from(
          segmenter(language, 'grapheme').segment(word),
          (s) => s.segment,
        ),
  );
  // Keep adjacent capitalized name components together even if they
  // straddle the midpoint. A very long name may still need multiple rows.
  const words: string[] = [];
  for (const token of tokens) {
    const previous = words.at(-2);
    if (
      previous &&
      words.at(-1) === ' ' &&
      /(?:^|\s)\p{Lu}\p{Ll}+$/u.test(previous) &&
      /^\p{Lu}\p{Ll}/u.test(token) &&
      measure(`${previous} ${token}`) <= limit
    ) {
      words.splice(-2, 2, `${previous} ${token}`);
    } else words.push(token);
  }
  const widths = words.map(measure);
  const rows: string[] = [];
  let remaining = widths.reduce((sum, w) => sum + w, 0);
  let start = 0;
  while (start < words.length) {
    if (remaining <= limit) {
      rows.push(words.slice(start).join('').trim());
      break;
    }
    const ideal = remaining / Math.ceil(remaining / limit);
    let end = start + 1;
    let score = Infinity;
    let width = 0;
    for (let i = start; i < words.length; i++) {
      width += widths[i];
      if (width > limit) break;
      const left = words[i].trim() || words[i - 1] || '';
      const right = words[i + 1] ?? '';
      if (!right.trim()) continue;
      let cost = Math.abs(ideal - width);
      if (/[，。、？！,.!?;:；：]$/u.test(left)) cost -= 2;
      if (
        /^[，。！？；：、,.:;!?」』）)\]]/u.test(right) ||
        /[「『（([]$/u.test(left)
      )
        cost += limit;
      if (remaining - width > limit && remaining <= limit * 2) cost += limit;
      if (cost < score) {
        score = cost;
        end = i + 1;
      }
    }
    const row = words.slice(start, end).join('').trim();
    if (row) rows.push(row);
    while (end < words.length && !words[end].trim()) end++;
    for (let i = start; i < end; i++) remaining -= widths[i];
    start = end;
  }
  return rows;
}

export type LayoutReview = {
  fast: number[];
  dense: number[];
  timingAdjusted: number[];
};
export function renderAss(
  cues: Line[],
  offsetSeconds: number,
  layout: ReturnType<typeof canvas>,
  style: Style,
  primaryLanguage: string,
  secondaryLanguage?: string,
  translations?: string[],
) {
  const { width, height } = layout;
  const scale = Math.min(1, Math.sqrt(width / 1440));
  const marginX = Math.round(width * 0.06);
  const primary = Math.round(style.size * scale);
  const secondary = Math.round(
    (style.secondarySize ?? style.size * 0.75) * scale,
  );
  const available = width - 2 * marginX - 2 * style.outline;
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  ];
  function addStyle(
    name: string,
    font: string,
    size: number,
    color: string,
    bold: boolean,
  ) {
    header.push(
      `Style: ${[name, font, size, assColor(color), assColor(color), '&H0015100D', '&H80000000', bold ? -1 : 0, 0, 0, 0, 100, 100, 0, 0, 1, style.outline, style.shadow, style.position === 'top' ? 8 : 2, marginX, marginX, style.margin, 1].join(',')}`,
    );
  }
  addStyle(
    'Primary',
    style.font ?? face(primaryLanguage),
    primary,
    style.color,
    true,
  );
  if (secondaryLanguage)
    addStyle(
      'Secondary',
      style.secondaryFont ?? face(secondaryLanguage),
      secondary,
      style.secondaryColor,
      false,
    );
  header.push(
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  );
  const review: LayoutReview = { fast: [], dense: [], timingAdjusted: [] };
  let last = 0;
  const events = cues.map((cue, i) => {
    const id = i + 1;
    const begin = Math.round(cue.start / 10) + offsetSeconds * 100;
    const finish = Math.round(cue.end / 10) + offsetSeconds * 100;
    const start = Math.max(last, begin);
    const end = Math.max(start + 1, finish);
    last = end;
    if (start !== begin || end !== finish) review.timingAdjusted.push(id);
    const original = cue.text.split('\n');
    if (secondaryLanguage && !translations && original.length !== 2)
      throw new Error(
        `Bilingual SRT conversion expects two rows per cue, translation first. Check cue ${id}.`,
      );
    let fast = false,
      dense = false;
    function block(text: string, lang: string, size: number) {
      const rate = (measure(text) * 1000) / (cue.end - cue.start);
      if (rate > 10) fast = true;
      const rows = text.split('\n');
      const fit = (pixels: number) =>
        rows.flatMap((row) => wrap(row, lang, available / pixels));
      let lines = fit(size);
      let prefix = '';
      // Fit a borderline third row without truncating or changing cue times.
      if (lines.length > 2 && rows.length <= 2) {
        const smaller = Math.round(size * 0.85);
        const compact = fit(smaller);
        if (compact.length <= 2) {
          prefix = `{\\fs${smaller}}`;
          lines = compact;
        }
      }
      if (lines.length > 2) dense = true;
      return prefix + lines.map(literal).join('\\N');
    }
    let body = block(
      translations?.[i] ?? (secondaryLanguage ? original[0] : cue.text),
      primaryLanguage,
      primary,
    );
    if (secondaryLanguage) {
      const gap = style.gap ? `\\N{\\fs${style.gap}\\bord0\\shad0}\\h` : '';
      body += `${gap}\\N{\\rSecondary}${block(translations ? cue.text : original[1], secondaryLanguage, secondary)}`;
    }
    if (fast) review.fast.push(id);
    if (dense) review.dense.push(id);
    return `Dialogue: 0,${time(start)},${time(end)},Primary,,0,0,0,,${body}`;
  });
  return { body: [...header, ...events, ''].join('\n'), review };
}

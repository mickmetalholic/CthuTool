import { join, parse, resolve } from 'node:path';
import * as v from 'valibot';

const language = v.pipe(
  v.string(),
  v.regex(/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/),
);
const nonempty = v.pipe(v.string(), v.trim(), v.nonEmpty());
const time = v.union([v.string(), v.number()]);
const options = v.strictObject({
  // citty represents --no-interactive as interactive=false.
  interactive: v.optional(v.literal(false)),
  input: nonempty,
  output: v.optional(nonempty),
  format: v.optional(v.picklist(['srt', 'ass', 'both']), 'srt'),
  style: v.optional(nonempty),
  resolution: v.optional(
    v.pipe(nonempty, v.regex(/^[1-9][0-9]{0,4}x[1-9][0-9]{0,4}$/)),
  ),
  source: v.optional(language, 'en'),
  target: v.optional(language),
  translations: v.optional(nonempty),
  start: v.optional(time, '0'),
  duration: v.optional(time),
  bilingual: v.optional(v.boolean(), false),
  preview: v.optional(v.boolean(), false),
  context: v.optional(nonempty),
  nba: v.optional(v.boolean(), false),
  recheck: v.optional(v.boolean(), false),
  workspace: v.optional(nonempty),
  model: v.optional(nonempty),
});
function seconds(value: string | number) {
  const text = String(value);
  const match = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(text);
  const n = match
    ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
    : Number(text);
  if ((!match && !/^\d+$/.test(text)) || !Number.isSafeInteger(n * 1000000))
    throw new Error('Use whole seconds or HH:MM:SS for clip times.');
  return n;
}
export function parseOptions(args: Record<string, unknown>) {
  const parsed = v.safeParse(options, args);
  if (!parsed.success)
    throw new Error(
      'Invalid subtitle options. Check --input, language tags and flags with chc scripts run generate-subtitles --help.',
    );
  const opt = parsed.output;
  const input = resolve(opt.input);
  const start = seconds(opt.start);
  const duration =
    opt.duration === undefined ? undefined : seconds(opt.duration);
  if (duration === 0) throw new Error('--duration must be positive.');
  const { dir, name, ext } = parse(input);
  const srt = ext.toLowerCase() === '.srt';
  if (opt.translations && !srt)
    throw new Error('--translations requires a source SRT as --input.');
  if (srt && (start || duration || opt.recheck || opt.model || opt.workspace))
    throw new Error('Clip and Anysub options apply only to media input.');
  const convert =
    srt && opt.format !== 'srt' && !opt.translations && !opt.context;
  if ((opt.style || opt.resolution) && opt.format === 'srt')
    throw new Error('Use --format ass or both with --style or --resolution.');
  const mode = convert
    ? 'convert'
    : opt.translations
      ? 'import'
      : opt.context
        ? 'prepare'
        : 'source';
  const translating = Boolean(opt.translations);
  if (
    (!translating &&
      !(convert && opt.bilingual) &&
      (opt.target || opt.bilingual)) ||
    (mode === 'source' && srt)
  )
    throw new Error(
      'Use --translations <file> to import translations or --format ass for SRT conversion. For transcription only, omit --target and --bilingual.',
    );
  const target =
    translating || (convert && opt.bilingual)
      ? (opt.target ?? 'zh-CN')
      : undefined;
  if (target?.toLowerCase() === opt.source.toLowerCase())
    throw new Error('Choose a different target language or omit translation.');
  if (
    opt.nba &&
    (!/^en(?:-|$)/i.test(opt.source) ||
      (target && !/^zh(?:-CN|-Hans)?$/i.test(target)))
  )
    throw new Error(
      '--nba supports English audio and optional Simplified Chinese translation.',
    );
  const output = resolve(opt.output ?? dir);
  const clip = start || duration ? `.clip-${start}-${duration ?? 'end'}` : '';
  const stem =
    srt && name.toLowerCase().endsWith(`.${opt.source.toLowerCase()}`)
      ? name.slice(0, -opt.source.length - 1)
      : name;
  const base = join(output, stem + clip);
  const outputs: {
    kind: 'source' | 'corrected' | 'target' | 'bilingual' | 'convert';
    format: 'srt' | 'ass';
    path: string;
  }[] = [];
  const add = (kind: (typeof outputs)[number]['kind'], path: string) => {
    if (opt.format !== 'ass')
      outputs.push({ kind, format: 'srt', path: `${path}.srt` });
    if (opt.format !== 'srt')
      outputs.push({ kind, format: 'ass', path: `${path}.ass` });
  };
  if (convert) add('convert', join(output, name));
  else {
    if (!srt) add('source', `${base}.${opt.source}`);
    if (mode === 'prepare') add('corrected', `${base}.corrected.${opt.source}`);
    if (target) add('target', `${base}.${target}`);
    if (opt.bilingual) add('bilingual', `${base}.${target}-${opt.source}`);
  }
  const files = outputs.map((entry) => entry.path);
  return {
    ...opt,
    input,
    output,
    start,
    duration,
    target,
    files,
    outputs,
    base,
    srt,
    mode,
  };
}
export type Options = ReturnType<typeof parseOptions>;

export interface Cue {
  startUs: number;
  endUs: number;
  text: string;
}
export function validateCues(cues: Cue[], duration?: number) {
  if (!Array.isArray(cues) || !cues.length)
    throw new Error('No subtitle cues found.');
  let last = 0;
  return cues.map(({ startUs, endUs, text }) => {
    const start = Math.round(startUs / 1000);
    let end = Math.round(endUs / 1000);
    if (duration) end = Math.min(end, duration * 1000);
    if (
      !Number.isSafeInteger(startUs) ||
      !Number.isSafeInteger(endUs) ||
      startUs < 0 ||
      start < last ||
      end <= start ||
      typeof text !== 'string' ||
      !text.trim()
    )
      throw new Error(
        'Invalid, overlapping or empty subtitle cues. Check the Anysub track.',
      );
    last = end;
    return { start, end, text: text.replace(/\s+/g, ' ').trim() };
  });
}
function stamp(ms: number) {
  const time = [
    Math.floor(ms / 3600000),
    Math.floor(ms / 60000) % 60,
    Math.floor(ms / 1000) % 60,
  ];
  return (
    time.map((n) => String(n).padStart(2, '0')).join(':') +
    ',' +
    String(ms % 1000).padStart(3, '0')
  );
}
export function renderSrt(
  cues: ReturnType<typeof validateCues>,
  offsetSeconds: number,
  translations?: string[],
  bilingual = false,
) {
  const offset = offsetSeconds * 1000;
  return cues
    .map(({ start, end, text }, i) => {
      const body = translations
        ? translations[i] + (bilingual ? `\n${text}` : '')
        : text;
      return `${i + 1}\n${stamp(start + offset)} --> ${stamp(end + offset)}\n${body}\n\n`;
    })
    .join('');
}
export function translatedLines(content: string, count: number) {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('Invalid translation JSON.');
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    Object.keys(parsed).length !== count
  )
    throw new Error('Unexpected translation count.');
  return Array.from({ length: count }, (_, i) => {
    const line = parsed[String(i + 1)];
    if (typeof line !== 'string' || !line.trim() || /<\/?think>/i.test(line))
      throw new Error('Missing or invalid translation line.');
    return line.replace(/\s+/g, ' ').trim();
  });
}

function parseStamp(value: string) {
  const parts = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/.exec(value);
  if (!parts) throw new Error('Expected SRT time HH:MM:SS,mmm.');
  const [, h, m, s, ms] = parts.map(Number);
  return ((h * 3600 + m * 60 + s) * 1000 + ms) * 1000;
}

// An SRT already uses the recording's absolute clock. Never offset it again.
export function parseSrt(content: string, preserveRows = false) {
  const blocks = content
    .trim()
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n+/);
  const cues = validateCues(
    blocks.map((block, i) => {
      const [id, times, ...text] = block.split('\n');
      const pair = times?.trim().split(/\s+-->\s+/);
      if (id?.trim() !== String(i + 1) || pair?.length !== 2)
        throw new Error(
          `Invalid SRT cue ${i + 1}. Use sequential IDs starting at 1.`,
        );
      return {
        startUs: parseStamp(pair[0]),
        endUs: parseStamp(pair[1]),
        text: text.join(' '),
      };
    }),
  );
  if (preserveRows)
    for (const [i, block] of blocks.entries())
      cues[i].text = block
        .split('\n')
        .slice(2)
        .map((row) => row.trim())
        .join('\n');
  return cues;
}

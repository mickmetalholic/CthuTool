import { expect, test } from 'bun:test';
import {
  canvas,
  parseStyle,
  renderAss,
  videoAspect,
} from '../../src/scripts/generate-subtitles/ass';
import {
  cleanTrack,
  recheckLoops,
} from '../../src/scripts/generate-subtitles/cleanup';
import {
  correctSource,
  parseContext,
  reviewTranslation,
} from '../../src/scripts/generate-subtitles/context';
import { nbaLines } from '../../src/scripts/generate-subtitles/nba';
import {
  parseOptions,
  parseSrt,
  renderSrt,
  translatedLines,
  validateCues,
} from '../../src/scripts/generate-subtitles/subtitles';

test('clip outputs keep absolute millisecond timing and separate filenames', () => {
  const plan = parseOptions({
    input: 'game.flv',
    start: '00:35:00',
    duration: 300,
  });
  expect(plan.files[0]).toEndWith('game.clip-2100-300.en.srt');
  const cues = validateCues([
    { startUs: 123456, endUs: 1010000, text: 'A\nB' },
  ]);
  expect(renderSrt(cues, plan.start, ['甲乙'], true)).toBe(
    '1\n00:35:00,123 --> 00:35:01,010\n甲乙\nA B\n\n',
  );
  expect(parseOptions({ input: 'game.flv' }).files).toHaveLength(1);
});
test('reject unsafe tags, bad times and invalid cues', () => {
  for (const extra of [
    { target: '../file' },
    { target: 'en' },
    { start: '00:60:00' },
    { duration: 0 },
    { token: 'invalid' },
  ]) {
    expect(() => parseOptions({ input: 'game.flv', ...extra })).toThrow();
  }
  const cue = { startUs: 1000, endUs: 500000, text: 'hello' };
  for (const bad of [
    [],
    [cue, cue],
    [{ ...cue, text: ' ' }],
    [{ ...cue, endUs: 0 }],
  ]) {
    expect(() => validateCues(bad)).toThrow();
  }
});
test('require one non-empty translation per source index', () => {
  expect(translatedLines('{"2":"乙","1":"甲"}', 2)).toEqual(['甲', '乙']);
  for (const bad of [
    '[]',
    '{"1":"a"}',
    '{"1":"a","2":"   "}',
    '{"1":"a","3":"b"}',
    '{"1":"a","2":"<think>"}',
  ]) {
    expect(() => translatedLines(bad, 2)).toThrow();
  }
});

function at(start: number, end: number, text: string) {
  return { startUs: start * 1000, endUs: end * 1000, text };
}

test('collapse split loops with zero durations, retaining review ranges on the original timeline', () => {
  const track = Array.from({ length: 47 }, (_, i) => [
    at(i * 1000, i * 1000 + 700, 'Now the starting lineup'),
    at(
      i * 1000 + 700,
      i * 1000 + (i === 4 ? 700 : 1000),
      i % 2 ? 'CHICAGO BULLS!' : 'Chicago Bulls.',
    ),
  ]).flat();
  const { cues, quality } = cleanTrack(
    [...track, at(47000, 48200, 'Next')],
    48,
    30,
  );
  expect(quality).toMatchObject({
    clipped: 1,
    nonPositive: 1,
    repeats: [
      { startMs: 30000, endMs: 77000, period: 2, cycles: 47, removed: 92 },
    ],
  });
  expect(cues.map((c) => c.text)).toEqual([
    'Now the starting lineup',
    'Chicago Bulls.',
    'Next',
  ]);
  expect(cues.at(-1)?.end).toBe(48000);
});

test('preserve short chants, two repetitions and speech separated by breaks', () => {
  const track = [
    'Go',
    'Go',
    'Go',
    'This is a longer line',
    'This is a longer line',
  ].map((text, i) => at(i * 1000, i * 1000 + 900, text));
  track.push(at(9500, 10000, 'This is a longer line'));
  expect(cleanTrack(track).cues).toHaveLength(6);
});

test('sort, trim overlaps and fix zero or reversed times without hiding malformed data', () => {
  const { cues, quality } = cleanTrack(
    [
      at(700, 700, 'C'),
      at(-500, 500, 'A'),
      at(400, 300, 'B'),
      at(1000, 1300, 'overrun'),
      at(800, 800, 'duplicate start'),
      at(800, 1100, 'D'),
      at(800, 1200, 'extra'),
      at(950, 970, 'end'),
    ],
    1,
  );
  expect(cues.map((c) => [c.start, c.end, c.text])).toEqual([
    [0, 400, 'A'],
    [400, 700, 'B'],
    [700, 800, 'C'],
    [800, 950, 'D'],
    [950, 970, 'end'],
  ]);
  expect(quality.dropped).toBe(3);
  for (const invalid of [
    [],
    [at(0, 1, ' ')],
    [at(NaN, 20, 'broken')],
    [at(1200, 1500, 'outside')],
  ])
    expect(() => cleanTrack(invalid, 1)).toThrow();
});

test('recheck only loops inside the selected range and reject a second hallucination', async () => {
  const raw = [
    at(0, 150, 'Lead'),
    ...Array.from({ length: 4 }, (_, i) =>
      at(150 + i * 3000, 3150 + i * 3000, 'A repeated sentence.'),
    ),
    at(12150, 13500, 'Next'),
  ];
  const track = cleanTrack(raw, 14, 30);
  await recheckLoops(track, 30, async (start, duration) => {
    expect([start, duration]).toEqual([30, 13]);
    return { raw: raw.slice(1, 5), projectId: 'repeat' };
  });
  expect(track.quality.repeats[0].retry?.accepted).toBe(false);
  expect(track.cues).toHaveLength(3);
  await recheckLoops(track, 30, async () => ({
    raw: [at(0, 4000, 'One'), at(4100, 13000, 'Two')],
    projectId: 'retry',
  }));
  expect(track.quality.repeats[0].retry?.accepted).toBe(true);
  expect(track.cues.map((c) => [c.start, c.end, c.text])).toEqual([
    [0, 150, 'Lead'],
    [150, 4000, 'One'],
    [4100, 12150, 'Two'],
    [12150, 13500, 'Next'],
  ]);
});

test('NBA mode is opt-in and assembles split names', () => {
  expect(parseOptions({ input: 'sample.ts' }).nba).toBe(false);
  expect(() =>
    parseOptions({ input: 'sample.ts', nba: true, target: 'es' }),
  ).toThrow();
  const raw = validateCues([
    at(0, 2000, 'At center, Vlade'),
    at(2000, 3000, 'Divas.'),
    at(3100, 4500, 'Scotty Biffman!'),
  ]);
  const { cues, corrections } = nbaLines(raw);
  expect(raw[0].text).toBe('At center, Vlade');
  expect(corrections).toEqual({ 'Vlade Divac': 1, 'Scottie Pippen': 1 });
  expect(cues[0]).toEqual({
    start: 0,
    end: 3000,
    text: 'At center, Vlade Divac.',
  });
});

test('reassemble wrapped commentary and time whole names on the source timeline', () => {
  const input = validateCues([
    at(6780, 9850, 'Now, only 12 times since Michael Jordan'),
    at(9850, 13157, 'entered the NBA back in 1984, he and Magic'),
    at(13157, 15440, 'Johnson met in the same game.'),
    at(15600, 17800, 'From L.A.'),
    at(17800, 18900, 'Lakers coach Mike'),
    at(18900, 19500, 'Dunleavy.'),
    at(21000, 22300, 'One pause'),
    at(23300, 24500, 'ends a group.'),
  ]);
  const { cues, units } = nbaLines(input);
  expect(units).toHaveLength(4);
  expect(units[0]).toContain('1984, | he and Magic Johnson');
  expect(units[1]).toContain('From L.A. Lakers');
  expect(cues.map((c) => c.text).join(' ')).toEqual(
    input.map((c) => c.text).join(' '),
  );
  expect(cues[0].start).toBe(6780);
  expect(cues[0].end).toBe(cues[1].start);
  expect(cues[1].end).toBe(15440);
  expect(
    cues.every((c, i) => c.start < c.end && (!i || c.start >= cues[i - 1].end)),
  ).toBe(true);
});

test('preserve brief genuine speech while suppressing a detected loop remnant', () => {
  const raw = validateCues([
    at(0, 200, 'Go!'),
    at(300, 460, 'Thank you.'),
    at(500, 3000, 'Next!'),
  ]);
  expect(nbaLines(raw, new Set([300])).units).toEqual(['Go!', 'Next!']);
  expect(nbaLines(raw).units).toHaveLength(3);
});

test('reject removed translation options before processing media or SRT', () => {
  for (const input of ['clip.ts', 'clip.en.srt']) {
    for (const flags of [{ ollama: 'local' }, { glossary: 'terms.txt' }]) {
      expect(() => parseOptions({ input, ...flags })).toThrow(
        'Invalid subtitle options',
      );
    }
  }
});

test('translation is explicit, import preserves clip stem and rejects incompatible flags', () => {
  expect(parseOptions({ input: 'game.ts', nba: true })).toMatchObject({
    mode: 'source',
  });
  const srt = {
    input: 'game.clip-30-90.en.srt',
    translations: 'draft.json',
    bilingual: true,
  };
  const plan = parseOptions(srt);
  expect(plan.mode).toBe('import');
  expect(plan.files).toHaveLength(2);
  expect(plan.files[0]).toEndWith('game.clip-30-90.zh-CN.srt');
  expect(plan.files[1]).toEndWith('game.clip-30-90.zh-CN-en.srt');
  for (const invalid of [
    { input: 'game.ts', bilingual: true },
    { input: 'game.ts', target: 'zh-CN' },
    { ...srt, glossary: 'terms.txt' },
    { ...srt, recheck: true },
    { ...srt, duration: 2 },
    { ...srt, start: 1 },
    { ...srt, input: 'game.ts' },
    { ...srt, target: 'en' },
    { input: 'game.en.srt' },
  ])
    expect(() => parseOptions(invalid)).toThrow();
});

test('read numbered UTF-8 SRT on an absolute timeline and reject missing or overlapping cues', () => {
  const first = '1\r\n00:35:00,123 --> 00:35:02,004\r\nLine\r\none.';
  const next = '2\r\n00:35:02,004 --> 00:35:03,200\r\nShot!';
  const srt = `${first}\r\n\r\n${next}`;
  expect(parseSrt(`\uFEFF${srt}`)).toEqual([
    { start: 2100123, end: 2102004, text: 'Line one.' },
    { start: 2102004, end: 2103200, text: 'Shot!' },
  ]);
  for (const bad of [
    '',
    next,
    srt.replace('00:35:02,004', '00:35:02,005'),
    first.replace('00:35:00', '00:60:00'),
    first.replace('Line\r\none.', ''),
  ])
    expect(() => parseSrt(bad)).toThrow();
});

test('context is local structured data with bounded, single-line fields', () => {
  expect(parseContext('\uFEFF{"domain":"lesson"}')).toMatchObject({
    domain: 'lesson',
    glossary: {},
    corrections: {},
  });
  for (const raw of [
    '{',
    '{}',
    '[]',
    '{"terms":{}}',
    '{"style":" "}',
    '{"corrections":{"A":"\\nB\\nC"}}',
    '{"glossary":{"term":42}}',
    `{"description":"${'a'.repeat(65536)}"}`,
  ])
    expect(() => parseContext(raw)).toThrow('--context');
  const options = parseOptions({
    input: 'lesson.en.srt',
    context: 'context.json',
  });
  expect(options.mode).toBe('prepare');
  expect(options.files[0]).toEndWith('lesson.corrected.en.srt');
  expect(() =>
    parseOptions({
      input: 'lesson.en.srt',
      context: 'terms.json',
      bilingual: true,
    }),
  ).toThrow();
});

test('corrections are literal, case-sensitive, non-cascading and preserve timing', () => {
  const raw = [
    {
      start: 5,
      end: 350,
      text: 'Node js node js Node.js NodeXjs NodeJs XNode Node.',
    },
  ];
  const context = parseContext(
    JSON.stringify({
      corrections: { Node: '$1', 'Node js': 'Node.js', 'Node.js': 'JS' },
    }),
  );
  const result = correctSource(raw, context);
  expect(result.changed).toEqual([1]);
  expect(result.cues).toEqual([
    { start: 5, end: 350, text: 'Node.js node js JS NodeXjs NodeJs XNode $1.' },
  ]);
  expect(raw[0].text).toStartWith('Node js');
});

test('context review reports cue IDs without rewriting localized phrasing', () => {
  const context = parseContext('{"glossary":{"event loop":"事件循环"}}');
  const cues = ['event loop 9', 'another line', 'end'].map((text, i) => ({
    start: i,
    end: i + 1,
    text,
  }));
  const lines = ['循环19', '循环19', '字'.repeat(23)];
  expect(reviewTranslation(cues, lines, context)).toEqual({
    missingNumbers: [1],
    terminology: [1],
    repeated: [2],
    longLines: [3],
  });
  expect(lines[0]).toBe('循环19');
});

test('dynamic NBA context skips built-in names', () => {
  expect(
    nbaLines([{ start: 0, end: 1500, text: 'John Paxton.' }], new Set(), false)
      .cues[0].text,
  ).toBe('John Paxton.');
});

test('format selection is independent of translation and preserves original output order', () => {
  const opt = parseOptions({
    input: 'match.clip-10-end.en.srt',
    format: 'both',
    translations: 'draft.json',
    bilingual: true,
  });
  expect(opt.files.map((f) => f.split('clip-10-end.')[1])).toEqual([
    'zh-CN.srt',
    'zh-CN.ass',
    'zh-CN-en.srt',
    'zh-CN-en.ass',
  ]);
  const convert = parseOptions({
    input: 'example.ja.srt',
    source: 'ja',
    format: 'ass',
  });
  expect(convert.mode).toBe('convert');
  expect(convert.files).toHaveLength(1);
  expect(convert.files[0]).toEndWith('example.ja.ass');
  expect(parseOptions({ input: 'movie.ts', format: 'ass' }).mode).toBe(
    'source',
  );
  for (const fields of [
    { format: 'vtt' },
    { style: 'preset' },
    { resolution: '4:3', format: 'both' },
    { format: 'ass', bilingual: true },
  ])
    expect(() => parseOptions({ input: 'movie.ts', ...fields })).toThrow();
});

test('ASS canvas honors anamorphic and rotated media and rejects invalid styles', () => {
  expect(
    videoAspect({ width: 720, height: 480, display_aspect_ratio: '4:3' }),
  ).toBe(4 / 3);
  expect(
    videoAspect({
      width: 1920,
      height: 1080,
      side_data_list: [{ rotation: -90 }],
    }),
  ).toBe(9 / 16);
  expect(videoAspect()).toBeUndefined();
  expect(canvas(4 / 3, 'video').width).toBe(1440);
  expect(() => canvas(80, 'override')).toThrow();
  for (const bad of [
    '[]',
    '{"size":0}',
    '{"font":"A,B"}',
    '{"font":"A\\nStyle: injected"}',
    '{"color":"yellow"}',
    '{"position":"x"}',
    '{"preset":"sports"}',
  ])
    expect(() => parseStyle(bad)).toThrow('--style');
});

test('ASS has separate language fonts, custom colors, top margin, and centisecond timing', () => {
  const out = renderAss(
    [{ start: 123, end: 1999, text: 'こんにちは。' }],
    3600,
    canvas(4 / 3, 'override'),
    parseStyle('{"gap":0,"position":"top","margin":90,"color":"#123ABC"}'),
    'zh-CN',
    'ja',
    ['你好！'],
  );
  expect(out.body).toContain('PlayResX: 1440');
  expect(out.body).toContain('Primary,Microsoft YaHei,56,&H00BC3A12');
  expect(out.body).toContain('Secondary,Meiryo,42,&H00ABE9FF');
  expect(out.body).toContain(',8,86,86,90,1');
  expect(out.body).toContain(
    'Dialogue: 0,1:00:00.12,1:00:02.00,Primary,,0,0,0,,你好！\\N{\\rSecondary}こんにちは。',
  );
  expect(out.review.fast).toEqual([]);
});
test('ASS protects text, flags short intervals, and never collapses tiny cues', () => {
  const out = renderAss(
    [
      { start: 0, end: 2, text: '{\\pos(1,2)}\\N' },
      { start: 2, end: 9, text: 'Too fast!' },
    ],
    0,
    canvas(16 / 9, 'default'),
    parseStyle('{}'),
    'en',
  );
  expect(out.body).not.toContain('{\\pos');
  expect(out.body).not.toContain('\\N');
  expect(out.body).toContain('0:00:00.00,0:00:00.01');
  expect(out.body).toContain('0:00:00.01,0:00:00.02');
  expect(out.review.fast).toEqual([1, 2]);
  expect(out.review.timingAdjusted).toEqual([1, 2]);
});
test('ASS wraps CJK at words and clauses, avoids splitting names and flags overflow without dropping text', () => {
  const long =
    '这段字幕需要换行，因为它包含许多文字，但是任何一个字都不应该丢失。';
  const render = (text: string, lang: string) =>
    renderAss(
      [{ start: 0, end: 9000, text }],
      0,
      canvas(4 / 3, 'override'),
      parseStyle('{}'),
      lang,
    );
  const body = render(long, 'zh').body.split(',,0,0,0,,')[1].trim();
  expect(body).toContain('\\N');
  expect(body).not.toContain('\\N，');
  expect(body.replaceAll('\\N', '')).toBe(long);
  const en = render(
    'The two defenders turn around as Michael Jordan takes the final shot of the game.',
    'en',
  );
  expect(en.body).toContain('Michael Jordan');
  const overflow = render('字幕'.repeat(70), 'zh');
  expect(overflow.review.dense).toEqual([1]);
  expect(overflow.body.replaceAll('\\N', '')).toContain('字幕'.repeat(70));
});

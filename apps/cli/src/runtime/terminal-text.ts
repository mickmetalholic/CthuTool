const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function terminalText(value: string): string {
  return value.replace(/[\p{Cc}\p{Bidi_Control}]/gu, (character) => {
    const code = character.charCodeAt(0);
    const hex = code.toString(16);
    return code <= 0xff
      ? `\\x${hex.padStart(2, '0')}`
      : `\\u${hex.padStart(4, '0')}`;
  });
}

export function displayWidth(value: string): number {
  let width = 0;
  for (const { segment } of segmenter.segment(value)) {
    if (/^\p{Mark}+$/u.test(segment)) continue;
    const point = segment.codePointAt(0) ?? 0;
    if (point < 32 || (point >= 127 && point < 160)) continue;
    width +=
      /\p{Extended_Pictographic}/u.test(segment) ||
      (point >= 0x1100 &&
        (point <= 0x115f ||
          point === 0x2329 ||
          point === 0x232a ||
          (point >= 0x2e80 && point <= 0xa4cf) ||
          (point >= 0xac00 && point <= 0xd7a3) ||
          (point >= 0xf900 && point <= 0xfaff) ||
          (point >= 0xfe10 && point <= 0xfe19) ||
          (point >= 0xfe30 && point <= 0xfe6f) ||
          (point >= 0xff00 && point <= 0xff60) ||
          (point >= 0xffe0 && point <= 0xffe6) ||
          point >= 0x20000))
        ? 2
        : 1;
  }
  return width;
}

export function truncateTerminalText(value: string, width: number): string {
  if (width <= 0) return '';
  if (displayWidth(value) <= width) return value;
  let result = '';
  let used = 0;
  for (const { segment } of segmenter.segment(value)) {
    const size = displayWidth(segment);
    if (used + size >= width) break;
    result += segment;
    used += size;
  }
  return `${result}…`;
}

export function wrapTerminalText(value: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  let used = 0;
  for (const { segment } of segmenter.segment(value)) {
    const size = displayWidth(segment);
    if (line && used + size > width) {
      // Prefer a word/path boundary while retaining every character, including spaces.
      const boundaries = [...line.matchAll(/[ /\\]/gu)];
      const last = boundaries.at(-1);
      const cut =
        last && displayWidth(line.slice(0, last.index + 1)) >= width / 2
          ? last.index + 1
          : line.length;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
      used = displayWidth(line);
    }
    line += segment;
    used += size;
  }
  lines.push(line);
  return lines;
}

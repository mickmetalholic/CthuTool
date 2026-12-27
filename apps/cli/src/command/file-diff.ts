import { parsePatch } from 'diff';
import { terminalText } from '../runtime/terminal-text';

export type DiffMode = 'auto' | 'split' | 'unified';
export type DiffPreview = {
  patch: string;
  mode: DiffMode;
  from: string;
  to: string;
  added: number;
  removed: number;
  hunks: number;
};

export function diffPreview(
  raw: string,
  mode: DiffMode = 'auto',
  to = 'Repository',
  from = 'Local',
): DiffPreview | undefined {
  // Keep the two file markers for the parser. Git headers are shown only once
  // as a path and a direction in the dashboard, never as red/green edits.
  const start = raw.search(/^--- [^\n]*\n\+\+\+ /m);
  if (start < 0) return;
  const patch = `${raw
    .slice(start)
    .replace(/\r?\n$/, '')
    .replaceAll('\r\n', '\n')
    .split('\n')
    .map((l) => terminalText(l.replaceAll('\t', '    ')))
    .join('\n')}\n`;
  try {
    const files = parsePatch(patch);
    if (files.length !== 1 || !files[0].hunks.length) return;
    const hunks = files[0].hunks;
    let added = 0,
      removed = 0;
    for (const hunk of hunks)
      for (const line of hunk.lines) {
        if (line[0] === '+') added++;
        if (line[0] === '-') removed++;
      }
    return {
      patch,
      mode,
      from,
      to,
      added,
      removed,
      hunks: hunks.length,
    };
  } catch {
    return;
  }
}

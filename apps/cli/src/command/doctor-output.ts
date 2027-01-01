import pc from 'picocolors';
import {
  type DoctorCheck,
  doctorGroups,
  summarizeDoctor,
} from '../domain/doctor';
import {
  displayWidth,
  terminalText,
  wrapTerminalText,
} from '../runtime/terminal-text';

type Options = { columns?: number; color?: boolean; details?: boolean };

export function doctorLabel(check: Pick<DoctorCheck, 'name' | 'parentId'>) {
  return check.parentId ? `↳ ${check.name}` : check.name;
}

export function formatDoctor(
  checks: readonly DoctorCheck[],
  options: Options = {},
) {
  const c = pc.createColors(
    options.color ?? (process.stdout.isTTY === true && pc.isColorSupported),
  );
  const width = Math.max(
    20,
    Math.min(options.columns || process.stdout.columns || 100, 116),
  );
  const nameWidth = Math.min(
    31,
    Math.max(16, ...checks.map((check) => displayWidth(doctorLabel(check)))),
  );
  const statusWidth = 9;
  const messageWidth = width - nameWidth - statusWidth - 6;
  const wide = messageWidth >= 20;
  const statuses = {
    ok: { label: '✓ OK', color: c.green },
    update: { label: '↑ UPDATE', color: c.cyan },
    warning: { label: '! WARN', color: c.yellow },
    error: { label: '✕ FAIL', color: c.red },
    skipped: { label: '○ SKIP', color: c.dim },
  };
  const pad = (text: string, columns: number) =>
    text + ' '.repeat(Math.max(0, columns - displayWidth(text)));
  const lines = [c.bold('CHC Doctor')];
  for (const group of doctorGroups) {
    const rows = checks.filter((check) => check.group === group);
    if (!rows.length) continue;
    lines.push('', c.bold(c.cyan(group)));
    let category: string | undefined;
    for (const check of rows) {
      if (check.category && check.category !== category) {
        category = check.category;
        lines.push(
          ...wrapTerminalText(terminalText(category), width - 2).map(
            (line) => `  ${c.bold(line)}`,
          ),
        );
      }
      const status = statuses[check.status];
      const name = terminalText(doctorLabel(check));
      const message = terminalText(check.message);
      if (wide) {
        const names = wrapTerminalText(name, nameWidth);
        const messages = wrapTerminalText(message, messageWidth);
        for (let i = 0; i < Math.max(names.length, messages.length); i++) {
          lines.push(
            `  ${pad(names[i] ?? '', nameWidth)}  ${status.color(pad(i === 0 ? status.label : '', statusWidth))}  ${messages[i] ?? ''}`.trimEnd(),
          );
        }
      } else {
        lines.push(
          ...wrapTerminalText(name, width - 2).map(
            (line) => `  ${c.bold(line)}`,
          ),
        );
        lines.push(
          ...wrapTerminalText(`${status.label}  ${message}`, width - 4).map(
            (line, i) => `    ${i === 0 ? status.color(line) : line}`,
          ),
        );
      }
      if (check.key)
        lines.push(
          ...wrapTerminalText(terminalText(check.key), width - 4).map((line) =>
            c.dim(`    ${line}`),
          ),
        );
      if (options.details && check.detail)
        lines.push(
          ...check.detail
            .split('\n')
            .flatMap((line) => wrapTerminalText(terminalText(line), width - 4))
            .map((line) => c.dim(`    ${line}`)),
        );
      if (check.action && ['error', 'warning', 'update'].includes(check.status))
        lines.push(
          ...wrapTerminalText(`→ ${terminalText(check.action)}`, width - 4).map(
            (line) => `    ${c.dim(line)}`,
          ),
        );
    }
  }
  const summary = summarizeDoctor(checks);
  const counts = [
    `${summary.ok} passed`,
    ...(summary.update
      ? [`${summary.update} update${summary.update === 1 ? '' : 's'}`]
      : []),
    ...(summary.warning
      ? [`${summary.warning} warning${summary.warning === 1 ? '' : 's'}`]
      : []),
    ...(summary.error ? [`${summary.error} failed`] : []),
    ...(summary.skipped ? [`${summary.skipped} skipped`] : []),
  ];
  lines.push('', c.dim('─'.repeat(width)));
  lines.push(...wrapTerminalText(counts.join(' · '), width).map(c.bold));
  return lines.join('\n');
}

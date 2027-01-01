import type { CliContext } from './cli-context';

export type OpenTui = typeof import('@opentui/core');

// Default background preserves the terminal's theme and opacity, including
// padding outside the character grid. Indexed foregrounds follow its ANSI palette.
export function tuiPalette(ui: OpenTui) {
  return {
    background: ui.RGBA.defaultBackground(),
    border: ui.RGBA.fromIndex(8),
    text: ui.RGBA.defaultForeground(),
    muted: ui.RGBA.fromIndex(8),
    accent: ui.RGBA.fromIndex(6),
    green: ui.RGBA.fromIndex(2),
    yellow: ui.RGBA.fromIndex(3),
    red: ui.RGBA.fromIndex(1),
    cyan: ui.RGBA.fromIndex(6),
    dim: ui.RGBA.fromIndex(8),
  };
}

export function canUseTui(context: CliContext, requireMinimumSize = true) {
  return (
    context.interactive &&
    !context.json &&
    !context.quiet &&
    process.stdout.isTTY === true &&
    process.env.TERM !== 'dumb' &&
    (!requireMinimumSize ||
      (process.stdout.columns >= 54 && process.stdout.rows >= 13))
  );
}

export function createTuiRenderer(ui: OpenTui) {
  return ui.createCliRenderer({
    screenMode: 'alternate-screen',
    useMouse: true,
    autoFocus: false,
    enableMouseMovement: false,
    exitOnCtrlC: false,
    clearOnShutdown: false,
    consoleMode: 'disabled',
    openConsoleOnError: false,
    backgroundColor: ui.RGBA.defaultBackground(),
  });
}

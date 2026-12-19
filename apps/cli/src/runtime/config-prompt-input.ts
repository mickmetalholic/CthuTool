import { PassThrough, type Readable } from 'node:stream';

type ConsoleInput = Readable & {
  isTTY?: boolean;
  isRaw?: boolean;
  setRawMode(enabled: boolean): unknown;
};

let activeInput: PassThrough | undefined;

export function configPromptInput() {
  return activeInput;
}

export async function withConfigPromptInput<T>(
  run: () => Promise<T>,
  terminal: ConsoleInput = process.stdin,
): Promise<T> {
  if (process.platform !== 'win32' || !terminal.isTTY || activeInput)
    return run();

  // Keep the Windows console read handle alive across consecutive prompts.
  // Readline can pause and close its own stream without resetting the console.
  const input = new PassThrough();
  const wasRaw = terminal.isRaw === true;
  const wasFlowing = terminal.readableFlowing === true;
  activeInput = input;

  const restore = () => {
    if (activeInput !== input) return;
    activeInput = undefined;
    terminal.off('data', forward);
    terminal.setRawMode(wasRaw);
    if (!wasFlowing) terminal.pause();
    input.destroy();
  };
  const forward = (chunk: Buffer | string) => {
    if (input.listenerCount('keypress') > 0) {
      input.write(chunk);
    } else if (chunk.includes('\x03')) {
      restore();
      process.kill(process.pid, 'SIGINT');
    }
  };

  try {
    terminal.setRawMode(true);
    terminal.on('data', forward);
    terminal.resume();
    return await run();
  } finally {
    restore();
  }
}

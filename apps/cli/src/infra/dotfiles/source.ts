import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const notionApiVersion = '2026-03-11';
export const digest = (s: string | Uint8Array) =>
  createHash('sha256').update(s).digest('hex');
export function installedSource() {
  let p = dirname(fileURLToPath(import.meta.url));
  while (true) {
    if (
      existsSync(join(p, 'package.json')) &&
      existsSync(join(p, '.chezmoiroot'))
    )
      return p;
    const parent = dirname(p);
    if (parent === p) throw new Error('Installed dotfiles assets missing');
    p = parent;
  }
}

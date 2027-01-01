import { open } from 'node:fs/promises';
import { inspectPath } from './nas-import-paths.mjs';

export const key = (s) => s.normalize('NFC').toLowerCase();
export const stem = (file) => file.canonical.slice(0, -file.ext.length);

export async function unchanged(file) {
  const info = await inspectPath(file.native);
  if (
    !info?.isFile() ||
    info.size !== file.info.size ||
    info.mtimeNs !== file.info.mtimeNs
  )
    throw new Error('File changed since inventory');
}

// Bound actual reads even if the file grows after the inventory.
export async function textFile(file, limit = 4 * 1024 * 1024) {
  if (file.info.size > limit) throw new Error('Review oversized sidecar');
  await unchanged(file);
  const handle = await open(file.native, 'r');
  try {
    const buf = Buffer.alloc(Number(file.info.size));
    let offset = 0;
    while (offset < buf.length) {
      const { bytesRead } = await handle.read(
        buf,
        offset,
        buf.length - offset,
        offset,
      );
      if (!bytesRead) throw new Error('Incomplete sidecar read');
      offset += bytesRead;
    }
    const encoding =
      buf[0] === 255 && buf[1] === 254
        ? 'utf-16le'
        : buf[0] === 254 && buf[1] === 255
          ? 'utf-16be'
          : 'utf-8';
    return new TextDecoder(encoding, { fatal: true }).decode(buf);
  } finally {
    await handle.close();
  }
}

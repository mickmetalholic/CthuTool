import { execFileSync } from 'node:child_process';
import { lstat } from 'node:fs/promises';
import path from 'node:path';

export const systemDirectories = [
  '#recycle',
  '.snapshot',
  '@eaDir',
  '.git',
  '.caltrash',
  '.calnotes',
  '.yacreaderlibrary',
  '$RECYCLE.BIN',
  'System Volume Information',
  '.Trashes',
];
export const isSystemName = (name) =>
  systemDirectories.some((part) => part.toLowerCase() === name.toLowerCase()) ||
  /^\.nas-copy-.*\.partial$/i.test(name);
const invalidSegment = (part) =>
  !part ||
  part === '.' ||
  part === '..' ||
  /[<>:"|?*\x00-\x1f]|[ .]$|^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(
    part,
  );

export function validateRelative(value, role = 'source') {
  if (value.includes('\\'))
    throw new Error('Use forward slashes within shares.');
  const parts = value.split('/');
  if (parts.some(invalidSegment))
    throw new Error('Invalid share-relative path.');
  if (
    role !== 'exclude' &&
    (parts.some(isSystemName) ||
      (parts[0].toLowerCase() === '00.sports' &&
        !/^(basketball|riding)$/i.test(parts[1] ?? '')))
  )
    throw new Error(
      'The excluded NAS directory is blocked before filesystem access.',
    );
  if (
    role === 'destination' &&
    parts.some((p) =>
      /^(?:(?:video game )?book library|magazine library|metadata\.db)$/i.test(
        p,
      ),
    )
  )
    throw new Error(
      'Calibre managed library: use the application import workflow.',
    );
  return value;
}

function nasParts(value, role) {
  const normalized = value
    .replaceAll('\\', '/')
    .replace(/^\/\/\?\/UNC\//i, '//');
  if (!normalized.startsWith('//')) return undefined;
  const [host, ...parts] = normalized.slice(2).split('/');
  if (
    host.toLowerCase() !== 'kaelthas' ||
    !parts.length ||
    parts.some(invalidSegment)
  ) {
    throw new Error('Use an unambiguous canonical KAELTHAS share path.');
  }
  validateRelative(parts.join('/'), role);
  return parts;
}

const canonicalNasPath = (parts) => `\\\\KAELTHAS\\${parts.join('\\')}`;

export function parseMacMounts(output) {
  return output.split(/\r?\n/).flatMap((line) => {
    const entry = /^(.*?) on (.*) \(([^,)]+)(?:,.*)?\)$/.exec(line);
    if (!entry) return [];
    const [, source, mount, type] = entry;
    const mountPath = mount.replace(/\\([0-7]{3})/g, (_, octal) =>
      String.fromCharCode(parseInt(octal, 8)),
    );
    const share = /^\/\/(?:[^/]*@)?KAELTHAS\/([^/]+)$/i.exec(source);
    return [
      {
        path: mountPath,
        type,
        share:
          type === 'smbfs' && share ? decodeURIComponent(share[1]) : undefined,
      },
    ];
  });
}

export function createNasPathResolver(platform = process.platform, mountData) {
  if (platform !== 'win32' && platform !== 'darwin')
    throw new Error('NAS import requires Windows or macOS.');
  const windows = platform === 'win32';
  const paths = windows ? path.win32 : path.posix;
  let mounts = mountData;
  const getMounts = () =>
    (mounts ??= windows
      ? JSON.parse(
          execFileSync(
            'powershell.exe',
            [
              '-NoProfile',
              '-NonInteractive',
              '-Command',
              "[Console]::OutputEncoding=[Text.Encoding]::UTF8; ConvertTo-Json -Compress -InputObject @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType = 4' | Select-Object DeviceID,ProviderName)",
            ],
            { encoding: 'utf8', windowsHide: true, timeout: 15000 },
          ),
        )
      : parseMacMounts(
          execFileSync('/sbin/mount', [], { encoding: 'utf8', timeout: 10000 }),
        ));

  function resolve(value, role) {
    if (typeof value !== 'string' || !value || value.includes('\0'))
      throw new Error('An absolute path is required.');
    let parts = nasParts(value, role);
    if (!parts && windows) {
      const match = /^([a-z]:)[\\/](.*)$/i.exec(value);
      if (!match)
        throw new Error('Use an absolute drive path or canonical NAS path.');
      if (match[2].split(/[\\/]/).some(invalidSegment))
        throw new Error('Ambiguous or reserved Windows path.');
      const mapping = getMounts().find(
        (entry) => entry.DeviceID.toLowerCase() === match[1].toLowerCase(),
      );
      if (mapping) {
        parts = nasParts(`${mapping.ProviderName}\\${match[2]}`, role);
        if (!parts)
          throw new Error('Could not verify the network drive mapping.');
      }
    }
    if (parts) {
      if (role === 'plan')
        throw new Error(
          'Keep the manifest in a local workspace, not on the NAS.',
        );
      if (role === 'destination' && parts.length < 2)
        throw new Error(
          'Destination must be a file under a canonical NAS share.',
        );
      if (windows)
        return {
          canonical: canonicalNasPath(parts),
          native: canonicalNasPath(parts),
          share: canonicalNasPath(parts.slice(0, 1)),
        };
      const matching = getMounts().filter(
        (mount) => mount.share?.toLowerCase() === parts[0].toLowerCase(),
      );
      if (matching.length !== 1)
        throw new Error(
          `Mount smb://KAELTHAS/${encodeURIComponent(parts[0])} exactly once in Finder before importing.`,
        );
      const native = paths.join(matching[0].path, ...parts.slice(1));
      const key = (s) => s.normalize('NFC').toLowerCase();
      if (
        getMounts().some(
          (m) =>
            m.path !== matching[0].path &&
            key(m.path).startsWith(key(matching[0].path) + '/') &&
            (key(native) === key(m.path) ||
              key(native).startsWith(key(m.path) + '/')),
        )
      )
        throw new Error('Nested mount in NAS path.');
      return {
        canonical: canonicalNasPath(parts),
        native,
        share: matching[0].path,
      };
    }
    if (role === 'destination')
      throw new Error('Destination must be a canonical KAELTHAS NAS path.');
    if (
      !paths.isAbsolute(value) ||
      value
        .split(windows ? /[\\/]/ : '/')
        .some((part) => part === '.' || part === '..')
    )
      throw new Error('Use an absolute path without traversal segments.');
    const native = paths.normalize(value);
    if (
      !windows &&
      getMounts().some(
        (mount) =>
          ['smbfs', 'nfs', 'afpfs', 'webdav'].includes(mount.type) &&
          (native.toLowerCase() === mount.path.toLowerCase() ||
            native.toLowerCase().startsWith(`${mount.path.toLowerCase()}/`)),
      )
    ) {
      throw new Error(
        'Use the canonical KAELTHAS path for NAS files and a local path for the manifest.',
      );
    }
    return { canonical: native, native };
  }
  return resolve;
}

// Walk ancestors before accessing the leaf. Never follow a symlink or junction.
export async function inspectPath(file) {
  const chain = [file];
  for (
    let parent = path.dirname(file);
    parent !== chain.at(-1);
    parent = path.dirname(parent)
  )
    chain.push(parent);
  let info;
  for (const current of chain.reverse()) {
    try {
      info = await lstat(current, { bigint: true });
    } catch (error) {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    }
    if (info.isSymbolicLink())
      throw new Error(`Link or reparse point is not supported: ${current}`);
    if (current !== file && !info.isDirectory())
      throw new Error(`Destination ancestor is not a directory: ${current}`);
  }
  return info;
}

// Check both known managed paths (above) and locally discovered Calibre roots.
export async function inspectDestination(destination) {
  const parent = path.dirname(destination.native);
  const relative = path.relative(destination.share, parent);
  if (
    relative === '..' ||
    relative.startsWith('..' + path.sep) ||
    path.isAbsolute(relative)
  )
    throw new Error('Destination outside share.');
  for (let dir = parent; ; dir = path.dirname(dir)) {
    const info = await inspectPath(dir);
    if (info && !info.isDirectory())
      throw new Error('Destination parent is not a directory.');
    if (
      !path.relative(destination.share, dir) &&
      destination.canonical.split('\\')[3]?.toLowerCase() === '00.sports'
    )
      break;
    if (info && (await inspectPath(path.join(dir, 'metadata.db'))))
      throw new Error('Possible Calibre library: review in the application.');
    if (!path.relative(destination.share, dir)) break;
    if (path.dirname(dir) === dir)
      throw new Error('Cannot resolve share root.');
  }
}

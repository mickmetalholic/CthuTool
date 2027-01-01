import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  publishExclusive,
  runImport,
} from '../../../../cthuagent/skills/nas-library/scripts/import-nas.mjs';
import {
  createNasPathResolver,
  parseMacMounts,
} from '../../../../cthuagent/skills/nas-library/scripts/nas-import-paths.mjs';

test('macOS NAS import resolves canonical paths from SMB mount identities', () => {
  const mounts = parseMacMounts(
    '//user@KAELTHAS/05.Language on /Volumes/Language Library (smbfs, nodev, nosuid)\n//user@KAELTHAS/00.Sports on /Volumes/Sports (smbfs, nodev, nosuid)',
  );
  const resolve = createNasPathResolver('darwin', mounts);
  expect(
    resolve('\\\\KAELTHAS\\05.Language\\English\\example.pdf', 'destination'),
  ).toEqual({
    canonical: '\\\\KAELTHAS\\05.Language\\English\\example.pdf',
    native: '/Volumes/Language Library/English/example.pdf',
    share: '/Volumes/Language Library',
  });
  expect(() =>
    resolve('\\\\KAELTHAS\\00.Sports\\P\\example.pdf', 'destination'),
  ).toThrow('excluded');
  expect(() => resolve('/Volumes/Sports/P/example.pdf', 'source')).toThrow(
    'canonical',
  );
  expect(() =>
    resolve('\\\\KAELTHAS\\01.Books\\example.pdf', 'destination'),
  ).toThrow('Mount');
  expect(() => resolve('/Volumes/Language Library/plan.json', 'plan')).toThrow(
    'local path',
  );
});

test('Windows NAS import rejects mapped drives into an excluded share path', () => {
  const resolve = createNasPathResolver('win32', [
    { DeviceID: 'X:', ProviderName: '\\\\KAELTHAS\\00.Sports' },
  ]);
  expect(() => resolve('X:\\P\\example.pdf', 'source')).toThrow('excluded');
  expect(() => resolve('X:\\Basketball\\plan.json', 'plan')).toThrow(
    'local workspace',
  );
});

test('NAS import previews, binds approval to the manifest, copies and rejects conflicts', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cthu-import-')));
  try {
    const source = join(root, 'source.pdf');
    const planPath = join(root, 'plan.json');
    const share = join(root, 'share');
    const target = join(share, 'English', 'example.pdf');
    const canonical = '\\\\KAELTHAS\\05.Language\\English\\example.pdf';
    await mkdir(share);
    await writeFile(source, 'example document');
    const metadata = await stat(source);
    const plan = {
      SchemaVersion: 1,
      Items: [
        {
          Source: source,
          Destination: canonical,
          Bytes: metadata.size,
          LastWriteTimeUtc: metadata.mtime.toISOString(),
          SourceSha256: createHash('sha256')
            .update('example document')
            .digest('hex'),
        },
      ],
    };
    await writeFile(planPath, JSON.stringify(plan));
    const resolver = () => (value, role) =>
      role === 'destination'
        ? { canonical, native: target, share }
        : { canonical: value, native: value };
    const preview = await runImport({ 'plan-path': planPath }, resolver);
    expect(preview.result.Status).toBe('PreviewOnly');
    expect(preview.result.NewDirectories).toEqual([
      '\\\\KAELTHAS\\05.Language\\English',
    ]);
    await expect(stat(target)).rejects.toThrow();
    const wrong = await runImport(
      {
        'plan-path': planPath,
        execute: true,
        'confirmed-plan-sha256': 'wrong',
      },
      resolver,
    );
    expect(wrong.code).toBe(1);
    await expect(stat(target)).rejects.toThrow();
    const copied = await runImport(
      {
        'plan-path': planPath,
        execute: true,
        'confirmed-plan-sha256': preview.result.PlanSha256,
      },
      resolver,
    );
    expect(copied.result.Status).toBe('Completed');
    expect(await readFile(target, 'utf8')).toBe('example document');
    expect(await readFile(source, 'utf8')).toBe('example document');
    const conflict = await runImport(
      {
        'plan-path': planPath,
        execute: true,
        'confirmed-plan-sha256': preview.result.PlanSha256,
      },
      resolver,
    );
    expect(conflict.result.Status).toBe('Blocked');
    expect(conflict.code).toBe(1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skipIf(!['win32', 'darwin'].includes(process.platform))(
  'exclusive SMB fallback refuses collisions and publishes a verified sibling',
  async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'cthu-move-')));
    try {
      const tmp = join(root, '测试 $.partial'),
        dst = join(root, 'existing.mp3'),
        fresh = join(root, 'final.mp3');
      await writeFile(tmp, 'complete');
      await writeFile(dst, 'original');
      expect(() => publishExclusive(tmp, dst)).toThrow();
      expect(await readFile(dst, 'utf8')).toBe('original');
      publishExclusive(tmp, fresh);
      expect(await readFile(fresh, 'utf8')).toBe('complete');
      await expect(stat(tmp)).rejects.toThrow();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);

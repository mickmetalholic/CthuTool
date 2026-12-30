import { expect, test } from 'bun:test';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit } from '../../../../cthuagent/skills/nas-library/scripts/audit-nas.mjs';
import {
  createNasPathResolver,
  validateRelative,
} from '../../../../cthuagent/skills/nas-library/scripts/nas-import-paths.mjs';
import { planImport } from '../../../../cthuagent/skills/nas-library/scripts/plan-nas.mjs';
import { search } from '../../../../cthuagent/skills/nas-library/scripts/search-nas.mjs';

const prefix = '/volume1/Media/';
const auth = {
  authenticated: true,
  token_valid: true,
  server_url: 'https://nas.shadowsnexus.com:443',
};
const options = {
  root: ['Media'],
  keyword: ['Dune'],
  alias: ['沙丘'],
  limit: '3',
};
function fixture(results) {
  const calls = [];
  function invoke(args, keyword) {
    calls.push(args);
    switch (args.slice(0, 2).join(' ')) {
      case 'auth status':
        return auth;
      case 'file ls-root':
        return {
          data: {
            data: {
              file_list: { files: [{ name: 'Media', path: '/volume1/Media' }] },
            },
          },
        };
      case 'search title': {
        const files = results[keyword].slice(
          0,
          Number(args[args.indexOf('--max-results') + 1]),
        );
        return {
          data: {
            task_id: keyword,
            status: 'TASK_STATUS_COMPLETED',
            results: {
              total_count: files.length,
              ordered_items: files
                .slice(0, 2)
                .map((name) => ({ file_path: prefix + name })),
            },
            next_offset: files.length > 2 ? 2 : null,
          },
        };
      }
      case 'search results':
        return {
          data: {
            ordered_items: results[args[2]]
              .slice(Number(args[4]))
              .map((name) => ({ file_path: prefix + name })),
          },
        };
      case 'search rm':
        return {};
      case 'file stat':
        return {
          items: args.slice(2).map((path) => ({
            path,
            success: !path.endsWith('missing'),
            data: { stat: { type: 'FILE_TYPE_FILE', mtime: 100, size: 123 } },
          })),
        };
      default:
        throw new Error('Unexpected command');
    }
  }
  return { calls, invoke };
}
test('unc merges overlapping pages by path, verifies and ranks before truncating', () => {
  const shared = ['Dune.srt', 'Dune 2.mp4', 'Dune.mkv'];
  const { calls, invoke } = fixture({
    Dune: shared,
    沙丘: [...shared, '沙丘.mkv'],
  });
  const result = search(options, (args, keyword) => {
    const response = invoke(args, keyword);
    if (args[1] === 'results' && args[2] === '沙丘')
      return { data: { results: response.data } };
    return response;
  });
  expect(result.Errors).toEqual([]);
  expect(result.Results.map((f) => f.NasPath)).toEqual(
    ['Dune.mkv', '沙丘.mkv', 'Dune 2.mp4'].map((name) => prefix + name),
  );
  expect(result.Results[0].MatchedKeywords).toEqual(['Dune', '沙丘']);
  expect(result.StopReasons).toContain('ResultLimit');
  expect(calls.filter((a) => a[1] === 'results')).toHaveLength(2);
  expect(calls.filter((a) => a[1] === 'rm')).toHaveLength(2);
  expect(calls.find((a) => a[1] === 'stat')).toHaveLength(6);
  expect(result.CompleteWithinDeclaredScope).toBe(false);
});
test('unc stops before listing shares for an invalid authorization or server', () => {
  for (const invalid of [
    { server_url: 'https://nas.shadowsnexus.com.example' },
    { token_valid: false },
    { authenticated: false },
  ]) {
    const calls = [];
    expect(() =>
      search(options, (args) => {
        calls.push(args);
        return { ...auth, ...invalid };
      }),
    ).toThrow();
    expect(calls).toEqual([['auth', 'status']]);
  }
});
test('unc never stats unexpected paths, exclusions or nested direct-only results', () => {
  const { invoke, calls } = fixture({
    Dune: [
      'Dune.pdf',
      '#recycle',
      'Hidden',
      'Child/Dune.pdf',
      '../P',
      'missing',
    ],
  });
  const result = search(
    { ...options, alias: [], exclude: ['Media/Hidden'], 'direct-only': true },
    invoke,
  );
  expect(calls.find((a) => a[1] === 'stat')).toEqual([
    'file',
    'stat',
    `${prefix}Dune.pdf`,
    `${prefix}missing`,
  ]);
  expect(result.Results).toHaveLength(1);
  expect(result.Errors).toHaveLength(1);
  expect(result.StopReasons).toContain('UnexpectedSearchPath');
});
test('unc reports stalled pagination and releases tasks even if a page fails', () => {
  const { invoke, calls } = fixture({
    Dune: ['a', 'b', 'c'],
    沙丘: ['a', 'b', 'd'],
  });
  const result = search(options, (args, kw) => {
    if (args[1] !== 'results') return invoke(args, kw);
    // Model both a service error and an empty page with a repeated offset.
    if (args[2] === 'Dune') throw new Error('timeout');
    return { data: { ordered_items: [], next_offset: 2 } };
  });
  expect(result.Errors[0].Keyword).toBe('Dune');
  expect(result.StopReasons).toContain('SearchIncomplete');
  expect(calls.filter((a) => a[1] === 'rm')).toHaveLength(2);
});
test('search and canonical SMB paths share exclusions and protect Calibre writes', () => {
  const resolve = createNasPathResolver('win32', []);
  for (const relative of [
    '00.Sports',
    '00.Sports/P/a',
    '00.Sports/Other',
    'Media/.snapshot/b',
    'Media/@eaDir/z',
    'Media/../a',
    'Media/CON',
    'Media/.nas-copy-x.partial',
  ]) {
    expect(() => validateRelative(relative)).toThrow();
    expect(() => resolve(`//KAELTHAS/${relative}`, 'source')).toThrow();
  }
  expect(() => validateRelative('Media\\#recycle')).toThrow();
  expect(validateRelative('00.Sports/Riding/a')).toBe('00.Sports/Riding/a');
  for (const library of [
    '01.Books/Book Library',
    '01.Magazines/Magazine Library',
    '04.Others/Books/Video Game Book Library',
  ]) {
    const file = `//KAELTHAS/${library}/Author/Title (1)/sample.pdf`;
    expect(resolve(file, 'source').share).toBeTruthy();
    expect(() => resolve(file, 'destination')).toThrow('Calibre');
  }
  for (const folder of [
    '01.Books/Inbox',
    '01.Magazines/Archive',
    '01.Comics/Comic Library',
    '01.Comics/Manga Library',
    '01.Comics/Manhua Library',
  ]) {
    const file = `//KAELTHAS/${folder}/sample.pdf`;
    expect(resolve(file, 'destination').share).toBeTruthy();
  }
  const mac = createNasPathResolver('darwin', [
    { share: 'Media', path: '/Volumes/Media', type: 'smbfs' },
    { path: '/Volumes/Media/mounted', type: 'nfs' },
  ]);
  expect(() => mac('//KAELTHAS/Media/mounted/file', 'source')).toThrow(
    'Nested',
  );
});

async function temporary(run) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cthu-nas-check-')));
  const share = join(root, 'share');
  const resolver = createNasPathResolver('win32', []);
  const factory = () => (value, role) => {
    if (!value.startsWith('//') && !value.startsWith('\\\\'))
      return { native: value, canonical: value };
    const { canonical } = resolver(value, role);
    return {
      canonical,
      native: join(share, ...canonical.split('\\').slice(4)),
      share,
    };
  };
  try {
    await mkdir(share);
    await run({ root, share, factory });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
test('generate an exclusive local copy manifest, preflight without writes and block managed trees', () =>
  temporary(async ({ root, share, factory }) => {
    const dir = join(root, 'input');
    await mkdir(join(dir, 'sub'), { recursive: true });
    await writeFile(join(dir, 'sub', 'a.txt'), 'test');
    await mkdir(join(dir, '#recycle'));
    const file = join(root, 'name.txt');
    await writeFile(file, 'hello');
    const plan = join(root, 'plan.json');
    const opts = {
      source: [dir, file],
      destination: ['//KAELTHAS/Media/Target', '//KAELTHAS/Media/Renamed.txt'],
      'plan-path': plan,
      hash: true,
    };
    const { result } = await planImport(opts, factory);
    expect(result.Status).toBe('PreviewOnly');
    expect(result.TotalBytes).toBe(9);
    expect(result.Skipped).toEqual([join(dir, '#recycle')]);
    expect(result.PlanSha256).toHaveLength(64);
    expect(await readdir(share)).toEqual([]);
    const items = JSON.parse(await readFile(plan, 'utf8')).Items;
    expect(items[0].SourceSha256).toHaveLength(64);
    expect(items[0].Destination).toEndWith('Target\\sub\\a.txt');
    expect(items[1].Destination).toEndWith('Renamed.txt');
    await expect(planImport(opts, factory)).rejects.toThrow('new local plan');
    await mkdir(join(share, 'Target'));
    await writeFile(join(share, 'Target', 'metadata.db'), 'managed');
    await writeFile(join(share, 'Renamed.txt'), 'exists');
    const blocked = await planImport(
      { ...opts, 'plan-path': join(root, 'blocked.json') },
      factory,
    );
    expect(blocked.result.BlockedCount).toBe(2);
    expect(blocked.result.Items[0].Error).toContain('Calibre');
    expect(blocked.result.Items[1].Error).toContain('already exists');
    expect(await readFile(join(share, 'Renamed.txt'), 'utf8')).toBe('exists');
  }));
test('audit distinguishes seasons, ranges, specials, duplicate candidates and sidecars', () =>
  temporary(async ({ share, factory }) => {
    const folder = join(share, 'Show');
    await mkdir(join(folder, 'Extras'), { recursive: true });
    const files = [
      'Show S01E01-E02.mkv',
      'Show S01E02.mp4',
      'Show S01E04E06.mkv',
      'Show S00E01.mkv',
      'Episode 09.mkv',
      'Show S01E02.zh-CN.srt',
      'Missing.idx',
      'Show S01E04E06.idx',
      'Show S01E04E06.sub',
      'poster.jpg',
      'Extras/Show S01E03.mkv',
    ];
    for (const file of files) await writeFile(join(folder, file), 'test');
    const root = '//KAELTHAS/Media/Show';
    const result = await audit(
      { root, season: '1', episodes: '6', 'verify-duplicates': true },
      factory,
    );
    expect(result.MissingCandidates).toEqual([3, 5]);
    expect(result.Episodes[0]).toEqual([1]);
    expect(result.Unclassified).toHaveLength(1);
    expect(result.VersionCandidates[0].Id).toBe('S01E02');
    const [a, b] = result.VersionCandidates[0].Files;
    expect(a.Sha256).toHaveLength(64);
    expect(a.Sha256).toEqual(b.Sha256);
    expect(result.NoExternalSubtitle).toHaveLength(3);
    expect(result.OrphanSubtitles).toHaveLength(1);
    expect(result.UnpairedSubtitles).toEqual(result.OrphanSubtitles);
    expect(result.Attachments).toHaveLength(1);
    expect((await audit({ root }, factory)).MissingCandidates).toBeNull();
    await expect(audit({ root, season: '1' }, factory)).rejects.toThrow(
      'verified',
    );
    await expect(audit({ root: '//KAELTHAS/Media' }, factory)).rejects.toThrow(
      'specific folder',
    );
  }));

test('movie versions can share a matching sidecar but a nested subtitle belongs to its own directory', () =>
  temporary(async ({ share, factory }) => {
    const dir = join(share, 'Film');
    await mkdir(join(dir, 'Film.en'), { recursive: true });
    for (const name of [
      'Film.mp4',
      'Film.mkv',
      'Film.en.srt',
      'Film.en/Film.srt',
    ])
      await writeFile(join(dir, name), name);
    const result = await audit(
      { root: '//KAELTHAS/Media/Film', movie: true },
      factory,
    );
    expect(result.VersionCandidates[0].Id).toBe('movie');
    expect(result.VersionCandidates[0].Files).toHaveLength(2);
    expect(result.NoExternalSubtitle).toEqual([]);
    expect(result.OrphanSubtitles).toHaveLength(1);
    expect(result.MissingCandidates).toBeNull();
  }));

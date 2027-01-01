import { expect, test } from 'bun:test';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collection } from '../../../../cthuagent/skills/nas-library/scripts/audit-collection.mjs';
import {
  gaps,
  healthAudit,
} from '../../../../cthuagent/skills/nas-library/scripts/audit-media-health.mjs';
import { audit } from '../../../../cthuagent/skills/nas-library/scripts/audit-nas.mjs';
import { timing } from '../../../../cthuagent/skills/nas-library/scripts/audit-subtitles.mjs';
import {
  compare,
  markdown,
  normalizeExport,
  template,
} from '../../../../cthuagent/skills/nas-library/scripts/compare-libraries.mjs';
import { runImport } from '../../../../cthuagent/skills/nas-library/scripts/import-nas.mjs';
import {
  createNasPathResolver,
  inspectPath,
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

test('media audit preserves year seasons, zero, versions, legacy files and ranges', () =>
  temporary(async ({ share, factory }) => {
    const dir = join(share, 'Series');
    await mkdir(dir);
    for (const f of [
      'Show S00E902 - Season 2 Featurette.rmvb',
      'Show S2006E04.rm',
      'Show S01E00.rmvb',
      'Show S01E01-02.flv',
      'Show S01E03-E04.mp4',
      'Show S00E901.mp4',
      'Show S00E901 - Extra.mp4',
      'Show S01E09-01.mp4',
      'Show S01E05-06-07.mp4',
      'Show - Extra.mp4',
    ])
      await writeFile(join(dir, f), 'test');
    const opts = { root: '//KAELTHAS/Media/Series' };
    const a = await audit({ ...opts, season: '1', episodes: '5' }, factory);
    expect(a.VideoCount).toBe(9);
    expect(a.Episodes).toEqual({
      0: [901, 902],
      1: [0, 1, 2, 3, 4],
      2006: [4],
    });
    expect(a.MissingCandidates).toEqual([5]);
    expect(a.Unclassified).toHaveLength(2);
    expect(a.VersionCandidates[0].Files).toHaveLength(2);
    expect(
      (await audit({ ...opts, season: '2006', episodes: '4' }, factory))
        .MissingCandidates,
    ).toEqual([1, 2, 3]);
  }));

test('movie parts stay distinct from alternate cuts', () =>
  temporary(async ({ share, factory }) => {
    await mkdir(join(share, 'Film'));
    for (const f of [
      'Film-cd1.rmvb',
      'Film-cd2.rmvb',
      'Film.mkv',
      'Film - HD.mp4',
    ])
      await writeFile(join(share, 'Film', f), 'test');
    const a = await audit(
      { root: '//KAELTHAS/Media/Film', movie: true },
      factory,
    );
    expect(
      a.Videos.map((v) => v.Part)
        .filter(Boolean)
        .sort(),
    ).toEqual([1, 2]);
    expect(a.VersionCandidates[0].Files).toHaveLength(2);
  }));
test('inspect markers, combined XML and subtitle evidence without modifying files', () =>
  temporary(async ({ share, factory }) => {
    const dir = join(share, 'Series');
    await mkdir(join(dir, 'Season 1'), { recursive: true });
    for (const skip of ['资料', 'Inbox', '待核实2', '#recycle']) {
      await mkdir(join(dir, skip));
      await writeFile(join(dir, skip, 'Show S01E04.mp4'), 'ignored');
    }
    const prefix = 'Season 1/Show S01E01-02';
    const record = (episode) =>
      '<?xml version="1.0"?><episodedetails><title>Story</title><season>1</season><episode>' +
      episode +
      '</episode><plot>Story</plot><lockdata>true</lockdata><tvdbid>42</tvdbid></episodedetails>';
    const data = {
      '.ignore': '',
      '.nomedia': '',
      '.plexignore': '# note\n*#recycle/*\n',
      'tvshow.nfo': '<!DOCTYPE foo><tvshow/>',
      'Season 1/season.nfo': '<season>',
      [`${prefix}.mkv`]: 'video',
      [`${prefix}.nfo`]: record(1) + record(2),
      [`${prefix}.en.srt`]: '1\n00:00:01,000 --> 00:00:03,000\nTest',
      [`${prefix}.zh.ass`]: '',
      [`${prefix}.ja.srt`]: Buffer.from([255, 255, 255]),
    };
    for (const [f, b] of Object.entries(data)) await writeFile(join(dir, f), b);
    const a = await audit(
      { root: '//KAELTHAS/Media/Series', checks: 'metadata,ignore,subtitles' },
      factory,
    );
    expect(a.VideoCount).toBe(1);
    expect(a.Skipped).toHaveLength(4);
    expect(a.Exclusions.Markers).toHaveLength(3);
    expect(a.Exclusions.Markers.find((r) => r.Rules).Rules).toEqual([
      '*#recycle/*',
    ]);
    expect(a.Metadata.Records.map((r) => r.lockdata)).toEqual(['true', 'true']);
    expect(a.Metadata.Issues.map((r) => r.Issue)).toContain(
      'Review shared tvdb ID across episodes',
    );
    expect(a.Metadata.Issues.map((r) => r.Issue)).toContain(
      'Forbidden XML declaration',
    );
    expect(a.Metadata.Issues.some((r) => r.Path.endsWith('season.nfo'))).toBe(
      true,
    );
    expect(a.Subtitles.find((r) => r.Path.endsWith('en.srt')).LastSeconds).toBe(
      3,
    );
    expect(
      a.Subtitles.find((r) => r.Path.endsWith('ja.srt')).Issues.length,
    ).toBeGreaterThan(0);
    expect(a.Subtitles.find((r) => r.Path.endsWith('.ass')).Issues).toContain(
      'Empty file',
    );
    expect(await readFile(join(dir, `${prefix}.nfo`), 'utf8')).toBe(
      data[`${prefix}.nfo`],
    );
    expect(a.Health).toBeUndefined();
  }));

test('movie XML variants and ambiguous files remain reviewable', () =>
  temporary(async ({ share, factory }) => {
    const dir = join(share, 'Film');
    await mkdir(dir);
    for (const name of ['Film.mp4', 'Film.nfo', 'movie.nfo']) {
      await writeFile(
        join(dir, name),
        '<movie><title>Film</title><year>2002</year><uniqueid type="tmdb">' +
          (name === 'movie.nfo' ? 13 : 42) +
          '</uniqueid></movie>',
      );
    }
    const a = await audit(
      { root: '//KAELTHAS/Media/Film', movie: true, checks: 'metadata' },
      factory,
    );
    const issues = a.Metadata.Issues.map((r) => r.Issue);
    expect(issues).toContain('Review both movie.nfo and file NFO');
    expect(issues).toContain('Review different tmdb IDs across versions');
    expect(issues).toContain('Check local poster');
    await expect(
      audit(
        { root: '//KAELTHAS/Media/Film', checks: 'health', level: 'write' },
        factory,
      ),
    ).rejects.toThrow('level');
  }));

test('track warnings, timestamp gaps, incomplete tools and decode failures are distinct', () =>
  temporary(async ({ root }) => {
    const native = join(root, 'test.mp4');
    await writeFile(native, 'test');
    const files = [
      { native, canonical: 'test.mp4', info: await inspectPath(native) },
    ];
    const fail = () => {
      throw new Error('ffprobe unavailable');
    };
    expect((await healthAudit(files, 'probe', fail))[0].Complete).toBe(false);
    const fake = (tool, args) => {
      if (tool === 'ffmpeg') throw new Error('decode failed');
      if (args.includes('packet=pts_time')) return { output: '0\n0.04\n12\n' };
      return {
        output: JSON.stringify({
          streams: [
            { codec_type: 'video', start_time: '0' },
            {
              codec_type: 'audio',
              start_time: '2',
              index: 1,
              tags: { language: 'und' },
            },
          ],
          format: { duration: '12' },
        }),
      };
    };
    const [cover] = await healthAudit(files, 'probe', () => ({
      output: JSON.stringify({
        streams: [
          { codec_type: 'video', disposition: { attached_pic: 1 } },
          { codec_type: 'audio' },
        ],
      }),
    }));
    expect(cover.Issues).toContain('Video stream unavailable');
    const [r] = await healthAudit(files, 'deep', fake);
    expect(r.Complete).toBe(true);
    expect(r.Issues).toContain('Review language of stream 1');
    expect(r['v:0'].GapCount).toBe(1);
    expect((await healthAudit(files, 'decode', fake))[0].Issues).toContain(
      'decode failed',
    );
    expect(gaps('0\n2\n1\n').GapCount).toBe(0);
    expect(
      timing('Dialogue: 0,0:00:01.00,0:00:10.24,Text', '.ass').LastSeconds,
    ).toBe(10.24);
    expect(timing('00:12.000 --> 00:03.500', '.vtt').Invalid).toBe(1);
  }));
test('read exact ancestor marker paths without traversing the share', () =>
  temporary(async ({ share, factory }) => {
    await mkdir(join(share, 'Film'));
    await writeFile(join(share, '.plexignore'), '*#recycle/*');
    await writeFile(join(share, 'Film', 'video.mp4'), 'sample');
    const a = await audit(
      { root: '//KAELTHAS/03.Films/Film', movie: true, checks: 'ignore' },
      factory,
    );
    expect(a.Exclusions.Markers[0].Ancestor).toBe(true);
    expect(a.Exclusions.Markers[0].Rules).toEqual(['*#recycle/*']);
    expect(a.VideoCount).toBe(1);
  }));
function comparison() {
  const Scope = 'Media/Show';
  const Expected = [
    { Path: 'A.mp4', Bytes: 5, Coverage: ['S00E901'], Group: 'alt' },
    { Path: 'B.mp4', Bytes: 4, Coverage: ['S00E901'], Group: 'alt' },
  ];
  const Current = Object.fromEntries(
    ['Emby', 'Jellyfin', 'Plex'].map((service) => [
      service,
      { Scope, Files: Expected.map((r) => ({ ...r, Group: `${service}-99` })) },
    ]),
  );
  return { Scope, Expected, Current, Excluded: ['Inbox/old.mp4'] };
}
test('three services compare paths, exclusions, coverage and group membership independently', () => {
  const data = comparison();
  expect(compare(data).Status).toBe('Matched');
  data.Current.Plex.Files[0].Group = '2';
  data.Current.Plex.Files[1].Coverage = ['S00E01'];
  data.Current.Jellyfin.Files.pop();
  data.Current.Emby.Files.push(
    { Path: 'Inbox/old.mp4' },
    { Path: 'unknown.mkv' },
  );
  const result = compare(data);
  expect(result.Status).toBe('Review');
  expect(result.Findings.map((x) => x.Issue)).toEqual(
    expect.arrayContaining([
      'Missing file',
      'Unexpected file',
      'Excluded file indexed',
    ]),
  );
  expect(result.Findings.map((x) => x.Field)).toEqual(
    expect.arrayContaining(['Coverage', 'Group']),
  );
  expect(markdown(result)).toContain('Excluded file indexed');
});
test('compare refreshed fields, missing evidence and history drift separately', () => {
  const data = comparison();
  data.Expected[0].ImageHash = 'new';
  for (const row of Object.values(data.Current)) row.Files[0].ImageHash = 'old';
  data.Before = structuredClone(data.Current);
  data.Current.Emby.Files[0].ImageHash = 'new';
  data.Current.Emby.Files[0].Watch = 'watched';
  delete data.Current.Plex.Files[0].ImageHash;
  const result = compare(data);
  expect(result.Status).toBe('Incomplete');
  expect(result.VerifiedChanges).toEqual([
    { Service: 'Emby', Path: 'A.mp4', Field: 'ImageHash' },
  ]);
  expect(result.Findings.map((x) => x.Issue)).toEqual([
    'Baseline changed',
    'Still mismatched',
    'Missing evidence',
  ]);
});
test('reject incomplete exports, conflicting scopes, traversal and normalized collisions', () => {
  const data = comparison();
  data.Current.Plex.Scope = 'Other';
  expect(() => compare(data)).toThrow('scope');
  delete data.Current.Plex;
  expect(compare(data).Status).toBe('Incomplete');
  data.Excluded = ['../escape'];
  expect(() => compare(data)).toThrow();
  data.Excluded = ['A.mp4'];
  expect(() => compare(data)).toThrow('exclusion');
  data.Excluded = [];
  data.Expected.push({ Path: 'a.MP4' });
  expect(() => compare(data)).toThrow('ambiguous');
  expect(() =>
    template({ Root: '//KAELTHAS/00.Sports/P', Videos: [] }),
  ).toThrow();
});
test('convert audit, combined items, versions and parts without deriving observed numbers from names', () => {
  const Scope = 'Media/Show',
    Root = '/media/Show';
  const [v] = template({
    Root: '//KAELTHAS/Media/Show',
    Videos: [
      {
        Path: '//KAELTHAS/Media/Show/x.mp4',
        Season: 1,
        Episodes: [1, 2],
        Bytes: 33,
      },
    ],
  }).Expected;
  const shared = { file: `${Root}/x.mp4`, size: '33' };
  const result = normalizeExport({
    Scope,
    Root,
    Service: 'Plex',
    Items: [1, 2].map((index) => ({
      ratingKey: index,
      parentIndex: 1,
      index,
      Media: [{ Part: [shared] }],
    })),
  });
  expect(result.Files[0].Coverage).toEqual(v.Coverage);
  expect(result.Files[0].EntryIds).toEqual(['1', '2']);
  const parts = normalizeExport({
    Scope,
    Root,
    Service: 'Plex',
    Items: [
      { ratingKey: 1, Media: [{ Part: [shared, { file: `${Root}/y.mp4` }] }] },
    ],
  });
  expect(parts.Files.map((r) => r.Part)).toEqual([1, 2]);
  const item = {
    Id: 1,
    ParentIndexNumber: 1,
    IndexNumber: 1,
    IndexNumberEnd: 2,
    MediaSources: [
      { Path: `${Root}/x.mp4`, RunTimeTicks: 12340000 },
      { Path: `${Root}/y.mp4` },
    ],
  };
  const jf = normalizeExport({
    Scope,
    Root,
    Service: 'Jellyfin',
    Items: [item],
  });
  expect(jf.Files[0].DurationMs).toBe(1234);
  expect(jf.Files[1].Coverage).toEqual(v.Coverage);
  expect(() =>
    normalizeExport({
      Scope,
      Root,
      Service: 'Emby',
      Items: [{ Id: 1, Path: `${Root}Other/x.mkv` }],
    }),
  ).toThrow('outside');
});

test('server exports fingerprint user state without exposing the account or summary', () => {
  const item = {
    Id: 'm1',
    Path: '/media/Film/foo.mp4',
    Name: 'Film',
    Overview: ' A\r\nB ',
    UserData: { Played: false, UserId: 'private-account' },
  };
  const source = {
    Scope: 'Media/Film',
    Service: 'Emby',
    Root: '/media/Film',
    Items: [item],
  };
  const a = normalizeExport(source);
  item.UserData.Played = true;
  item.Overview = 'A\nB';
  const b = normalizeExport(source);
  expect(a.Files[0].SummaryHash).toBe(b.Files[0].SummaryHash);
  expect(a.Files[0].Watch).not.toBe(b.Files[0].Watch);
  expect(JSON.stringify(b)).not.toContain('private-account');
});
test('reject exports assigned to a different service in either snapshot', () => {
  const data = comparison();
  const emby = normalizeExport({
    Scope: data.Scope,
    Root: '/media',
    Service: 'Emby',
    Items: [],
  });
  data.Before = { ...data.Current, Plex: emby };
  expect(() => compare(data)).toThrow('service mismatch');
  delete data.Before;
  data.Current.Jellyfin = emby;
  expect(() => compare(data)).toThrow('service mismatch');
});

test('reject a repeated item across export pages even with different paths', () => {
  expect(() =>
    normalizeExport({
      Scope: 'Media/Show',
      Root: '/media',
      Service: 'Emby',
      Items: [
        { Id: '1', Path: '/media/a.mp4' },
        { Id: 1, Path: '/media/b.mp4' },
      ],
    }),
  ).toThrow('Repeated item');
});

test('missing baseline observations cannot certify a refresh', () => {
  const data = comparison();
  data.Current.Emby.Files[0].Title = 'Original';
  data.Before = structuredClone(data.Current);
  delete data.Current.Emby.Files[0].Title;
  expect(compare(data).Status).toBe('Incomplete');
});

test('check all legacy provider IDs in the same NFO', () =>
  temporary(async ({ share, factory }) => {
    await mkdir(join(share, 'Film'));
    await writeFile(
      join(share, 'Film', 'movie.nfo'),
      '<movie><tmdbid>1</tmdbid><tmdbid>2</tmdbid></movie>',
    );
    const a = await audit(
      { root: '//KAELTHAS/Media/Film', movie: true, checks: 'metadata' },
      factory,
    );
    expect(a.Metadata.Issues.map((r) => r.Issue)).toContain(
      'Conflicting tmdb IDs',
    );
  }));

test('reject same-size replacement after approval and unsigned legacy entries', async () =>
  temporary(async ({ root, share, factory }) => {
    const source = join(root, 'track'),
      plan = join(root, 'plan.json'),
      time = new Date('2026-01-01T00:00:00Z');
    await writeFile(source, 'old');
    await utimes(source, time, time);
    const opts = { 'plan-path': plan };
    const { result } = await planImport(
      {
        ...opts,
        source: [source],
        destination: ['//KAELTHAS/Media/book/track'],
      },
      factory,
    );
    await writeFile(source, 'new');
    await utimes(source, time, time);
    const run = await runImport(
      { ...opts, execute: true, 'confirmed-plan-sha256': result.PlanSha256 },
      factory,
    );
    expect(run.result.Status).toBe('Blocked');
    const legacy = JSON.parse(await readFile(plan, 'utf8'));
    delete legacy.Items[0].SourceSha256;
    await writeFile(plan, JSON.stringify(legacy));
    expect((await runImport(opts, factory)).result.BlockedCount).toBe(1);
    expect(await readdir(share)).toEqual([]);
  }));
test('shared durations cannot silently depend on input order', () => {
  for (const Service of ['Emby', 'Jellyfin', 'Plex'])
    for (const times of [
      [12, 32],
      [32, 12],
    ]) {
      const Items = times.map((t, i) =>
        Service === 'Plex'
          ? {
              ratingKey: i,
              Media: [{ Part: [{ file: '/work/a.mp4', duration: t * 1000 }] }],
            }
          : { Id: i, Path: '/work/a.mp4', RunTimeTicks: t * 10000000 },
      );
      expect(() =>
        normalizeExport({ Scope: 'Media/Show', Service, Root: '/work', Items }),
      ).toThrow('Conflicting durations');
    }
});
test('a disappeared locked item needs review even without Watch', () => {
  const data = comparison();
  data.Before = structuredClone(data.Current);
  data.Before.Plex.Files.push({
    Path: 'lost.mp4',
    Locked: true,
    EntryIds: ['id'],
  });
  const r = compare(data);
  expect(r.Status).toBe('Review');
  expect(r.Findings.map((x) => x.Field)).toEqual(
    expect.arrayContaining(['Locked', 'EntryIds']),
  );
});

test('game descriptors resolve only in-scope inventory labels', async () =>
  temporary(async ({ share, factory }) => {
    const dir = join(share, 'Work');
    await mkdir(dir);
    for (const [name, body] of Object.entries({
      'Disc 1.bin': '',
      'game.cue': 'FILE "Disc 1.bin" BINARY\nFILE missing.bin BINARY',
      'set.m3u':
        '#EXTM3U\n../other.cue\nhttps://example.invalid/album\ngame.cue',
      'game.gdi': '1\n1 0 4 2352 "Disc 1.bin" 0',
      'invalid.gdi': '2\n1 0 4 2352 file.bin 0',
    }))
      await writeFile(join(dir, name), body);
    const r = await collection(
      { kind: 'game', root: '//KAELTHAS/Media/Work' },
      factory,
    );
    expect(r.ReferencesChecked).toBe(6);
    expect(r.Issues.map((x) => x.Issue).sort()).toEqual([
      'External',
      'External',
      'Invalid GDI count',
      'Missing',
    ]);
  }));
test('numbered work checks separate extras, overlaps and explicit scope', async () =>
  temporary(async ({ share, factory }) => {
    const root = '//KAELTHAS/Media/Work';
    await mkdir(join(share, 'Work'));
    for (const name of [
      '第01卷.zip',
      '第01卷.cbz',
      '第02-04卷.rar',
      '第05卷 - 标题.7z',
      '第02话.cbz',
      '第03.5话.cbz',
      'Series #003.cbr',
      'Series #003A.cbr',
      '01 - Intro.mp4',
      '03 - More.flv',
      '01、02.mp4',
      'cover.jpg',
    ])
      await writeFile(join(share, 'Work', name), '');
    const r = await collection(
      { root, kind: 'volume', first: '1', last: '4' },
      factory,
    );
    expect(r.MissingCandidates).toEqual([2, 3, 4]);
    expect(r.OverlapCandidates).toEqual([1]);
    expect(r.OutOfRange).toEqual([5]);
    expect(r.Unclassified).toContain('第02-04卷.rar');
    expect(
      (
        await collection(
          { root, kind: 'lesson', first: '1', last: '3' },
          factory,
        )
      ).MissingCandidates,
    ).toEqual([2]);
    for (const [kind, number] of [
      ['issue', '3'],
      ['chapter', '2'],
    ]) {
      const audit = await collection({ root, kind }, factory);
      expect(audit.MissingCandidates).toBeNull();
      expect(Object.keys(audit.Numbers)).toEqual([number]);
      expect(audit.OverlapCandidates).toEqual([]);
    }
    await expect(
      collection({ root, kind: 'lesson', first: '1' }, factory),
    ).rejects.toThrow();
  }));

test('interrupted publication reports recovery evidence without exposing the final name', async () =>
  temporary(async ({ root, share, factory }) => {
    const source = join(root, 'source'),
      plan = join(root, 'plan.json');
    await writeFile(source, 'content');
    const { result } = await planImport(
      {
        source: [source],
        destination: ['//KAELTHAS/Media/a.mp3'],
        'plan-path': plan,
      },
      factory,
    );
    const { result: failed } = await runImport(
      {
        'plan-path': plan,
        execute: true,
        'confirmed-plan-sha256': result.PlanSha256,
      },
      factory,
      async () => {
        throw new Error('interrupted');
      },
    );
    expect(failed.Status).toBe('Failed');
    expect(failed.Recovery.Phase).toBe('Publish');
    expect(failed.Recovery.ExpectedSha256).toBe(
      result.Items[0].Item.SourceSha256,
    );
    expect(await readFile(failed.Recovery.Temporary, 'utf8')).toBe('content');
    expect(await readdir(share)).not.toContain('a.mp3');
  }));

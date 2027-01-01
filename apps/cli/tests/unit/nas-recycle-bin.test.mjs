import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inventoryRecycleBins } from '../../../../cthuagent/skills/nas-library/scripts/recycle-bin.mjs';

const book = '/volume17/01.Books/#recycle';
const options = { share: ['01.Books'] };
const dir = (name) => ({ name, type: 'FILE_TYPE_DIR', size: '4096' });
const file = (name, size) => ({ name, type: 'FILE_TYPE_FILE', size });
const auth = {
  authenticated: true,
  token_valid: true,
  server_url: 'https://nas.shadowsnexus.com:443',
};

function mockNas(
  tree = {},
  shares = ['01.Books', '00.Sports', '01.Magazines'],
) {
  const calls = [];
  const call = (args) => {
    calls.push(args);
    const [verb, command, path] = args;
    if (verb === 'auth' && command === 'status') return auth;
    if (verb === 'file' && command === 'ls-root') {
      const files = shares.map((name) => ({ name, path: `/volume17/${name}` }));
      return { data: { data: { file_list: { files, total: files.length } } } };
    }
    if (verb === 'file' && command === 'stat')
      return {
        items: [
          {
            path,
            success: true,
            data: { stat: { path, type: 'FILE_TYPE_DIR' } },
          },
        ],
      };
    if (verb === 'file' && command === 'ls') {
      const paths = args.slice(2, args.indexOf('--limit'));
      return {
        items: paths.reverse().map((p) => {
          const entries = tree[p];
          if (entries && !Array.isArray(entries))
            return { path: p, ...entries };
          if (!entries) return { path: p, success: true };
          return {
            path: p,
            success: true,
            entries: entries.map((e) => ({ path: `${p}/${e.name}`, ...e })),
          };
        }),
      };
    }
    throw Error('Unexpected command');
  };
  return { call, calls };
}

test('shared bins only, directory rollups, flat file ranking and empty listings', () => {
  const { call, calls } = mockNas({
    [book]: [file('standalone', '8'), dir('folder'), dir('empty')],
    [`${book}/folder`]: [file('a', '6'), file('zero', 0), dir('nested')],
    [`${book}/folder/nested`]: [file('b', 7)],
  });
  const r = inventoryRecycleBins({ all: true, top: 1, 'min-bytes': 8 }, call);
  expect(r.CompleteWithinDeclaredScope).toBe(true);
  expect(r.ExcludedShares).toEqual([
    { Share: '00.Sports', Reason: 'ProtectedShare' },
  ]);
  expect(r.Shares[0]).toMatchObject({
    Share: '01.Books',
    ItemCount: 3,
    FileCount: 4,
    DirectoryCount: 3,
    Bytes: 21,
    Status: 'Complete',
  });
  expect(r.Shares[1]).toMatchObject({
    Share: '01.Magazines',
    ItemCount: 0,
    FileCount: 0,
    Bytes: 0,
    Status: 'Complete',
  });
  expect(r.LargestItems).toEqual([
    {
      Path: '01.Books/#recycle/folder',
      Kind: 'Directory',
      FileCount: 3,
      Bytes: 13,
      Partial: false,
    },
  ]);
  expect(r.LargestFiles).toEqual([
    { Path: '01.Books/#recycle/standalone', Bytes: 8 },
  ]);
  expect(calls[1]).toEqual([
    'file',
    'ls-root',
    '--root',
    'shared',
    '--limit',
    '1000',
  ]);
  for (const args of calls) {
    expect(['auth status', 'file ls-root', 'file stat', 'file ls']).toContain(
      args.slice(0, 2).join(' '),
    );
    expect(args.join(' ')).not.toContain('00.Sports');
    expect(args).not.toContain('-R');
  }
});

test('untrusted names, links, duplicate entries and invalid sizes are never traversed or counted', () => {
  const { call, calls } = mockNas({
    [book]: [
      dir('../escape'),
      dir('.snapshot'),
      dir('#recycle'),
      dir('..'),
      dir('a\\b'),
      { ...dir('link'), type: 'FILE_TYPE_SYMLINK' },
      { ...dir('elsewhere'), path: '/volume17/elsewhere' },
      file('a', 5),
      file('a', 5),
      file('invalid', '-1'),
    ],
  });
  const r = inventoryRecycleBins(options, call);
  expect(r.Shares[0]).toMatchObject({
    Status: 'Partial',
    Bytes: 5,
    FileCount: 1,
    IssueCount: 9,
  });
  expect(calls.filter((a) => a[1] === 'ls')).toEqual([
    ['file', 'ls', book, '--limit', '0', '--stream-timeout', '30'],
  ]);
});

test('missing bins and unreadable or incomplete listings never look empty', () => {
  for (const failure of [
    { success: false, error: 'PermissionDenied' },
    { success: true, truncated: true },
    { success: true, path: '/other' },
  ]) {
    const { call } = mockNas({ [book]: failure });
    const r = inventoryRecycleBins(
      { share: ['01.Books', '01.books', 'Unknown'] },
      call,
    );
    expect(r.CompleteWithinDeclaredScope).toBe(false);
    expect(r.Shares).toHaveLength(2);
    for (const share of r.Shares) {
      expect(share.Status).toBe('Unavailable');
      expect(share.Bytes).toBeUndefined();
    }
  }
  const { call } = mockNas();
  const r = inventoryRecycleBins(options, (args) =>
    args[2] === book
      ? { items: [{ success: false, error: 'NotFound' }] }
      : call(args),
  );
  expect(r.Shares[0].Issues[0].Reason).toBe('NotFound');
});

test('incomplete branches retain verified siblings and flag their top-level items', () => {
  const { call } = mockNas({
    [book]: [dir('good'), dir('denied'), dir('over-budget')],
    [`${book}/good`]: [file('a', 40)],
    [`${book}/denied`]: { success: false, error: 'PermissionDenied' },
  });
  const r = inventoryRecycleBins({ ...options, 'max-dirs': 3 }, call);
  expect(r.CompleteWithinDeclaredScope).toBe(false);
  expect(r.Shares[0]).toMatchObject({
    Status: 'Partial',
    Bytes: 40,
    ScannedDirectories: 2,
    IssueCount: 2,
  });
  expect(r.Shares[0].Issues.map((i) => i.Reason)).toEqual([
    'DirectoryLimit',
    'AccessDenied',
  ]);
  expect(r.LargestItems.map((i) => i.Partial)).toEqual([false, true, true]);
});

test('reject ambiguous scope, unsafe roots, invalid bounds and unexpected NAS before listing bins', () => {
  const { call, calls } = mockNas();
  for (const args of [
    {},
    { all: true, ...options },
    { ...options, top: 0 },
    { ...options, 'max-dirs': -1 },
    ...['00.Sports', '01.Books/#recycle', '..', '#recycle', 'a\\b'].map(
      (name) => ({ share: [name] }),
    ),
  ]) {
    expect(() => inventoryRecycleBins(args, call)).toThrow();
  }
  expect(calls).toHaveLength(0);
  expect(() =>
    inventoryRecycleBins(options, () => ({
      ...auth,
      server_url: 'https://other.example',
    })),
  ).toThrow(/Unexpected NAS/);
  expect(() =>
    inventoryRecycleBins(options, () => ({ ...auth, token_valid: false })),
  ).toThrow(/authorized/);
  expect(() =>
    inventoryRecycleBins(options, (a) =>
      a[0] === 'auth'
        ? auth
        : { data: { data: { file_list: { files: [], total: 2 } } } },
    ),
  ).toThrow(/Incomplete/);
  const dup = mockNas({}, ['01.Books', '01.books']);
  expect(inventoryRecycleBins(options, dup.call).Shares[0].Status).toBe(
    'Unavailable',
  );
  expect(dup.calls).toHaveLength(2);
});

test('retry only rate-limited directories and count successful siblings once', () => {
  const slow = `${book}/slow`;
  const tree = {
    [book]: [dir('fast'), dir('slow')],
    [`${book}/fast`]: [file('a', 6)],
    [slow]: { success: false, error: 'ResourceExhausted (HTTP 429)' },
  };
  const { call, calls } = mockNas(tree);
  const waits = [];
  const result = inventoryRecycleBins(options, call, (ms) => {
    waits.push(ms);
    tree[slow] = [file('b', 2)];
  });
  expect(waits).toEqual([5000]);
  expect(calls.at(-1)).toEqual([
    'file',
    'ls',
    slow,
    '--limit',
    '0',
    '--stream-timeout',
    '30',
  ]);
  expect(result.CompleteWithinDeclaredScope).toBe(true);
  expect(result.Bytes).toBe(8);
  expect(result.FileCount).toBe(2);
});

test('persistent throttling stops further requests and preserves measured files', () => {
  const { call } = mockNas({ [book]: [file('a', 13), dir('nested')] });
  let requests = 0;
  const waits = [];
  const result = inventoryRecycleBins(
    { share: ['01.Books', '01.Magazines'] },
    (args) => {
      if (args[2] === `${book}/nested`) {
        requests++;
        throw new Error('HTTP 429');
      }
      return call(args);
    },
    (ms) => waits.push(ms),
  );
  expect(requests).toBe(4);
  expect(waits).toEqual([5000, 15000, 40000]);
  expect(result.Shares.map((s) => s.Status)).toEqual([
    'Partial',
    'Unavailable',
  ]);
  expect(result.Shares.map((s) => s.Issues[0].Reason)).toEqual([
    'RateLimited',
    'RateLimited',
  ]);
  expect(result.Bytes).toBe(13);
});

test('the default directory budget covers large magazine bins in bounded batches', () => {
  const { call, calls } = mockNas({
    [book]: Array.from({ length: 1300 }, (_, i) => dir(`issue-${i}`)),
  });
  const r = inventoryRecycleBins(options, call);
  expect(r.CompleteWithinDeclaredScope).toBe(true);
  expect(r.Shares[0].ScannedDirectories).toBe(1301);
  expect(
    calls
      .filter((a) => a[1] === 'ls')
      .every((a) => a.indexOf('--limit') - 2 <= 24),
  ).toBe(true);
});

test('no execution or removal options are accepted', () => {
  const script = fileURLToPath(
    new URL(
      '../../../../cthuagent/skills/nas-library/scripts/recycle-bin.mjs',
      import.meta.url,
    ),
  );
  for (const flag of ['--delete', '--execute', '--empty', '--restore']) {
    const result = spawnSync('node', [script, flag], { encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Unknown option');
  }
});

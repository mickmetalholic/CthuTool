import { expect, test } from 'bun:test';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const cli = resolve(import.meta.dir, '../../bin/chc.mjs');
test.skipIf(!Bun.which('ffmpeg'))(
  'CLI extracts audio and resumes tus without duplicating a project or leaking auth',
  async () => {
    const home = await mkdtemp(join(tmpdir(), 'chc-sub-test-'));
    const secret = 'fixture-token';
    let length = 0,
      patches = 0,
      uploads = 0,
      runs = 0,
      badAuth = false;
    const cues = Array.from({ length: 21 }, (_, index) => ({
      startUs: index * 40000,
      endUs: (index + 1) * 40000,
      text: index === 0 ? 'Shot.' : `Shot ${index}.`,
    }));
    // A two-cue loop with a zero-length cue should be cleaned before
    // translation and shouldn't reappear when resuming from a checkpoint.
    for (let i = 0; i < 3; i++) {
      cues.push(
        {
          startUs: 840000 + i * 50000,
          endUs: 840000 + i * 50000,
          text: 'Starting lineup.',
        },
        {
          startUs: 860000 + i * 50000,
          endUs: 880000 + i * 50000,
          text: 'Chicago Bulls.',
        },
      );
    }
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const auth = req.headers.get('authorization');
        if (auth !== `Bearer ${secret}`) badAuth = true;
        const respond = Response.json;
        if (path === '/api/v1/me')
          return respond({ workspaces: [{ id: 'test' }] });
        if (path === '/api/v1/models')
          return respond({
            models: [
              {
                id: 'remote:1',
                name: 'whisper-large-turbo',
                provider: 'NZOTH Whisper',
              },
            ],
          });
        if (path === '/api/uploads' && req.method === 'POST') {
          const metadata = req.headers.get('Upload-Metadata');
          if (
            !metadata?.includes(
              `projectName ${Buffer.from('game audio.clip-1-1').toString('base64')}`,
            )
          )
            return new Response(null, { status: 400 });
          uploads++;
          length = Number(req.headers.get('Upload-Length'));
          return new Response(null, {
            status: 201,
            headers: { location: '/api/uploads/part1' },
          });
        }
        if (path === '/api/uploads/part1') {
          if (req.method === 'HEAD')
            return new Response(null, {
              headers: {
                'Upload-Length': String(length),
                'Upload-Offset': '0',
              },
            });
          if (
            req.method === 'PATCH' &&
            (await req.arrayBuffer()).byteLength === length &&
            length > 512
          ) {
            if (++patches === 1) return new Response('failed', { status: 503 });
            return new Response(null, {
              status: 204,
              headers: {
                'Upload-Offset': String(length),
                'Upload-Project': 'p',
              },
            });
          }
        }
        if (path === '/api/v1/projects/p')
          return respond({ media: { preparation: 'completed' } });
        if (path.endsWith('/transcriptions') && req.method === 'POST') {
          const body = (await req.json()) as {
            model: string;
            language: string;
          };
          if (body.model === 'remote:1' && body.language === 'en') {
            runs++;
            return respond({ id: 'r' });
          }
        }
        if (path.endsWith('/transcriptions/r'))
          return respond({ status: 'completed', trackId: 't' });
        if (path.endsWith('/tracks/t'))
          return respond({ cues, cueCount: cues.length });
        return new Response(null, { status: 404 });
      },
    });
    try {
      const input = join(home, 'game audio.wav');
      const dir = join(home, '.cthutool');
      const url = server.url.origin;
      await mkdir(dir);
      await writeFile(
        join(dir, 'config.json'),
        JSON.stringify({ anysub: { url } }),
      );
      expect(
        Bun.spawnSync([
          'ffmpeg',
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'anullsrc',
          '-t',
          '3',
          input,
        ]).exitCode,
      ).toBe(0);
      async function run(...extra: string[]) {
        const child = Bun.spawn(
          [
            'node',
            cli,
            'scripts',
            'run',
            'generate-subtitles',
            '--input',
            input,
            '--start',
            '1',
            '--duration',
            '1',
            '--nba',
            '--json',
            '--no-interactive',
            ...extra,
          ],
          {
            env: {
              ...process.env,
              HOME: home,
              USERPROFILE: home,
              ANYSUB_TOKEN: secret,
            },
            stdout: 'pipe',
            stderr: 'pipe',
          },
        );
        const [code, out, err] = await Promise.all([
          child.exited,
          new Response(child.stdout).text(),
          new Response(child.stderr).text(),
        ]);
        expect(out + err).not.toContain(secret);
        const result = JSON.parse(out);
        expect(code).toBe(result.ok ? 0 : 1);
        return result;
      }
      const preview = (await run('--preview')).summary;
      expect(preview.status).toBe('preview');
      expect(preview.mode).toBe('source');
      expect(uploads).toBe(0);
      expect((await run()).error.message).toContain('Anysub returned HTTP 503');
      const checkpoints = await readdir(join(dir, 'subtitles'));
      expect(checkpoints).toHaveLength(1);
      expect(
        await readFile(join(dir, 'subtitles', checkpoints[0]), 'utf8'),
      ).not.toContain(secret);
      const done = await run();
      expect(done.summary).toMatchObject({
        status: 'completed',
        cueCount: 23,
        nba: true,
        quality: {
          input: 27,
          nonPositive: 3,
          repaired: 1,
          repeats: [
            { startMs: 1840, endMs: 1980, period: 2, cycles: 3, removed: 4 },
          ],
        },
        skipped: [],
        written: [preview.files[0]],
      });
      expect(await readFile(preview.files[0], 'utf8')).toContain('Shot');
      expect((await run()).summary.status).toBe('skipped');
      expect({ badAuth, uploads, runs, patches }).toEqual({
        badAuth: false,
        uploads: 1,
        runs: 1,
        patches: 2,
      });
      expect(await readdir(join(dir, 'subtitles'))).toEqual([]);
    } finally {
      server.stop(true);
      await rm(home, { recursive: true, force: true });
    }
  },
);

test('SRT imports validate locally and never upload or translate text', async () => {
  const home = await mkdtemp(join(tmpdir(), 'chc-srt-import-'));
  const src = join(home, 'sample.clip-10-20.en.srt');
  const json = join(home, 'translated.json');
  const target = join(home, 'sample.clip-10-20.zh-CN.srt');
  const bilingual = join(home, 'sample.clip-10-20.zh-CN-en.srt');
  const body =
    '1\n00:00:10,120 --> 00:00:11,004\nFirst.\n\n2\n00:00:12,000 --> 00:00:13,500\nSecond.\n';
  const calls: string[] = [];
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(req) {
      calls.push(new URL(req.url).pathname);
      return new Response(null, { status: 403 });
    },
  });
  try {
    await mkdir(join(home, '.cthutool'));
    const url = server.url.origin;
    await writeFile(
      join(home, '.cthutool', 'config.json'),
      JSON.stringify({ anysub: { url }, ollama: { url } }),
    );
    await writeFile(src, body);
    async function run(...args: string[]) {
      const child = Bun.spawn(
        [
          'node',
          cli,
          'scripts',
          'run',
          'generate-subtitles',
          '--input',
          src,
          ...(args.includes('--translations') ? ['--bilingual'] : []),
          '--json',
          '--no-interactive',
          ...args,
        ],
        {
          env: {
            ...process.env,
            USERPROFILE: home,
            HOME: home,
            ANYSUB_TOKEN: '',
          },
          stdout: 'pipe',
          stderr: 'pipe',
        },
      );
      const out = JSON.parse(await new Response(child.stdout).text());
      expect(await child.exited).toBe(out.ok ? 0 : 1);
      return out;
    }
    const local = ['--translations', json];
    await writeFile(json, '{"1":"一"}');
    expect((await run(...local)).ok).toBe(false);
    expect(await Bun.file(target).exists()).toBe(false);
    await writeFile(json, '\uFEFF{"2":"第二条","1":"第一条"}');
    const preview = await run(...local, '--preview');
    expect(preview.summary).toMatchObject({
      status: 'preview',
      mode: 'import',
      cueCount: 2,
      files: [target, bilingual],
    });
    expect(await Bun.file(target).exists()).toBe(false);
    const done = await run(...local);
    expect(done.summary.written).toEqual([target, bilingual]);
    expect(done.summary.anysub).toBeUndefined();
    expect(done.summary.ollama).toBeUndefined();
    expect(await readFile(bilingual, 'utf8')).toContain(
      '00:00:10,120 --> 00:00:11,004\n第一条\nFirst.',
    );
    await writeFile(target, 'custom');
    expect((await run(...local)).summary.status).toBe('skipped');
    expect(await readFile(target, 'utf8')).toBe('custom');
    expect(calls).toEqual([]);
    const context = join(home, 'context.json');
    const work = join(home, 'work');
    const dynamic = ['--context', context, '--output', work];
    await writeFile(context, '{"style":42}');
    expect((await run(...local, ...dynamic)).ok).toBe(false);
    await writeFile(
      context,
      JSON.stringify({
        domain: 'lesson',
        style: 'Concise',
        corrections: { First: 'Event loop' },
        glossary: { 'Event loop': '事件循环', unused: 'unused' },
      }),
    );
    const before = await run(...local, ...dynamic, '--preview');
    expect(before.summary.correctedCueIds).toEqual([1]);
    expect(before.summary.review.terminology).toEqual([1]);
    expect(await Bun.file(before.summary.files[1]).exists()).toBe(false);
    const corrected = await run(...dynamic);
    expect(corrected.summary.mode).toBe('prepare');
    expect(await readFile(corrected.summary.files[0], 'utf8')).toContain(
      '00:00:10,120 --> 00:00:11,004\nEvent loop.',
    );
    await writeFile(json, '{"1":"事件循环","2":"第二条"}');
    const final = await run(...local, ...dynamic);
    expect(final.summary.review.terminology).toEqual([]);
    expect(await readFile(final.summary.files[1], 'utf8')).toContain(
      '事件循环\nEvent loop.',
    );
    expect(calls).toEqual([]);
    expect((await run('--ollama', 'retired')).ok).toBe(false);
    expect(calls).toEqual([]);
    expect(await readFile(src, 'utf8')).toBe(body);
  } finally {
    server.stop(true);
    await rm(home, { recursive: true, force: true });
  }
});

test('offline SRT conversion, translation and both formats protect existing files and honor styles', async () => {
  const home = await mkdtemp(join(tmpdir(), 'chc-style-'));
  const source = join(home, 'lecture.ja.srt');
  const bilingual = join(home, 'lecture.zh-CN-ja.srt');
  const ass = join(home, 'lecture.zh-CN-ja.ass');
  const json = join(home, 'zh.json');
  const style = join(home, 'style.json');
  const original = '1\r\n00:03:01,123 --> 00:03:03,750\r\nこんにちは。\r\n';
  const run = async (input: string, ...args: string[]) => {
    const result = Bun.spawnSync(
      [
        'node',
        cli,
        'scripts',
        'run',
        'generate-subtitles',
        '--input',
        input,
        '--source',
        'ja',
        '--json',
        '--no-interactive',
        ...args,
      ],
      {
        env: {
          ...process.env,
          HOME: home,
          USERPROFILE: home,
          ANYSUB_TOKEN: '',
        },
      },
    );
    const data = JSON.parse(result.stdout.toString());
    expect(result.exitCode).toBe(data.ok ? 0 : 1);
    return data;
  };
  try {
    await writeFile(source, original);
    await writeFile(json, '{"1":"你好！"}');
    await writeFile(style, '{"position":"top","size":60,"font":"Custom Face"}');
    const args = [
      '--format',
      'both',
      '--translations',
      json,
      '--bilingual',
      '--resolution',
      '640x480',
      '--style',
      style,
    ];
    const preview = await run(source, ...args, '--preview');
    expect(preview.summary.layout.width).toBe(1440);
    expect(preview.summary.layoutReview.bilingual.fast).toEqual([]);
    expect(await Bun.file(ass).exists()).toBe(false);
    const done = await run(source, ...args);
    expect(done.summary.written).toHaveLength(4);
    expect(done.summary.anysub).toBeUndefined();
    expect(done.summary.ollama).toBeUndefined();
    const body = await readFile(ass, 'utf8');
    expect(body).toContain('Style: Primary,Custom Face,60');
    expect(body).toContain('0:03:01.12,0:03:03.75');
    expect(body).toContain('{\\rSecondary}こんにちは。');
    expect(await readFile(bilingual, 'utf8')).toContain(
      '00:03:01,123 --> 00:03:03,750\n你好！\nこんにちは。',
    );
    await writeFile(ass, 'user edits');
    expect((await run(source, ...args)).summary.status).toBe('skipped');
    expect(await readFile(ass, 'utf8')).toBe('user edits');
    const local = await run(source, '--format', 'both');
    expect(local.summary.skipped).toEqual([source]);
    expect(local.summary.written).toEqual([join(home, 'lecture.ja.ass')]);
    expect(await readFile(source, 'utf8')).toBe(original);
    const converted = await run(
      bilingual,
      '--bilingual',
      '--format',
      'ass',
      '--output',
      join(home, 'new'),
    );
    expect(converted.summary.mode).toBe('convert');
    expect(await readFile(converted.summary.written[0], 'utf8')).toContain(
      '{\\rSecondary}こんにちは。',
    );
    expect((await run(source, '--bilingual', '--format', 'ass')).ok).toBe(
      false,
    );
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import {
  readSubtitleUrl,
  subtitleDefaults,
} from '../../domain/chc-config-store';
import type { BundledScriptContext } from '../../flow/run-bundled-script';
import {
  processOutput,
  writeHumanStatus,
  writeJsonValue,
} from '../../runtime/output';
import {
  canvas,
  type LayoutReview,
  parseStyle,
  renderAss,
  videoAspect,
} from './ass';
import { cleanTrack, recheckLoops } from './cleanup';
import { correctSource, parseContext, reviewTranslation } from './context';
import { nbaLines } from './nba';
import { Anysub, type Progress } from './services';
import {
  type Options,
  parseOptions,
  parseSrt,
  renderSrt,
  translatedLines,
  validateCues,
} from './subtitles';

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function exists(path: string) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}
async function displayCanvas(opt: Options) {
  if (opt.resolution) {
    const [w, h] = opt.resolution.split('x').map(Number);
    return canvas(w / h, 'override');
  }
  if (!opt.srt) {
    try {
      const env = { ...process.env };
      delete env.ANYSUB_TOKEN;
      delete env.NOTION_TOKEN;
      const { stdout } = await promisify(execFile)(
        'ffprobe',
        [
          '-v',
          'error',
          '-protocol_whitelist',
          'file',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=width,height,display_aspect_ratio:stream_side_data=rotation',
          '-of',
          'json',
          opt.input,
        ],
        { env, windowsHide: true, timeout: 15000 },
      );
      const ratio = videoAspect(JSON.parse(stdout).streams?.[0]);
      if (ratio) return canvas(ratio, 'video');
    } catch {
      // Audio, unavailable metadata and missing ffprobe use the same fallback as SRT.
    }
  }
  return canvas(16 / 9, 'default');
}
async function extract(opt: Options, path: string) {
  const env = { ...process.env };
  delete env.ANYSUB_TOKEN;
  delete env.NOTION_TOKEN;
  const args = [
    '-nostdin',
    '-v',
    'error',
    '-protocol_whitelist',
    'file',
    '-ss',
    String(opt.start),
    '-i',
    opt.input,
  ];
  if (opt.duration) args.push('-t', String(opt.duration));
  args.push(
    '-map',
    '0:a:0',
    '-vn',
    '-map_metadata',
    '-1',
    '-ac',
    '1',
    '-ar',
    '16000',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '64k',
    path,
  );
  try {
    await promisify(execFile)('ffmpeg', args, {
      env,
      windowsHide: true,
      timeout: 3600000,
    });
  } catch {
    throw new Error(
      'Audio extraction failed. Check FFmpeg with libmp3lame, the first audio track and clip times.',
    );
  }
  if ((await stat(path)).size < 512)
    throw new Error('No audio in the requested range.');
}
async function saveNew(path: string, body: string) {
  try {
    await writeFile(path, body, { flag: 'wx' });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
}

async function openCheckpoint(home: string, key: string) {
  const directory = join(home, '.cthutool', 'subtitles');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const checkpoint = join(directory, `${key}.json`);
  const state: Progress = (await exists(checkpoint))
    ? JSON.parse(await readFile(checkpoint, 'utf8'))
    : {};
  const save = async () => {
    const temp = `${checkpoint}.${randomUUID()}`;
    try {
      await writeFile(temp, JSON.stringify(state), { flag: 'wx', mode: 0o600 });
      await rename(temp, checkpoint);
    } finally {
      await rm(temp, { force: true });
    }
  };
  return {
    state,
    save,
    finish: async () => {
      if (await exists(checkpoint)) await unlink(checkpoint);
    },
  };
}

async function mediaTrack(
  opt: Options,
  client: Anysub,
  workspace: string,
  model: string,
  state: Progress,
  save: () => Promise<void>,
  log: (message: string) => void,
) {
  const transcribe = async (
    range: Options,
    progress: Progress,
    name: string,
  ) => {
    if (!progress.project) {
      log('Extracting the first audio track with FFmpeg…');
      const temp = await mkdtemp(join(tmpdir(), 'chc-subtitles-'));
      try {
        const audio = join(temp, 'audio.mp3');
        await extract(range, audio);
        log('Uploading audio to Anysub…');
        await client.upload(
          audio,
          workspace,
          Array.from(name).slice(-90).join(''),
          progress,
          save,
        );
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    }
    log(`Waiting for Anysub project ${progress.project}…`);
    return client.transcribe(model, opt.source, progress, save);
  };
  const name = basename(opt.base);
  const cleaned = cleanTrack(
    await transcribe(opt, state, name),
    opt.duration,
    opt.start,
  );
  if (opt.recheck) {
    await recheckLoops(cleaned, opt.start, async (start, duration) => {
      state.retries ??= {};
      const id = `${start}-${duration}`;
      state.retries[id] ??= {};
      const progress = state.retries[id];
      const raw = await transcribe(
        { ...opt, start, duration },
        progress,
        `${name}.recheck-${start}-${duration}`,
      );
      if (!progress.project) throw new Error('Missing Anysub recheck project.');
      return { raw, projectId: progress.project };
    });
  }
  const prepared = opt.nba
    ? nbaLines(
        cleaned.cues,
        new Set(
          cleaned.quality.repeats
            .filter((r) => r.period === 1)
            .map((r) => r.startMs - opt.start * 1000),
        ),
        !opt.context,
      )
    : {
        cues: cleaned.cues,
        corrections: {},
        units: cleaned.cues.map((c) => c.text),
      };
  // The final SRT must still satisfy the original strict timing invariant
  // after optional replacements and fragment joins.
  const cues = validateCues(
    prepared.cues.map(({ start, end, text }) => ({
      startUs: start * 1000,
      endUs: end * 1000,
      text,
    })),
    opt.duration,
  );
  const { corrections } = prepared;
  const quality = {
    ...cleaned.quality,
    corrections,
    sentenceCount: prepared.units.length,
  };
  for (const repeat of quality.repeats)
    log(
      `Review ${repeat.startMs / 1000}–${repeat.endMs / 1000}s: removed ${repeat.removed} repeated cues. ${repeat.retry?.accepted ? 'Replaced with a new transcription.' : 'Check for missing speech.'}`,
    );
  if (quality.repaired || quality.dropped || quality.clipped)
    log(
      `Timing: ${quality.repaired} repaired, ${quality.clipped} clipped, ${quality.dropped} dropped.`,
    );
  return { cues, units: prepared.units, quality };
}

export async function generate(opt: Options, log: (message: string) => void) {
  const info = await stat(opt.input);
  if (!info.isFile())
    throw new Error('--input must be a single media or SRT file.');
  const home = homedir();
  const anysub = opt.srt
    ? undefined
    : ((await readSubtitleUrl(home, 'anysub.url')) ??
      subtitleDefaults['anysub.url']);
  const context = opt.context
    ? parseContext(await readFile(opt.context, 'utf8'))
    : undefined;
  const skipped: string[] = [];
  for (const file of opt.files) if (await exists(file)) skipped.push(file);
  const token = opt.srt ? undefined : process.env.ANYSUB_TOKEN?.trim();
  const raw = opt.srt ? await readFile(opt.input, 'utf8') : undefined;
  const source =
    raw !== undefined ? parseSrt(raw, opt.mode === 'convert') : undefined;
  const style =
    opt.format === 'srt'
      ? undefined
      : parseStyle(opt.style ? await readFile(opt.style, 'utf8') : '{}');
  const layout = style ? await displayCanvas(opt) : undefined;
  const layoutReview: Record<string, LayoutReview> = {};
  const imported =
    source && opt.translations
      ? translatedLines(
          (await readFile(opt.translations, 'utf8')).trim(),
          source.length,
        )
      : undefined;
  const prepared =
    context && source ? correctSource(source, context) : undefined;
  type TrackKind = Options['outputs'][number]['kind'];
  function styled(
    kind: TrackKind,
    trackCues: ReturnType<typeof validateCues>,
    lines?: string[],
  ) {
    if (!style || !layout) throw new Error('Missing ASS layout.');
    const bilingual =
      kind === 'bilingual' || (kind === 'convert' && opt.bilingual);
    const rendered = renderAss(
      trackCues,
      opt.start,
      layout,
      style,
      (lines || bilingual) && opt.target ? opt.target : opt.source,
      bilingual ? opt.source : undefined,
      lines,
    );
    layoutReview[kind] = rendered.review;
    return rendered.body;
  }
  const converted =
    opt.mode === 'convert' && source ? styled('convert', source) : undefined;
  if (opt.preview && source && style && !converted) {
    for (const output of opt.outputs) {
      if (output.format === 'ass')
        styled(output.kind, prepared?.cues ?? source, imported);
    }
  }
  const plan = {
    format: opt.format,
    layout,
    layoutReview: layout ? layoutReview : undefined,
    context: opt.context,
    correctedCueIds: prepared?.changed,
    review:
      prepared && imported && context
        ? reviewTranslation(prepared.cues, imported, context)
        : undefined,
    files: opt.files,
    skipped,
    anysub,
    mode: opt.mode,
    source: opt.source,
    target: opt.target,
    nba: opt.nba,
    recheck: opt.recheck,
    tokenConfigured: opt.srt ? undefined : Boolean(token),
    start: opt.start,
    duration: opt.duration,
    cueCount: source?.length,
  };
  if (opt.preview) return { ...plan, status: 'preview' };
  if (skipped.length === opt.files.length)
    return { ...plan, status: 'skipped' };
  let checkpoint: Awaited<ReturnType<typeof openCheckpoint>> | undefined;
  let track: {
    cues: ReturnType<typeof validateCues>;
    units: string[];
    quality?: ReturnType<typeof cleanTrack>['quality'] & {
      sentenceCount: number;
    };
  };
  if (source) {
    track = { cues: source, units: [] };
  } else {
    if (!token || !anysub)
      throw new Error(
        'Set ANYSUB_TOKEN with read/write access. Check chc config get anysub.token.',
      );
    const client = new Anysub(anysub, token);
    const { workspace, model } = await client.select(opt);
    const key = digest([
      anysub,
      workspace,
      model,
      opt.input,
      info.size,
      info.mtimeMs,
      opt.start,
      opt.duration,
      opt.source,
    ]);
    checkpoint = await openCheckpoint(home, key);
    track = await mediaTrack(
      opt,
      client,
      workspace,
      model,
      checkpoint.state,
      checkpoint.save,
      log,
    );
  }
  const { quality } = track;
  const corrected =
    prepared ?? (context ? correctSource(track.cues, context) : undefined);
  const cues = corrected?.cues ?? track.cues;
  const written: string[] = [];
  await mkdir(opt.output, { recursive: true });
  const publish = async (kind: TrackKind, lines?: string[]) => {
    for (const output of opt.outputs) {
      if (output.kind !== kind || skipped.includes(output.path)) continue;
      const trackCues = kind === 'source' ? track.cues : cues;
      const bilingual = kind === 'bilingual';
      const body =
        output.format === 'ass'
          ? (converted ?? styled(kind, trackCues, lines))
          : kind === 'convert' && raw !== undefined
            ? raw
            : renderSrt(trackCues, opt.start, lines, bilingual);
      if (await saveNew(output.path, body)) written.push(output.path);
      else skipped.push(output.path);
    }
  };
  if (!source) await publish('source');
  if (opt.mode === 'prepare') await publish('corrected');
  if (opt.mode === 'convert') await publish('convert');
  const translated = imported;
  if (translated) {
    await publish('target', translated);
    if (opt.bilingual) await publish('bilingual', translated);
  }
  await checkpoint?.finish();
  return {
    ...plan,
    status: 'completed',
    correctedCueIds: corrected?.changed,
    review:
      plan.review ??
      (context && translated
        ? reviewTranslation(cues, translated, context)
        : undefined),
    written,
    projectId: checkpoint?.state.project,
    cueCount: cues.length,
    quality,
  };
}

export default async function run(
  args: Record<string, unknown>,
  { cli }: BundledScriptContext,
) {
  const log = (text: string) => writeHumanStatus(cli, processOutput, text);
  const summary = await generate(parseOptions(args), log);
  if (cli.json)
    writeJsonValue(processOutput, {
      ok: true,
      command: 'scripts run',
      script: 'generate-subtitles',
      summary,
    });
  else {
    log(
      `${summary.status} · ${summary.mode}${summary.anysub ? ` · Anysub ${summary.anysub}` : ''}`,
    );
    if (summary.correctedCueIds?.length)
      log(`Context corrections in cues ${summary.correctedCueIds.join(', ')}`);
    for (const [reason, ids] of Object.entries(summary.review ?? {}))
      if (ids.length) log(`Review ${reason} in cues ${ids.join(', ')}`);
    if (summary.layout?.origin === 'default')
      log('ASS layout uses 16:9. Set --resolution for other display ratios.');
    for (const [kind, checks] of Object.entries(summary.layoutReview ?? {}))
      for (const [reason, ids] of Object.entries(checks))
        if (ids.length)
          log(`Review ${kind} ${reason} in cues ${ids.join(', ')}`);
    for (const file of summary.files)
      log(`${summary.skipped.includes(file) ? 'Existing · ' : ''}${file}`);
  }
}

import { spawnSync } from 'node:child_process';
import { unchanged } from './media-io.mjs';

// Allow local media containers only. Do not hand playlists or nested URLs to a demuxer.
const input = [
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'matroska,webm,mov,mp4,m4a,3gp,3g2,mj2,rm,flv,avi,mpegts,mpeg,asf',
];
function run(tool, args, seconds) {
  const r = spawnSync(tool, args, {
    timeout: seconds * 1000,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.error)
    throw new Error(tool + ' unavailable or incomplete: ' + r.error.code);
  if (r.status !== 0)
    throw new Error(tool + ' failed: ' + r.stderr.slice(-350));
  return { output: r.stdout, warning: r.stderr.slice(0, 350) };
}

export function gaps(output) {
  const times = output
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const found = [];
  for (let i = 1; i < times.length; i++)
    if (times[i] - times[i - 1] >= 2) found.push([times[i - 1], times[i]]);
  return {
    Samples: times.length,
    GapCount: found.length,
    FirstGaps: found.slice(0, 20),
  };
}

export async function healthAudit(videos, level, invoke = run) {
  const results = [];
  for (const file of videos) {
    const row = {
      Path: file.canonical,
      Level: level,
      Issues: [],
      Complete: false,
    };
    results.push(row);
    try {
      await unchanged(file);
      const probe = invoke(
        'ffprobe',
        [
          '-v',
          'error',
          ...input,
          '-show_entries',
          'format=duration:stream=index,codec_type,codec_name,width,height,channels,duration,start_time:stream_tags=language,title:stream_disposition=attached_pic',
          '-of',
          'json',
          '-i',
          file.native,
        ],
        45,
      );
      if (probe.warning) row.Issues.push(probe.warning);
      const { streams = [], format = {} } = JSON.parse(probe.output);
      row.Streams = streams;
      const video = streams.find(
          (t) => t.codec_type === 'video' && !t.disposition?.attached_pic,
        ),
        audio = streams.find((t) => t.codec_type === 'audio');
      row.DurationSeconds =
        Number(format.duration) || Number(video?.duration) || null;
      if (!row.DurationSeconds) row.Issues.push('Duration unavailable');
      if (!video) row.Issues.push('Video stream unavailable');
      if (!audio) row.Issues.push('Audio stream unavailable');
      if (Math.abs(Number(video?.start_time) - Number(audio?.start_time)) > 1)
        row.Issues.push('Review audio/video start offset');
      if (Math.abs(Number(video?.duration) - Number(audio?.duration)) > 2)
        row.Issues.push('Review audio/video duration difference');
      for (const t of streams) {
        if (
          ['audio', 'subtitle'].includes(t.codec_type) &&
          /^(und|unknown|)$/i.test(t.tags?.language ?? '')
        )
          row.Issues.push('Review language of stream ' + t.index);
      }
      if (level !== 'probe') {
        for (const stream of ['v:0', 'a:0']) {
          if (stream === 'a:0' ? !audio : !video) continue;
          const r = invoke(
            'ffprobe',
            [
              '-v',
              'error',
              ...input,
              '-select_streams',
              stream === 'v:0' ? 'V:0' : stream,
              '-show_entries',
              'packet=pts_time',
              '-of',
              'default=nw=1:nk=1',
              '-i',
              file.native,
            ],
            600,
          );
          row[stream] = gaps(r.output);
          if (r.warning) row.Issues.push(r.warning);
          if (!row[stream].Samples || row[stream].GapCount)
            row.Issues.push('Review timestamps ' + stream);
        }
      }
      if (level === 'decode') {
        const decode = invoke(
          'ffmpeg',
          [
            '-nostdin',
            '-v',
            'error',
            '-xerror',
            ...input,
            '-i',
            file.native,
            '-map',
            '0:V?',
            '-map',
            '0:a?',
            '-f',
            'null',
            '-',
          ],
          3600,
        );
        if (decode.warning) row.Issues.push(decode.warning);
      }
      await unchanged(file);
      row.Complete = true;
    } catch (e) {
      row.Issues.push(e.message);
    }
  }
  return results;
}

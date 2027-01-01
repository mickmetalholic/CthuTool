import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import type { Cue, Options } from './subtitles';

type Model = { id: string; name: string; provider: string | null };
type Workspace = { id: string };
export type Progress = {
  upload?: string;
  audioHash?: string;
  project?: string;
  run?: string;
  retries?: Record<string, Progress>;
};
type Save = () => Promise<void>;

async function request(service: string, url: string, init: RequestInit) {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(300000),
    });
  } catch {
    throw new Error(
      `${service} request failed. Check the connection, TLS and timeout.`,
    );
  }
  if (!response.ok) {
    const hint =
      service === 'Anysub' && [401, 403].includes(response.status)
        ? ' Check ANYSUB_TOKEN and its read/write scope.'
        : '';
    throw new Error(`${service} returned HTTP ${response.status}.${hint}`);
  }
  return response;
}
async function json<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error('Invalid JSON response from subtitle service.');
  }
}
function safeId(id: string) {
  if (typeof id !== 'string' || !/^[a-z0-9_-]+$/i.test(id))
    throw new Error('Invalid Anysub resource ID.');
  return id;
}

export class Anysub {
  constructor(
    private origin: string,
    private token: string,
  ) {}
  private call(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.token}`);
    return request('Anysub', this.origin + path, { ...init, headers });
  }
  async select(opt: Options) {
    const { workspaces } = await json<{ workspaces: Workspace[] }>(
      await this.call('/api/v1/me'),
    );
    const workspace = opt.workspace
      ? workspaces.find((w) => w.id === opt.workspace)
      : workspaces.length === 1
        ? workspaces[0]
        : undefined;
    if (!workspace)
      throw new Error(
        'Specify one accessible --workspace ID from Anysub /api/v1/me.',
      );
    const { models } = await json<{ models: Model[] }>(
      await this.call('/api/v1/models'),
    );
    const matches = models.filter((m) =>
      opt.model
        ? m.id === opt.model
        : m.name === 'whisper-large-turbo' && m.provider === 'NZOTH Whisper',
    );
    if (matches.length !== 1)
      throw new Error(
        'Select a unique Anysub --model ID from /api/v1/models. Expected NZOTH Whisper / whisper-large-turbo.',
      );
    return { workspace: safeId(workspace.id), model: matches[0].id };
  }

  async upload(
    file: string,
    workspace: string,
    projectName: string,
    state: Progress,
    save: Save,
  ) {
    // A retry re-encodes the source. Never append different bytes to an existing upload.
    const hash = createHash('sha256');
    for await (const data of createReadStream(file)) hash.update(data);
    const audioHash = hash.digest('hex');
    if (state.upload && state.audioHash !== audioHash)
      throw new Error(
        'The extracted audio changed. Check the incomplete Anysub upload before proceeding.',
      );
    const audio = await open(file, 'r');
    try {
      const { size } = await audio.stat();
      const tus = { 'Tus-Resumable': '1.0.0' };
      let offset = 0;
      if (!state.upload) {
        const metadata = {
          workspaceId: workspace,
          projectName,
          filename: 'audio.mp3',
          filetype: 'audio/mpeg',
        };
        const res = await this.call('/api/uploads', {
          method: 'POST',
          headers: {
            ...tus,
            'Upload-Length': String(size),
            'Upload-Metadata': Object.entries(metadata)
              .map(([k, v]) => `${k} ${Buffer.from(v).toString('base64')}`)
              .join(','),
          },
        });
        const location = new URL(
          res.headers.get('location') ?? '',
          this.origin,
        );
        if (
          location.origin !== this.origin ||
          !/^\/api\/uploads\/[\w-]+$/.test(location.pathname)
        )
          throw new Error('Invalid Anysub upload location.');
        state.upload = location.pathname;
        state.audioHash = audioHash;
        await save();
      } else {
        if (!/^\/api\/uploads\/[\w-]+$/.test(state.upload))
          throw new Error('Invalid saved upload path.');
        const info = await this.call(state.upload, {
          method: 'HEAD',
          headers: tus,
        });
        offset = Number(info.headers.get('Upload-Offset') ?? 'invalid');
        if (
          !Number.isSafeInteger(offset) ||
          offset < 0 ||
          offset >= size ||
          Number(info.headers.get('Upload-Length')) !== size
        )
          throw new Error(
            'Invalid upload checkpoint. Inspect the Anysub project before retrying.',
          );
      }
      const uploadPath = state.upload;
      while (offset < size) {
        const chunk = Buffer.alloc(Math.min(16 * 1024 * 1024, size - offset));
        const { bytesRead } = await audio.read(chunk, 0, chunk.length, offset);
        if (!bytesRead) throw new Error('Unexpected end of audio.');
        const res = await this.call(uploadPath, {
          method: 'PATCH',
          headers: {
            ...tus,
            'Upload-Offset': String(offset),
            'Content-Type': 'application/offset+octet-stream',
          },
          body: chunk.subarray(0, bytesRead),
        });
        offset += bytesRead;
        if (Number(res.headers.get('Upload-Offset')) !== offset)
          throw new Error('Unexpected Anysub upload offset.');
        if (offset === size) {
          state.project = safeId(res.headers.get('Upload-Project') ?? '');
          delete state.upload;
          delete state.audioHash;
          await save();
        }
      }
    } finally {
      await audio.close();
    }
  }

  async transcribe(
    model: string,
    language: string,
    state: Progress,
    save: Save,
  ) {
    const path = `/api/v1/projects/${safeId(state.project ?? '')}`;
    const deadline = Date.now() + 6 * 3600000;
    if (!state.run) {
      for (;;) {
        const { media } = await json<{ media: { preparation: string } }>(
          await this.call(path),
        );
        if (media.preparation === 'completed') break;
        if (media.preparation === 'failed' || Date.now() >= deadline)
          throw new Error('Anysub media preparation failed or timed out.');
        await wait(2000);
      }
      const run = await json<{ id: string }>(
        await this.call(`${path}/transcriptions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, language }),
        }),
      );
      state.run = safeId(run.id);
      await save();
    }
    while (Date.now() < deadline) {
      const run = await json<{ status: string; trackId: string }>(
        await this.call(`${path}/transcriptions/${safeId(state.run)}`),
      );
      if (run.status === 'completed') {
        const track = await json<{ cues: Cue[]; cueCount: number }>(
          await this.call(`${path}/tracks/${safeId(run.trackId)}`),
        );
        if (track.cueCount !== track.cues.length)
          throw new Error('Incomplete Anysub track.');
        return track.cues;
      }
      if (!['running', 'queued'].includes(run.status)) {
        if (['failed', 'cancelled'].includes(run.status)) {
          delete state.run;
          await save();
        }
        throw new Error(
          'Anysub transcription stopped. Check the project before retrying.',
        );
      }
      await wait(4000);
    }
    throw new Error('Anysub timed out. Repeat the command to resume.');
  }
}

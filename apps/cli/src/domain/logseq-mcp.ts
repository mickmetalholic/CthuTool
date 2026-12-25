import { lstat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { validateGraph } from '../../../../ai-toolkit/logseq/local.mjs';
import { checkBearerMcp } from './bearer-mcp.mjs';

export const logseqServers = [
  {
    name: 'logseq-reading',
    label: 'Logseq Reading',
    profile: 'reading',
    graph: 'reading',
    localKey: 'mcp.logseq.reading.localPath',
    urlKey: 'mcp.logseq.reading.url',
    apiKey: 'mcp.logseq.reading.apiKey',
    defaultUrl: 'https://logseq-reading-mcp.shadowsnexus.com/mcp',
  },
  {
    name: 'logseq-tech-learning',
    label: 'Logseq Tech Learning',
    profile: 'techLearning',
    graph: 'tech-learning',
    localKey: 'mcp.logseq.techLearning.localPath',
    urlKey: 'mcp.logseq.techLearning.url',
    apiKey: 'mcp.logseq.techLearning.apiKey',
    defaultUrl: 'https://logseq-tech-learning-mcp.shadowsnexus.com/mcp',
  },
] as const;

export type LogseqServer = (typeof logseqServers)[number];

export function normalizeLogseqUrl(value: unknown) {
  const url =
    typeof value === 'string' && /^https:\/\//i.test(value.trim())
      ? URL.parse(value.trim())
      : null;
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      'Use a Logseq HTTPS MCP URL without credentials, a query, or a fragment.',
    );
  if (url.pathname === '/') url.pathname = '/mcp';
  return url.href;
}

function logseqProfile(
  server: LogseqServer,
  config: Record<string, unknown> | undefined,
) {
  let section = config;
  for (const name of ['mcp', 'logseq', server.profile]) {
    const entry = section?.[name];
    if (entry === undefined) {
      section = undefined;
      break;
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry))
      throw new Error(`Invalid configuration section for ${server.urlKey}.`);
    section = entry as Record<string, unknown>;
  }
  return section;
}

export function localSetting(
  server: LogseqServer,
  config?: Record<string, unknown>,
) {
  const value = logseqProfile(server, config)?.localPath;
  // Treat the former sentinel in existing config files as an unset override.
  if (value === 'auto') return undefined;
  if (value === undefined || value === 'remote') return value;
  if (
    typeof value !== 'string' ||
    !isAbsolute(value) ||
    /\p{Cc}/u.test(value) ||
    (process.platform === 'win32' && !/^[a-z]:[\\/]/i.test(value))
  )
    throw new Error(
      `Use an absolute local graph directory or remote for ${server.localKey}`,
    );
  return resolve(value);
}

export async function logseqLocation(
  server: LogseqServer,
  config: Record<string, unknown> | undefined,
  home: string,
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = home === homedir() ? process.env : {},
) {
  const value = localSetting(server, config);
  if (value === 'remote') return { setting: value, root: undefined };
  if (value) return { setting: value, root: await validateGraph(value) };
  if (platform !== 'win32' && platform !== 'darwin')
    return { setting: 'remote', root: undefined };
  const roots =
    platform === 'win32'
      ? [env.OneDriveConsumer, env.OneDrive, join(home, 'OneDrive')]
      : [
          join(home, 'Library', 'CloudStorage', 'OneDrive-Personal'),
          join(home, 'OneDrive'),
        ];
  let preferred: string | undefined;
  const matches = new Set<string>();
  for (const root of new Set(roots)) {
    if (!root || !isAbsolute(root)) continue;
    for (const apps of ['应用', 'Apps']) {
      const candidate = join(root, apps, 'logseq', server.graph);
      preferred ??= candidate;
      try {
        await lstat(candidate);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
        throw error;
      }
      matches.add(await validateGraph(candidate));
    }
  }
  if (matches.size > 1)
    throw new Error(
      `Multiple OneDrive graphs found. Set ${server.localKey} explicitly.`,
    );
  const root = matches.values().next().value;
  return { setting: root ?? preferred ?? 'remote', root };
}

export async function localGraph(...args: Parameters<typeof logseqLocation>) {
  return (await logseqLocation(...args)).root;
}

export function logseqSettings(
  server: LogseqServer,
  config: Record<string, unknown> | undefined,
) {
  const section = logseqProfile(server, config);
  const url = section?.url;
  return {
    service: server.name,
    url: url === undefined ? server.defaultUrl : normalizeLogseqUrl(url),
    configuredUrl: url !== undefined,
  };
}

export function checkLogseqConnection(
  server: LogseqServer,
  url: string,
  apiKey: string,
  signal?: AbortSignal,
) {
  return checkBearerMcp(
    {
      url: normalizeLogseqUrl(url),
      label: server.label,
      command: `chc config set ${server.apiKey}`,
      listTools: true,
    },
    apiKey,
    signal,
  );
}

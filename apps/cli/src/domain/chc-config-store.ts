import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readFile,
  rename,
  rmdir,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import {
  type LogseqServer,
  localGraph,
  localSetting,
  normalizeLogseqUrl,
} from './logseq-mcp';
import {
  normalizeObsidianRemoteUrl,
  normalizeObsidianUrl,
} from './obsidian-mcp.mjs';

export const ankiUrlKey = 'mcp.anki.remote.url';
export const ankiUrlSetup = `chc config set ${ankiUrlKey} <url>`;
export const defaultAnkiRemoteUrl = 'https://anki.shadowsnexus.com/mcp';
export const ankiLocalUrlKey = 'mcp.anki.local.url';
export const defaultAnkiLocalUrl = 'http://127.0.0.1:8765/api/v1';
export const obsidianUrlKey = 'mcp.obsidian.local.url';
export const obsidianApiKey = 'mcp.obsidian.local.apiKey';
export const obsidianRemoteUrlKey = 'mcp.obsidian.remote.url';
export const obsidianRemoteApiKey = 'mcp.obsidian.remote.apiKey';
export const obsidianVaultKey = 'obsidian.vaultPath';

export async function readObsidianVault(
  home: string,
): Promise<string | undefined> {
  const config = await readConfig(chcConfigPath(home));
  const value = subsection(config ?? {}, 'obsidian').vaultPath;
  return typeof value === 'string' ? value : undefined;
}

export async function updateObsidianVault(home: string, value?: string) {
  let path: string | undefined;
  if (value !== undefined) {
    if (!value.trim() || !isAbsolute(value.trim()))
      throw new Error('Enter an absolute Obsidian Vault directory.');
    path = resolve(value.trim());
    const { stat } = await import('node:fs/promises');
    if (
      !(
        await stat(join(path, '.obsidian')).catch(() => undefined)
      )?.isDirectory()
    )
      throw new Error('The Vault must contain a .obsidian directory.');
  }
  await updateConfig(home, (current) => {
    const next = { ...current };
    const obsidian = updated(
      subsection(current, 'obsidian'),
      'vaultPath',
      path,
    );
    if (Object.keys(obsidian).length) next.obsidian = obsidian;
    else delete next.obsidian;
    return next;
  });
}

export function chcConfigPath(home: string) {
  return join(home, '.cthutool', 'config.json');
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected a JSON object');
  return value as Record<string, unknown>;
}

export async function readConfig(
  path: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    return asRecord(JSON.parse(await readFile(path, 'utf8')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw new Error(
      `Unable to read CHC configuration at ${path}. Check that it is readable and contains a JSON object.`,
      { cause: error },
    );
  }
}

export async function readDevice(home: string) {
  const data = subsection(
    (await readConfig(chcConfigPath(home))) ?? {},
    'dotfiles',
  );
  return typeof data.device === 'string' && data.device
    ? data.device
    : undefined;
}
export async function setDevice(home: string, id?: string) {
  await updateConfig(home, (current) => {
    const next = { ...current };
    const data = updated(subsection(current, 'dotfiles'), 'device', id);
    if (Object.keys(data).length) next.dotfiles = data;
    else delete next.dotfiles;
    return next;
  });
}

function mcpEntries(config: Record<string, unknown>) {
  return config.mcp === undefined ? {} : asRecord(config.mcp);
}

function ankiEntries(mcp: Record<string, unknown>) {
  return mcp.anki === undefined ? {} : asRecord(mcp.anki);
}

function validateAnkiUrl(value: unknown): string {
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
      `${ankiUrlKey} requires an absolute HTTPS URL without credentials, a query, or a fragment.`,
    );
  return url.href;
}

export async function readAnkiUrl(home: string): Promise<string | undefined> {
  const config = await readConfig(chcConfigPath(home));
  if (!config) return undefined;
  const anki = ankiEntries(mcpEntries(config));
  const url = subsection(anki, 'remote').url ?? anki.url;
  return url === undefined ? undefined : validateAnkiUrl(url);
}

function normalizeAnkiLocalUrl(value: unknown): string {
  const url = typeof value === 'string' ? URL.parse(value.trim()) : null;
  if (
    !url ||
    url.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      `${ankiLocalUrlKey} requires a loopback HTTP URL without credentials, a query, or a fragment.`,
    );
  if (url.pathname === '/') url.pathname = '/api/v1';
  return url.href;
}

export async function readAnkiLocalUrl(
  home: string,
): Promise<string | undefined> {
  const config = await readConfig(chcConfigPath(home));
  const anki = ankiEntries(mcpEntries(config ?? {}));
  const { url } = subsection(anki, 'local');
  return url === undefined ? undefined : normalizeAnkiLocalUrl(url);
}

async function updateAnkiSetting(
  home: string,
  connection: 'local' | 'remote',
  url?: string,
) {
  await updateConfig(home, (current) => {
    const mcp = mcpEntries(current);
    const anki = { ...ankiEntries(mcp) };
    const legacy = Object.hasOwn(anki, 'url');
    if (legacy) {
      const remote = subsection(anki, 'remote');
      if (remote.url === undefined) anki.remote = { ...remote, url: anki.url };
      delete anki.url;
    }
    const section = subsection(anki, connection);
    if (url === undefined && !Object.hasOwn(section, 'url') && !legacy) return;
    const next = updated(section, 'url', url);
    if (Object.keys(next).length) anki[connection] = next;
    else delete anki[connection];
    const nextMcp = { ...mcp };
    if (Object.keys(anki).length) nextMcp.anki = anki;
    else delete nextMcp.anki;
    const nextConfig = { ...current };
    if (Object.keys(nextMcp).length) nextConfig.mcp = nextMcp;
    else delete nextConfig.mcp;
    return nextConfig;
  });
}

export async function updateAnkiUrl(
  home: string,
  value?: string,
): Promise<void> {
  const url = value === undefined ? undefined : validateAnkiUrl(value);
  await updateAnkiSetting(home, 'remote', url);
}

export async function updateAnkiLocalUrl(home: string, value?: string) {
  await updateAnkiSetting(
    home,
    'local',
    value === undefined ? undefined : normalizeAnkiLocalUrl(value),
  );
}

function subsection(parent: Record<string, unknown>, key: string) {
  return parent[key] === undefined ? {} : asRecord(parent[key]);
}

function updated(record: Record<string, unknown>, key: string, value?: string) {
  const next = { ...record };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}

function updateLocalObsidian(
  current: Record<string, unknown>,
  change: (
    local: Record<string, unknown>,
  ) => Record<string, unknown> | undefined,
) {
  const mcp = mcpEntries(current);
  const obsidian = subsection(mcp, 'obsidian');
  const next = change(subsection(obsidian, 'local'));
  if (!next) return;
  return {
    ...current,
    mcp: { ...mcp, obsidian: { ...obsidian, local: next } },
  };
}

export async function updateObsidianSetting(home: string, value?: string) {
  await updateConfig(home, (current) =>
    updateLocalObsidian(current, (local) =>
      updated(
        local,
        'url',
        value === undefined ? undefined : normalizeObsidianUrl(value),
      ),
    ),
  );
}

export async function updateObsidianRemoteUrl(home: string, value?: string) {
  const url =
    value === undefined ? undefined : normalizeObsidianRemoteUrl(value);
  await updateConfig(home, (current) => {
    const mcp = mcpEntries(current);
    const obsidian = subsection(mcp, 'obsidian');
    const remote = updated(subsection(obsidian, 'remote'), 'url', url);
    const next = { ...obsidian };
    if (Object.keys(remote).length) next.remote = remote;
    else delete next.remote;
    const nextMcp = { ...mcp };
    if (Object.keys(next).length) nextMcp.obsidian = next;
    else delete nextMcp.obsidian;
    const result = { ...current };
    if (Object.keys(nextMcp).length) result.mcp = nextMcp;
    else delete result.mcp;
    return result;
  });
}

export async function updateLogseqUrl(
  home: string,
  server: LogseqServer,
  value?: string,
) {
  const url = value === undefined ? undefined : normalizeLogseqUrl(value);
  return updateLogseqField(home, server, 'url', url);
}

export async function updateLogseqPath(
  home: string,
  server: LogseqServer,
  value?: string,
) {
  const config = {
    mcp: { logseq: { [server.profile]: { localPath: value } } },
  };
  const path = localSetting(server, config);
  if (value !== undefined && path === undefined)
    throw new Error(
      `Use chc config unset ${server.localKey} to restore the default OneDrive path.`,
    );
  if (path) await localGraph(server, config, home);
  return updateLogseqField(home, server, 'localPath', path);
}

function updateLogseqField(
  home: string,
  server: LogseqServer,
  field: 'url' | 'localPath',
  value?: string,
) {
  return updateConfig(home, (current) => {
    const mcp = mcpEntries(current);
    const logseq = subsection(mcp, 'logseq');
    const profile = updated(subsection(logseq, server.profile), field, value);
    const next = { ...logseq };
    if (Object.keys(profile).length) next[server.profile] = profile;
    else delete next[server.profile];
    const nextMcp = { ...mcp };
    if (Object.keys(next).length) nextMcp.logseq = next;
    else delete nextMcp.logseq;
    const result = { ...current };
    if (Object.keys(nextMcp).length) result.mcp = nextMcp;
    else delete result.mcp;
    return result;
  });
}

async function updateConfig(
  home: string,
  update: (
    current: Record<string, unknown>,
  ) => Record<string, unknown> | undefined,
) {
  const path = chcConfigPath(home);
  const lock = `${path}.lock`;
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const deadline = Date.now() + 5_000;
  while (true) {
    try {
      await mkdir(lock, { mode: 0o700 });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (Date.now() >= deadline)
        throw new Error(
          `Another CHC configuration update is in progress. Retry once it finishes. Lock: ${lock}`,
        );
      await delay(50);
    }
  }

  try {
    const current = (await readConfig(path)) ?? {};
    const next = update(current);
    if (!next) return;
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, {
        flag: 'wx',
        mode: 0o600,
      });
      await rename(temporary, path);
    } finally {
      await unlink(temporary).catch((error) => {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      });
    }
  } finally {
    await rmdir(lock);
  }
}

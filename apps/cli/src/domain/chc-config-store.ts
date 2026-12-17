import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readFile,
  rename,
  rmdir,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { normalizeObsidianUrl } from '../../../../ai-toolkit/mcp/obsidian/bridge.mjs';

export const ankiUrlKey = 'mcp.anki.url';
export const ankiUrlSetup = `chc config set ${ankiUrlKey} <url>`;
export const obsidianVaultKey = 'obsidian.vault';
export const obsidianUrlKey = 'mcp.obsidian.local.url';
export const obsidianCaKey = 'mcp.obsidian.local.caFile';
export const obsidianApiKey = 'mcp.obsidian.local.apiKey';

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
  const { url } = ankiEntries(mcpEntries(config));
  return url === undefined ? undefined : validateAnkiUrl(url);
}

export async function updateAnkiUrl(
  home: string,
  value?: string,
): Promise<void> {
  const url = value === undefined ? undefined : validateAnkiUrl(value);
  await updateConfig(home, (current) => {
    const mcp = mcpEntries(current);
    const anki = { ...ankiEntries(mcp) };
    if (url === undefined && !Object.hasOwn(anki, 'url')) return;
    return { ...current, mcp: { ...mcp, anki: updated(anki, 'url', url) } };
  });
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

export async function updateObsidianSetting(
  home: string,
  key: typeof obsidianVaultKey | typeof obsidianUrlKey | typeof obsidianCaKey,
  value?: string,
) {
  await updateConfig(home, (current) => {
    if (key === obsidianVaultKey)
      return {
        ...current,
        obsidian: updated(subsection(current, 'obsidian'), 'vault', value),
      };
    const mcp = mcpEntries(current);
    const obsidian = subsection(mcp, 'obsidian');
    const local = subsection(obsidian, 'local');
    const next =
      key === obsidianUrlKey
        ? updated(
            local,
            'url',
            value === undefined ? undefined : normalizeObsidianUrl(value),
          )
        : updated(local, 'caFile', value);
    return {
      ...current,
      mcp: { ...mcp, obsidian: { ...obsidian, local: next } },
    };
  });
}

export async function saveDefaultObsidianVault(home: string, vault: string) {
  await updateConfig(home, (current) => {
    const obsidian = subsection(current, 'obsidian');
    if (obsidian.vault !== undefined) return;
    return { ...current, obsidian: { ...obsidian, vault } };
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

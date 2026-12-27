import {
  checkBearerMcp,
  readBearerCredential,
  storeBearerCredential,
} from './bearer-mcp.mjs';

export const defaultObsidianRemoteUrl =
  'https://obsidian-mcp.shadowsnexus.com/mcp/';
export function normalizeObsidianRemoteUrl(value) {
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
    url.hash ||
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  )
    throw new Error(
      'mcp.obsidian.remote.url requires a remote HTTPS URL without credentials, a query, or a fragment.',
    );
  if (url.pathname === '/') url.pathname = '/mcp/';
  return url.href;
}

export function obsidianRemoteSettings(config) {
  const url = config?.mcp?.obsidian?.remote?.url;
  return {
    url:
      url === undefined
        ? defaultObsidianRemoteUrl
        : normalizeObsidianRemoteUrl(url),
    remote: true,
    configuredUrl: url !== undefined,
  };
}

export function validateObsidianApiKey(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9._~+/=-]{1,1024}$/.test(value))
    throw new Error('Enter the API key from Obsidian settings.');
  return value;
}

function credentialSettings(settings) {
  // Keep the original storage namespace for existing URL-scoped remote keys.
  return { service: 'obsidian-local', url: settings.url };
}
export async function readObsidianCredential(
  home,
  settings,
  statusOnly = false,
) {
  const key = await readBearerCredential(
    home,
    credentialSettings(settings),
    statusOnly,
  );
  return typeof key === 'string' ? validateObsidianApiKey(key) : key;
}

export async function storeObsidianCredential(home, settings, key) {
  await storeBearerCredential(
    home,
    credentialSettings(settings),
    validateObsidianApiKey(key),
  );
}

export async function checkObsidianConnection(settings, apiKey, signal) {
  const key = validateObsidianApiKey(apiKey);
  const url = normalizeObsidianRemoteUrl(settings.url);
  const command = 'chc config set mcp.obsidian.remote.apiKey';
  await checkBearerMcp({ url, command, label: 'Obsidian' }, key, signal);
}

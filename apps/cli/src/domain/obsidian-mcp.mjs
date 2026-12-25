import { createHash } from 'node:crypto';
import {
  checkBearerMcp,
  readBearerCredential,
  storeBearerCredential,
} from './bearer-mcp.mjs';

export const defaultObsidianUrl = 'http://127.0.0.1:27123/mcp/';
export const defaultObsidianRemoteUrl =
  'https://obsidian-mcp.shadowsnexus.com/mcp/';
const authCommand = 'chc config set mcp.obsidian.local.apiKey';
export function normalizeObsidianUrl(value) {
  const url = typeof value === 'string' ? URL.parse(value.trim()) : null;
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !['/', '/mcp', '/mcp/'].includes(url.pathname)
  )
    throw new Error(
      'mcp.obsidian.local.url requires an HTTP or HTTPS loopback address with / or /mcp/.',
    );
  if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
  url.pathname = '/mcp/';
  return url.href;
}

export function obsidianLocalSettings(config) {
  const local = config?.mcp?.obsidian?.local;
  // Older installations may still have a Vault-scoped credential.
  const legacyVault = config?.obsidian?.vault ?? local?.vault;
  const url =
    local?.url === undefined
      ? defaultObsidianUrl
      : normalizeObsidianUrl(local.url);
  return {
    legacyVault,
    url,
    configuredUrl: local?.url !== undefined,
  };
}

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

function legacyCredentialId(vault, url) {
  const path = process.platform === 'win32' ? vault.toLowerCase() : vault;
  return (
    'cthutool-obsidian-local-' +
    createHash('sha256').update(path).update('\0').update(url).digest('hex')
  );
}

function credentialSettings(settings) {
  return {
    service: 'obsidian-local',
    url: settings.url,
    legacyId:
      typeof settings.legacyVault === 'string' && settings.legacyVault
        ? legacyCredentialId(settings.legacyVault, settings.url)
        : undefined,
  };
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
  const remote = settings.remote === true;
  const url = remote
    ? normalizeObsidianRemoteUrl(settings.url)
    : normalizeObsidianUrl(settings.url);
  const command = remote
    ? 'chc config set mcp.obsidian.remote.apiKey'
    : authCommand;
  await checkBearerMcp({ url, command, label: 'Obsidian' }, key, signal);
}

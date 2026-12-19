import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';

export const defaultObsidianUrl = 'http://127.0.0.1:27123/mcp/';
export const defaultObsidianRemoteUrl =
  'https://obsidian-mcp.shadowsnexus.com/mcp/';
const authCommand = 'chc config set mcp.obsidian.local.apiKey';
const protocol = '2025-06-18';
const protocols = new Set(['2024-11-05', '2025-03-26', protocol, '2025-11-25']);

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

function credentialId(url) {
  return `cthutool-obsidian-local-${createHash('sha256').update(url).digest('hex')}`;
}

function legacyCredentialId(vault, url) {
  const path = process.platform === 'win32' ? vault.toLowerCase() : vault;
  return (
    'cthutool-obsidian-local-' +
    createHash('sha256').update(path).update('\0').update(url).digest('hex')
  );
}

function credentialCommand(command, args, input) {
  return spawnSync(command, args, {
    input,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
    maxBuffer: 16_384,
  });
}

function dpapi(input, protect) {
  const command = join(
    process.env.SystemRoot ?? 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const scope =
    '[System.Security.Cryptography.DataProtectionScope]::CurrentUser';
  const api = '[System.Security.Cryptography.ProtectedData]';
  const script = protect
    ? `$bytes = [Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd()); [Console]::Write([Convert]::ToBase64String(${api}::Protect($bytes, $null, ${scope})))`
    : `$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Write([Text.Encoding]::UTF8.GetString(${api}::Unprotect($bytes, $null, ${scope})))`;
  const result = credentialCommand(
    command,
    [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security; " +
        script,
    ],
    input,
  );
  if (result.status !== 0 || !result.stdout?.trim())
    throw new Error(
      'Could not access the Windows-protected Obsidian credential.',
    );
  return result.stdout.trim();
}

async function readCredential(home, id, statusOnly) {
  if (process.platform === 'win32') {
    const encrypted = await readFile(
      join(home, '.cthutool', 'credentials', id),
      'utf8',
    ).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (encrypted === undefined) return undefined;
    if (statusOnly) return true;
    return validateObsidianApiKey(dpapi(encrypted, false));
  }
  if (process.platform === 'darwin') {
    const result = credentialCommand('/usr/bin/security', [
      'find-generic-password',
      '-s',
      id,
      ...(statusOnly ? [] : ['-w']),
    ]);
    if (result.status === 44) return undefined;
    if (result.status !== 0)
      throw new Error('Could not access the macOS Keychain.');
    return statusOnly ? true : validateObsidianApiKey(result.stdout.trim());
  }
  const result = credentialCommand('secret-tool', ['lookup', 'service', id]);
  if (result.status === 1 && !result.stderr?.trim()) return undefined;
  if (result.status !== 0)
    throw new Error(
      'Could not access Secret Service. Install secret-tool and unlock the desktop keyring.',
    );
  return statusOnly ? true : validateObsidianApiKey(result.stdout.trim());
}

export async function readObsidianCredential(
  home,
  settings,
  statusOnly = false,
) {
  const credential = await readCredential(
    home,
    credentialId(settings.url),
    statusOnly,
  );
  if (credential !== undefined) return credential;
  const legacyVault = settings.legacyVault;
  if (typeof legacyVault === 'string' && legacyVault) {
    return readCredential(
      home,
      legacyCredentialId(legacyVault, settings.url),
      statusOnly,
    );
  }
}

export async function storeObsidianCredential(home, settings, key) {
  validateObsidianApiKey(key);
  const id = credentialId(settings.url);
  if (process.platform === 'win32') {
    const encrypted = dpapi(key, true);
    const path = join(home, '.cthutool', 'credentials', id);
    const temporary = `${path}.${randomUUID()}`;
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    try {
      await writeFile(temporary, encrypted, { flag: 'wx', mode: 0o600 });
      await rename(temporary, path);
    } finally {
      await rm(temporary, { force: true });
    }
    return;
  }
  if (process.platform === 'darwin') {
    credentialCommand(
      '/usr/bin/security',
      ['-i'],
      `add-generic-password -U -a CthuTool -s ${id} -w ${key}\n`,
    );
    if ((await readCredential(home, id, false)) !== key)
      throw new Error(
        'Could not save the Obsidian API key in the macOS Keychain.',
      );
    return;
  }
  const result = credentialCommand(
    'secret-tool',
    ['store', '--label=CthuTool Obsidian MCP', 'service', id],
    key,
  );
  if (result.status !== 0)
    throw new Error(
      'Could not save the Obsidian API key. Install secret-tool and unlock the desktop keyring.',
    );
}

async function readReply(response, id) {
  if (response.headers['content-type']?.includes('text/event-stream')) {
    const lines = createInterface({ input: response, crlfDelay: Infinity });
    let data = [];
    try {
      for await (const line of lines) {
        if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
        if (line !== '' || !data.length) continue;
        const message = JSON.parse(data.join('\n'));
        if (message.id === id) return message;
        data = [];
      }
    } finally {
      lines.close();
    }
    throw new Error('Obsidian closed the MCP response before replying.');
  }
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  const message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (message.id !== id)
    throw new Error('Obsidian returned an invalid MCP response.');
  return message;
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
  const secure = url.startsWith('https:');
  const request = secure ? httpsRequest : httpRequest;
  let sessionId;
  let upstreamProtocol;
  async function forward(message) {
    const body = JSON.stringify({ jsonrpc: '2.0', ...message });
    const response = await new Promise((resolve, reject) => {
      const outgoing = request(
        url,
        {
          method: 'POST',
          // Use a direct loopback connection even when the host has proxy settings.
          agent: false,
          ...(secure ? { rejectUnauthorized: true } : {}),
          signal: signal
            ? AbortSignal.any([signal, AbortSignal.timeout(30_000)])
            : AbortSignal.timeout(30_000),
          headers: {
            Authorization: `Bearer ${key}`,
            Accept: 'application/json, text/event-stream',
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
            ...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
            ...(upstreamProtocol
              ? { 'MCP-Protocol-Version': upstreamProtocol }
              : {}),
          },
        },
        resolve,
      );
      outgoing.once('error', (error) =>
        reject(
          new Error(
            /CERT|SELF_SIGNED|UNABLE_TO_VERIFY_LEAF_SIGNATURE/.test(
              String(error.code),
            )
              ? 'Obsidian HTTPS certificate could not be verified. Use a trusted HTTPS certificate or the enabled local HTTP endpoint.'
              : secure
                ? 'Could not connect to Obsidian MCP. Open Obsidian and check the MCP address.'
                : 'Could not connect to Obsidian MCP. Enable the HTTP server in Local REST API with MCP and check the address.',
          ),
        ),
      );
      outgoing.end(body);
    });
    try {
      if (response.statusCode === 401 || response.statusCode === 403)
        throw new Error(`Obsidian MCP rejected the API key. Run ${command}.`);
      if (response.statusCode === 404)
        throw new Error(
          'Obsidian MCP is unavailable at this endpoint. Check the URL and update Local REST API with MCP.',
        );
      if (response.statusCode < 200 || response.statusCode >= 300)
        throw new Error(`Obsidian MCP returned HTTP ${response.statusCode}.`);
      sessionId = response.headers['mcp-session-id'] ?? sessionId;
      return Object.hasOwn(message, 'id')
        ? await readReply(response, message.id)
        : undefined;
    } finally {
      response.destroy();
    }
  }
  const reply = await forward({
    id: 'cthutool-initialize',
    method: 'initialize',
    params: {
      protocolVersion: protocol,
      capabilities: {},
      clientInfo: { name: 'cthu-toolkit-obsidian', version: '1.0.0' },
    },
  });
  if (
    !reply.result?.capabilities?.tools ||
    !protocols.has(reply.result.protocolVersion)
  )
    throw new Error(
      'Obsidian MCP did not negotiate a supported tools protocol.',
    );
  upstreamProtocol = reply.result.protocolVersion;
  await forward({ method: 'notifications/initialized' });
}

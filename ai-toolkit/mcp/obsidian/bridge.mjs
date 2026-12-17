import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:https';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

export const defaultObsidianUrl = 'https://127.0.0.1:27124/mcp/';
const authCommand = 'chc config obsidian auth local';
const protocol = '2025-06-18';
const protocols = new Set(['2024-11-05', '2025-03-26', protocol, '2025-11-25']);
const readTools = new Set(['vault_list', 'vault_read', 'vault_get_document_map', 'search_simple']);
const writeTools = new Set(['vault_write', 'vault_append', 'vault_patch']);

export function normalizeObsidianUrl(value) {
  const url = typeof value === 'string' ? URL.parse(value.trim()) : null;
  if (!url || url.protocol !== 'https:' ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password || url.search || url.hash ||
      !['/mcp', '/mcp/'].includes(url.pathname))
    throw new Error('mcp.obsidian.local.url requires an HTTPS loopback address ending in /mcp/.');
  if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
  url.pathname = '/mcp/';
  return url.href;
}

export function obsidianLocalSettings(config) {
  const local = config?.mcp?.obsidian?.local;
  return {
    vault: config?.obsidian?.vault,
    url: local?.url === undefined ? defaultObsidianUrl : normalizeObsidianUrl(local.url),
    configuredUrl: local?.url !== undefined,
    caFile: local?.caFile,
  };
}

export function validateObsidianApiKey(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9._~+/=-]{1,1024}$/.test(value))
    throw new Error('Enter the API key from Obsidian settings.');
  return value;
}

function credentialId({ vault, url }) {
  const path = process.platform === 'win32' ? vault.toLowerCase() : vault;
  return 'cthutool-obsidian-local-' + createHash('sha256').update(path).update('\0').update(url).digest('hex');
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
  const command = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const scope = '[System.Security.Cryptography.DataProtectionScope]::CurrentUser';
  const api = '[System.Security.Cryptography.ProtectedData]';
  const script = protect
    ? `$bytes = [Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd()); [Console]::Write([Convert]::ToBase64String(${api}::Protect($bytes, $null, ${scope})))`
    : `$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Write([Text.Encoding]::UTF8.GetString(${api}::Unprotect($bytes, $null, ${scope})))`;
  const result = credentialCommand(command, [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security; " + script,
  ], input);
  if (result.status !== 0 || !result.stdout?.trim())
    throw new Error('Could not access the Windows-protected Obsidian credential.');
  return result.stdout.trim();
}

export async function readObsidianCredential(home, settings, statusOnly = false) {
  if (!settings.vault) return undefined;
  const id = credentialId(settings);
  if (process.platform === 'win32') {
    const encrypted = await readFile(join(home, '.cthutool', 'credentials', id), 'utf8').catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (encrypted === undefined) return undefined;
    if (statusOnly) return true;
    return validateObsidianApiKey(dpapi(encrypted, false));
  }
  if (process.platform === 'darwin') {
    const result = credentialCommand('/usr/bin/security', [
      'find-generic-password', '-s', id, ...(statusOnly ? [] : ['-w']),
    ]);
    if (result.status === 44) return undefined;
    if (result.status !== 0) throw new Error('Could not access the macOS Keychain.');
    return statusOnly ? true : validateObsidianApiKey(result.stdout.trim());
  }
  const result = credentialCommand('secret-tool', ['lookup', 'service', id]);
  if (result.status === 1 && !result.stderr?.trim()) return undefined;
  if (result.status !== 0)
    throw new Error('Could not access Secret Service. Install secret-tool and unlock the desktop keyring.');
  return statusOnly ? true : validateObsidianApiKey(result.stdout.trim());
}

export async function storeObsidianCredential(home, settings, key) {
  validateObsidianApiKey(key);
  const id = credentialId(settings);
  if (process.platform === 'win32') {
    const encrypted = dpapi(key, true);
    const path = join(home, '.cthutool', 'credentials', id);
    const temporary = path + '.' + randomUUID();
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
    credentialCommand('/usr/bin/security', ['-i'],
      `add-generic-password -U -a CthuTool -s ${id} -w ${key}\n`);
    if (await readObsidianCredential(home, settings) !== key)
      throw new Error('Could not save the Obsidian API key in the macOS Keychain.');
    return;
  }
  const result = credentialCommand('secret-tool', [
    'store', '--label=CthuTool Obsidian MCP', 'service', id,
  ], key);
  if (result.status !== 0)
    throw new Error('Could not save the Obsidian API key. Install secret-tool and unlock the desktop keyring.');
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
  if (message.id !== id) throw new Error('Obsidian returned an invalid MCP response.');
  return message;
}

async function connectObsidian(settings, key) {
  const ca = settings.caFile ? await readFile(settings.caFile).catch(() => {
    throw new Error('Could not read mcp.obsidian.local.caFile.');
  }) : undefined;
  let sessionId;
  let upstreamProtocol;
  async function forward(message) {
    const body = JSON.stringify({ jsonrpc: '2.0', ...message });
    const response = await new Promise((resolve, reject) => {
      const outgoing = request(settings.url, {
        method: 'POST',
        ca,
        signal: AbortSignal.timeout(30_000),
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: 'application/json, text/event-stream',
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
          ...(upstreamProtocol ? { 'MCP-Protocol-Version': upstreamProtocol } : {}),
        },
      }, resolve);
      outgoing.once('error', (error) => reject(new Error(
        /CERT|SELF_SIGNED|UNABLE_TO_VERIFY_LEAF_SIGNATURE/.test(String(error.code))
          ? 'Obsidian HTTPS certificate could not be verified. Configure mcp.obsidian.local.caFile with the Obsidian CA certificate.'
          : 'Could not connect to Obsidian MCP. Open the configured Vault and check the MCP address.',
      )));
      outgoing.end(body);
    });
    try {
      if (response.statusCode === 401 || response.statusCode === 403)
        throw new Error(`Obsidian MCP rejected the API key. Run ${authCommand}.`);
      if (response.statusCode === 404)
        throw new Error('Obsidian MCP is unavailable at this endpoint. Check the URL and update Local REST API with MCP.');
      if (response.statusCode < 200 || response.statusCode >= 300)
        throw new Error(`Obsidian MCP returned HTTP ${response.statusCode}.`);
      sessionId = response.headers['mcp-session-id'] ?? sessionId;
      return Object.hasOwn(message, 'id') ? await readReply(response, message.id) : undefined;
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
  if (!reply.result?.capabilities?.tools || !protocols.has(reply.result.protocolVersion))
    throw new Error('Obsidian MCP did not negotiate a supported tools protocol.');
  upstreamProtocol = reply.result.protocolVersion;
  await forward({ method: 'notifications/initialized' });
  return forward;
}

export async function checkObsidianConnection(settings, apiKey) {
  await connectObsidian(settings, validateObsidianApiKey(apiKey));
}

async function validateStateWrite(vault, { path, operation }) {
  const parts = typeof path === 'string' ? path.split('/') : [];
  if (parts[0] !== 'state' || parts.length < 3 || !path.endsWith('.md') ||
      parts.some((part) => !part || part.startsWith('.') || /[\\:%*?"<>|\p{Cc}]|[ .]$/u.test(part)) ||
      operation === 'delete' || operation === 'move')
    throw new Error('Obsidian MCP writes require a Markdown path under state/<skill>/.');
  const root = await realpath(vault);
  let candidate = root;
  for (const part of parts) {
    candidate = join(candidate, part);
    const entry = await lstat(candidate).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!entry) break;
    if (entry.isSymbolicLink()) throw new Error('Obsidian MCP state paths cannot use links.');
  }
}

async function runBridge() {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  const home = homedir();
  let upstream;
  let vault;
  for await (const line of lines) {
    if (!line.trim()) continue;
    let message;
    let reply;
    try {
      message = JSON.parse(line);
      if (!Object.hasOwn(message, 'id')) continue;
      const { id, method, params } = message;
      if (method === 'initialize') {
        reply = { result: {
          protocolVersion: protocols.has(params?.protocolVersion) ? params.protocolVersion : protocol,
          capabilities: { tools: {} },
          serverInfo: { name: 'Cthu AI Toolkit Obsidian', version: '1.0.0' },
        } };
      } else if (method === 'ping') {
        reply = { result: {} };
      } else if (method === 'tools/list' || method === 'tools/call') {
        const name = params?.name;
        const writes = method === 'tools/call' && writeTools.has(name);
        if (method === 'tools/call' && !writes && !readTools.has(name))
          throw new Error('This Obsidian MCP tool is outside the Toolkit allowlist.');
        if (!upstream) {
          const config = await readFile(join(home, '.cthutool', 'config.json'), 'utf8').catch((error) => {
            if (error.code !== 'ENOENT') throw error;
            return '{}';
          });
          const settings = obsidianLocalSettings(JSON.parse(config));
          if (!settings.vault && method === 'tools/list') {
            process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result: { tools: [] } }) + '\n');
            continue;
          }
          const key = await readObsidianCredential(home, settings);
          if (!key) throw new Error(`Configure Obsidian with ${authCommand}.`);
          upstream = await connectObsidian(settings, key);
          vault = settings.vault;
        }
        if (writes) await validateStateWrite(vault, params.arguments ?? {});
        try {
          reply = await upstream({ method, params, id });
        } catch (error) {
          // Reconnect on the next request. An interrupted write is never replayed.
          upstream = undefined;
          throw error;
        }
        if (method === 'tools/list' && reply.result)
          reply.result.tools = reply.result.tools.filter(({ name }) => readTools.has(name) || writeTools.has(name));
      } else {
        reply = { error: { code: -32601, message: 'Obsidian MCP only serves tools.' } };
      }
    } catch (error) {
      reply = { error: {
        code: message ? -32000 : -32700,
        message: message && error instanceof Error ? error.message : 'Invalid MCP request.',
      } };
    }
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: message?.id ?? null, ...reply }) + '\n');
  }
}

if (import.meta.url.startsWith('data:') ||
    (basename(process.argv[1] ?? '') === 'bridge.mjs' && import.meta.url === pathToFileURL(process.argv[1]).href)) {
  void runBridge();
}

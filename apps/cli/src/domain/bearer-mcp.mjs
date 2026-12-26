import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';

const protocol = '2025-06-18';
const protocols = new Set(['2024-11-05', '2025-03-26', protocol, '2025-11-25']);

export function validateBearerKey(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9._~+/=-]{1,4096}$/.test(value))
    throw new Error('Enter a valid MCP bearer token.');
  return value;
}

function credentialId(url, service) {
  if (!/^[a-z][a-z0-9-]*$/.test(service))
    throw new Error('Invalid credential service.');
  return `cthutool-${service}-${createHash('sha256').update(url).digest('hex')}`;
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
    throw new Error('Could not access the Windows-protected MCP credential.');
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
    return validateBearerKey(dpapi(encrypted, false));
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
    return statusOnly ? true : validateBearerKey(result.stdout.trim());
  }
  const result = credentialCommand('secret-tool', ['lookup', 'service', id]);
  if (result.status === 1 && !result.stderr?.trim()) return undefined;
  if (result.status !== 0)
    throw new Error(
      'Could not access Secret Service. Install secret-tool and unlock the desktop keyring.',
    );
  return statusOnly ? true : validateBearerKey(result.stdout.trim());
}

export async function readBearerCredential(home, settings, statusOnly = false) {
  const credential = await readCredential(
    home,
    credentialId(settings.url, settings.service),
    statusOnly,
  );
  if (credential !== undefined) return credential;
  if (settings.legacyId) {
    return readCredential(home, settings.legacyId, statusOnly);
  }
}

export async function storeBearerCredential(home, settings, key) {
  validateBearerKey(key);
  const id = credentialId(settings.url, settings.service);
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
      throw new Error('Could not save the MCP API key in the macOS Keychain.');
    return;
  }
  const result = credentialCommand(
    'secret-tool',
    ['store', '--label=CthuTool MCP', 'service', id],
    key,
  );
  if (result.status !== 0)
    throw new Error(
      'Could not save the MCP API key. Install secret-tool and unlock the desktop keyring.',
    );
}

export async function removeBearerCredential(home, settings) {
  const id = credentialId(settings.url, settings.service);
  if (process.platform === 'win32') {
    await rm(join(home, '.cthutool', 'credentials', id), { force: true });
    return;
  }
  const mac = process.platform === 'darwin';
  const result = mac
    ? credentialCommand('/usr/bin/security', [
        'delete-generic-password',
        '-a',
        'CthuTool',
        '-s',
        id,
      ])
    : credentialCommand('secret-tool', ['clear', 'service', id]);
  if (
    result.status === 0 ||
    (mac ? result.status === 44 : result.status === 1 && !result.stderr?.trim())
  )
    return;
  throw new Error(
    'Could not clear the MCP credential from the system credential store.',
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
    throw new Error('The server closed the MCP response before replying.');
  }
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  const message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (message.id !== id)
    throw new Error('The server returned an invalid MCP response.');
  return message;
}

export async function checkBearerMcp(
  { url, command, label, listTools = false },
  apiKey,
  signal,
  inspect,
) {
  const key = validateBearerKey(apiKey);
  const secure = url.startsWith('https:');
  const request = secure ? httpsRequest : httpRequest;
  const timeout = AbortSignal.timeout(30_000);
  const deadline = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let sessionId;
  let upstreamProtocol;
  async function forward(message, method = 'POST') {
    const body = JSON.stringify({ jsonrpc: '2.0', ...message });
    const response = await new Promise((resolve, reject) => {
      const outgoing = request(
        url,
        {
          method,
          // Use a direct loopback connection even when the host has proxy settings.
          agent: false,
          ...(secure ? { rejectUnauthorized: true } : {}),
          signal: deadline,
          headers: {
            Authorization: `Bearer ${key}`,
            Accept: 'application/json, text/event-stream',
            'Content-Type': 'application/json',
            'Content-Length': method === 'POST' ? Buffer.byteLength(body) : 0,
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
              ? `${label} HTTPS certificate could not be verified.`
              : secure
                ? `Could not connect to ${label} MCP. Check the service and URL.`
                : 'Could not connect to the local MCP. Check that the HTTP service is enabled.',
          ),
        ),
      );
      outgoing.end(method === 'POST' ? body : undefined);
    });
    try {
      if (response.statusCode === 401 || response.statusCode === 403)
        throw new Error(`${label} MCP rejected the API key. Run ${command}.`);
      if (response.statusCode === 404)
        throw new Error(
          `${label} MCP is unavailable at this endpoint. Check the URL.`,
        );
      if (response.statusCode < 200 || response.statusCode >= 300)
        throw new Error(`${label} MCP returned HTTP ${response.statusCode}.`);
      sessionId = response.headers['mcp-session-id'] ?? sessionId;
      return Object.hasOwn(message, 'id')
        ? await readReply(response, message.id).catch(() => {
            throw new Error(`${label} MCP returned an invalid response.`);
          })
        : undefined;
    } finally {
      response.destroy();
    }
  }
  try {
    const reply = await forward({
      id: 'cthutool-initialize',
      method: 'initialize',
      params: {
        protocolVersion: protocol,
        capabilities: {},
        clientInfo: {
          name: listTools ? 'cthu-toolkit-logseq' : 'cthu-toolkit-obsidian',
          version: '1.0.0',
        },
      },
    });
    if (
      !reply.result?.capabilities?.tools ||
      !protocols.has(reply.result.protocolVersion)
    )
      throw new Error(
        `${label} MCP did not negotiate a supported tools protocol.`,
      );
    upstreamProtocol = reply.result.protocolVersion;
    await forward({ method: 'notifications/initialized' });
    if (!listTools && !inspect) return;
    const names = new Set();
    let cursor;
    for (let page = 0; page < 16; page++) {
      const response = await forward({
        id: `cthutool-tools-${page}`,
        method: 'tools/list',
        params: cursor ? { cursor } : {},
      });
      const tools = response.result?.tools;
      if (
        !Array.isArray(tools) ||
        tools.some(
          (tool) => typeof tool?.name !== 'string' || !tool.name.trim(),
        )
      )
        throw new Error(`${label} MCP returned an invalid tool list.`);
      for (const tool of tools) names.add(tool.name);
      const next = response.result.nextCursor;
      if (next === undefined || next === null || next === '') {
        if (!names.size) throw new Error(`${label} MCP exposes no tools.`);
        if (!inspect) return [...names];
        await inspect([...names], async (name, args) => {
          const reply = await forward({
            id: 'chc-doctor-read',
            method: 'tools/call',
            params: { name, arguments: args },
          });
          if (reply.error) throw new Error('MCP tool request failed.');
          return reply.result;
        });
        return [...names];
      }
      if (typeof next !== 'string' || next === cursor) break;
      cursor = next;
    }
    throw new Error(`${label} MCP returned incomplete tool pagination.`);
  } finally {
    if (inspect && sessionId && !deadline.aborted)
      await forward({}, 'DELETE').catch(() => undefined);
  }
}

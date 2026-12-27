import { spawn } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';

const readRequest = createInterface({ input: process.stdin, crlfDelay: Infinity });
const lifetime = new AbortController();
process.stdin.once('end', () => lifetime.abort());

const protocol = '2025-06-18';
const setting = 'mcp.anki.remote.url';
const defaultEndpoint = 'https://anki.shadowsnexus.com/mcp';
const gateway = process.env.CTHU_TOOLKIT_GATEWAY_URL;
const tools = new Set(JSON.parse((gateway ? process.env.CTHU_TOOLKIT_GATEWAY_TOOLS : process.env.CTHU_TOOLKIT_ANKI_TOOLS) ?? '[]'));
let endpoint;
let upstreamProtocol;
let sessionId;
let oauth;

async function ankiUrl() {
  try {
    const path = join(homedir(), '.cthutool', 'config.json');
    const config = JSON.parse(await readFile(path, 'utf8'));
    const address = config.mcp?.anki?.remote?.url ?? config.mcp?.anki?.url ?? defaultEndpoint;
    if (typeof address === 'string' && /^https:\/\//i.test(address.trim())) {
      const url = new URL(address.trim());
      if (!url.username && !url.password && !url.search && !url.hash)
        return url.href;
    }
  } catch (error) {
    if (error.code === 'ENOENT') return defaultEndpoint;
    // The local setup command can repair missing or invalid configuration.
  }
  throw new Error(`Set the Remote MCP address with chc config set ${setting} <url>.`);
}

async function startOAuthProxy() {
  const args = [
    '--yes', 'mcp-remote@0.1.44', endpoint,
    '--transport', 'http-only', '--auth-timeout', '120',
  ];
  let command = 'npx';
  if (process.platform === 'win32') {
    const nodeDirectories = [
      dirname(process.execPath),
      ...(process.env.PATH ?? '').split(delimiter).filter(Boolean),
    ];
    let npxScript;
    for (const directory of nodeDirectories) {
      const script = join(directory, 'node_modules', 'npm', 'bin', 'npx-cli.js');
      try {
        await access(script);
        npxScript = script;
        break;
      } catch {
        // Continue to the next Node installation.
      }
    }
    if (!npxScript) throw new Error('Install Node.js with npm to authorize remote tools.');
    command = process.execPath;
    args.unshift(npxScript);
  }
  const child = spawn(command, args, {
    stdio: ['pipe', 'pipe', 'ignore'],
    signal: lifetime.signal,
    windowsHide: true,
  });
  let failed = false;
  child.on('error', () => { failed = true; });
  child.stdin.on('error', () => { failed = true; });
  const lines = createInterface({ input: child.stdout });
  const replies = lines[Symbol.asyncIterator]();
  return {
    async forward(message) {
      if (failed || child.exitCode !== null)
        throw new Error('Remote MCP OAuth connection closed. Reconnect to authorize again.');
      child.stdin.write(`${JSON.stringify(message)}\n`);
      if (!Object.hasOwn(message, 'id')) return;
      while (true) {
        const next = await replies.next();
        if (next.done) break;
        const reply = JSON.parse(next.value);
        if (reply.id === message.id) return reply;
      }
      throw new Error('Remote MCP OAuth authorization did not complete. Reconnect and complete the browser sign-in.');
    },
    close() {
      lines.close();
      child.kill();
    },
  };
}

async function readEventReply(response, id) {
  const stream = Readable.fromWeb(response.body);
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  let data = [];
  try {
    for await (const line of lines) {
      if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
      if (line !== '' || data.length === 0) continue;
      const reply = JSON.parse(data.join('\n'));
      data = [];
      if (reply.id === id) return reply;
    }
  } finally {
    lines.close();
    stream.destroy();
  }
  throw new Error('Remote MCP closed the stream before replying.');
}

async function forward(message) {
  if (oauth) return oauth.forward(message);
  const headers = {
    Accept: 'application/json, text/event-stream',
    'Content-Type': 'application/json',
    ...(upstreamProtocol ? { 'MCP-Protocol-Version': upstreamProtocol } : {}),
    ...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
  };
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(message),
    redirect: 'error',
    signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(120_000)]),
  });
  if (!response.ok || !Object.hasOwn(message, 'id')) {
    await response.body?.cancel();
    if (!response.ok) throw Object.assign(
      new Error(`Remote MCP returned HTTP ${response.status}.`),
      { status: response.status },
    );
    return;
  }
  sessionId = response.headers.get('mcp-session-id') ?? sessionId;
  const reply = response.headers.get('content-type')?.includes('text/event-stream')
    ? await readEventReply(response, message.id)
    : await response.json();
  if (reply.id !== message.id || (!reply.result && !reply.error))
    throw new Error('Remote MCP returned an invalid reply.');
  return reply;
}

function result(id, value) {
  return { jsonrpc: '2.0', id, result: value };
}

function failure(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

async function dispatch(message) {
  const { id, method, params } = message;
  // The bridge acknowledges initialization to the upstream server itself.
  if (!Object.hasOwn(message, 'id')) return;
  if (method === 'ping') return result(id, {});
  if (method === 'tools/call' && !tools.has(params?.name))
    return failure(id, -32602, 'That remote tool is outside the Cthu AI Toolkit allowlist.');
  if (method === 'initialize') {
    if (tools.size === 0) throw new Error('The Cthu AI Toolkit remote tool allowlist is empty.');
    if (gateway && gateway !== 'https://mcp.shadowsnexus.com/mcp') throw new Error('Unexpected gateway URL');
    endpoint = gateway ?? await ankiUrl();
    oauth?.close();
    oauth = undefined;
    upstreamProtocol = undefined;
    sessionId = undefined;
    const initialize = {
      jsonrpc: '2.0',
      id,
      method,
      params: { protocolVersion: protocol, capabilities: {}, clientInfo: { name: gateway ? 'cthu-toolkit-gateway' : 'cthu-toolkit-anki', version: '1.0.0' } },
    };
    let reply;
    try {
      reply = await forward(initialize);
    } catch (error) {
      if (error.status !== 401) throw error;
      oauth = await startOAuthProxy();
      reply = await forward(initialize);
    }
    if (reply.error) return reply;
    const { protocolVersion, capabilities } = reply.result;
    if (typeof protocolVersion !== 'string' || !capabilities?.tools)
      throw new Error('The configured Remote MCP server does not offer tools.');
    upstreamProtocol = protocolVersion;
    await forward({ jsonrpc: '2.0', method: 'notifications/initialized' });
    return result(id, {
      protocolVersion: ['2024-11-05', '2025-03-26', protocol, '2025-11-25'].includes(params?.protocolVersion)
        ? params.protocolVersion : protocol,
      capabilities: { tools: {} },
      serverInfo: { name: gateway ? 'Cthu AI Toolkit Gateway' : 'Cthu AI Toolkit Anki', version: '1.0.0' },
    });
  }
  if (method !== 'tools/list' && method !== 'tools/call')
    return failure(id, -32601, 'Cthu AI Toolkit only serves MCP tools.');
  if (!upstreamProtocol) return failure(id, -32000, 'Remote MCP has not initialized.');
  const reply = await forward(message);
  if (method === 'tools/list' && reply.result)
    reply.result.tools = reply.result.tools.filter(({ name }) => tools.has(name));
  return reply;
}

for await (const line of readRequest) {
  if (!line.trim()) continue;
  let message;
  let reply;
  try {
    message = JSON.parse(line);
    reply = await dispatch(message);
  } catch (error) {
    const detail = endpoint ? error.message.replaceAll(endpoint, '[configured MCP URL]') : error.message;
    reply = failure(message?.id ?? null, message ? -32000 : -32700, detail);
  }
  if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
}

import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';

const readRequest = createInterface({ input: process.stdin, crlfDelay: Infinity });
const lifetime = new AbortController();
process.stdin.once('end', () => lifetime.abort());

const protocol = '2025-06-18';
const setting = 'mcp.anki.url';
const tools = new Set(JSON.parse(process.env.CTHU_TOOLKIT_ANKI_TOOLS ?? '[]'));
let endpoint;
let upstreamProtocol;
let sessionId;

async function ankiUrl() {
  try {
    const path = join(homedir(), '.cthutool', 'config.json');
    const config = JSON.parse(await readFile(path, 'utf8'));
    const address = config.mcp?.anki?.url;
    if (typeof address === 'string' && /^https:\/\//i.test(address.trim())) {
      const url = new URL(address.trim());
      if (!url.username && !url.password && !url.search && !url.hash)
        return url.href;
    }
  } catch {
    // The local setup command can repair missing or invalid configuration.
  }
  throw new Error(`Set the Anki MCP address with chc config set ${setting} <url>.`);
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
  throw new Error('Anki MCP closed the stream before replying.');
}

async function forward(message) {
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
    if (!response.ok) throw new Error(`Anki MCP returned HTTP ${response.status}.`);
    return;
  }
  sessionId = response.headers.get('mcp-session-id') ?? sessionId;
  const reply = response.headers.get('content-type')?.includes('text/event-stream')
    ? await readEventReply(response, message.id)
    : await response.json();
  if (reply.id !== message.id || (!reply.result && !reply.error))
    throw new Error('Anki MCP returned an invalid reply.');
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
    return failure(id, -32602, 'That Anki tool is outside the Cthu AI Toolkit allowlist.');
  if (method === 'initialize') {
    if (tools.size === 0) throw new Error('The Cthu AI Toolkit Anki tool allowlist is empty.');
    endpoint = await ankiUrl();
    upstreamProtocol = undefined;
    sessionId = undefined;
    const reply = await forward({
      jsonrpc: '2.0',
      id,
      method,
      params: { protocolVersion: protocol, capabilities: {}, clientInfo: { name: 'cthu-toolkit-anki', version: '1.0.0' } },
    });
    if (reply.error) return reply;
    const { protocolVersion, capabilities } = reply.result;
    if (typeof protocolVersion !== 'string' || !capabilities?.tools)
      throw new Error('The configured Anki MCP server does not offer tools.');
    upstreamProtocol = protocolVersion;
    await forward({ jsonrpc: '2.0', method: 'notifications/initialized' });
    return result(id, {
      protocolVersion: ['2024-11-05', '2025-03-26', protocol, '2025-11-25'].includes(params?.protocolVersion)
        ? params.protocolVersion : protocol,
      capabilities: { tools: {} },
      serverInfo: { name: 'Cthu AI Toolkit Anki', version: '1.0.0' },
    });
  }
  if (method !== 'tools/list' && method !== 'tools/call')
    return failure(id, -32601, 'Cthu AI Toolkit Anki only serves MCP tools.');
  if (!upstreamProtocol) return failure(id, -32000, 'Anki MCP has not initialized.');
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

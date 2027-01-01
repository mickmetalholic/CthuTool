import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createAnkiRouter } from './anki.mjs';
import { createMarkdownRouter } from './markdown.mjs';

// A public tools/list snapshot keeps discovery independent of the LAN, npm and OAuth.
const catalog = JSON.parse(
  readFileSync(new URL('./tools.json', import.meta.url), 'utf8'),
);
const allowed = new Set(
  JSON.parse(process.env.CTHU_TOOLKIT_GATEWAY_TOOLS ?? 'null') ??
    catalog.map((t) => t.name),
);
const tools = catalog.filter((t) => allowed.has(t.name));
const byName = new Map(tools.map((t) => [t.name, t]));
if (byName.size !== allowed.size || tools.length !== allowed.size)
  throw new Error('Invalid cthu tool catalog');
process.env.CTHU_TOOLKIT_GATEWAY_TOOLS ??= JSON.stringify([...allowed]);
process.env.CTHU_TOOLKIT_GATEWAY_URL ??= 'https://mcp.shadowsnexus.com/mcp';

function valid(schema, value) {
  if (schema.anyOf) return schema.anyOf.some((s) => valid(s, value));
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (Object.hasOwn(schema, 'const') && value !== schema.const) return false;
  switch (schema.type) {
    case 'object':
      return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        (schema.required ?? []).every((k) => Object.hasOwn(value, k)) &&
        Object.entries(value).every(([k, v]) => {
          const rule = Object.hasOwn(schema.properties ?? {}, k)
            ? schema.properties[k]
            : schema.additionalProperties;
          return rule !== false && valid(rule ?? {}, v);
        })
      );
    case 'array':
      return (
        Array.isArray(value) && value.every((v) => valid(schema.items ?? {}, v))
      );
    case 'integer':
      return (
        Number.isSafeInteger(value) &&
        value >= (schema.minimum ?? -Infinity) &&
        value > (schema.exclusiveMinimum ?? -Infinity) &&
        value <= (schema.maximum ?? Infinity)
      );
    case 'null':
      return value === null;
    case undefined:
      return true;
    default:
      return typeof value === schema.type;
  }
}

let sequence = 0,
  connected = false;
async function remote(name, args) {
  if (!byName.has(name)) throw new Error('Tool not enabled.');
  const { dispatch } = await import('./bridge.mjs');
  async function send(method, params) {
    const reply = await dispatch({
      jsonrpc: '2.0',
      id: ++sequence,
      method,
      params,
    });
    if (reply.error) throw new Error(reply.error.message);
    return reply.result;
  }
  try {
    if (!connected) {
      await send('initialize', { protocolVersion: '2025-06-18' });
      connected = true;
    }
    const result = await send('tools/call', { name, arguments: args });
    if (result.isError)
      throw new Error(
        result.content?.[0]?.text || 'Gateway refused the request.',
      );
    return { ...result, _meta: { ...result._meta, 'cthu/source': 'remote' } };
  } catch (error) {
    // Reconnect on the next call. Never retry a possibly completed write.
    connected = false;
    throw error;
  }
}

function local(name, value, meta = {}) {
  const output = byName.get(name).outputSchema;
  const structuredContent = output?.properties?.result
    ? { result: value }
    : value;
  return {
    content: [
      {
        type: 'text',
        text: typeof value === 'string' ? value : JSON.stringify(value),
      },
    ],
    ...(output ? { structuredContent } : {}),
    _meta: { 'cthu/source': 'local', ...meta },
  };
}
const anki = createAnkiRouter({ local, remote });
const markdown = createMarkdownRouter({ local, remote });

async function respond({ method, params }) {
  if (method === 'initialize') {
    const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
    return {
      result: {
        protocolVersion: versions.includes(params?.protocolVersion)
          ? params.protocolVersion
          : versions[1],
        capabilities: { tools: {} },
        serverInfo: { name: 'cthu', version: '0.5.0' },
        instructions:
          'Use the named tools directly. Check Anki sync first. Keep the same source for verification. Never replay an uncertain write.',
      },
    };
  }
  if (method === 'ping') return { result: {} };
  if (method === 'tools/list') return { result: { tools } };
  if (method !== 'tools/call')
    return { error: { code: -32601, message: 'Method not found' } };
  try {
    const { name, arguments: args = {} } = params ?? {};
    const tool = byName.get(name);
    if (!tool || !valid(tool.inputSchema, args))
      throw new Error('Unknown tool or invalid arguments. Check tools/list.');
    return {
      result: await (name.startsWith('anki_') ? anki : markdown)(name, args),
    };
  } catch (error) {
    const text = error.code
      ? 'Local I/O failed. Check the selected source before retrying.'
      : error.message;
    return { result: { isError: true, content: [{ type: 'text', text }] } };
  }
}

// Serial dispatch keeps preflight, mutation and post-write sync together.
for await (const line of createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
})) {
  if (!line.trim()) continue;
  let request;
  try {
    request = JSON.parse(line);
  } catch {}
  if (request && !Object.hasOwn(request, 'id')) continue;
  const reply =
    request?.jsonrpc === '2.0'
      ? await respond(request)
      : {
          error: {
            code: request ? -32600 : -32700,
            message: 'Invalid JSON-RPC request',
          },
        };
  process.stdout.write(
    JSON.stringify({ jsonrpc: '2.0', id: request?.id ?? null, ...reply }) +
      '\n',
  );
}

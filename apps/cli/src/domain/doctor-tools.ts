import { readFile, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { callLocal, graphTools } from '../../../../ai-toolkit/logseq/local.mjs';
import type { DotfilesSystem } from '../infra/dotfiles/system';

import { checkBearerMcp } from './bearer-mcp.mjs';
import type { LogseqServer } from './logseq-mcp';

export type ReadCheck = {
  tools: string[];
  verified?: string;
  issue?: string;
  evidence?: string;
};

export function toolDetail(check: ReadCheck) {
  return [
    check.verified ? `Verified read: ${check.verified}` : undefined,
    check.evidence,
    check.tools.length
      ? `Discovered tools (${check.tools.length}): ${check.tools.join(', ')}`
      : undefined,
  ]
    .filter(Boolean)
    .join('\n');
}

// Never surface tool payloads, note names or remote error text in diagnostics.
function readToolData(result: unknown): unknown {
  if (!result || typeof result !== 'object') return;
  const reply = result as {
    isError?: unknown;
    structuredContent?: unknown;
    content?: unknown;
  };
  if ('error' in reply) return;
  if (reply.isError !== undefined && reply.isError !== false) return;
  if (reply.structuredContent !== undefined) return reply.structuredContent;
  if (!Array.isArray(reply.content)) return;
  const text = reply.content.find((part) => part?.type === 'text')?.text;
  if (typeof text !== 'string') return;
  try {
    return JSON.parse(text);
  } catch {
    return;
  }
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value))
    return value as Record<string, unknown>;
}

export async function verifyRead(
  service: 'anki' | 'obsidian' | 'logseq',
  tools: string[],
  call: (name: string, args: Record<string, unknown>) => Promise<unknown>,
): Promise<ReadCheck> {
  // Only these known read operations may be called, regardless of server hints.
  const candidates =
    service === 'anki'
      ? ['get_deck_names']
      : service === 'obsidian'
        ? ['vault_list']
        : ['list_notes', 'list_pages', 'get_graph_info'];
  const name = candidates.find((tool) => tools.includes(tool));
  if (!name)
    return { tools, issue: `Missing read tool: ${candidates.join(' or ')}` };
  let data: unknown;
  try {
    data = readToolData(await call(name, {}));
  } catch {
    return { tools, issue: `Tool request failed: ${name}` };
  }
  const value = record(data);
  const invalid = {
    tools,
    issue: `${name} returned an error or unexpected result`,
  };
  if (data == null || value?.error || value?.success === false) return invalid;
  if (service === 'anki') {
    const decks = Array.isArray(data)
      ? data
      : (value?.decks ?? value?.deck_names ?? value?.result);
    if (!Array.isArray(decks) || decks.some((deck) => typeof deck !== 'string'))
      return invalid;
    return { tools, verified: name, evidence: 'Deck list readable' };
  }
  if (name === 'get_graph_info') {
    return value &&
      [value.name, value.graph, value.graphName].some(
        (field) => typeof field === 'string' && field.trim(),
      )
      ? { tools, verified: name }
      : invalid;
  }
  const items = Array.isArray(data)
    ? data
    : (value?.files ??
      value?.pages ??
      value?.notes ??
      value?.items ??
      (name === 'list_notes' ? value?.result : undefined));
  if (!Array.isArray(items)) return invalid;
  if (items.some((item) => typeof item !== 'string' && !record(item)))
    return invalid;
  if (service === 'obsidian') {
    const missing = ['vault_read', 'search_simple'].filter(
      (tool) => !tools.includes(tool),
    );
    if (missing.length)
      return {
        tools,
        verified: name,
        issue: `Missing vault tools: ${missing.join(', ')}`,
      };
  }
  return { tools, verified: name, evidence: `${items.length} entries listed` };
}

export async function probeVault(
  kind: 'obsidian' | 'logseq',
  url: string,
  key: string,
  label: string,
  command: string,
): Promise<ReadCheck> {
  let result: ReadCheck | undefined;
  try {
    await checkBearerMcp(
      { url, label, command, listTools: kind === 'logseq' },
      key,
      AbortSignal.timeout(10_000),
      async (names, call) => {
        const tools = names.filter(
          (name) => /^[A-Za-z0-9_.-]{1,128}$/.test(name) && !name.includes(key),
        );
        result = await verifyRead(kind, tools, call);
      },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('rejected the API key')
    )
      throw error;
    const issue =
      error instanceof Error && error.message.includes('tool')
        ? 'MCP tool discovery failed'
        : 'MCP connection or initialization failed';
    if (
      error instanceof Error &&
      /timeout|timed out|aborted/i.test(error.message)
    )
      return { tools: [], issue: 'MCP request timed out' };
    const http =
      error instanceof Error
        ? error.message.match(/HTTP (\d{3})\b/)?.[1]
        : undefined;
    if (http) return { tools: [], issue: `MCP returned HTTP ${http}` };
    if (error instanceof Error && /certificate/.test(error.message))
      return { tools: [], issue: 'TLS certificate rejected' };
    return { tools: [], issue };
  }
  return result ?? { tools: [], issue: 'MCP tool discovery failed' };
}

export async function probeLocalGraph(
  server: LogseqServer,
  root: string,
): Promise<ReadCheck> {
  const tools = graphTools(server.graph).map((tool) => tool.name);
  const paths = await callLocal({ root, graph: server.graph }, 'list_notes');
  if (!Array.isArray(paths)) throw new Error('Graph listing failed');
  return {
    tools,
    verified: 'list_notes',
    evidence: `Local Markdown · ${paths.length} notes · Cloud sync unverified`,
  };
}

async function runStdio(
  root: string,
  name: string,
  system: DotfilesSystem,
  uri?: string,
) {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Invalid server name');
  const directory = join(root, 'mcp', name);
  const entry = join(directory, 'server.mjs');
  if (
    (await realpath(entry)) !==
    join(await realpath(root), 'mcp', name, 'server.mjs')
  )
    throw new Error('Invalid stdio server path');
  const input = [
    {
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'chc-doctor', version: '1.0' },
      },
    },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    ...(uri ? [{ id: 3, method: 'resources/read', params: { uri } }] : []),
  ]
    .map((message) => JSON.stringify({ jsonrpc: '2.0', ...message }))
    .join('\n');
  const result = await system.run(process.execPath, [entry], {
    input: `${input}\n`,
    timeoutMs: 5000,
  });
  if (result.code !== 0) throw new Error('Server failed');
  const messages = result.stdout
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  const [init, list, resource] = [1, 2, 3].map((id) =>
    messages.find((message) => message.id === id),
  );
  if (
    !init?.result?.capabilities?.tools ||
    init.id !== 1 ||
    list?.id !== 2 ||
    !Array.isArray(list.result?.tools)
  )
    throw new Error('Missing local tools');
  const tools: string[] = list.result.tools.map(
    (tool: { name: string }) => tool.name,
  );
  if (
    !tools.length ||
    tools.some(
      (name) =>
        typeof name !== 'string' || !/^[A-Za-z0-9_.-]{1,128}$/.test(name),
    )
  )
    throw new Error('Invalid tools');
  return { tools, resource };
}

export async function localAnkiTools(root: string, system: DotfilesSystem) {
  const { tools } = await runStdio(root, 'anki-local', system);
  if (
    !['anki_local_begin', 'anki_local_read'].every((name) =>
      tools.includes(name),
    )
  )
    throw new Error('Incomplete local Anki bridge');
  return tools;
}

// Exercise the bundled display servers over stdio, without presenting a card.
export async function probePanel(
  root: string,
  name: string,
  system: DotfilesSystem,
): Promise<ReadCheck> {
  const directory = join(root, 'mcp', name);
  const server = parse(await readFile(join(directory, 'mcp.yaml'), 'utf8'));
  if (
    server.transport !== 'stdio' ||
    server.entry !== 'server.mjs' ||
    typeof server.tool !== 'string' ||
    !/^[a-zA-Z0-9_-]+$/.test(server.tool) ||
    !server.resources?.length
  )
    throw new Error('Invalid panel declaration');
  const uri = `ui://${server.tool.replace(/_present$/, '').replaceAll('_', '-')}/${server.resources[0]}`;

  const { tools, resource } = await runStdio(root, name, system, uri);
  if (!tools.includes(server.tool)) throw new Error('Missing panel tool');
  const content = resource?.result?.contents?.[0];
  if (
    resource?.id !== 3 ||
    content?.uri !== uri ||
    typeof content.text !== 'string' ||
    !content.text.trim()
  )
    return { tools, issue: 'Panel resource unavailable' };
  return {
    tools,
    verified: 'resources/read',
    evidence:
      'Bundled stdio MCP · UI resource loaded. Host rendering unverified.',
  };
}

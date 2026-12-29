import type { HttpFetch } from '../infra/dotfiles/system';

import { type ReadCheck, verifyRead } from './doctor-tools';

export type AnkiLocalProbe = 'connected' | 'offline' | 'unsupported' | 'failed';
export type AnkiRemoteProbe =
  | ReadCheck
  | 'oauth_required'
  | 'auth_required'
  | 'incompatible'
  | 'failed';

const protocol = '2025-06-18';

export async function probeLocalAnki(
  url: string,
  request: HttpFetch = fetch,
): Promise<AnkiLocalProbe> {
  try {
    const signal = AbortSignal.timeout(5_000);
    const response = await request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'collection.get',
        params: {},
      }),
      redirect: 'error',
      signal,
    });
    if (response.status === 404) {
      await response.body?.cancel();
      return 'unsupported';
    }
    if (!response.ok) {
      await response.body?.cancel();
      return 'failed';
    }
    const reply = await response.json();
    if (reply?.jsonrpc !== '2.0' || reply.id !== 1) return 'unsupported';
    if (
      reply.error ||
      !reply.result?.profile ||
      !reply.result.session ||
      typeof reply.result.profile !== 'string' ||
      typeof reply.result.session !== 'string'
    )
      return 'failed';
    const decks = await request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'decks.list',
        params: { session: reply.result.session },
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!decks.ok) {
      await decks.body?.cancel();
      return 'failed';
    }
    const data = await decks.json();
    return data?.jsonrpc === '2.0' &&
      data.id === 2 &&
      !data.error &&
      (Array.isArray(data.result) || Array.isArray(data.result?.decks))
      ? 'connected'
      : 'failed';
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    const code = (cause as NodeJS.ErrnoException | undefined)?.code;
    return code === 'ECONNREFUSED' ? 'offline' : 'failed';
  }
}

async function readMcpReply(response: Response, id: number): Promise<unknown> {
  if (!response.headers.get('content-type')?.includes('text/event-stream'))
    return response.json();
  const reader = response.body?.getReader();
  if (!reader) throw new Error('MCP returned no response');
  const decoder = new TextDecoder();
  let pending = '';
  let data: string[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      if (pending.length > 1024 * 1024)
        throw new Error('MCP response too large');
      let lineEnd = pending.indexOf('\n');
      while (lineEnd !== -1) {
        const line = pending.slice(0, lineEnd).replace(/\r$/, '');
        pending = pending.slice(lineEnd + 1);
        if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
        else if (!line && data.length) {
          const reply = JSON.parse(data.join('\n'));
          data = [];
          if (reply.id === id) return reply;
        }
        lineEnd = pending.indexOf('\n');
      }
    }
    throw new Error('MCP closed before a response');
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export function probeRemoteAnki(
  url: string,
  request: HttpFetch = fetch,
  enabledTools?: readonly string[],
) {
  return probeRemoteTools(url, request, enabledTools, 'anki');
}

/** Gateway discovery never invokes tools or initiates OAuth. */
export function probeGateway(
  url: string,
  request: HttpFetch,
  expected: readonly string[],
) {
  return probeRemoteTools(url, request, expected, 'gateway');
}
async function probeRemoteTools(
  url: string,
  request: HttpFetch = fetch,
  enabledTools: readonly string[] | undefined,
  kind: 'gateway' | 'anki',
): Promise<AnkiRemoteProbe> {
  const signal = AbortSignal.timeout(10_000);
  const headers: Record<string, string> = {
    Accept: 'application/json, text/event-stream',
    'Content-Type': 'application/json',
  };
  const send = (message: Record<string, unknown>, method = 'POST') =>
    request(url, {
      method,
      headers,
      ...(method === 'POST'
        ? { body: JSON.stringify({ jsonrpc: '2.0', ...message }) }
        : {}),
      redirect: 'error',
      signal,
    });
  try {
    const response = await send({
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: protocol,
        capabilities: {},
        clientInfo: { name: 'chc-doctor', version: '1.0.0' },
      },
    });
    if (response.status === 401 || response.status === 403) {
      const challenge = response.headers.get('www-authenticate') ?? '';
      await response.body?.cancel();
      return /resource_metadata\s*=|authorization_uri\s*=/i.test(challenge)
        ? 'oauth_required'
        : 'auth_required';
    }
    if (!response.ok) {
      await response.body?.cancel();
      return 'failed';
    }
    const session = response.headers.get('mcp-session-id');
    if (session) headers['Mcp-Session-Id'] = session;
    const initialized = (await readMcpReply(response, 1)) as {
      id?: unknown;
      result?: {
        protocolVersion?: unknown;
        capabilities?: { tools?: unknown };
      };
    };
    if (
      initialized.id !== 1 ||
      typeof initialized.result?.protocolVersion !== 'string' ||
      !initialized.result.capabilities?.tools
    )
      return 'incompatible';
    headers['MCP-Protocol-Version'] = initialized.result.protocolVersion;
    const notification = await send({ method: 'notifications/initialized' });
    await notification.body?.cancel();
    if (!notification.ok) return 'failed';
    let id = 1;
    const names = new Set<string>();
    async function rpc(method: string, params: object) {
      const response = await send({ id: ++id, method, params });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error('MCP request failed');
      }
      const reply = (await readMcpReply(response, id)) as {
        id?: unknown;
        error?: unknown;
        result?: { tools?: { name?: unknown }[]; nextCursor?: unknown };
      };
      if (reply?.id !== id || reply.error || !reply.result)
        throw new Error('Invalid MCP reply');
      return reply.result;
    }
    let cursor: string | undefined;
    for (let page = 0; page < 16; page++) {
      const { tools, nextCursor } = await rpc(
        'tools/list',
        cursor ? { cursor } : {},
      );
      if (!Array.isArray(tools)) return 'incompatible';
      for (const tool of tools) {
        if (
          typeof tool?.name !== 'string' ||
          !/^[a-zA-Z0-9_.-]{1,128}$/.test(tool.name)
        )
          return 'incompatible';
        if (
          kind === 'gateway' ||
          !enabledTools ||
          enabledTools.includes(tool.name)
        )
          names.add(tool.name);
      }
      if (nextCursor == null || nextCursor === '') {
        if (kind === 'gateway') {
          if (
            !enabledTools?.length ||
            names.size !== enabledTools.length ||
            enabledTools.some((name) => !names.has(name))
          )
            return 'incompatible';
          return {
            tools: [...names],
            verified: 'tools/list',
            evidence:
              'Gateway inventory matches the CthuAgent allowlist. No tools invoked.',
          };
        }
        return await verifyRead('anki', [...names], (name, args) =>
          rpc('tools/call', { name, arguments: args }),
        );
      }
      if (typeof nextCursor !== 'string' || nextCursor === cursor)
        return 'incompatible';
      cursor = nextCursor;
    }
    return 'incompatible';
  } catch {
    return 'failed';
  } finally {
    if (headers['Mcp-Session-Id']) {
      try {
        const response = await send({}, 'DELETE');
        await response.body?.cancel();
      } catch {
        // Session termination is optional; connection results are already known.
      }
    }
  }
}

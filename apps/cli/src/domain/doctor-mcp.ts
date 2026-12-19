import type { HttpFetch } from '../infra/dotfiles/system';

export type AnkiLocalProbe = 'connected' | 'offline' | 'unsupported' | 'failed';
export type AnkiRemoteProbe =
  | 'connected'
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
      signal: AbortSignal.timeout(5_000),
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
    return typeof reply.result?.profile === 'string' &&
      typeof reply.result?.session === 'string'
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

/** Verify MCP initialization and tool discovery without invoking any tool. */
export async function probeRemoteAnki(
  url: string,
  request: HttpFetch = fetch,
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
    const list = await send({ id: 2, method: 'tools/list', params: {} });
    if (!list.ok) {
      await list.body?.cancel();
      return 'failed';
    }
    const reply = (await readMcpReply(list, 2)) as {
      id?: unknown;
      result?: { tools?: { name?: unknown }[] };
    };
    const names = reply.result?.tools?.map(({ name }) => name) ?? [];
    return reply.id === 2 &&
      names.includes('sync') &&
      names.includes('get_sync_status')
      ? 'connected'
      : 'incompatible';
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

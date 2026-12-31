import { createApiClient } from '@cthutool/api-client';
import { z } from 'zod';
import { type Snapshot, unavailable } from './status';

const readiness = z.object({
  status: z.enum(['ready', 'unavailable']),
  checks: z.object({
    database: z.object({ status: z.enum(['ok', 'unavailable']) }).optional(),
  }),
});
function api() {
  return createApiClient(process.env.API_BASE_URL || 'http://127.0.0.1:8080');
}
export async function readStatus(
  requestId?: string,
  correlationId?: string,
): Promise<Snapshot> {
  const id =
    [requestId, correlationId].find(
      (value) => value && /^[a-zA-Z0-9][\w.:-]{0,127}$/.test(value),
    ) ?? crypto.randomUUID();
  const options = {
    headers: { 'X-Request-ID': id },
    signal: AbortSignal.timeout(2500),
  };
  const start = performance.now();
  const [live, ready] = await Promise.allSettled([
    api().GET('/health', options),
    api().GET('/health/ready', options),
  ]);
  const result = ready.status === 'fulfilled' ? ready.value : undefined;
  const parsed = readiness.safeParse(result?.data ?? result?.error).data;
  const database = parsed?.checks.database;
  const alive = live.status === 'fulfilled' && live.value.data?.status === 'ok';
  return {
    ...unavailable(id),
    diagnostics: process.env.WEB_DIAGNOSTICS === '1',
    live: alive ? 'ok' : 'failed',
    database: database
      ? database.status === 'ok'
        ? 'ok'
        : 'failed'
      : parsed?.status === 'ready'
        ? 'disabled'
        : 'unknown',
    ready:
      alive &&
      result?.response.status === 200 &&
      parsed?.status === 'ready' &&
      database?.status !== 'unavailable',
    latency: Math.round(performance.now() - start),
  };
}
export async function report(request: Request) {
  if (
    request.headers.get('origin') !== new URL(request.url).origin ||
    request.headers.get('x-cthutool-event') !== 'refresh'
  )
    return new Response(null, { status: 403 });
  if (process.env.WEB_DIAGNOSTICS !== '1')
    return new Response(null, { status: 204 });
  try {
    const result = await api().POST('/api/client-events', {
      body: {
        source: 'cthutool.web',
        level: 'info',
        event: 'status.refresh',
        message: 'Manual readiness check',
      },
      signal: AbortSignal.timeout(1500),
    });
    return new Response(null, { status: result.response.status });
  } catch {
    return new Response(null, { status: 503 });
  }
}

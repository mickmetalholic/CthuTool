import { createApiClient } from '@cthutool/api-client';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import type { Options, Report, Service } from './home';

const metric = z.number().nonnegative().optional();
const sample = z.object({
  time: z.number(),
  cpu: metric,
  memoryUsed: metric,
  memoryTotal: metric,
  diskUsed: metric,
  diskTotal: metric,
  read: metric,
  write: metric,
  rx: metric,
  tx: metric,
});
const pod = z.object({ milliCores: metric, memoryBytes: metric });
const reportSchema: z.ZodType<Report> = z.object({
  current: sample.optional(),
  host: z.string(),
  hosts: z.array(z.string()),
  history: z.array(sample),
  cores: z.array(z.number()),
  pods: z.array(
    pod.extend({
      name: z.string(),
      namespace: z.string(),
      history: z.array(pod.extend({ time: z.number() })).optional(),
    }),
  ),
});
const linkSchema: z.ZodType<Service> = z.object({
  name: z.string(),
  group: z.string(),
  state: z.enum(['unchecked', 'reachable', 'unreachable', 'pending']),
  href: z.url({ protocol: /^https?$/ }),
  latencyMs: metric,
});

function connection() {
  const id = crypto.randomUUID();
  setResponseHeader('Cache-Control', 'no-store');
  setResponseHeader('X-Request-ID', id);
  return {
    id,
    api: createApiClient(process.env.API_BASE_URL || 'http://127.0.0.1:8080'),
    options: {
      headers: { 'X-Request-ID': id },
      signal: AbortSignal.timeout(2500),
    },
  };
}
export async function links() {
  const { api, options, id } = connection();
  const res = await api.GET('/api/v1/home', options).catch(() => null);
  if (!Array.isArray(res?.data)) return { id, services: null };
  return {
    id,
    services: res.data.flatMap((row) => {
      const parsed = linkSchema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    }),
  };
}
export async function resources(query: Options) {
  const { api, options, id } = connection();
  const res = await api
    .GET('/api/v1/monitor', { ...options, params: { query } })
    .catch(() => null);
  return { id, report: reportSchema.safeParse(res?.data).data ?? null };
}

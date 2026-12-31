import type { components } from '@cthutool/api-client';
import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export type Service = components['schemas']['ServiceLink'];
export type Report = components['schemas']['ResourceReport'];
export type Sample = components['schemas']['Sample'];
const options = z.object({
  host: z.string().max(128).optional(),
  minutes: z.literal([5, 15, 60, 1440]).optional(),
});
export type Options = z.infer<typeof options>;
const getLinks = createServerFn({ method: 'GET' }).handler(async () => {
  const { links } = await import('./home.server');
  return links();
});
const getReport = createServerFn({ method: 'GET' })
  .validator(options)
  .handler(async ({ data }) => {
    const { resources } = await import('./home.server');
    return resources(data);
  });
export const linksQuery = queryOptions({
  queryKey: ['home'],
  queryFn: () => getLinks().catch(() => ({ services: null, id: '' })),
  retry: false,
  staleTime: 10000,
  refetchInterval: 30000,
  networkMode: 'always',
});
export const reportQuery = (data: Options) =>
  queryOptions({
    queryKey: ['monitor', data],
    queryFn: () => getReport({ data }).catch(() => ({ report: null, id: '' })),
    retry: false,
    refetchInterval: 5000,
    networkMode: 'always',
  });

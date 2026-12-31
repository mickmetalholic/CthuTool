import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import {
  getRequestHeader,
  setResponseHeader,
} from '@tanstack/react-start/server';
import { unavailable } from './status';

const status = createServerFn({ method: 'GET' }).handler(async () => {
  const { readStatus } = await import('../lib/api.server');
  const snapshot = await readStatus(
    getRequestHeader('x-request-id'),
    getRequestHeader('x-correlation-id'),
  );
  setResponseHeader('Cache-Control', 'no-store');
  setResponseHeader('X-Request-ID', snapshot.id);
  return snapshot;
});
export const statusQuery = queryOptions({
  queryKey: ['status'],
  queryFn: () => status().catch(() => unavailable()),
  staleTime: 15000,
  retry: false,
  networkMode: 'always',
});

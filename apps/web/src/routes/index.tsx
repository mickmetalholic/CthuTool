import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import {
  getRequestHeader,
  setResponseHeader,
} from '@tanstack/react-start/server';
import { useState } from 'react';
import { Dashboard } from '../components/dashboard';
import { unavailable } from '../lib/status';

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
const options = queryOptions({
  queryKey: ['status'],
  queryFn: () => status().catch(() => unavailable()),
  staleTime: 15000,
  retry: false,
  networkMode: 'always',
});
export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  component: Home,
});
function Home() {
  const [paused, setPaused] = useState(false);
  const { data, isFetching, refetch } = useSuspenseQuery({
    ...options,
    refetchInterval: paused ? false : 30000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: !paused,
  });
  function refresh() {
    void refetch();
    if (!data.diagnostics) return;
    void fetch('/api/diagnostics', {
      method: 'POST',
      headers: { 'X-CthuTool-Event': 'refresh' },
    }).catch(() => undefined);
  }
  return (
    <Dashboard
      snapshot={data}
      busy={isFetching}
      refresh={refresh}
      paused={paused}
      toggle={() => setPaused(!paused)}
    />
  );
}

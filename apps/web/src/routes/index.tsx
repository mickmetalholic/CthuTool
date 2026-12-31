import { createFileRoute } from '@tanstack/react-router';
import { Homepage } from '../components/homepage';
import { linksQuery } from '../lib/home';
import { statusQuery } from '../lib/status-query';
export const Route = createFileRoute('/')({
  validateSearch: ({ panel }): { panel?: 'monitor' | 'status' } =>
    panel === 'monitor' || panel === 'status' ? { panel } : {},
  loaderDeps: ({ search }) => ({ status: search.panel === 'status' }),
  loader: async ({ context: { queryClient }, deps }) => {
    await Promise.all([
      queryClient.ensureQueryData(linksQuery),
      deps.status && import.meta.env.SSR
        ? queryClient.ensureQueryData(statusQuery)
        : undefined,
    ]);
  },
  component: Homepage,
});

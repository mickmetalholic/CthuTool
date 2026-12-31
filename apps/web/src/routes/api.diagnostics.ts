import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/diagnostics')({
  server: {
    handlers: {
      POST: async ({ request }) =>
        (await import('../lib/api.server')).report(request),
    },
  },
});

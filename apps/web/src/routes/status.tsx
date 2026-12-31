import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route = createFileRoute('/status')({
  beforeLoad: () => {
    throw redirect({ to: '/', search: { panel: 'status' }, replace: true });
  },
});

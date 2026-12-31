import type { QueryClient } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import css from '../styles.css?url';
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width,initial-scale=1' },
        { title: '服务状态 · CthuTool' },
      ],
      links: [{ rel: 'stylesheet', href: css }],
    }),
    shellComponent: ({ children }: { children: ReactNode }) => (
      <html lang="zh-CN">
        <head>
          <HeadContent />
        </head>
        <body>
          {children}
          <Scripts />
        </body>
      </html>
    ),
  },
);

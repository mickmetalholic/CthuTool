# Web console and BFF

For [work item 04](README.md), build a new `apps/web` using React, strict
TypeScript, TanStack Start, Router and Query. Use Vite with Nitro on Node.js
for the production image. Validate the production server and assets in a
container in addition to the development server.

## Data flow

- Route loaders coordinate navigation. Query owns remote data, refresh and
  invalidation. Give each server render a fresh QueryClient.
- Server Functions call the generated TypeScript client inside the BFF.
  Keep the internal Go URL and service credentials out of browser bundles.
- Keep search, sort and paging in route state. Use React state for local UI.
  Add a shared store only when distinct views actually share transient state.
- Load readiness through the BFF. Show an unavailable state on a timeout
  or HTTP 503. Let the operator retry without reloading the page.
  Preserve request correlation and safe error messages. Keep remote
  diagnostic reporting opt-in and route it through the BFF.

## UI and checks

Start with Tailwind CSS, shadcn/ui, Base UI and Lucide in the Web workspace.
Introduce TanStack Form, Table and Virtual as specific screens require them.
Extract a shared UI package when another application needs the components.

Use Vitest for view logic and Playwright for browser journeys. Exercise
SSR hydration, retries after a failed request, and isolation between
requests. Verify that an untrusted origin cannot submit a state change.

See [future features](features.md) for possible screens.

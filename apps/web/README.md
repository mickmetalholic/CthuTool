# CthuTool Web

Use Node 26.15.1 and pnpm 9.15.4. Run `pnpm install --frozen-lockfile` from
the root. Run `pnpm dev:web` for both services and open http://localhost:3000.
Use `pnpm --filter @cthutool/web dev` for Web alone if the [Go API](../api/README.md)
is already running. Keep database settings in `apps/api/.env`.

See the [Shadowsnexus setup guide](HOMEPAGE.md) to import service links and
configure the resource monitor. The directory at `/` includes the resource monitor
and readiness checks as collapsible panels.

The TanStack Start server reads `API_BASE_URL` (default
`http://127.0.0.1:8080`). Its server function checks liveness and readiness
concurrently within a 2.5 second budget and returns a limited status snapshot.
Only the API needs database access. There is no login. Restrict ingress to
trusted devices and use TLS. Keep the API private.

The readiness panel shows Beijing time, the last 36 checks in this tab, and the duration
of the latest check. Expand a row for the request ID. Pause polling or retry
without navigation. Refreshing the document resets the in-memory history.
With `WEB_DIAGNOSTICS=1` the BFF forwards a fixed manual-refresh event on
same-origin requests. It ignores arbitrary browser payloads.

## Verification

Run these commands in this directory.

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

Set `E2E_DEV=1` to exercise Vite instead of Nitro.
The default Playwright suite uses a controllable HTTP fixture. For the live
suite, set `TEST_DATABASE_URL` to a disposable local PostgreSQL 18 database
using a TCP URL and run the API integration test first. Run `pnpm e2e` again.
The test proxies the API's database connection on loopback, disconnects it,
then restores it. Reserve ports 34761–34763 for these tests.

Use `pnpm start` after building for Nitro. Build the container from the
repository root with `docker build -f apps/web/Dockerfile -t cthutool-web .`.
Set `API_BASE_URL` to the private API origin when running containers.

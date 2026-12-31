# CthuTool API

## Local development

Use the [Codex desktop environment](../../.codex/README.md#local-web-development)
or run `pnpm dev:stack` at the repository root to start PostgreSQL, run
migrations and launch Web and Go together. The launcher expects local
Compose settings and preserves any existing `apps/api/.env`. From another
terminal in the same worktree, run `pnpm dev:stack:status` to check the
launcher, `pnpm dev:stack:restart` to restart or `pnpm dev:stack:stop` to stop
both watchers and PostgreSQL while keeping the data volume.

Use Go 1.27.5 (see `go.mod`). From the repository root run `pnpm dev:web`
to start both services, or `pnpm --filter @cthutool/api dev` for Go alone.
Go downloads the pinned Air watcher on first use. It watches Go, SQL and
local configuration files. Use `pnpm --filter @cthutool/api start` for a
single run without the watcher.
The default listener is `127.0.0.1:8080` (`API_ADDR`).
Keep this service private. The [Web BFF](../web/README.md) is the browser entry point.

See the [Shadowsnexus guide](../web/HOMEPAGE.md) for private service links,
host metrics and the optional Prometheus connection. The homepage and
monitor do not depend on PostgreSQL.

To use the bundled PostgreSQL 18 development service, start Docker and
run the following from the repository root in PowerShell.

```powershell
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
# Set POSTGRES_PASSWORD to a unique URL-safe value before the first startup.
pnpm db:up
pnpm db:migrate
pnpm dev:web
```

Compose binds PostgreSQL to loopback. Change `POSTGRES_PORT` before starting
if port 5432 is taken. The URL in the example expands the password and port
from the same file. `pnpm db:down` stops the database and preserves its
volume. PostgreSQL initializes the password only on first use of the volume.

Both the API and `pnpm db:migrate` read the API workspace's `.env`.
Explicit process variables take precedence. Keep credentials out of the
root and Web workspace. The real file is ignored by Git and Docker builds.
To use an existing server, set `DATABASE_URL` directly and skip Compose.
Verify the target before migrating. To run without persistence, omit the
file or leave `DATABASE_URL=` empty. A configured but unreachable database
will show as unavailable on the console.

## Database

Use an empty PostgreSQL 18 database with a dedicated owner. Pass its pgx connection
string as `DATABASE_URL` only to the API and migration job. Run
`pnpm --filter @cthutool/api migrate` once before rollout, or run the API image
with argument `migrate`. A repeated run applies only outstanding Goose migrations.
API startup never runs DDL. The initial migration creates the cthutool schema.
Goose keeps its history in `public.goose_db_version` across runs.
Use fixed-width migration numbers. Regenerate sqlc queries from the same SQL.

- With no URL, the API runs without persistence and readiness returns empty checks.
- With a URL, the readiness query must see the migrated schema within one second.
  A failed query returns 503. Liveness continues to return 200.
- The [contract](../../contracts/openapi/openapi.yaml) also covers metrics and
  diagnostic events. Logs include only safe fields. Configure
  `OTEL_EXPORTER_OTLP_ENDPOINT` or `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` for
  OTLP/HTTP. Set `OTEL_SDK_DISABLED=true` to disable tracing.

## Verification

Run `go test ./...`, `go vet ./...` and `node coverage.mjs`. For integration
tests, set `TEST_DATABASE_URL` to a disposable PostgreSQL 18 instance, then run
`pnpm test:integration`. This verifies real migrations, transaction rollback
and migration from an isolated test `.env`. Without the test URL, the database
tests skip. See [contract generation](../../contracts/openapi/README.md).

Build from the repository root with
`docker build -f apps/api/Dockerfile -t cthutool-api .`.
The image listens on container port 8080.

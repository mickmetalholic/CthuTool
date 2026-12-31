# Go API and persistence

## Operational baseline

The surviving interfaces were checked at `44f5a35`. [OpenAPI](../../contracts/openapi/openapi.yaml) and the executable tests own the current wire format.

| Interface | Behavior to preserve after Agent retirement |
| --- | --- |
| `GET /health` | HTTP 200 with `status: ok`, `service: backend` and an ISO timestamp, independent of dependencies. |
| `GET /health/ready` | HTTP 200 with `status: ready` and empty `checks` before database integration. Reserve HTTP 503 for a required dependency failure. |
| `GET /metrics` | Prometheus text with the `cthutool_backend_` prefix. Keep `http_requests_total`, `http_request_duration_seconds` and `readiness_status`. |
| `POST /api/client-events` | HTTP 202 with `accepted: true` and the request ID. Reject invalid events with 400, oversized events with 413 and excess traffic with 429. |

Return `X-Request-ID` on success and failure. Prefer a valid incoming
`X-Request-ID`, then `X-Correlation-ID`, then generate an identifier.
Keep identifiers, raw URLs and user input out of metric labels.

Client events require `source`, `level`, `event` and `message`. The current
limits are 16 KiB of serialized JSON and 120 accepted events per source and
client address per 60-second window per process. Preserve the error codes
`CLIENT_EVENT_INVALID`, `CLIENT_EVENT_PAYLOAD_TOO_LARGE` and
`CLIENT_EVENT_RATE_LIMITED`. Use synthetic examples with no personal data.

[Synthetic examples](../../contracts/openapi/examples/) cover representative payloads. The Go tests check Prometheus labels separately.

## Work item 03

Create `apps/api` as one Go module and one deployable service. Use
`net/http`, strict `oapi-codegen` handlers and runtime request validation.
Separate HTTP transport from business modules. Keep wiring in the executable
and share platform code for configuration, logs, metrics and tracing.

Preserve process liveness at `/health`, dependency readiness at
`/health/ready`, private Prometheus scraping at `/metrics` and bounded,
redacted diagnostic ingestion at `POST /api/client-events`. Preserve
correlation IDs and existing metric names. Enable OTLP export only when
configured. Exercise invalid payloads, rate limits and graceful shutdown.

Keep pnpm and Turborepo entry points for the root workflow. Let Go Modules
own Go dependencies. Pin a supported Go toolchain across development, CI
and Docker. Collect Go coverage in its native format and report it separately
from Vitest. Keep existing quality gates for unrelated workspaces intact.

## Work item 05

Follow [ADR 0008](../adr/0008-postgresql-sqlc.md) with PostgreSQL 18,
pgxpool, sqlc and Goose. Share ordered SQL migrations
with sqlc. Use fixed-width filenames so migration order agrees across tools.
Run migrations once as a deployment step. Keep schema changes compatible
with the previous application image during rollout.

Use a disposable PostgreSQL instance for integration tests. Verify an empty
database can migrate, a second migration run is safe and a failed transaction
rolls back. A database outage should return HTTP 503 from `/health/ready`
while `/health` continues to return HTTP 200. Readiness should return to
HTTP 200 when connectivity recovers. Keep test fixtures out of production
schemas until a [business workflow](features.md) is selected.

See [architecture](architecture.md) for contract and deployment ownership.

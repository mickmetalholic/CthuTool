# CthuTool Web and API roadmap

The first release targets one person using a management console on a trusted
home network. The browser talks to TanStack Start. A Go service owns business
rules and persistence. The first five work items establish the platform.
The first user workflow is the [Shadowsnexus directory and resource monitor](../../apps/web/HOMEPAGE.md).
The implementation is local to CthuTool. Connecting the remote collectors
and switching traffic remain CthuOps deployment tasks.

## Implementation baseline

This work starts at `44f5a35`, which includes the old business retirement from
`61f1920` and the updated development workflow. Check for active Agent or Douban
consumers before applying the cleanup to other branches.

See the [API runbook](../../apps/api/README.md), [Web runbook](../../apps/web/README.md)
and [contract](../../contracts/openapi/README.md). The two images still need
container validation and a separate CthuOps rollout.

## Decisions

| Decision | Rationale |
| --- | --- |
| [0006 · Web BFF and Go service](../adr/0006-web-bff-go-backend.md) | Keep Web presentation separate from business rules and define who can reach each service. |
| [0007 · Contract-first HTTP](../adr/0007-openapi-contract-first.md) | Share a versioned API across two languages and independently deployed images. |
| [0008 · PostgreSQL and sqlc](../adr/0008-postgresql-sqlc.md) | Give Go a single migration history and typed SQL queries. |

## First five work items

| ID | Outcome | Depends on | State |
| --- | --- | --- | --- |
| 01 | Capture the surviving operational contracts, then retire the shells and dedicated CI references | Confirm retirement on the target branch | Implemented |
| 02 | Define the [initial OpenAPI contract](architecture.md#contract-and-delivery) and generate a TypeScript client | 01 for final compatibility checks | Implemented |
| 03 | Run the [Go API](api.md) with probes, diagnostics and its own image | 02 | Implemented |
| 04 | Run the [Web console and BFF](web.md) against the typed API | 02 for development, 03 for integration | Implemented |
| 05 | Add PostgreSQL migrations, queries and dependency readiness to the API | 03 | Implemented |

The first integration is a status page. The Web BFF reads readiness from
Go, shows an outage and recovers on retry. Disconnecting
the configured database makes the page report unavailable while Go stays live.
This demonstrates the full request path without introducing a sample business
entity.

| Condition | Liveness | Readiness | Operator sees |
| --- | --- | --- | --- |
| API ready | 200 | 200 | Ready |
| Required database unavailable | 200 | 503 | Unavailable with a retry action |
| API unreachable | No response | No response | Unavailable after a bounded wait |
| Service restored | 200 | 200 | Ready after retry without reloading |

Each owner updates affected tests, CI, image builds and documentation with
the change. CthuOps owns deployment changes and rollback.

## How to use this plan

Read the [architecture](architecture.md) for boundaries and
[future features](features.md) for possible follow-up work. Use GitHub Issues
for accepted work that needs a handoff. Link published issues in the table
and keep acceptance criteria there. Record durable trade-offs in ADRs and
shipped behavior in tests and user documentation. Follow the
[issue tracker guide](../agents/issue-tracker.md) and the
[development workflow](../adr/0001-lightweight-development.md).

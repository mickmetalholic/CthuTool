---
title: Backend APIs
description: Current backend API endpoints referenced by user and architecture docs.
---

| Method and path | Response |
| --- | --- |
| `GET /health` | Go process liveness, service name, and ISO timestamp |
| `GET /health/ready` | Backend readiness, service name, and ISO timestamp. `checks` is empty without a database URL. A missing schema or failed database query returns 503. |
| `GET /metrics` | Prometheus text exposition |
| `POST /api/client-events` | Accepts bounded Web and CLI diagnostic events |

See [Health and Logs](/operations/health-logs/) and [Observability](/operations/observability/).

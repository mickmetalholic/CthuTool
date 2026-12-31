---
title: Configuration
description: CthuOps-managed Kubernetes configuration sources for the homelab backend deployment.
---

Set these values in the owning workload in CthuOps. Check the current manifests before switching traffic.

| Workload | Variable | Purpose |
| --- | --- | --- |
| Web | HOST, PORT | Production listener. The image uses 0.0.0.0 on port 3000. |
| Web | API_BASE_URL | Internal HTTP origin of the API. The local fallback is http://127.0.0.1:8080. |
| Web | WEB_DIAGNOSTICS | Set to 1 to forward a fixed manual-refresh event on same-origin requests. Off by default. |
| API | API_ADDR | Listener. Local default 127.0.0.1:8080. The image listens on 0.0.0.0:8080. |
| API and migration job | DATABASE_URL | Secret pgx connection string for PostgreSQL 18. Without a URL the API omits the database check. |
| API | OTEL_EXPORTER_OTLP_ENDPOINT | Optional trace collector. OTEL_SDK_DISABLED=true disables export. |

Run the API image with the argument `migrate` once per deployment before starting updated replicas. The API never runs migrations on startup. Configure the network so only Web and authorized monitoring can reach the API.

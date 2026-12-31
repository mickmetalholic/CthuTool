---
title: Health and Logs
description: Health checks and log entry points for CthuTool services deployed through CthuOps.
---

Use a trusted network path to the API. During development these checks use the local listener.

```sh
curl -i http://127.0.0.1:8080/health
curl -i http://127.0.0.1:8080/health/ready
curl http://127.0.0.1:8080/metrics
```

The process probe returns 200 even if PostgreSQL is down. With DATABASE_URL configured, readiness returns 503 on a connection failure or missing application schema. The Web page reports an unavailable database and lets you retry. Without a configured database the readiness response contains empty checks.

Use the request ID shown in the expanded service row to match structured API logs. Inspect the actual workload names in CthuOps before using kubectl logs. See [Observability](/operations/observability/) for trace and metric settings.

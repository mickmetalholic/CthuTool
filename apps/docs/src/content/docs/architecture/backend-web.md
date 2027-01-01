---
title: Backend and Web
description: Backend service and web console architecture boundary.
---

## Backend

The backend serves health and readiness checks, metrics, and client-event ingestion.

In homelab deployment, the backend runs as `Deployment/cthutool-backend` in the `cthutool` Kubernetes namespace. The Deployment is owned by the separate **CthuOps** repository: it consumes environment values from `ConfigMap/cthutool-backend`, exposes container port `3000`, and is reached in-cluster through `Service/cthutool-backend`.

Backend image delivery is automated:

1. `.github/workflows/backend.yml` builds `apps/backend/Dockerfile`.
2. The workflow pushes GHCR `main` and commit-sha tags.
3. CthuOps pins a verified GHCR digest in `apps/cthutool/kustomization.yaml`.
4. Argo CD reconciles the new digest and restarts Pods for the pinned image.

CthuTool does not commit or update Kubernetes manifests; deployment desired state lives only in CthuOps.

Operational endpoints include:

```text
GET /health
GET /health/ready
GET /metrics
POST /api/client-events
```

`/health` is liveness, `/health/ready` is service readiness, and `/metrics` is Prometheus scrape output.

## Web

`apps/web` is the independently deployed Web shell. Its home page reads the Backend’s `/health` endpoint.

## Verification

`apps/backend/e2e/health.e2e-spec.ts` and `apps/backend/e2e/metrics.e2e-spec.ts`
cover health checks and metrics. `apps/web/tests/shell.test.ts` checks the Web
shell's backend health state. See [Backend APIs](/reference/backend-apis/).

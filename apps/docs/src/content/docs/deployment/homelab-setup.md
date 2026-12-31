---
title: Homelab Setup
description: CthuOps-managed Kubernetes, ArgoCD, GitOps bootstrap, and first backend rollout checks.
---

## Deployment entry point

Use [CthuOps](https://github.com/mickmetalholic/CthuOps). Review its `apps/cthutool/` manifests, Argo CD Application and release runbook. Verify that the target supports separate API and Web workloads. Preserve the previous digests and routing configuration.

1. Provision PostgreSQL 18 with backups and a dedicated role. Restrict the database to the API and migration job.
2. Set the [workload variables](/deployment/configuration/). Run the migration job and check that it succeeds.
3. Deploy the private API. Verify [liveness and readiness](/operations/health-logs/) from an authorized workload.
4. Deploy Web against the internal API origin. Keep ingress restricted to trusted devices and terminate TLS. Preserve the original host and scheme for same-origin checks.
5. Check the status page from a trusted device. Confirm that an untrusted network cannot reach it and that the browser cannot reach the API directly. Switch the root route only after these checks pass.

For local debugging see `apps/web/README.md` and `apps/api/README.md`.

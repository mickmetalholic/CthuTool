---
title: Upgrade and Troubleshooting
description: Image digest promotion and first-response troubleshooting for CthuOps-managed homelab deployments.
---

## Upgrade flow

Follow the [rollout checks](/operations/gitops-rollouts/). Compare the running digest with the pinned digest in CthuOps. Check the Argo CD revision, sync status and workload events if they differ.

## Health checks

- If the process is live but readiness returns 503, check database access, permissions and migration logs.
- If API requests time out, check the Web API origin, workload DNS, ports and network policy.
- If a new image is absent, check which paths triggered the Service Images workflow and the GHCR tag for the expected commit.

Restore the previous compatible image digest and ingress configuration through CthuOps if recovery fails. Preserve the database and review schema compatibility before any rollback.

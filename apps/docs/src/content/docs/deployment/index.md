---
title: Deployment Overview
description: Image-producing repository and CthuOps-managed homelab deployment model.
---

[CthuOps](https://github.com/mickmetalholic/CthuOps) owns cluster resources, TLS, network policy, backups and Argo CD. This repository produces two images. Publishing an image does not switch existing deployments.

| Image under ghcr.io/mickmetalholic | Dockerfile | Container port | Access |
| --- | --- | --- | --- |
| cthutool-web | apps/web/Dockerfile | 3000 | Trusted devices via HTTPS |
| cthutool-api | apps/api/Dockerfile | 8080 | Private workloads and probes |

The Service Images workflow in `.github/workflows/services.yml` validates affected images on pull requests. On main it publishes main and commit SHA tags. Pin verified digests in CthuOps.

## First rollout

There is no application login. Anyone with access to Web can use the console. Check [configuration](/deployment/configuration/) and [homelab setup](/deployment/homelab-setup/) before switching traffic. Keep the Go service, diagnostic routes and PostgreSQL off the public network.

For ongoing operations see [GitOps rollouts](/operations/gitops-rollouts/) and [troubleshooting](/deployment/upgrade-troubleshooting/).

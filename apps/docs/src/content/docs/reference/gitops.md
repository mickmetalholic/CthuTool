---
title: GitOps Reference
description: CthuOps-owned deployment resources, ArgoCD Applications, and backend image delivery.
---

Use this page as a path and resource lookup for the homelab deployment model. CthuTool is the image-producing source repository; the separate **CthuOps** repository owns cluster desired state.

## Deployment Entry Point

```text
https://github.com/mickmetalholic/CthuOps
```

## CthuOps Directory Structure

| Path | Purpose |
| --- | --- |
| `apps/cthutool/` | Backend `Deployment`, `Service`, `Ingress`, and Kustomize root |
| `apps/cthutool/kustomization.yaml` | Pins the GHCR backend image by digest |
| `argocd/applications/cthutool.yaml` | Argo CD Application reconciling the Backend |
| `docs/cthutool-release.md` | Image promotion workflow and digest-pin instructions |
| `bootstrap/` | Argo CD bootstrap and root Application notes |

## CthuTool GitOps Resources

CthuTool no longer contains Kubernetes or Argo CD manifests. Its only GitOps-related file is `gitops/README.md`, which records the ownership boundary and points operators at CthuOps.

## Service image delivery

The Service Images workflow publishes cthutool-api and cthutool-web on main. Check [Deployment](/deployment/) before promoting either digest. Existing CthuOps resources may still describe the old combined rollout.

## Observability

Cluster observability (metrics collection, dashboards, log storage, trace backend) is owned by the external deployment platform. CthuTool retains application-level diagnostics: structured stdout/stderr logs, `/metrics`, request context, and optional OTLP tracing when an external endpoint is configured.

See [GitOps Rollouts](/operations/gitops-rollouts/) for deployment verification.

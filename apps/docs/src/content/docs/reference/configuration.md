---
title: Configuration
description: Current configuration references for Backend deployment and the CLI.
---

## Backend

In homelab deployment, backend environment values are defined in the CthuOps repository and consumed by its Backend Deployment. CthuOps generates `ConfigMap/cthutool-backend` through `apps/cthutool/kustomization.yaml`; CthuTool does not keep Kubernetes manifests.

Current homelab values:

```yaml
NODE_ENV: "production"
PORT: "3000"
LOG_LEVEL: "info"
OTEL_SDK_DISABLED: "true"
```

The Deployment consumes these values from `ConfigMap/cthutool-backend`. See [Deployment Configuration](/deployment/configuration/) for the CthuOps setup.

## CLI

The CLI reads command flags, local user state, and Codex configuration sources documented in `apps/cli/README.md` and [CLI Commands](/reference/cli/).

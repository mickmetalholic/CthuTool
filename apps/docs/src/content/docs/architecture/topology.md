---
title: Topology
description: Topology for the homelab Backend, Web console, and client tools.
---

```text
Client machine -> chc CLI -> installed CthuAgent plugins
Browser -> TanStack Start BFF -> Go API -> PostgreSQL
Backend -> external metrics, logs, and optional traces
GitHub Actions -> GHCR -> CthuOps + Argo CD -> Backend rollout
```

See [Deployment Overview](/deployment/) for image promotion and [Backend and
Web](/architecture/backend-web/) for the service endpoints.

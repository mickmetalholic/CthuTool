---
title: Topology
description: Topology for the homelab Backend, Web shell, and client tools.
---

```text
Client machine -> chc CLI -> installed Cthu AI Toolkit plugins
Web shell -> Backend health endpoint
Backend -> external metrics, logs, and optional traces
GitHub Actions -> GHCR -> CthuOps + Argo CD -> Backend rollout
```

See [Deployment Overview](/deployment/) for image promotion and [Backend and
Web](/architecture/backend-web/) for the service endpoints.

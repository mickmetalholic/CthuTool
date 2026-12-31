---
title: System Overview
description: High-level implementation architecture for CthuTool.
---

CthuTool provides a homelab Backend, a Web console, and tools that run on users’
computers. CthuOps owns the homelab deployment.

```text
Browser -> TanStack Start BFF -> Go API -> PostgreSQL
Backend -> metrics, structured logs, optional OTLP traces
CthuTool GitHub Actions -> GHCR -> CthuOps digest pin -> Argo CD
Client computer -> chc -> CthuAgent plugins for supported AI hosts
```

## Main Boundaries

- Backend owns health and readiness endpoints, metrics, and client-event ingestion.
- CthuOps owns Kubernetes, Argo CD, and image digest promotion for the homelab Backend. The cluster observability platform is an external deployment platform responsibility that CthuOps may take over later.
- CthuTool owns the API and Web image builds and GHCR publication. CthuOps promotes digests.
- CLI owns local command-line workflows and installable utility behavior.
- [Repository conventions](/repo/source-boundaries/) cover behavior changes and decision records.

Use focused architecture, module, operations, and reference pages for implementation details and source links.

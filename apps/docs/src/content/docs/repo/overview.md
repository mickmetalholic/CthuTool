---
title: Repository Map
description: Where CthuTool documentation lives and how to choose the right source.
---

The repository has several documentation layers:

| Area | Source |
| --- | --- |
| User deployment, install, module usage, operations, architecture | `apps/docs/src/content/docs/` |
| Homelab deployment desired state | separate [CthuOps](https://github.com/mickmetalholic/CthuOps) repository |
| Browser client SDK development details | `packages/browser-client/README.md` |
| Cluster observability platform desired state | external deployment platform (CthuOps may take over later) |
| Repository setup and workspace conventions | `README.md` |
| Cross-package legacy/source notes | `docs/` |
| Package-local development commands | nearest package `README.md` |
| Development workflow and handoffs | `AGENTS.md` and [GitHub Issues](https://github.com/mickmetalholic/CthuTool/issues) |
| Shared terms and architecture decisions | `GLOSSARY.md` and `docs/adr/` |
| Existing OpenSpec requirements and changes | `openspec/specs/` and `openspec/changes/` |
| Repository-managed Codex plugin notes | `codex/plugins/cthu-codex/README.md` |

Use this docs site for user and operator reading paths. Use the source files above when changing package behavior, requirements, or project-owned Codex assets.

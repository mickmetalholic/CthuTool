---
title: Package Map
description: Repository package layout and ownership map.
---

| Path | Ownership |
| --- | --- |
| `apps/api` | Go HTTP API, probes, diagnostics and migrations |
| `apps/web` | React console and TanStack Start BFF |
| `packages/api-client` | Generated API types and typed HTTP client |
| `apps/cli` | `chc` command-line tool |
| `apps/docs` | Astro Starlight documentation site |
| `packages/config` | shared configuration package |
| `packages/obsidian-enhancer` | Obsidian plugin package |
| `gitops` | ownership pointer to the CthuOps repository (CthuTool keeps no cluster manifests) |
| `docs/adr` | architecture decisions and their consequences |

Use package README files for local package development commands. Use this docs site for user, operator, and architecture reading paths.

---
title: What Runs Where
description: Runtime placement for CthuTool services, the external deployment platform, browser integrations, and client tools.
---

| Where | Component | Responsibility |
| --- | --- | --- |
| Homelab Kubernetes | Backend | Health, readiness, metrics, and client events |
| Web host | Web console | Displays API and database health |
| Client computer | `chc` | Settings, source management, Dotfiles, scripts, and Toolkit distribution |
| Supported AI hosts | CthuAgent | Skills and MCP connections |
| Obsidian | Obsidian Enhancer | Vault workflows |

See [Deployment](/deployment/), [CLI Tool](/client/cli/), and [Modules](/modules/).

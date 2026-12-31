---
title: Quick Start
description: Short path for deploying CthuTool services and installing client tools.
---

Use this path when you want the current CthuTool pieces running without reading the full repository map first.

## 1. Prepare the Homelab Cluster

CthuTool server-side services deploy through Kubernetes/GitOps managed by the separate **CthuOps** repository. CthuTool produces separate API and Web images. See the [deployment overview](/deployment/) before changing existing resources.

You need:

- a Kubernetes or k3s cluster reachable with `kubectl`
- ArgoCD installed in the cluster (see CthuOps `bootstrap/`)
- access to the CthuOps repository at `https://github.com/mickmetalholic/CthuOps`

If the cluster does not already have Argo CD, follow the pinned installation
and root-Application procedure in the [CthuOps Argo CD bootstrap guide](https://github.com/mickmetalholic/CthuOps/blob/main/bootstrap/argocd/README.md).

## 2. Prepare the service rollout

Follow [Homelab setup](/deployment/homelab-setup/). Configure private API access and expose only Web to trusted devices. Confirm the CthuOps manifests support both images before promotion.

## 3. Verify the rollout

Check [health and logs](/operations/health-logs/). Open the Web address and confirm API and database readiness.

## 4. Install the CLI on a Client Computer

For personal use from GitHub:

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash
chc --help
```

On Windows from PowerShell:

```powershell
irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex
chc --help
```

Update later with:

```bash
chc update --check
chc update
```

## 5. Choose a Module

Start from [Modules](/modules/) after the cluster service and client tools are in place.

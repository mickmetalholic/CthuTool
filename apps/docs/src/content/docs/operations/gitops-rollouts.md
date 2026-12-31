---
title: GitOps Rollouts
description: CthuOps ArgoCD sync, digest promotion, rollout checks, and backend probes.
---

## Rollout flow

Review the Service Images job for each affected service. Pin the verified image digests in CthuOps. Apply compatible migrations first, then deploy the API before Web. Check [homelab setup](/deployment/homelab-setup/) for the initial cutover.

## Argo CD sync state

```sh
kubectl -n argocd get application cthutool
kubectl -n argocd describe application cthutool
kubectl -n cthutool get deployments,services,pods
```

Compare the target revision and live resource names with CthuOps. Review differences there before correcting drift. Confirm rollout completion for each affected Deployment. Check the [private probes](/operations/health-logs/) and Web status page. If a release fails, see [troubleshooting](/deployment/upgrade-troubleshooting/).

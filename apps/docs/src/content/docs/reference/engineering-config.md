---
title: Engineering Config
description: Root workspace engineering configuration, checks, and boundaries.
---

Root engineering configuration defines the checks for the root-managed workspace under `apps/*` and `packages/*`.

## Canonical Root Checks

Run these from the repository root after dependencies are installed:

```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```

CI runs lint, typecheck, and test for pull requests and pushes to `main`.

## Workspace Boundary

The root `pnpm-workspace.yaml` includes root package globs for `apps/*` and `packages/*`.

## Turbo Outputs

Root Turbo declares durable build outputs for package build artifacts, framework outputs, release artifacts, and coverage outputs:

```text
dist/**
out/**
.output/**
.astro/**
release/**
coverage/**
```

## Biome Boundary

Biome checks root-managed source under `apps/**` and `packages/**`, excluding generated output directories such as `dist`, `build`, `out`, `.output`, `.astro`, `release`, and `coverage`.

## AI Tooling

Follow `AGENTS.md` for new work. The optional engineering skills are restored
from `skills-lock.json` per worktree. Reasonix discovers project skills under
`.agents/skills` without the legacy `reasonix.toml`.

The repository includes the project maintenance skills in `.agents/skills/`.
Git hooks run commit checks independently of skill installation. See
`docs/ai-tooling.md` for ownership and installation commands.

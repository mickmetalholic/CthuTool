# CthuTool Docs Site

Markdown-first documentation site for the CthuTool monorepo. This is the
primary user and operator documentation surface for homelab deployment, client
installation, module usage, operations, architecture, and reference material.

## Commands

```bash
pnpm --filter @cthutool/docs dev
pnpm --filter @cthutool/docs validate
pnpm --filter @cthutool/docs build
pnpm --filter @cthutool/docs typecheck
```

## Content Boundaries

Docs-site pages live under `apps/docs/src/content/docs/`. Package READMEs
remain package-local development references. Root `docs/` holds cross-package notes,
architecture decisions and shared assets. Update package tests and the
corresponding user-facing pages together when behavior changes.

`pnpm --filter @cthutool/docs validate` checks content and internal links,
builds the site and runs Astro diagnostics.

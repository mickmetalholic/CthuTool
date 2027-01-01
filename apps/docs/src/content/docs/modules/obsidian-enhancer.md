---
title: Obsidian Enhancer
description: Obsidian plugin utilities in the CthuTool monorepo.
---

`@cthutool/obsidian-enhancer` is an Obsidian desktop plugin package.

## What It Does

- opens current vocabulary notes in Eudic through deep links
- moves notes based on frontmatter tag hierarchy
- marks notes as reviewed
- advances note status
- exposes plugin settings for vocabulary tag and excluded roots

## Runtime Location

Obsidian client.

## Build

```bash
pnpm --filter @cthutool/obsidian-enhancer build
```

## Install with CHC

```powershell
chc config set obsidian.vaultPath "D:\Vault"
chc obsidian install
chc obsidian status
```

Installation preserves the plugin's `data.json`. Enable Obsidian Enhancer in
Obsidian's Community plugins settings after installation. Run the install
command again to update from the active CHC checkout.

## Authoritative Sources

- Package README: `packages/obsidian-enhancer/README.md`

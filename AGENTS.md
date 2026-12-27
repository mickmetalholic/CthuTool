## Development workflow

- Handle small, clear changes directly. Reproduce bugs when feasible, add regression coverage, and run checks for the affected area. Report what you verified and what remains uncertain.
- Clarify decisions that affect observable behavior. Use an issue for work that needs a handoff, split large features into independently testable outcomes, and link the issue from the PR when applicable.
- Keep public behavior in tests, contracts, and user documentation. No OpenSpec proposal or archive is required for ordinary new work.
- Continue an existing OpenSpec change when assigned to it. Honor explicit OpenSpec requests and workflows that still require it, including `codex-skill-promoter`. Avoid duplicate issue and change checklists.

## Agent skills

### Issue tracker

Use [GitHub Issues](docs/agents/issue-tracker.md) for CthuTool. Draft locally unless publication is authorized. Respect the requested scope for commits, pushes, and PRs.

### Domain docs

Use the shared [glossary](GLOSSARY.md) and relevant [architecture decisions](docs/adr/). See [domain conventions](docs/agents/domain.md).

### Optional tools

Choose individual skills as needed. See [AI tooling](docs/ai-tooling.md) for installation and ownership. A fresh checkout can follow this workflow without installing third-party skills.

## Agent Adapter Policy

- Keep intentionally shared, portable project instructions (for example `AGENTS.md` and authored Cursor skills such as `commit` / `create-pull-request`).
- Keep OpenSpec-generated `openspec-*` skills under `.agents/skills` and `.zcode/skills` in Git so new checkouts can use them directly. Regenerate them with the OpenSpec CLI when upgrading; do not hand-edit generated workflows for project policy.
- Codex, Cursor, OpenCode, and Pi read the shared `.agents/skills` tree. ZCode uses its generated `.zcode/skills` tree.
- Git hooks handle commit checks only. After `pnpm install --ignore-scripts`, run `pnpm setup:git-hooks` if hooks are wanted.

## OpenSpec naming during the transition

- Name `openspec/specs/<capability>` directories with a monorepo area prefix so ownership is visible from the directory name.
- Use prefixes such as `apps-cli-*`, `apps-backend-*`, `apps-desktop-*`, `apps-web-*`, or `packages-<package>-*` instead of generic names when creating or syncing main specs.

## Protected Business Plugin

- `codex/plugins/cthu-codex` is a business plugin outside project-level AI tooling standardization.
- Do not modify it when regenerating OpenSpec adapters.

## Worktree Policy

- Prefer Codex App Worktree threads for isolated Codex tasks.
- Use project-local `.worktrees/<task>` only for manual, long-lived local debugging.
- Keep each worktree scoped to one task or one OpenSpec change.
- Do not archive, sync, or commit neighboring OpenSpec changes unless explicitly requested.
- Verify the current directory and branch before running tests or committing.

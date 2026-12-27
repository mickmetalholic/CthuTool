## Development workflow

- Handle small, clear changes directly. Reproduce bugs when feasible, add regression coverage, and run checks for the affected area. Report what you verified and what remains uncertain.
- Clarify decisions that affect observable behavior. Use an issue for work that needs a handoff, split large features into independently testable outcomes, and link the issue from the PR when applicable.
- Keep public behavior in tests, contracts, and user documentation.

## Agent skills

### Issue tracker

Use [GitHub Issues](docs/agents/issue-tracker.md) for CthuTool. Draft locally unless publication is authorized. Respect the requested scope for commits, pushes, and PRs.

### Domain docs

Use the shared [glossary](GLOSSARY.md) and relevant [architecture decisions](docs/adr/). See [domain conventions](docs/agents/domain.md).

### Optional tools

Choose individual skills as needed. See [AI tooling](docs/ai-tooling.md) for installation and ownership. A fresh checkout can follow this workflow without installing third-party skills.

## Agent Adapter Policy

- Keep intentionally shared, portable project instructions (for example `AGENTS.md` and authored Cursor skills such as `commit` / `create-pull-request`).
- Keep repository-authored skills in `.agents/skills/`. Pin optional project skills in `skills-lock.json` and leave their installed copies untracked.
- Git hooks handle commit checks only. After `pnpm install --ignore-scripts`, run `pnpm setup:git-hooks` if hooks are wanted.

## Protected Business Plugin

- `codex/plugins/cthu-codex` is a business plugin outside project-level AI tooling standardization.
- Do not modify it as part of project tooling changes.

## Worktree Policy

- Prefer Codex App Worktree threads for isolated Codex tasks.
- Use project-local `.worktrees/<task>` only for manual, long-lived local debugging.
- Keep each worktree scoped to one task. Leave unrelated changes out of commits and PRs.
- Verify the current directory and branch before running tests or committing.

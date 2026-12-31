## Development workflow

Infer the task from the user's request. Check the relevant code and tests first.
Ask only about unresolved choices that materially affect behavior or scope.
Respect requests for analysis, planning or review only.

| Request | Default approach |
| --- | --- |
| Fix a bug | Reproduce it when feasible, isolate the cause, add a regression test, fix it and rerun the affected checks. |
| Make a small, clear change | Implement it directly in the owning package and verify the result. Skip formal planning and issue creation. |
| Design a feature or module | Clarify the user-visible outcome, check existing boundaries and decisions, and propose the smallest testable first step. |
| Split work or hand it off | Reuse an issue or draft one with acceptance criteria. Split large features into independently testable outcomes and identify blockers. |
| Review changes | Compare the requested diff with expected behavior. Report concrete defects, risks and missing coverage. |
| Prepare a commit | Verify the worktree and branch, review the diff, run relevant checks and keep unrelated files out. Commit, push or open a PR only as requested. |

Keep public behavior in tests, contracts and user documentation. Report what
you verified and any pending manual checks. Link the relevant issue in the PR.

## Agent skills

### Issue tracker

Use [GitHub Issues](docs/agents/issue-tracker.md) for CthuTool. Draft locally unless publication is authorized. Respect the requested scope for commits, pushes, and PRs.

### Domain docs

Use the shared [glossary](GLOSSARY.md) and relevant [architecture decisions](docs/adr/). See [domain conventions](docs/agents/domain.md).

### Workspace tools

Use the [AI tooling guide](docs/ai-tooling.md) for local workflows. Shared
engineering skills belong to the parent workspace. Follow the development
workflow above directly when working from a standalone checkout.

## Agent Adapter Policy

- Keep intentionally shared, portable project instructions (for example `AGENTS.md` and authored Cursor skills such as `commit` / `create-pull-request`).
- Keep repository-authored skills in `.agents/skills/`. Keep shared engineering skills and their lockfile in the parent workspace.
- Git hooks handle commit checks only. After `pnpm install --ignore-scripts`, run `pnpm setup:git-hooks` if hooks are wanted.

## Protected Business Plugin

- `codex/plugins/cthu-codex` is a business plugin outside project-level AI tooling standardization.
- Do not modify it as part of project tooling changes.

## Worktree Policy

- Prefer Codex App Worktree threads for isolated Codex tasks.
- Use project-local `.worktrees/<task>` only for manual, long-lived local debugging.
- Keep each worktree scoped to one task. Leave unrelated changes out of commits and PRs.
- Verify the current directory and branch before running tests or committing.

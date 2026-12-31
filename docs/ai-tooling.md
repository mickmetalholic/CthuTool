# AI Tooling Reference

## Everyday development

Follow [AGENTS.md](../AGENTS.md). Fix a clear bug with a reproducer and a
regression test. For a feature that spans sessions, capture the outcome in
[GitHub Issues](agents/issue-tracker.md) and link it from the PR. Use the
[glossary and ADR conventions](agents/domain.md) for shared terminology and
long-lived design decisions.

## Optional Matt Pocock skills

From the repository root, restore the selection from [skills-lock.json](../skills-lock.json)
once in each worktree where you want it. This requires network access.

```bash
npx --yes skills@1.12.2 install --agent codex --copy
```

The installer restores the pinned [upstream skills](https://github.com/mattpocock/skills)
into the shared `.agents/skills/` directory. Git ignores only the installed
third-party directories listed in the managed block in `.gitignore`. Keep the
lockfile in Git. No global installation or Git hook is involved.

| Need | Skills |
| --- | --- |
| Clarify requirements and vocabulary | `grill-with-docs` calls `grilling` and `domain-modeling` |
| Reproduce a bug or test a behavior | `diagnosing-bugs`, `tdd` |
| Review a change or a module boundary | `code-review`, `improve-codebase-architecture`, `codebase-design` |
| Draft a feature or split it into independently testable issues | `to-spec`, `to-tickets` |
| Reconfigure the tracker or domain layout | `setup-matt-pocock-skills` |

The tracker and domain settings already live in `docs/agents/`. Skip setup on
new checkouts. In Codex, try `$diagnosing-bugs` with a failing command or
`$tdd` with a concrete outcome. The publication and label rules in
[the tracker guide](agents/issue-tracker.md) also apply to third-party skills.

To refresh, use `npx skills` with a reviewed upstream commit. Replace `<sha>`
with its full hash, run from the repository root, and review the lockfile and
ignore rules before committing.

```bash
npx --yes skills@1.12.2 add "https://github.com/mattpocock/skills/tree/<sha>/skills" --project --agent codex --skill grill-with-docs grilling domain-modeling tdd diagnosing-bugs code-review to-spec to-tickets improve-codebase-architecture setup-matt-pocock-skills codebase-design --copy --gitignore --yes
```

## Skill ownership

| Owner | Path | Consumers |
| --- | --- | --- |
| Repository authors | `.agents/skills/publish-chatgpt-plugin` | Codex and compatible local agents with Plugin Creator tools |
| Repository authors | `.cursor/skills/commit`, `.cursor/skills/create-pull-request` | Cursor |
| `npx skills` | `skills-lock.json` and local third-party installations | Selected agents |
| Business plugin | `cthuagent/` | CthuAgent distribution |

Codex, Cursor, OpenCode, Pi and Reasonix discover project skills under
`.agents/skills/`. Pi requires project trust. Keep machine-local Reasonix
settings out of Git. Use `AGENTS.md` for project policy across hosts.

Git hooks remain for commit checks. `pnpm setup:git-hooks` installs them after
`pnpm install --ignore-scripts` if desired; no hook regenerates Skills.

## Other Skills

UI/UX Pro Max is not installed by default. To opt in explicitly:

```bash
npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max -a codex -a cursor -a opencode
```

## Toolkit distribution

Use `chc agent distribute` for the five local CthuAgent targets. See [distribution and Web publication](../apps/cli/README.md#cthuagent).

Use `$publish-chatgpt-plugin` to update the existing private ChatGPT Web
app from this checkout. Keep its app-owned connection and presentation.
The [repository skill](../.agents/skills/publish-chatgpt-plugin/SKILL.md)
uses the shared planner directly, verifies the Plugin Creator update and records
the publication. Use `$publish-chatgpt-plugin preview` for a read-only plan.

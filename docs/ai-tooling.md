# AI Tooling Reference

OpenSpec workflow Skills are committed to this repository. A clone or worktree
can discover them without running a repository setup script or a checkout hook.

## Skill ownership

| Owner | Path | Consumers |
| --- | --- | --- |
| OpenSpec 1.13.0 | `.agents/skills/openspec-*` | Codex, Cursor, OpenCode, Pi |
| OpenSpec 1.13.0 | `.zcode/skills/openspec-*` | ZCode |
| Repository authors | `.cursor/skills/commit`, `.cursor/skills/create-pull-request` | Cursor |
| Repository authors | `.agents/skills/publish-chatgpt-plugin` | Agents with a shell and Plugin Creator |
| `npx skills` | Explicit third-party installation | Selected agents |

The OpenSpec snapshot contains the six core workflows: `explore`, `propose`,
`apply`, `update`, `sync`, and `archive`. The generated `openspec-*` files are
versioned so every checkout gets the same Skills. Change project policy in
`AGENTS.md` or `openspec/config.yaml`, then regenerate and review the diff.
Do not hand-edit generated Skills or copy them into other agent directories.

## Use and refresh

The agent host discovers Skills from the checked-out files. Install the OpenSpec
CLI to run their workflow commands:

```bash
npm install -g @fission-ai/openspec@latest
openspec --version
```

The committed snapshot was generated with OpenSpec 1.13.0. To upgrade it, set
OpenSpec's global delivery mode to `skills`, initialize the selected tool
targets, and review the resulting Git diff. If other projects need a different
delivery mode, restore that global setting afterward.

```bash
openspec config set delivery skills
openspec init --tools 'codex,agents,zcode' --profile core --force --no-animation
openspec doctor --json
openspec validate --all
git diff --check
```

`codex` and `agents` write one shared Codex-led `.agents/skills` tree. Cursor,
OpenCode, and Pi discover that tree without separate generated copies. ZCode
uses its native `.zcode/skills` tree. OpenSpec's `agents` target creates Skills,
not tool-specific `opsx-*` command adapters.

| Tool | Example invocation |
| --- | --- |
| Codex | `$openspec-propose "idea"` |
| Cursor | `/openspec-propose` |
| OpenCode | Ask the agent to load `openspec-propose` through its Skill tool |
| Pi | `/skill:openspec-propose` |
| ZCode | `$openspec-propose "idea"` |

Pi loads project Skills after the project is trusted. Reasonix also discovers
the shared `.agents/skills` tree and can use `/skill openspec-propose`; it does
not require another generated copy. Keep machine-local Reasonix settings out of
Git and do not restore the legacy `reasonix.toml`.

Git hooks remain for commit checks. `pnpm setup:git-hooks` installs them after
`pnpm install --ignore-scripts` if desired; no hook regenerates Skills.

## Other Skills

UI/UX Pro Max is not installed by default. To opt in explicitly:

```bash
npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max -a codex -a cursor -a opencode
```

## Toolkit distribution

Use `chc ai-toolkit distribute` for the five local Cthu AI Toolkit targets. See [distribution and Web publication](../apps/cli/README.md#cthu-ai-toolkit).

Use `$publish-chatgpt-plugin` to update the existing private ChatGPT Web
app from this checkout. Keep its app-owned connection and presentation.
The [repository skill](../.agents/skills/publish-chatgpt-plugin/SKILL.md)
uses the shared planner directly, verifies the Plugin Creator update and records
the publication. Use `$publish-chatgpt-plugin preview` for a read-only plan.

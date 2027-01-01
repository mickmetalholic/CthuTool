# CthuTool

CthuTool includes a local command-line tool, integrations for AI hosts, a backend
and a web shell.

## Language

### Runtime

**Backend** — The service that exposes health, readiness and metrics endpoints.

**Web shell** — The web application that displays the backend's health state.

### CLI

**CLI source** — The checkout that supplies the installed `chc` command. It can
be a main checkout, a linked Git worktree, or a **managed checkout**.

**Managed checkout** — A checkout maintained by `chc` for the remote source.

**Local anchor** — The remembered main checkout that `chc config set chc.source local`
returns to after a source switch.

### AI tooling

**Coding agent** — A tool such as Codex or Cursor that works on the repository.

**Project skill** — A workflow available to a **coding agent** in a particular
checkout. Its scope differs from a skill installed for a user across projects.

**CthuAgent** — The business plugin that distributes user-facing skills and
integrations independently of the repository's **project skills**.

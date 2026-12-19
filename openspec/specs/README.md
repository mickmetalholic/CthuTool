# OpenSpec Capability Map

This map is a non-normative guide to the first-level capability specs under `openspec/specs/`. Requirement behavior lives in each capability's `spec.md`; this file is only for navigation and ownership context.

OpenSpec currently treats each `openspec/specs/<capability>/spec.md` directory as a first-class capability. Area prefixes keep ownership visible without adding nested spec directories.

## Backend

- [apps-backend-image-ci](apps-backend-image-ci/spec.md): backend image CI build, verification, publishing, and externalized deployment ownership.
- [apps-backend-observability](apps-backend-observability/spec.md): backend request context, events, readiness, metrics, and trace semantics.

## CLI

- [apps-cli-command-contract](apps-cli-command-contract/spec.md): shared CLI runtime contract, interactivity, JSON output, quiet mode, and stable command errors.
- [apps-cli-bundled-script-execution](apps-cli-bundled-script-execution/spec.md): bundled script discovery, invocation, interactive selection, and JSON-safe execution.
- [apps-cli-codex-plugin-management](apps-cli-codex-plugin-management/spec.md): Toolkit registration and personal Codex plugin cache synchronization.
- [apps-cli-ai-toolkit-english-expression-skill](apps-cli-ai-toolkit-english-expression-skill/spec.md): Toolkit English expression Anki note skill.
- [apps-cli-ai-toolkit-japanese-card-skill](apps-cli-ai-toolkit-japanese-card-skill/spec.md): Toolkit Japanese vocabulary and sentence Anki note skill.
- [apps-cli-distribution-ci](apps-cli-distribution-ci/spec.md): CLI distribution CI behavior.
- [apps-cli-observability](apps-cli-observability/spec.md): CLI command diagnostics, JSON-safe observability, stderr behavior, and redaction.
- [apps-cli-self-installation](apps-cli-self-installation/spec.md): GitHub-based personal installation, lifecycle status, and update behavior.
- [apps-cli-shell-completion](apps-cli-shell-completion/spec.md): PowerShell and zsh completion behavior for `chc`.

## Web And Docs

- [apps-web-project-shell](apps-web-project-shell/spec.md): browser-hosted management console scaffold and workspace integration.
- [apps-web-observability](apps-web-observability/spec.md): web frontend observability, API correlation, console diagnostics, and UI error reporting.
- [apps-docs-site](apps-docs-site/spec.md): Astro Starlight documentation site, information architecture, content model, and OpenSpec capability discovery.
- [apps-root-engineering-config](apps-root-engineering-config/spec.md): root monorepo governance, package scripts, CI policy, and engineering configuration.
- [apps-runtime-structured-logs](apps-runtime-structured-logs/spec.md): shared runtime structured logging semantics across apps.

## Packages

- [packages-config-observability](packages-config-observability/spec.md): shared observability configuration schema, defaults, validation, environment naming, and redaction.

## Deployment Ownership

Homelab cluster deployment desired state (Kubernetes manifests, Argo CD
Applications, and image digest promotion) is owned by the separate `CthuOps`
repository and is intentionally not represented under `openspec/specs/` in this
repository. The cluster observability platform is an external deployment
platform responsibility that CthuOps may take over later.

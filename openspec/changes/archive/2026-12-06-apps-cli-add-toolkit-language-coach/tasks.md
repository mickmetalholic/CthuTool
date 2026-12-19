## 1. Toolkit sources and planning

- [x] 1.1 Extract the English detector and feedback instructions into Toolkit-owned source. Verify English, English-dominant mixed text, Chinese, code, commands, malformed input, and trailing-paste cases against the existing behavior.
- [x] 1.2 Add per-hook target and feedback declarations and resolve the local stdio companion and its resources. Verify invalid targets, missing adapters, missing or incompatible companion servers, and out-of-directory files fail before writes for the affected target.
- [x] 1.3 Add selected hook IDs and companion names to distribution previews and hook counts to the human summaries. Verify a hook-only package is selected, a dry run leaves the installation untouched, and saved results without hook fields still render.

## 2. Native packages and installers

- [x] 2.1 Package the shared feedback MCP and HTML. Verify the versioned tool contract, standard MCP Apps resource, plain-text result, and loading from an installed copy outside the CthuTool checkout.
- [x] 2.2 Emit the ChatGPT Desktop `UserPromptSubmit` configuration and add the local feedback MCP beside the existing Anki entry. Verify the installed cache resolves both commands and retains Anki's URL and allowlist.
- [x] 2.3 Emit Antigravity's root `hooks.json` and local stdio MCP configuration. Pass native package validation and test one coaching injection per user turn, including a multi-invocation turn and two turns with identical text.
- [x] 2.4 Include the Hermes adapter in the pinned portable Toolkit revision, preserving its existing Anki MCP and skill. Verify the installed adapter reads the Hermes shell-hook payload and returns Markdown coaching instructions.
- [x] 2.5 Register the Hermes hook after the Toolkit installs. Verify registration in the intended profile, idempotent retries, removal of the Toolkit entry when a later package withdraws the hook, and preservation of unrelated profile settings, hooks, and consent.

## 3. Release and acceptance

- [x] 3.1 Advance the Toolkit version and verify all six target plans and package contents. Check one shared coach and card server on the two card targets, the Markdown adapter on Hermes, the current Anki matrix, and absence of coaching files on ChatGPT Web, Claude Desktop 3P, and DeepSeek Harness.
- [x] 3.2 Upgrade ChatGPT Desktop and Antigravity Desktop under their existing Toolkit IDs. In fresh conversations, verify one rendered card and continuation of the main task for English prose, silence for Chinese and code, and Markdown fallback when the feedback tool is unavailable. Record any host trust or activation needed separately from package installation.
  - The user trusted the Toolkit hook and confirmed that ChatGPT Desktop 0.2.5 rendered the feedback card. With the same installed plugin, separate Codex CLI runs verified one successful card call and the original answer, silence for Chinese and a complete code block, and Markdown feedback followed by the original answer with the tool disabled for that run.
  - Antigravity Desktop 0.2.5 rendered one inline feedback card after one-time MCP approval and answered the original arithmetic question. A separate Desktop run verified the Markdown fallback. Fresh Antigravity CLI runs returned ordinary answers for Chinese and code without coaching.
- [x] 3.3 Upgrade Hermes under its existing Toolkit ID and verify the registered hook in a fresh session for the intended profile. Check Markdown feedback, Chinese silence, task continuation, and continued discovery of the Anki binding without modifying the collection.
  - Hermes 0.2.5 used the approved Windows hook in two separate sessions. The English session corrected the wording in Markdown and answered the arithmetic question. The Chinese session answered without coaching. The installed Anki bridge returned 19 tools through read-only discovery.
- [x] 3.4 Document distribution, host activation, and rollback. Verify the instructions describe the single target declaration, Hermes registration and consent, and avoiding duplicate coaching during user-controlled cutover from CthuCodex.
- [x] 3.5 Run affected CLI tests and type checking, rebuild and verify the CLI bundle, and run `openspec validate apps-cli-add-toolkit-language-coach --strict`. Check that the change leaves the legacy business plugin, generated agent skills, and neighboring OpenSpec changes untouched.

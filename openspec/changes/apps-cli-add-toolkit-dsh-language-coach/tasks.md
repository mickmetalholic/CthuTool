## 1. Toolkit package

- [x] 1.1 Add the DeepSeek Harness turn adapter and include the shared detector and feedback resources through the hook declaration. Verify one injection per English turn and silence for Chinese, code, continuation steps, and injected context.
- [x] 1.2 Package the generic renderer and relocatable feedback server under the existing Toolkit ID. Verify that the native package installs or upgrades with its Anki binding intact.

## 2. Acceptance and cutover

- [x] 2.1 Verify the installed Toolkit in an isolated DeepSeek Harness session using the shared card, a normal main reply, and Markdown when the tool is unavailable.
  - DeepSeek Harness Web 0.2.2-rc.5 installed the generated 0.2.6 package and rendered the unchanged HTML once in a two-step turn. Separate sessions verified Chinese, code, and fallback using a mock model. Upgrading the isolated profile from 0.2.5 to 0.2.6 kept one enabled Toolkit entry and kept its Anki loader.
- [ ] 2.2 Verify the shared card in DeepSeek Harness Desktop before disabling the previous coach. Document switching over and rolling back with the prior data preserved.
- [x] 2.3 Run the affected tests, type checks, build, and strict OpenSpec validation. Check the protected business plugin, generated skills, and unrelated changes.

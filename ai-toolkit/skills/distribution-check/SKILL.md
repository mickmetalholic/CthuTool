---
name: distribution-check
description: Verify the installed Cthu AI Toolkit release when the user explicitly asks to invoke distribution-check.
---

# Distribution check

When the user explicitly invokes this skill, read [the release marker](references/release.md) relative to the installed skill directory. Return only the marker found in that file. If the file cannot be read, report that the installed release marker is unavailable.

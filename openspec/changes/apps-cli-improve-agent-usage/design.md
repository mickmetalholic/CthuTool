## Context

Citty resolves `--help` before script execution. Script discovery owns the bundled manifest metadata.

## Design

Pass the normalized invocation to help rendering, resolve the script through the existing command parser, and display the manifest’s optional options, notes, and examples. This keeps help read-only and avoids importing script modules. Unknown selections get a bounded message, and scripts without metadata retain generic help.

Verify installed Node help and the committed CLI bundle. Existing script execution forms and JSON catalog consumers require no migration.

# Verification

## Local regression suite

From apps/cli in PowerShell, use the same Node executable for child processes and the parent.

```powershell
$nodeDir = Split-Path -Parent (node -p "process.execPath")
$env:Path = "$nodeDir;$env:Path"
$tests = Get-ChildItem tests/unit -File | Where-Object Name -match '^(nas-|cthuagent)' | ForEach-Object { "./tests/unit/" + $_.Name }
bun test --timeout 45000 --preload ./tests/setup.ts $tests
```

On the isolated branch based on 769298f, 100 tests passed across 8 files with 5,124 assertions. This excludes three unrelated local CLI commits and their tests. Regression checks cover mismatched service tags, repeated item IDs, missing baseline evidence, conflicting legacy NFO identifiers and attached artwork reported as video. Distribution checks cover five local targets and exclusion of NAS scripts from the web target.

## Additional evidence

1. Replayed 15,398 distinct historical video paths with a substituted inventory and the real parser. All were recognized as videos. No numbered episodes remained unclassified. This checks naming only.
2. Probed and decoded a synthetic two-second clip locally. An invalid RMVB fixture produced an incomplete probe. No production library was decoded. Artwork checks only verify expected names and nonzero size. Timing warnings require human review.
3. Compared saved NAS and three-server observations for 5,100 American TV paths and 259 main movie paths. Distinct paths and byte counts matched. These were offline samples. Other fields such as watch state require explicit observations. The documented example produced a report and a changed byte count triggered review with exit code 2.

## Scope

Run `openspec validate extend-nas-media-audits --strict` from the repository root. Private exports are excluded from the repository. The utilities do not fetch credentials, trigger scans, modify media or update installed skills. For an incremental check, collect observations before and after an independently authorized refresh and supply both to the comparison tool.

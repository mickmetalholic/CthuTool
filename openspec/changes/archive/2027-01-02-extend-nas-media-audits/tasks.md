## 1. Inventory and conventions

- [x] 1.1 Document the three roles, deployment preferences, naming, special numbering, version preservation and approval workflow.
- [x] 1.2 Extend the single-work parser and part classification while retaining the existing output and safety checks.
- [x] 1.3 Run regression tests and replay the historical path set. Record exceptions before proceeding.

## 2. Opt-in media checks

- [x] 2.1 Add bounded XML, sidecar, identity, artwork and exclusion checks.
- [x] 2.2 Check subtitle contents, track tags, timing candidates, probes, timestamp gaps and optional full decode.
- [x] 2.3 Test valid, ambiguous and failed checks, including unavailable tools. Document dependencies and verify a synthetic clip.

## 3. Three-server verification

- [x] 3.1 Define the offline export contract, compare paths, coverage, groups and requested fields, and detect unexpected changes after refresh.
- [x] 3.2 Generate JSON and Markdown reports, document incremental verification and test missing, excluded and alternate versions.
- [x] 3.3 Verify packaged resources on local targets, run combined tests, validate OpenSpec and record the final limits.

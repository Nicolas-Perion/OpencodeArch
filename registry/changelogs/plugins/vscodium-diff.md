# Changelog

All notable changes to `vscodium-diff` are documented in this file.
Versions follow semantic versioning (MAJOR.MINOR.PATCH).

## [Unreleased]

## [1.4.0] - 2026-12-30
Semver level: MINOR — the review moves from an editable .diff tab to native `codium --diff` views; the approval flow is unchanged.

### Changed
- The review now opens one native VSCodium diff view per file (`codium --reuse-window --diff <before> <after>`) instead of a single .diff tab: the whole file is shown, additions in green, deletions in red, right side editable — the same view as clicking a modified file in Source Control. Before/after copies are written under `/tmp/opencode/vscodium-diff/<sessionID>/<toolCallID>/{before,after}/<rel>` (new file = empty before side, deletion = empty after side).
- On approval, the helper extension saves the modified side of each diff tab and closes it (new `save-close-diff` URI handler matching the tab by original/modified paths); the plugin then re-reads the after copies from disk, regenerates the unified diff from before + edited after, and applies it with `git apply --recount` as before. Pre-authorized edits (`allow`) still apply the .diff as-is, with no editor tab.
- The helper extension files are refreshed on every run (same extension id, no duplicate install); the new handler is active after one VSCodium window reload.
- The review notice in the permission prompt's diff area no longer says "(editable)" and now reads "A diff view was opened in VSCodium. Review and edit if needed".

## [1.3.1] - 2026-12-29
Semver level: PATCH — rendering fix, the review contract is unchanged.

### Fixed
- `metadata.diff` is now a valid one-line unified diff hunk (`@@ -1,1 +1,1 @@` + one context line) so the TUI's Diff widget actually renders the review notice. A headerless plain string was parsed as a diff file header and skipped, leaving an empty (but full-height) diff area in the permission prompt.

## [1.3.0] - 2026-12-29
Semver level: MINOR — the review notice moves from the terminal prompt line to the TUI's diff area; the approval flow is unchanged.

### Changed
- The `edit` permission request now carries `metadata.diff` with the message "A .diff file was opened in VSCodium (editable). Review and edit if needed", so the TUI renders it in the prompt's diff area in place of the "No diff provided" fallback. The `evaluate` hook no longer sets `event.message`, so nothing extra is printed in the terminal.

## [1.2.1] - 2026-12-29
Semver level: PATCH — bug fix, the review contract is unchanged.

### Fixed
- The `evaluate` hook now finds the pending .diff via `metadata.diffFile` (legacy
  `sessionID:source.id` key kept as fallback), so nested Code Mode calls
  (`execute` -> `tools.edit`/`tools.write`/`tools.patch`) open the editable .diff tab
  in VSCodium when the rules resolve to `ask`, exactly like direct calls.
  Previously the lookup missed, and the diff was applied without a review tab even
  though the terminal prompt was shown.
- The tool result no longer says "pre-authorized" when no review tab was opened; it
  now says the diff was applied as-is.

## [1.2.0] - 2026-12-26
Semver level: MINOR — new behavior on top of the review flow, backward compatible.

### Changed
- The .diff is now opened in VSCodium only when the permission rules resolve the
  edit to "ask": the `permission.hook("evaluate")` hook (which runs for `allow`/`ask`
  decisions before the prompt is published) opens the .diff tab on `ask` and does
  nothing on `allow`. Pre-authorized edits (`allow`, including saved "always
  allow" approvals) are applied directly from the temp .diff file, with no editor
  tab and no terminal prompt. Save/close on approval and the wait-for-settle now
  run only when the .diff was actually opened. The tool result message
  distinguishes "reviewed" from "pre-authorized" applications.

## [1.1.1] - 2026-12-26
Semver level: PATCH — bug fix, no behavior change for the review flow.

### Fixed
- `saveAndCloseInEditor()` now passes `--open-url` when invoking the helper URI
  (`vscode://opencode.vscodium-diff-helper/save-close?path=...`). Without it, the
  VSCodium CLI resolved the URI as a file path and opened a phantom
  `save-close?path=...` editor tab per approval, and the save/close handler never
  fired. The .diff tab is now actually saved and closed on approval.

## [1.1.0] - 2026-12-25
Semver level: MINOR — new behavior added on top of the 1.0.0 review flow, backward compatible.

### Added
- On terminal approval, the .diff tab open in VSCodium is saved (persisting
  unsaved user edits) and closed via the bundled vscodium-diff-helper
  extension (vscode-extension/), before the .diff is re-read and applied.

## [1.0.0] - 2026-12-25

Semver level: MAJOR — first versioned release of the plugin: it establishes the editor-review contract for file edits, so the baseline starts at 1.0.0
rather than 0.x.

### Added

- Initial version.

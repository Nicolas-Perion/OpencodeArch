# vscodium-diff

Editor-reviewed file edits for OpenCode running inside a VSCodium integrated
terminal.

## Behavior

When OpenCode runs in a terminal embedded in VSCodium, this plugin replaces the built-in `edit`, `write` and `patch` tools (same names, same inputs) with
versions that follow this flow:

1. The proposed change is rendered as a unified `.diff` file under
   `/tmp/opencode/vscodium-diff/<sessionID>/<toolCallID>.diff`, and before/after
   copies of every touched file are written under
   `/tmp/opencode/vscodium-diff/<sessionID>/<toolCallID>/before/<rel>` and
   `.../after/<rel>` (a new file gets an empty before side, a deletion an empty
   after side).
2. The change is opened in the active VSCodium window as one native diff view
   per file (`codium --reuse-window --diff <before> <after>`): the whole file,
   additions in green, deletions in red, right side editable — the same view as
   clicking a modified file in the Source Control section.
3. The standard permission prompt appears in the terminal (action `edit`,
   resource = target path). The prompt's diff area renders the message
   "A diff view was opened in VSCodium. Review and edit if needed"
   (sent as `metadata.diff` on the permission request) in place of the built-in
   "No diff provided" fallback; no extra line is printed in the terminal.
   `metadata.diff` is a valid one-line unified diff hunk (`@@` header + one context
   line): the TUI's Diff widget skips any line before the first `@@` header, so a
   headerless plain string would render as an empty diff area.
4. You review and optionally edit the right side of each diff view (no need to
   save it manually).
5. When you approve in the terminal, the plugin asks VSCodium to save and close
   each diff tab (persisting your unsaved edits in the `after` copies), waits for
   the files to settle on disk, re-reads them, regenerates the unified diff from
   before + edited after, and applies it to the real file(s) with
   `git apply --recount` (per file section). On reject, nothing is written. If the
   regenerated diff is inconsistent, `git apply` fails cleanly and the tool
   returns an error; no file is modified by the failing section.

Because the built-in tools are removed, the model cannot bypass this flow: every file modification goes through the editor review.

## Save and close on approval

On approval, the plugin opens
`vscode://opencode.vscodium-diff-helper/save-close-diff?original=<before>&modified=<after>`
in VSCodium via `codium --reuse-window --open-url <uri>`: the `--open-url` flag is
what makes the CLI route the URI to the extension's URI handler instead of
treating it as a file path. A tiny helper extension (source in `vscode-extension/`
beside this plugin) is copied into `~/.vscode-oss/extensions/` on every run; it
finds the diff tab whose original/modified files match, saves the modified side
(`TextDocument.save()`, which persists unsaved edits) and closes the tab. The
helper becomes active after one VSCodium window reload (Developer: Reload
Window); until then the plugin falls back to reading the `after` copies from
disk, so save the diff view manually (Ctrl+S) in that case.

## Pre-authorized edits

The diff views are opened in VSCodium only when the session's permission rules
resolve the edit to `ask`. The plugin checks the `permission.hook("evaluate")`
hook, which runs for `allow` and `ask` decisions before any prompt is published:
on `ask` it opens one diff view per file in the active window; on `allow` it
opens nothing. If a rule — or a saved "always allow" approval — resolves the
edit to `allow`, the change is applied directly from the temporary `.diff`
file, with no terminal prompt and no editor tab. The save/close-on-approval
step likewise runs only when a diff view was actually opened.

## Detection

The plugin activates only when all of the following hold:

- `TERM_PROGRAM=vscode` (set by the VS Code / VSCodium integrated terminal),
- at least one `VSCODE_*` variable is present (`VSCODE_PID`, `VSCODE_CWD`,
  `VSCODE_GIT_IPC_HANDLE`, ...),
- an editor CLI is resolvable: `$VSCODIUM_CLI`, else `codium`, else `code`,
  else `/opt/vscodium-bin/codium`.

Outside a VSCodium terminal (SSH, `opencode serve`, external terminal), the
plugin stays inert and the built-in tools remain unchanged.

## Environment variables

- `OPENCODE_VSCODIUM_DIFF=off` — force-disable the plugin.
- `OPENCODE_VSCODIUM_DIFF=on` — force-enable even without the detection signals
  (a resolvable CLI is still required).
- `VSCODIUM_CLI=/path/to/cli` — override the editor CLI binary.

## Notes and limits

- On approval each diff tab is saved and closed automatically (requires the helper extension, active after one VSCodium window reload). Before that, save it manually (Ctrl+S) for your edits to be picked up.
- The left side of a diff view is read-only; edits happen on the right side (the `after` copy), from which the diff is regenerated before applying.
- New files, deletions and multi-file patches are supported (one diff view per file).
- Paths outside the active location additionally trigger the `external_directory` permission, as with the built-in tools.
- Binary files are rejected.
- No formatter is run after applying (the built-in tools may run one).
- Temp files (`.diff` plus the `before/`/`after/` copies) older than 24 h are pruned from `/tmp/opencode/vscodium-diff/`.
- No change to `opencode.jsonc` is required: plugins in `~/.config/opencode/plugins/` are auto-discovered, and the `edit * ask` permission rule is reused as-is.

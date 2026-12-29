# vscodium-diff

Editor-reviewed file edits for OpenCode running inside a VSCodium integrated
terminal.

## Behavior

When OpenCode runs in a terminal embedded in VSCodium, this plugin replaces the built-in `edit`, `write` and `patch` tools (same names, same inputs) with
versions that follow this flow:

1. The proposed change is rendered as a unified `.diff` file under
   `/tmp/opencode/vscodium-diff/<sessionID>/<toolCallID>.diff`.
2. That `.diff` file is opened in the active VSCodium window
   (`codium --reuse-window <file>.diff`): additions in green, deletions in red, fully editable.
3. The standard permission prompt appears in the terminal (action `edit`,
   resource = target path). The prompt's diff area renders the message
   "A .diff file was opened in VSCodium (editable). Review and edit if needed"
   (sent as `metadata.diff` on the permission request) in place of the built-in
   "No diff provided" fallback; no extra line is printed in the terminal.
   `metadata.diff` is a valid one-line unified diff hunk (`@@` header + one context
   line): the TUI's Diff widget skips any line before the first `@@` header, so a
   headerless plain string would render as an empty diff area.
4. You review and optionally edit the `.diff` in VSCodium (no need to save it manually).
5. When you approve in the terminal, the plugin asks VSCodium to save and close the `.diff` tab (persisting your unsaved edits), waits for the file to settle on disk, re-reads it, and applies it to the real file(s) with `git apply --recount` (per file section). On reject, nothing is written. If the edited `.diff` is inconsistent, `git apply` fails cleanly and the tool returns an error; no file is modified by the failing section.

Because the built-in tools are removed, the model cannot bypass this flow: every file modification goes through the editor review.

## Save and close on approval

On approval, the plugin opens
`vscode://opencode.vscodium-diff-helper/save-close?path=<diff file>` in
VSCodium via `codium --reuse-window --open-url <uri>`: the `--open-url` flag is
what makes the CLI route the URI to the extension's URI handler instead of
treating it as a file path. A tiny helper extension (source in `vscode-extension/` beside this
plugin) is copied into `~/.vscode-oss/extensions/` on first run; it shows the
`.diff` document, saves it (`workbench.action.files.save`, which persists
unsaved edits) and closes its tab (`workbench.action.closeActiveEditor`). The
helper becomes active after one VSCodium window reload (Developer: Reload
Window); until then the plugin falls back to reading the `.diff` from disk, so
save it manually (Ctrl+S) in that case.

## Pre-authorized edits

The .diff is opened in VSCodium only when the session's permission rules resolve
the edit to `ask`. The plugin checks the `permission.hook("evaluate")` hook, which
runs for `allow` and `ask` decisions before any prompt is published: on `ask` it
opens the .diff tab in the active window; on `allow` it opens nothing. If a rule —
or a saved "always allow" approval — resolves the edit to `allow`, the change is
applied directly from the temporary .diff file, with no terminal prompt and no
editor tab. The save/close-on-approval step likewise runs only when the .diff was
actually opened.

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

- On approval the `.diff` tab is saved and closed automatically (requires the helper extension, active after one VSCodium window reload). Before that, save it manually (Ctrl+S) for your edits to be picked up.
- New files, deletions and multi-file patches are supported (one `.diff` with several sections).
- Paths outside the active location additionally trigger the `external_directory` permission, as with the built-in tools.
- Binary files are rejected.
- No formatter is run after applying (the built-in tools may run one).
- Temp `.diff` files older than 24 h are pruned from `/tmp/opencode/vscodium-diff/`.
- No change to `opencode.jsonc` is required: plugins in `~/.config/opencode/plugins/` are auto-discovered, and the `edit * ask` permission rule is reused as-is.

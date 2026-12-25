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
   resource = target path), annotated with the path of the `.diff` file.
4. You review and optionally edit the `.diff` in VSCodium and save it
   (Ctrl+S).
5. When you approve in the terminal, the plugin re-reads the `.diff` from disk (your edited version if you saved one) and applies it to the real file(s) with `git apply --recount` (per file section). On reject, nothing is written. If the edited `.diff` is inconsistent, `git apply` fails cleanly and the tool returns an error; no file is modified by the failing section.

Because the built-in tools are removed, the model cannot bypass this flow: every file modification goes through the editor review.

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

- The `.diff` must be saved (Ctrl+S) in VSCodium for your edits to be picked up at approval time.
- New files, deletions and multi-file patches are supported (one `.diff` with several sections).
- Paths outside the active location additionally trigger the `external_directory` permission, as with the built-in tools.
- Binary files are rejected.
- No formatter is run after applying (the built-in tools may run one).
- Temp `.diff` files older than 24 h are pruned from `/tmp/opencode/vscodium-diff/`.
- No change to `opencode.jsonc` is required: plugins in `~/.config/opencode/plugins/` are auto-discovered, and the `edit * ask` permission rule is reused as-is.

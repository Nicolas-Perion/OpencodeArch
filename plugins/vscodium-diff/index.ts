// vscodium-diff — editor-reviewed file edits for OpenCode.
//
// When OpenCode runs inside a VSCodium integrated terminal, this plugin
// replaces the built-in edit/write/patch tools with equivalents that:
//   1. render the proposed change as a unified .diff file and write before/after
//      copies of every touched file,
//   2. if the permission rules resolve the edit to "ask", open each file as a native
//      VSCodium diff view (`codium --reuse-window --diff <before> <after>`) in the
//      active window — whole file, additions in green, deletions in red, right
//      side editable, like clicking a modified file in Source Control;
//      pre-authorized edits (effect "allow") skip this step entirely,
//   3. ask for approval in the terminal (permission action "edit"),
//   4. after approval, ask VSCodium to save and close the diff tabs (persisting the
//      user's edits in the after copies), re-read those copies from disk, regenerate
//      the diff and apply it to the real file(s) with `git apply`.
//
// Outside a VSCodium terminal the plugin does nothing and the built-in tools
// stay untouched. Set OPENCODE_VSCODIUM_DIFF=off to disable, =on to force.

import { Plugin } from "@opencode/plugin"
import { execFileSync, spawn } from "node:child_process"
import {
  accessSync,
  constants,
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { homedir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const TMP_ROOT = "/tmp/opencode/vscodium-diff"
const PRUNE_AFTER_MS = 24 * 60 * 60 * 1000

// Tiny VSCodium extension (source in ./vscode-extension, copied into the
// extensions dir on every run) that saves and closes the diff review tabs on
// approval.
const HELPER_EXT_ID = "opencode.vscodium-diff-helper-0.1.0"
const HELPER_URI = "vscode://opencode.vscodium-diff-helper"
const PLUGIN_DIR = (import.meta as any).dir ?? dirname(fileURLToPath(import.meta.url))

// Rendered by the TUI in the permission prompt's diff area (via metadata.diff on the
// permission request) instead of the built-in "No diff provided" fallback. It must be
// a valid one-line unified diff hunk: the Diff widget skips every line before the first
// "@@ " header, so a headerless plain line would render as an empty diff area.
const REVIEW_MESSAGE =
  "@@ -1,1 +1,1 @@\n A diff view was opened in VSCodium. Review and edit if needed"

// --- detection ---------------------------------------------------------------

function isExecutable(p: string): boolean {
  try {
    if (p.includes("/")) {
      accessSync(p, constants.X_OK)
      return true
    }
    for (const dir of (process.env.PATH ?? "").split(":")) {
      try {
        accessSync(join(dir, p), constants.X_OK)
        return true
      } catch { }
    }
  } catch { }
  return false
}

function detectCli(): string | undefined {
  const flag = process.env.OPENCODE_VSCODIUM_DIFF
  if (flag === "off") return undefined
  const inEditorTerminal =
    process.env.TERM_PROGRAM === "vscode" &&
    Object.keys(process.env).some((k) => k.startsWith("VSCODE_"))
  if (flag !== "on" && !inEditorTerminal) return undefined
  for (const candidate of [process.env.VSCODIUM_CLI, "codium", "code", "/opt/vscodium-bin/codium"]) {
    if (candidate && isExecutable(candidate)) return candidate
  }
  return undefined
}

// --- temp housekeeping ---------------------------------------------------------

function pruneTmp(): void {
  try {
    for (const entry of readdirSync(TMP_ROOT)) {
      const dir = join(TMP_ROOT, entry)
      try {
        if (entry !== ".gen" && Date.now() - statSync(dir).mtimeMs > PRUNE_AFTER_MS) {
          rmSync(dir, { recursive: true, force: true })
        }
      } catch { }
    }
  } catch { }
}

// Copy the helper extension into the VSCodium extensions dir, refreshing its
// files on every run (the extension id stays the same, so no duplicate install).
// It becomes active after one VSCodium window reload.
function ensureHelperExtension(): boolean {
  try {
    const src = join(PLUGIN_DIR, "vscode-extension")
    const dst = join(homedir(), ".vscode-oss", "extensions", HELPER_EXT_ID)
    mkdirSync(dst, { recursive: true })
    for (const f of readdirSync(src)) copyFileSync(join(src, f), join(dst, f))
    return true
  } catch {
    return false
  }
}

// Ask VSCodium (via the helper extension URI handler) to save the modified side
// of the given diff tab and close it.
// NB: --open-url is required — without it the CLI treats the vscode:// URI as a
// file path and opens a phantom "save-close-diff?..." tab instead of routing the
// URI to the registered handler.
function saveAndCloseDiffInEditor(cli: string, original: string, modified: string): void {
  const query = `original=${encodeURIComponent(original)}&modified=${encodeURIComponent(modified)}`
  spawn(cli, ["--reuse-window", "--open-url", `${HELPER_URI}/save-close-diff?${query}`], {
    detached: true,
    stdio: "ignore",
  }).unref()
}

// Wait until the file stops changing on disk (the editor may be saving it).
async function waitForFileSettle(file: string, timeoutMs = 3000): Promise<void> {
  const start = Date.now()
  let last = -1
  let stableSince = start
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 100))
    let mtime = -1
    try {
      mtime = statSync(file).mtimeMs
    } catch {
      return
    }
    if (mtime !== last) {
      last = mtime
      stableSince = Date.now()
    } else if (Date.now() - stableSince >= 300 && Date.now() - start >= 300) {
      return
    }
  }
}

function writeTmp(dir: string, name: string, content: string): string {
  mkdirSync(dir, { recursive: true })
  const p = join(dir, name)
  writeFileSync(p, content)
  return p
}

// Before/after review copies for one file: reviewDir/before/<rel> and
// reviewDir/after/<rel>. Path segments that could escape the review dir are dropped.
function reviewPaths(reviewDir: string, rel: string): { beforePath: string; afterPath: string } {
  const safe = rel.split("/").filter((s) => s && s !== "." && s !== "..").join("/") || "file"
  return { beforePath: join(reviewDir, "before", safe), afterPath: join(reviewDir, "after", safe) }
}

// --- unified diff generation / application -------------------------------------

// One unified diff section for one file.
// before === null => new file, after === null => deleted file.
function unifiedDiff(genDir: string, rel: string, before: string | null, after: string | null): string {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  const beforePath = before === null ? "/dev/null" : writeTmp(genDir, `${id}.before`, before)
  const afterPath = after === null ? "/dev/null" : writeTmp(genDir, `${id}.after`, after)
  const beforeLabel = before === null ? "/dev/null" : `a/${rel}`
  const afterLabel = after === null ? "/dev/null" : `b/${rel}`
  try {
    return execFileSync(
      "diff",
      ["-u", "--label", beforeLabel, "--label", afterLabel, beforePath, afterPath],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    )
  } catch (e: any) {
    if (e.status === 1 && typeof e.stdout === "string") return e.stdout // diff exits 1 when files differ
    throw e
  }
}

// Split a (possibly user-edited) multi-file unified diff into per-file sections.
function splitUnifiedDiff(text: string): string[] {
  const sections: string[] = []
  let cur: string[] = []
  for (const line of text.split("\n")) {
    if (line.startsWith("--- ") && cur.length > 0) {
      sections.push(cur.join("\n"))
      cur = [line]
    } else {
      cur.push(line)
    }
  }
  if (cur.length > 0) sections.push(cur.join("\n"))
  return sections.filter((s) => /^\+\+\+ /m.test(s))
}

// Apply one diff section. Internal sections use a/ b/ labels (-p1, cwd =
// location dir); external sections use absolute paths (-p0, cwd = /).
function applySection(section: string, locationDir: string): string | undefined {
  const minus = section.match(/^--- (.+)$/m)?.[1]?.trim() ?? ""
  const plus = section.match(/^\+\+\+ (.+)$/m)?.[1]?.trim() ?? ""
  const internal = plus.startsWith("b/") || (plus === "/dev/null" && minus.startsWith("a/"))
  // NB: `-C <dir>` is git's global option and must come before the subcommand;
  // after `apply` it would be parsed as apply's own `-C<n>` option.
  const args = internal
    ? ["-C", locationDir, "apply", "--recount", "--whitespace=nowarn", "-p1"]
    : ["-C", "/", "apply", "--recount", "--whitespace=nowarn", "-p0"]
  try {
    execFileSync("git", args, { input: section, stdio: ["pipe", "pipe", "pipe"] })
    return undefined
  } catch (e: any) {
    return String(e.stderr ?? e.message)
  }
}

// --- apply_patch format (input of the patch tool) ----------------------------

interface PatchSection {
  type: "add" | "update" | "delete" | "move"
  path: string
  to?: string
  lines: string[]
}

function parseApplyPatch(text: string): PatchSection[] {
  const sections: PatchSection[] = []
  let cur: PatchSection | null = null
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\r$/, "")
    let m: RegExpMatchArray | null
    if ((m = line.match(/^\*\*\* Add File: (.+)$/))) cur = { type: "add", path: m[1].trim(), lines: [] }
    else if ((m = line.match(/^\*\*\* Update File: (.+)$/))) cur = { type: "update", path: m[1].trim(), lines: [] }
    else if ((m = line.match(/^\*\*\* Delete File: (.+)$/))) cur = { type: "delete", path: m[1].trim(), lines: [] }
    else if ((m = line.match(/^\*\*\* Move File: (.+) to (.+)$/))) cur = { type: "move", path: m[1].trim(), to: m[2].trim(), lines: [] }
    if (cur) {
      if (!sections.includes(cur)) sections.push(cur)
      if (!line.startsWith("***")) cur.lines.push(line)
    }
  }
  return sections
}

// Sequential applier for the body of an Update section.
function applySectionLines(before: string, lines: string[]): string {
  const orig = before.split("\n")
  const out: string[] = []
  let i = 0
  const findFrom = (text: string): number => {
    for (let j = i; j < orig.length; j++) if (orig[j] === text) return j
    return -1
  }
  for (const line of lines) {
    if (line.startsWith("@@")) continue
    if (line.startsWith("+")) {
      out.push(line.slice(1))
      continue
    }
    const text = line.startsWith(" ") || line.startsWith("-") ? line.slice(1) : line
    const idx = findFrom(text)
    if (idx === -1) throw new Error(`patch context not found: ${JSON.stringify(text)}`)
    out.push(...orig.slice(i, idx))
    if (line.startsWith("-")) i = idx + 1
    else {
      out.push(text)
      i = idx + 1
    }
  }
  out.push(...orig.slice(i))
  return out.join("\n")
}

// --- plugin --------------------------------------------------------------------

interface FileChange {
  rel: string
  abs: string
  before: string | null
  after: string | null
}

interface PendingReview {
  diffFile: string
  pairs: { rel: string; beforePath: string; afterPath: string }[]
  opened: boolean
}

export default Plugin.define({
  id: "vscodium-diff",
  async setup(ctx) {
    const cli = detectCli()
    if (!cli) return // not in a VSCodium integrated terminal: leave built-in tools untouched

    // Install/refresh the save/close helper extension (active after one VSCodium reload).
    const helperReady = ensureHelperExtension()

    const locationDir = ctx.location.directory
    const genDir = join(TMP_ROOT, ".gen")
    const pending = new Map<string, PendingReview>()

    const resolvePath = (p: string): { abs: string; rel: string } => {
      const abs = resolve(locationDir, p)
      return { abs, rel: relative(locationDir, abs) }
    }

    const readCurrent = (abs: string): { kind: "ok"; content: string } | { kind: "missing" } | { kind: "binary" } => {
      try {
        const content = readFileSync(abs, "utf8")
        if (content.includes("\0")) return { kind: "binary" }
        return { kind: "ok", content }
      } catch {
        return { kind: "missing" }
      }
    }

    const reviewAndApply = async (context: any, files: FileChange[]): Promise<{ content: string }> => {
      pruneTmp()
      const parts = files
        .map((f) => unifiedDiff(genDir, f.rel, f.before, f.after))
        .filter((s) => s.trim().length > 0)
      if (parts.length === 0) {
        return { content: "No changes: the proposed content is identical to the current file(s)." }
      }
      const sessionDir = join(TMP_ROOT, context.sessionID)
      const reviewDir = join(sessionDir, context.id)
      mkdirSync(reviewDir, { recursive: true })
      const diffFile = join(sessionDir, `${context.id}.diff`)
      writeFileSync(diffFile, parts.join("\n"))

      // Before/after copies opened as native diff views (`codium --diff`) on "ask".
      // A new file gets an empty before side, a deletion an empty after side.
      const pairs = files.map((f) => {
        const { beforePath, afterPath } = reviewPaths(reviewDir, f.rel)
        mkdirSync(dirname(beforePath), { recursive: true })
        mkdirSync(dirname(afterPath), { recursive: true })
        writeFileSync(beforePath, f.before ?? "")
        writeFileSync(afterPath, f.after ?? "")
        return { rel: f.rel, beforePath, afterPath }
      })

      // The diff views are opened in the active VSCodium window only if the
      // permission rules resolve this edit to "ask" (see the evaluate hook
      // below). A pre-authorized edit (effect "allow") is applied without any
      // editor tab.
      const key = `${context.sessionID}:${context.id}`
      const entry: PendingReview = { diffFile, pairs, opened: false }
      pending.set(key, entry)
      // Also key by the absolute diff path: the evaluate hook matches it via
      // event.metadata.diffFile, which also works for nested Code Mode calls.
      pending.set(diffFile, entry)
      try {
        // Preserve the external_directory guard for paths outside the location.
        for (const f of files) {
          if (f.abs !== locationDir && !f.abs.startsWith(locationDir + "/")) {
            await ctx.permission.assert({
              sessionID: context.sessionID,
              agent: context.agent,
              source: { type: "tool", messageID: context.messageID, id: context.id },
              action: "external_directory",
              resources: [`${dirname(f.abs)}/*`],
              save: [],
            })
          }
        }
        // Terminal approval prompt (rule `edit * ask` applies). `metadata.diff` is
        // rendered by the TUI in the prompt's diff area in place of its "No diff
        // provided" fallback, so the review notice shows up there, not as a
        // terminal message.
        await ctx.permission.assert({
          sessionID: context.sessionID,
          agent: context.agent,
          source: { type: "tool", messageID: context.messageID, id: context.id },
          action: "edit",
          resources: files.map((f) => f.abs),
          save: files.map((f) => f.abs),
          metadata: { diffFile, diff: REVIEW_MESSAGE },
        })
      } finally {
        pending.delete(key)
        pending.delete(diffFile)
      }

      let sections: string[]
      if (helperReady && entry.opened) {
        // Ask VSCodium to save (persisting unsaved edits in the after copies) and
        // close each diff tab, wait for the after files to settle, then re-read
        // them and regenerate the diff from before + edited after.
        for (const p of entry.pairs) saveAndCloseDiffInEditor(cli, p.beforePath, p.afterPath)
        const regenerated: string[] = []
        for (let i = 0; i < files.length; i++) {
          const f = files[i]
          await waitForFileSettle(entry.pairs[i].afterPath)
          let afterEdited: string | null
          try {
            afterEdited = readFileSync(entry.pairs[i].afterPath, "utf8")
          } catch {
            afterEdited = f.after
          }
          // A deletion whose after side is still empty stays a deletion.
          if (f.after === null && afterEdited === "") afterEdited = null
          const section = unifiedDiff(genDir, f.rel, f.before, afterEdited)
          if (section.trim().length > 0) regenerated.push(section)
        }
        sections = regenerated
      } else {
        // No review tab was opened (pre-authorized edit): apply the .diff as-is.
        sections = splitUnifiedDiff(readFileSync(diffFile, "utf8"))
      }

      const failures: string[] = []
      for (const section of sections) {
        const err = applySection(section, locationDir)
        if (err) failures.push(err.trim().split("\n")[0])
      }
      if (failures.length > 0) {
        return {
          content: `Error: ${failures.length} diff section(s) could not be applied (the diff view may have been edited inconsistently):\n${failures.join("\n")}\nDiff file kept at ${diffFile} — fix it or call the tool again.`,
        }
      }
      return {
        content: entry.opened
          ? `Applied the reviewed diff (${sections.length} file(s): ${files.map((f) => f.rel).join(", ")}). Diff file: ${diffFile}`
          : `Applied the diff as-is (no review tab was opened) (${sections.length} file(s): ${files.map((f) => f.rel).join(", ")}). Diff file: ${diffFile}`,
      }
    }

    const toolReg = await ctx.tool.transform((editor) => {
      editor.remove("edit")
      editor.remove("write")
      editor.remove("patch")

      editor.add({
        name: "edit",
        description:
          "Replaces text in an existing file. Supply path, oldString and a different newString; oldString must match exactly once unless replaceAll is true. The proposed change is opened as an editable diff view in VSCodium (like Source Control) and applied only after you approve it in the terminal.",
        input: {
          type: "object",
          properties: {
            path: { type: "string", description: "File to edit" },
            oldString: { type: "string" },
            newString: { type: "string" },
            replaceAll: { type: "boolean" },
          },
          required: ["path", "oldString", "newString"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (input: any, context: any) => {
          const { abs, rel } = resolvePath(input.path)
          const cur = readCurrent(abs)
          if (cur.kind === "missing") return { content: `Error: file does not exist: ${input.path} (use write to create it)` }
          if (cur.kind === "binary") return { content: `Error: binary file not supported: ${input.path}` }
          const before = cur.content
          let after: string
          if (input.replaceAll === true) {
            if (!before.includes(input.oldString)) return { content: `Error: oldString not found in ${input.path}` }
            after = before.split(input.oldString).join(input.newString)
          } else {
            const first = before.indexOf(input.oldString)
            if (first === -1) return { content: `Error: oldString not found in ${input.path}` }
            if (before.indexOf(input.oldString, first + input.oldString.length) !== -1) {
              return { content: `Error: oldString matches multiple locations in ${input.path}; add more context or set replaceAll` }
            }
            after = before.slice(0, first) + input.newString + before.slice(first + input.oldString.length)
          }
          return reviewAndApply(context, [{ rel, abs, before, after }])
        },
      })

      editor.add({
        name: "write",
        description:
          "Creates or completely replaces a text file from path and content; creates missing parent directories. The proposed change is opened as an editable diff view in VSCodium (like Source Control) and applied only after you approve it in the terminal.",
        input: {
          type: "object",
          properties: {
            path: { type: "string", description: "File to write" },
            content: { type: "string" },
          },
          required: ["path", "content"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (input: any, context: any) => {
          const { abs, rel } = resolvePath(input.path)
          const cur = readCurrent(abs)
          if (cur.kind === "binary") return { content: `Error: binary file not supported: ${input.path}` }
          const before = cur.kind === "ok" ? cur.content : null
          return reviewAndApply(context, [{ rel, abs, before, after: input.content }])
        },
      })

      editor.add({
        name: "patch",
        description:
          "Applies one patch that can add, update, move or delete several files via patchText (*** Add File / *** Update File / *** Delete File / *** Move File sections). The proposed change is opened as editable diff views in VSCodium (one per file, like Source Control) and applied only after you approve it in the terminal.",
        input: {
          type: "object",
          properties: { patchText: { type: "string" } },
          required: ["patchText"],
          additionalProperties: false,
        },
        options: { codemode: true },
        execute: async (input: any, context: any) => {
          const files: FileChange[] = []
          for (const s of parseApplyPatch(input.patchText)) {
            if (s.type === "add") {
              const { abs, rel } = resolvePath(s.path)
              const content = s.lines.filter((l) => l.startsWith("+")).map((l) => l.slice(1)).join("\n")
              files.push({ rel, abs, before: null, after: content.length > 0 ? content + "\n" : "" })
            } else if (s.type === "delete") {
              const { abs, rel } = resolvePath(s.path)
              const cur = readCurrent(abs)
              if (cur.kind !== "ok") return { content: `Error: cannot delete missing file: ${s.path}` }
              files.push({ rel, abs, before: cur.content, after: null })
            } else if (s.type === "move") {
              const from = resolvePath(s.path)
              const to = resolvePath(s.to ?? s.path)
              const cur = readCurrent(from.abs)
              if (cur.kind !== "ok") return { content: `Error: cannot move missing file: ${s.path}` }
              files.push({ rel: from.rel, abs: from.abs, before: cur.content, after: null })
              files.push({ rel: to.rel, abs: to.abs, before: null, after: cur.content })
            } else {
              const { abs, rel } = resolvePath(s.path)
              const cur = readCurrent(abs)
              if (cur.kind === "missing") return { content: `Error: patch updates a file that does not exist: ${s.path}` }
              if (cur.kind === "binary") return { content: `Error: binary file not supported: ${s.path}` }
              let after: string
              try {
                after = applySectionLines(cur.content, s.lines)
              } catch (e: any) {
                return { content: `Error: patch section for ${s.path} does not apply: ${e.message}` }
              }
              files.push({ rel, abs, before: cur.content, after })
            }
          }
          if (files.length === 0) return { content: "Error: empty patch" }
          return reviewAndApply(context, files)
        },
      })
    })

    const permReg = await ctx.permission.hook("evaluate", async (event) => {
      if (event.action !== "edit" && event.action !== "external_directory") return
      // Match the pending review via metadata.diffFile (set by the assert in
      // reviewAndApply), which also works for nested Code Mode calls where
      // source.id does not match the tool call id; legacy key as fallback.
      const meta = event.metadata?.diffFile
      const p =
        (typeof meta === "string" && pending.get(meta)) ||
        (event.source ? pending.get(`${event.sessionID}:${event.source.id}`) : undefined)
      if (!p) return
      // Open one native diff view per file in the active VSCodium window
      // (non-blocking) only when the rules resolve to "ask": the user will be
      // prompted, so the review tabs must be visible before the prompt is
      // published. A pre-authorized edit (effect "allow") gets no editor tab and
      // no prompt. The review notice is rendered by the TUI in the prompt's diff
      // area via metadata.diff (set in reviewAndApply), not as a terminal message.
      if (event.effect === "ask" && !p.opened) {
        p.opened = true
        for (const pair of p.pairs) {
          spawn(cli, ["--reuse-window", "--diff", pair.beforePath, pair.afterPath], {
            detached: true,
            stdio: "ignore",
          }).unref()
        }
      }
    })

    return async () => {
      await toolReg.dispose()
      await permReg.dispose()
    }
  },
})

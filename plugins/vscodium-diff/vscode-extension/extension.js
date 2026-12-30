// Helper for the vscodium-diff OpenCode plugin.
// URIs:
//   vscode://opencode.vscodium-diff-helper/save-close-diff?original=<file>&modified=<file>
//     saves the modified side of the matching diff tab, then closes the tab.
//   vscode://opencode.vscodium-diff-helper/save-close?path=<file>
//     legacy: shows the given document, saves it, then closes its editor tab.
const vscode = require("vscode")

async function saveAndCloseDiffTab(original, modified) {
  const origFs = vscode.Uri.file(original).fsPath
  const modFs = vscode.Uri.file(modified).fsPath
  const matching = []
  for (const group of vscode.window.tabGroups.all) {
    for (const tab of group.tabs) {
      const input = tab.input
      if (
        vscode.TabInputTextDiff &&
        input instanceof vscode.TabInputTextDiff &&
        input.original.fsPath === origFs &&
        input.modified.fsPath === modFs
      ) {
        matching.push(tab)
      }
    }
  }
  for (const tab of matching) {
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(modified))
    if (doc.isDirty) await doc.save()
    await vscode.window.tabGroups.close(tab)
  }
}

function activate(context) {
  context.subscriptions.push(
    vscode.window.registerUriHandler({
      async handleUri(uri) {
        const query = new URLSearchParams(uri.query)
        if (uri.path === "/save-close-diff") {
          const original = query.get("original")
          const modified = query.get("modified")
          if (!original || !modified) return
          try {
            await saveAndCloseDiffTab(original, modified)
          } catch (err) {
            console.error("vscodium-diff-helper save-close-diff failed:", err)
          }
          return
        }
        if (uri.path === "/save-close") {
          const target = query.get("path")
          if (!target) return
          try {
            const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(target))
            await vscode.window.showTextDocument(doc, { preview: false })
            await vscode.commands.executeCommand("workbench.action.files.save")
            await vscode.commands.executeCommand("workbench.action.closeActiveEditor")
          } catch (err) {
            console.error("vscodium-diff-helper save-close failed:", err)
          }
        }
      },
    }),
  )
}

function deactivate() {}

module.exports = { activate, deactivate }

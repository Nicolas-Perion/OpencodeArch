// Helper for the vscodium-diff OpenCode plugin.
// URI: vscode://opencode.vscodium-diff-helper/save-close?path=<file>
// Shows the given document, saves it (persisting unsaved edits), then closes
// its editor tab.
const vscode = require("vscode")

function activate(context) {
  context.subscriptions.push(
    vscode.window.registerUriHandler({
      async handleUri(uri) {
        if (uri.path !== "/save-close") return
        const target = new URLSearchParams(uri.query).get("path")
        if (!target) return
        try {
          const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(target))
          await vscode.window.showTextDocument(doc, { preview: false })
          await vscode.commands.executeCommand("workbench.action.files.save")
          await vscode.commands.executeCommand("workbench.action.closeActiveEditor")
        } catch (err) {
          console.error("vscodium-diff-helper save-close failed:", err)
        }
      },
    }),
  )
}

function deactivate() {}

module.exports = { activate, deactivate }

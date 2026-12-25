# Registry

This directory is the registry of the OpenCode architecture: every agent, skill,
command, MCP server and plugin managed by the Grand Architect is indexed here.

## Layout

- `index/` — one file per artifact type (`agents.md`, `skills.md`, `commands.md`,
  `mcp.md`, `plugins.md`). Each is a table `id | description | version | last update`; the
  `description` column repeats the artifact's own `description` field.
- `changelogs/<type>/<id>.md` — one Keep a Changelog file per artifact;
  versions follow semantic versioning (MAJOR.MINOR.PATCH).
- `audits/` — audit reports (outputs of the monthly global audit and of on-demand
  project audits). Standing anomaly notes (inputs) live outside the registry, in
  `~/.config/opencode/utils/grand-architect/references/audit-notes.md`: they are read and
  processed at the start of every audit, then deleted once fixed.

## Formats

- Index files follow `~/.config/opencode/utils/grand-architect/templates/index-model.md`.
- Changelog files follow `~/.config/opencode/utils/grand-architect/templates/changelog-model.md`
  (Keep a Changelog categories: Added, Changed, Deprecated, Removed, Fixed, Security).
- IDs are lowercase kebab-case English.

## Update rule

At the end of every task that creates or modifies an artifact: update its row in
`index/<type>.md` (version + last update), append an entry to
`changelogs/<type>/<id>.md`, then commit in global scope: one commit grouping the
artifact files, its index row, its changelog, and any other file updated because of
the same change.

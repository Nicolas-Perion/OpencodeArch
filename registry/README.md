# Registry

This directory is the registry of the OpenCode architecture: every agent, skill,
command and MCP server managed by the Grand Architect is indexed here.

## Layout

- `index/` — one file per artifact type (`agents.md`, `skills.md`, `commands.md`,
  `mcp.md`). Each is a table `id | description | version | last update`; the
  `description` column repeats the artifact's own `description` field.
- `changelogs/<type>/<id>.md` — one Keep a Changelog file per artifact;
  versions follow semantic versioning (MAJOR.MINOR.PATCH).
- `audits/` — architecture audit reports (monthly global audit, on-demand project
  audits) and audit notes.

## Formats

- Index files follow `~/.config/opencode/utils/grand-architect/templates/index-model.md`.
- Changelog files follow `~/.config/opencode/utils/grand-architect/templates/changelog-model.md`
  (Keep a Changelog categories: Added, Changed, Deprecated, Removed, Fixed, Security).
- IDs are lowercase kebab-case English.

## Update rule

At the end of every task that creates or modifies an artifact: update its row in
`index/<type>.md` (version + last update), append an entry to
`changelogs/<type>/<id>.md`, then commit in global scope (one conventional commit
per elementary change).

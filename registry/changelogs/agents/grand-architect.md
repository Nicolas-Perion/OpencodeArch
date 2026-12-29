# Changelog

All notable changes to `grand-architect` are documented in this file.
Versions follow semantic versioning (MAJOR.MINOR.PATCH).

## [Unreleased]

## [2.0.0] - 2026-12-29
Semver level: MAJOR — the operating contract changes: no more autonomous writes.

### Changed
- Permissions: all edit allows removed; every edit asks for approval (global
  `edit * ask`), including edits to this file. `~/.config/opencode/**` is refined to
  `ask` for this agent, with `service.json` and `*.env*` hard-denied after it.
- Permissions: reads are silent inside `~/.config/opencode/` and `.opencode/` and
  denied everywhere else; sensitive files are denied after the allows (last
  matching rule wins).
- Permissions: in project scope, external access to the global config is limited to
  `~/.config/opencode/utils/grand-architect/*`; glob/grep agent rules removed (not
  path-scopable), the global ask catch-alls apply.
- Prompt: section 1 no longer claims autonomous application of validated changes;
  section 5 notes that config changes require explicit approval.

## [1.0.0] - 2026-12-18
Semver level: MAJOR — first versioned release of the agent: it establishes the
stable contract of the Grand Architect role, so the baseline starts at 1.0.0
rather than 0.x.

### Added
- Initial version.

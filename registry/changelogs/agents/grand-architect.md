# Changelog

All notable changes to `grand-architect` are documented in this file.
Versions follow semantic versioning (MAJOR.MINOR.PATCH).

## [Unreleased]

## [2.2.0] - 2026-12-30
Semver level: MINOR — shell hardening; the role contract is unchanged.

### Changed
- Permissions: the agent-level `shell *` catch-all (previously `ask`) is removed; the global `shell * deny` in opencode.jsonc now applies to this agent too, so file writes can no longer bypass the `write`/`edit`/`patch` tools — and the vscodium-diff editor review when the plugin is active — via `cat >`, heredocs, `tee`, `sed -i`, `cp`, `mv`, ... The whitelist below (git add/status/diff/log, opencode mcp/debug/reload, gh auth status, stdin-only pipe filters) still applies, because agent rules are appended after the global ones and the last matching rule wins.
- Permissions: added `git commit *` to the whitelist, needed to commit applied changes to the registry.

## [2.1.0] - 2026-12-30
Semver level: MINOR — new shell permission capabilities; the role contract is unchanged.

### Added
- Permissions: `shell gh auth status` allowed autonomously (read-only GitHub authentication check).
- Permissions: stdin-only pipe filters allowed autonomously — `head -?/-??/-???`, `tail -?/-??/-???`, `wc -?/-??` — so compound commands such as `opencode debug agents | head -40` run without prompting; forms that could name a file still ask.

## [2.0.1] - 2026-12-29
Semver level: PATCH — permissions bug fix; the role contract is unchanged.

### Fixed
- Permissions: `read * allow` followed by the secret denies (`*.env*`,
  `service.json`, `*/service.json`) repeated after it — agent rules are appended
  after the global ones, and read resources are location-relative when the session
  lives in ~/.config/opencode, so the 2.0.0 path-scoped allows never matched and
  every read was denied. `glob * allow` restored.
- Permissions: `external_directory` allow on `~/.config/opencode/*` for this agent
  only, so it can reach its own registry and templates from a project session; the
  global deny still applies to every other agent.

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

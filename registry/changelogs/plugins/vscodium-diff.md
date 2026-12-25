# Changelog

All notable changes to `vscodium-diff` are documented in this file.
Versions follow semantic versioning (MAJOR.MINOR.PATCH).

## [Unreleased]

## [1.1.0] - 2026-12-25
Semver level: MINOR — new behavior added on top of the 1.0.0 review flow, backward compatible.

### Added
- On terminal approval, the .diff tab open in VSCodium is saved (persisting
  unsaved user edits) and closed via the bundled vscodium-diff-helper
  extension (vscode-extension/), before the .diff is re-read and applied.

## [1.0.0] - 2026-12-25

Semver level: MAJOR — first versioned release of the plugin: it establishes the editor-review contract for file edits, so the baseline starts at 1.0.0
rather than 0.x.

### Added

- Initial version.

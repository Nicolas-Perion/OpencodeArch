# Audit notes

Standing notes recorded by the Grand Architect when it detects an anomaly in the
architecture (registry/file mismatch, missing artifact, misconfiguration, ...).

Rule: at the start of every audit (monthly automatic audit or manual audit), read
this file, process each note, and delete the note once its fix has been applied
and committed. An anomaly is never fixed on the fly without being recorded here
first.

## Notes

<!-- Note format:
### YYYY-MM-DD — <short title>
- Detected: <what the anomaly is>
- Impact: <why it matters>
- Proposed fix: <what should be done>
-->

### 2026-12-21 — Referenced skills are missing
- Detected: the grand-architect agent file (section 6) references the skills
  `commit`, `audit-architecture` and `write-readme`, but no `skills/` directory
  exists under ~/.config/opencode/.
- Impact: the pre-commit secret check and the audit procedure have no executable
  skill behind them; only manual equivalents are possible meanwhile.
- Proposed fix: create the three skills from
  `utils/grand-architect/templates/skill-model.md`, register them in
  `registry/index/skills.md` with a changelog each, one conventional commit per skill.

### 2026-12-29 — service.json readable by the grand-architect agent
- Detected: the agent rule `read ~/.config/opencode/** allow` is appended after the
  global `read ~/.config/opencode/service.json deny`, and the last matching rule
  wins, so the GA could read service.json without being asked.
- Impact: plaintext secret file readable by the GA.
- Proposed fix: applied in the same change — global deny on the whole
  `~/.config/opencode/**` path plus a frontmatter deny on service.json placed after
  the allow. Delete this note at the next audit once the fix is committed.

### 2026-12-29 — dead glob/grep path rules in the grand-architect frontmatter
- Detected: `opencode debug agents` shows `~` is not expanded for glob/grep and the
  grep resource is the regex (not a path), so rules like
  `grep ~/.config/opencode/** allow` never matched.
- Impact: cosmetic — those allows were dead; glob/grep effectively asked on everything.
- Proposed fix: applied in the same change — glob/grep agent rules removed, the
  global ask catch-alls apply. Delete this note at the next audit once the fix is
  committed.

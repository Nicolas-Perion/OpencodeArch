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

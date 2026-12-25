#!/usr/bin/env python3
"""Regenerate the automations inventory table in automations/automations.md.

Reads the `automation` table of the OpenCode runtime database (read-only) and
rewrites the section between the generated-table markers in
automations/automations.md.
The database remains the source of truth; automations/automations.md is only a
mirror.
"""
import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

REPO = Path(__file__).resolve().parents[1]  # ~/.config/opencode
DB = Path.home() / ".local/share/opencode/opencode.db"
TARGET = REPO / "automations" / "automations.md"
BEGIN = "<!-- BEGIN GENERATED TABLE (sync-automations.py) -->"
END = "<!-- END GENERATED TABLE -->"

HEADER = (
    "| id | name | directory | status | trigger | next due | action | last run | outcome |\n"
    "|----|------|-----------|--------|---------|----------|--------|----------|---------|"
)


def iso(ms, tz_name):
    if not ms:
        return "—"
    try:
        dt = datetime.fromtimestamp(int(ms) / 1000, tz=timezone.utc).astimezone(ZoneInfo(tz_name or "UTC"))
        return dt.strftime("%Y-%m-%d %H:%M %Z")
    except Exception:
        return str(ms)


def render_trigger(trigger):
    t = json.loads(trigger) if isinstance(trigger, str) else trigger
    typ = t.get("type")
    if typ == "at":
        return f"at {t.get('at')}"
    if typ == "every":
        return f"every {t.get('every')}"
    if typ == "cron":
        return f'cron "{t.get("cron")}"'
    if typ == "event":
        return f"event {t.get('server')}:{t.get('event')}"
    return str(t)


def render_action(action):
    a = json.loads(action) if isinstance(action, str) else action
    typ = a.get("type")
    if typ == "prompt":
        p = a.get("prompt", "")
        return "prompt: " + (p[:77] + "…" if len(p) > 80 else p)
    if typ == "code":
        return f"code ({len(a.get('code', ''))} chars)"
    if typ == "shell":
        c = a.get("command", "")
        return "shell: " + (c[:77] + "…" if len(c) > 80 else c)
    return str(typ)


def main():
    if not DB.exists():
        sys.exit(f"database not found: {DB}")
    if not TARGET.exists():
        sys.exit(f"target not found: {TARGET} (create it with the markers first)")
    db = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    rows = db.execute(
        "SELECT id, name, directory, status, trigger, tz, next_due_at, action, last_run_at, last_outcome "
        "FROM automation ORDER BY next_due_at"
    ).fetchall()
    db.close()

    if rows:
        lines = [HEADER]
        for (id_, name, directory, status, trigger, tz, next_due, action, last_run, outcome) in rows:
            lines.append(
                f"| `{id_}` | {name} | {directory} | {status} | {render_trigger(trigger)} "
                f"| {iso(next_due, tz)} | {render_action(action)} | {iso(last_run, tz)} | {outcome or '—'} |"
            )
    else:
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
        lines = [HEADER, f"| — | (none at generation time, {now}) | — | — | — | — | — | — | — |"]
    table = "\n".join(lines)

    text = TARGET.read_text()
    if BEGIN not in text or END not in text:
        sys.exit(f"markers not found in {TARGET}")
    new = text.split(BEGIN)[0] + BEGIN + "\n" + table + "\n" + END + text.split(END, 1)[1]
    TARGET.write_text(new)
    print(f"{TARGET.name} updated: {len(rows)} automation(s)")


if __name__ == "__main__":
    main()

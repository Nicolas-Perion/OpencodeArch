#!/usr/bin/env python3
"""Refresh the Mistral models reference from https://models.dev/api.json.

Updates the "Last fetched" date and regenerates the catalog snapshot between the
markers in utils/grand-architect/references/mistral-models.md. The need-to-model
mapping table above the markers is maintained by hand and left untouched.
"""
import json
import re
import sys
import urllib.request
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]  # ~/.config/opencode
TARGET = REPO / "utils/grand-architect/references/mistral-models.md"
API = "https://models.dev/api.json"
BEGIN = "<!-- BEGIN GENERATED SNAPSHOT (refresh-mistral-models.py) -->"
END = "<!-- END GENERATED SNAPSHOT -->"

SNAPSHOT_HEADER = (
    "| Model ID | Name | Context / output | Cost in/out/cache-read (USD per 1M) | Reasoning | Tool call | Input modalities | Released |\n"
    "|---|---|---|---|---|---|---|---|"
)


def fmt_limit(l):
    if not l or not l.get("context"):
        return "—"
    return f"{l['context']:,} / {l.get('output', 0):,}"


def fmt_cost(c):
    if not c:
        return "—"
    def f(v):
        return "—" if v is None else f"{v:g}"
    return f"{f(c.get('input'))} / {f(c.get('output'))} / {f(c.get('cache_read'))}"


def fmt_mods(mods):
    inp = (mods or {}).get("input") or []
    return ", ".join(inp) if inp else "—"


def main():
    if not TARGET.exists():
        sys.exit(f"target not found: {TARGET}")
    req = urllib.request.Request(API, headers={"User-Agent": "opencode-grand-architect/1.0 (+architecture maintenance)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)
    models = data["mistral"]["models"]

    lines = [SNAPSHOT_HEADER]
    for mid in sorted(models.keys()):
        mo = models[mid]
        lines.append(
            f"| `{mid}` | {mo.get('name', '')} | {fmt_limit(mo.get('limit'))} | {fmt_cost(mo.get('cost'))} | "
            f"{'yes' if mo.get('reasoning') else 'no'} | {'yes' if mo.get('tool_call') else 'no'} | "
            f"{fmt_mods(mo.get('modalities'))} | {mo.get('release_date') or '—'} |"
        )
    table = "\n".join(lines)

    text = TARGET.read_text()
    if BEGIN not in text or END not in text:
        sys.exit("markers not found in mistral-models.md")
    today = date.today().isoformat()
    text = re.sub(
        r"^Last fetched: .*$",
        f"Last fetched: {today}. Refresh: weekly via the maintenance automation — re-fetch the API and regenerate this file.",
        text, count=1, flags=re.M,
    )
    text = re.sub(
        r"(## Full catalog snapshot \(provider `mistral`, fetched )\d{4}-\d{2}-\d{2}(\))",
        rf"\g<1>{today}\g<2>", text, count=1,
    )
    new = text.split(BEGIN)[0] + BEGIN + "\n" + table + "\n" + END + text.split(END, 1)[1]
    TARGET.write_text(new)
    print(f"mistral-models.md updated: {len(models)} models, fetched {today}")


if __name__ == "__main__":
    main()

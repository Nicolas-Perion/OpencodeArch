---
name: "Create Anki Cards"
description: "Design, validate and add English Anki cards via Anki-Connect"
metadata:
  opencode/autoinvoke: false
---

# Create Anki Cards

<!-- The skill ID is the directory name: create-anki-cards. -->

## When to use

- The user asks to turn some material (notes, article, code, vocabulary, ...) into Anki flashcards.

## Prerequisites

- Anki is installed and the Anki-Connect plugin is installed and enabled, serving the API on <http://localhost:8765> (default).
- The target deck name is provided by the user at invocation time; the note type (model) defaults to "Basic" unless the user specifies another one.
- Shell access is available for `ps`, for launching Anki, and for `curl` calls to the API.

## Procedure

1. Collect the inputs: source material to turn into cards, deck name, optional model name (default "Basic"), optional tags.
2. Make sure Anki-Connect is reachable:
   a. Check whether an Anki process is running: `ps aux | grep -i anki | grep -v grep`.
   b. If none is running, launch Anki in the background (e.g. `nohup anki >/dev/null 2>&1 &`).
   c. Probe the API with `curl -s -X POST http://localhost:8765 -d '{"action":"version","version":6}'` and retry a few times with a short wait until a JSON answer containing a "result" field comes back.
3. Discover what exists: call `deckNames` and `modelNames` (same POST shape, with `"params": {}`). Verify that the requested deck and model exist; if not, list the available ones and ask the user to pick.
4. Design the cards in English: one concept per card, concise and direct wording, technical terms kept in English. Present the proposed Front/Back pairs to the user in the chat and wait for explicit validation. Revise if the user asks for changes.
5. Only after the user has explicitly approved the proposed cards, add them one by one with `addNote`:
   `{"action":"addNote","version":6,"params":{"note":{"deckName":"<deck>","modelName":"<model>","fields":{"Front":"...","Back":"..."},"tags":["..."],"options":{"allowDuplicate":false}}}}`
6. Report the note IDs returned by Anki-Connect together with a summary of what was created.

## Rules

- Cards are always written in English, whatever the language of the source material.
- Never call a mutating action (addNote, ...) before the user has explicitly validated the proposed cards in the chat.
- One concept per card; keep each card concise.
- Use only the Anki-Connect API v6: POST JSON `{"action": ..., "version": 6, "params": ...}` to <http://localhost:8765> (reference: <https://github.com/FooSoft/anki-connect>).
- The model defaults to "Basic" (fields "Front" and "Back"); the deck must always be provided by the user.

## Expected output

- First a list of proposed cards (Front/Back, in English) presented for validation; then, after approval, the IDs of the created notes and a confirmation summary.

## Error handling

- If the API stays unreachable after launching Anki and several probes: say so clearly and stop; do not attempt to create anything.
- If the requested deck or model is not in deckNames/modelNames: list the available ones and ask the user to choose another.
- If addNote returns an error (duplicate note, invalid field, missing model, ...): report the API error verbatim, skip that card, continue with the remaining ones, and summarize at the end.

## Examples

- User: "Create Anki cards about JavaScript closures, deck 'Dev', model Basic." The agent probes Anki-Connect, proposes English Front/Back cards, waits for validation, then calls addNote and reports the note IDs.

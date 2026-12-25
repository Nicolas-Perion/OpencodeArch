# Mistral models reference

Source of truth: https://models.dev/api.json, provider `mistral`.
Last fetched: 2026-12-25. Refresh: weekly via the maintenance automation — re-fetch the API and regenerate this file.
and regenerate this file.
Usage: when creating an agent, pick the row matching the need and set
`model: mistral/<id>` in the agent file. Append a `#variant` suffix (e.g. `#high`)
to set the reasoning effort where the model supports it.

## Need to model mapping

Costs are USD per 1M tokens (input/output). Context is in tokens.

| Need | Model | Context | Cost (input/output) | Use cases |
|------|-------|---------|---------------------|-----------|
| Primary agent: multi-step reasoning + tool use | `mistral-large-latest` | 1,048,576 | 0.70 / 2.10 | Default for primary agents; long-context document work (alias of `mistral-large-4`) |
| Dedicated reasoning | `magistral-medium-latest` | 262,144 | 1.50 / 7.50 | Deep analysis, proofs, planning agents |
| Fast, cheap subagent | `mistral-small-latest` | 262,144 | 0.15 / 0.60 | Exploration, classification, summarization subagents |
| Minimal cost at high volume | `mistral-5-nano` | 1,048,576 | 0.105 / 0.30 | High-volume, low-stakes calls that still need reasoning |
| Agentic coding with reasoning | `mistral-small-latest` | 262,144 | 0.15 / 0.60 | Code agents needing the best reasoning-per-dollar |
| Completion-only code (no reasoning) | `codestral-latest` | 256,000 | 0.30 / 0.90 | Code completion endpoints |
| 1M-context processing | `mistral-large-latest`, `mistral-5-flash` | 1,048,576 | 0.70/2.10, 0.21/0.60 | Repository-scale context windows |
| Small footprint, no reasoning | `ministral-3b-latest` | 131,072 | 0.10 / 0.10 | Constrained environments (`ministral-8b-latest`, `ministral-14b-latest` for more capacity) |
| Audio understanding | `voxtral-small-latest` | 32,768 | 0.10 / 0.30 | Audio input agents |
| Text-to-speech | `voxtral-mini-tts-latest` | — | — | Voice output |
| Embeddings / RAG | `mistral-embed` | 8,000 | 0.10 / 0 | Retrieval pipelines |
| Hosted open-weight models | `deepseek-v4-1-flash-1017`, `zai-glm-5-3-flash` | 1,048,576 | 0.30/1.20, 0.15/0.50 | Specific workloads served on the Mistral API |

## Full catalog snapshot (provider `mistral`, fetched 2026-12-25)

<!-- BEGIN GENERATED SNAPSHOT (refresh-mistral-models.py) -->
| Model ID | Name | Context / output | Cost in/out/cache-read (USD per 1M) | Reasoning | Tool call | Input modalities | Released |
|---|---|---|---|---|---|---|---|
| `codestral-2508` | Codestral 25.08 | 256,000 / 8,192 | 0.3 / 0.9 / 0.03 | no | yes | text, pdf | 2025-07-30 |
| `codestral-latest` | Codestral (latest) | 256,000 / 4,096 | 0.3 / 0.9 / 0.03 | no | yes | text, pdf | 2024-05-29 |
| `deepseek-v4-1-flash-1017` | DeepSeek V4.1 Flash 1017 | 1,048,576 / 128,000 | 0.3 / 1.2 / 0.007 | yes | yes | text, image | 2026-10-17 |
| `magistral-medium-latest` | Magistral Medium (latest) | 262,144 / 262,144 | 1.5 / 7.5 / 0.15 | yes | yes | text, image, pdf | 2026-04-28 |
| `ministral-14b-2512` | Ministral 3 14B | 262,144 / 262,144 | 0.2 / 0.2 / 0.02 | no | yes | text, image, pdf | 2025-12-02 |
| `ministral-14b-latest` | Ministral 3 14B (latest) | 262,144 / 262,144 | 0.2 / 0.2 / 0.02 | no | yes | text, image, pdf | 2025-12-02 |
| `ministral-3b-2512` | Ministral 3 3B | 131,072 / 131,072 | 0.1 / 0.1 / 0.01 | no | yes | text, image, pdf | 2025-12-02 |
| `ministral-3b-latest` | Ministral 3 3B (latest) | 131,072 / 131,072 | 0.1 / 0.1 / 0.01 | no | yes | text, image, pdf | 2025-12-02 |
| `ministral-8b-2512` | Ministral 3 8B | 262,144 / 262,144 | 0.15 / 0.15 / 0.015 | no | yes | text, image, pdf | 2025-12-02 |
| `ministral-8b-latest` | Ministral 3 8B (latest) | 262,144 / 262,144 | 0.15 / 0.15 / 0.015 | no | yes | text, image, pdf | 2025-12-02 |
| `mistral-5-flash` | Mistral 5 Flash | 1,048,576 / 256,000 | 0.21 / 0.6 / 0.025 | yes | yes | text, image, pdf | 2026-12-17 |
| `mistral-5-nano` | Mistral 5 Nano | 1,048,576 / 256,000 | 0.105 / 0.3 / 0.0125 | yes | yes | text, image, pdf | 2026-12-17 |
| `mistral-embed` | Mistral Embed | 8,000 / 3,072 | 0.1 / 0 / 0.01 | no | no | text | 2023-12-11 |
| `mistral-large-2512` | Mistral Large 3 | 262,144 / 262,144 | 0.5 / 1.5 / 0.05 | no | yes | text, image, pdf | 2025-12-02 |
| `mistral-large-4` | Mistral Large 4 | 1,048,576 / 262,144 | 0.7 / 2.1 / 0.07 | yes | yes | text, image, pdf | 2026-10-05 |
| `mistral-large-latest` | Mistral Large (latest) | 1,048,576 / 262,144 | 0.7 / 2.1 / 0.07 | yes | yes | text, image, pdf | 2026-10-05 |
| `mistral-medium-2604` | Mistral Medium 3.5 | 262,144 / 262,144 | 1.5 / 7.5 / 0.15 | yes | yes | text, image, pdf | 2026-04-28 |
| `mistral-medium-latest` | Mistral Medium (latest) | 262,144 / 262,144 | 1.5 / 7.5 / 0.15 | yes | yes | text, image, pdf | 2026-04-28 |
| `mistral-small-2603` | Mistral Small 4 | 262,144 / 256,000 | 0.15 / 0.6 / 0.015 | yes | yes | text, image, pdf | 2026-03-16 |
| `mistral-small-latest` | Mistral Small (latest) | 262,144 / 256,000 | 0.15 / 0.6 / 0.015 | yes | yes | text, image, pdf | 2026-03-16 |
| `voxtral-mini-latest` | Voxtral Mini (latest) | — | — | no | no | audio | 2026-02-04 |
| `voxtral-mini-tts-latest` | Voxtral Mini TTS (latest) | — | — | no | no | text | 2026-03-23 |
| `voxtral-small-2507` | Voxtral Small | 32,768 / 32,000 | 0.1 / 0.3 / 0.01 | no | yes | text, audio, pdf | 2025-07-15 |
| `voxtral-small-latest` | Voxtral Small (latest) | 32,768 / 32,000 | 0.1 / 0.3 / 0.01 | no | yes | text, audio, pdf | 2025-07-15 |
| `zai-glm-5-3` | GLM-5.3 | 1,048,576 / 131,072 | 1.4 / 4.4 / 0.14 | yes | yes | text | 2026-08-14 |
| `zai-glm-5-3-flash` | GLM-5.3-Flash | 1,048,576 / 131,072 | 0.15 / 0.5 / 0.03 | yes | yes | text, image, pdf | 2026-08-26 |
| `zai-glm-5-4` | GLM-5.4 | 1,048,576 / 128,000 | 1.4 / 4.4 / 0.18 | yes | yes | text, image | 2026-11-23 |
<!-- END GENERATED SNAPSHOT -->

# Voice registry

Canonical record of verified TTS voices. Procedure lives in `docs/voices.md`.

| Language | Voice | Engine | Verified | Sample |
|---|---|---|---|---|
| Bengali (bn-BD) | `bn-BD-PradeepNeural` | edge-tts | 2026-12 | pending |
| English (en-US) | not selected | — | — | — |

## Rules

- A voice is `verified` only after an ASR round-trip and a listen check.
- Never bulk-synthesize before the row says verified.
- Add the sample path when the first file exists.
- A new language starts with a one-sentence sample, not a script.
- Cue styles and expression tags are canonical in `docs/tts.md`; the registry records the voice,
  not the performance direction.

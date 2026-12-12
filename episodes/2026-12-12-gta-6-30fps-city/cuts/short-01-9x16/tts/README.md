# TTS conversion — 2026-12-12-gta-6-30fps-city / short-01-9x16

The agent writes the cue sheet; the operator converts it. Nothing in this folder is synthesized
automatically.

1. Open `cues.md` and pick a cue.
2. Paste the fenced text into the TTS system, including any `<expression>` tags.
3. Select the voice style named on the `style` line. `custom: ...` carries its own instruction.
4. Save the file as the `audio` filename under `project/assets/vo/`.
5. Repeat. When every cue exists, set `status: ready` in `cues.md` and run
   `bun run tts -- check 2026-12-12-gta-6-30fps-city short-01-9x16 --release`.

Rules:

- One cue is one breath group, usually one sentence. Keep it under 30 words.
- Only the tags listed in `docs/tts.md` are valid.
- Do not edit a segment after conversion; regenerate the cue sheet instead.
- A silent cut uses `status: silent` and has no cues.

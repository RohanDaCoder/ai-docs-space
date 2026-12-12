# Voices

Narration is authored as a cue sheet and converted to audio by the operator. A voice is only
trusted after a round-trip verification, and a cue is only converted after its style and tags are
recorded. The full contract lives in `docs/tts.md`.

## Verification procedure

1. Generate one sentence with the candidate voice.
2. Transcribe it with an independent ASR model that supports the language.
3. Compare the transcript to the input. If it is gibberish, the voice or engine does not support the language.
4. Listen to the sample. Check pronunciation, pace, and tone.
5. Record the result below. Only then synthesize the full script.

Never bulk-synthesize a language on the assumption that a voice "should" work. z-ai produced fluent-sounding output for Bengali that ASR revealed as unintelligible.

## Registry

The canonical table lives in `brand/voices.md`. Add a row only after step 5. A new language starts with a sample, not a full script.

## Cue sheet

`bun run tts -- init <episode> <cut>` reads the script's `**VO:**` blocks and writes
`cuts/<cut>/tts/cues.md` plus `cuts/<cut>/tts/segments/sNNN.txt`. Each cue records one audio
filename, one style, one expression, the word count, and the exact paste-ready text.

The operator converts one cue at a time and saves it at
`cuts/<cut>/project/assets/vo/<audio>`. When every file exists, set `status: ready` and run
`bun run tts -- check <episode> <cut> --release`.

## Styles

| Style | Instruction |
|---|---|
| Whisper | whisper quietly |
| Friendly | Warm and neutral delivery with micro-pauses |
| Narration | commanding, rich vocal modulation, dramatic pauses |
| Promote | High energy, elongated vowels |
| Podcast | Calm, measured delivery |
| Custom | `custom: <tone, mood, pace>` |

`narration` is the default for documentary voiceover. One style per cue; mixing is allowed but
must be deliberate. The style is metadata, never spoken text.

## Expression tags

Inline tags are lowercase and wrapped in angle brackets: `<short pause>`, `<sighs>`,
`<whispering>`. At most two per cue. The full allowed list and the segmentation rules are in
`docs/tts.md`; `bun run tts -- check` rejects an unknown tag.

Tags shape delivery, not facts. A `<scream>` does not make a claim stronger than the research.

## Word boundaries

edge-tts emits word-boundary events. Use them to build the caption track and to align scene starts to spoken words. The output manifest is the timing source of truth:

```json
{
  "language": "bn-BD",
  "voice": "bn-BD-PradeepNeural",
  "sentences": [
    {
      "id": "s001",
      "text": "...",
      "file": "assets/vo/s001.mp3",
      "start": 0.0,
      "end": 3.42,
      "words": [{ "w": "...", "start": 0.0, "end": 0.31 }]
    }
  ]
}
```

Store it at `cuts/<cut>/project/assets/vo/manifest.json` and never hand-edit timings.

## Pronunciation

- Write numbers the way they should be spoken.
- Bengali: avoid Latin abbreviations; spell out units.
- Keep sentences short enough to breathe.
- Check names and place names against the research dossier.

## Fallbacks

- If the operator's TTS system has no verified voice for the language, stop and report. Do not
  ship unverified narration.
- If edge-tts is unavailable for a Bengali sample, try Piper with a verified voice.
- Do not use a paid API unless the operator explicitly approves it.

## Captions

- Captions follow word boundaries, grouped 2–4 words per line for shorts.
- Long-form captions may be sentence-level with chapter cards.
- Bengali captions animate by word, not letter.
- Verify the rendered caption line height; Bengali metrics differ from Latin.

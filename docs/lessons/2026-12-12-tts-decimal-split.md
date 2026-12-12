# TTS cue splitter treats a decimal point as a sentence end

- Date: 2026-12-12
- Episode: 2026-12-12-gta-6-30fps-city
- Evidence: `bun run tts -- init 2026-12-12-gta-6-30fps-city longform-16x9` on the first draft,
  then `bun run tts -- check`.

## Observation

The cue splitter in `scripts/tts.ts` splits a VO block on `.`, `!`, `?`, `।`. A decimal number
contains a period, so "3.79 billion dollars" became two cues:

```
s002: "It made 3."
s003: "79 billion dollars in a single day."
```

The same happened to `32.5`, `33.3`, and `16.7`. The check then failed:

```
FAIL  s002: 2 word(s) is too short
```

The fix is not to make the cue check more permissive. It is to write numbers as they are spoken, as
PLAYBOOK.md section 2 already requires. The on-screen text can still show `3.79B`.

## Rule

- Write decimals in VO as spoken words: "three point seven nine billion", "thirty-two point five
  million", "thirty-three point three milliseconds".
- Keep the exact figure in the on-screen text, not the narration.
- A VO sentence must still be at least three words. Dramatic fragments such as "Hand-built." fail
  the cue check; combine them with the next clause.

## Why not patch the splitter?

A splitter that ignores a period between digits is possible, but it would also keep "3.79" in a cue
that the operator pastes into a TTS engine. The engine may read it as "three point seven nine" or
"three seventy-nine"; the spoken form is unambiguous. The rule is cheaper and more portable than a
regex special case.

## Follow-up

- Add this trap to the onboarding checklist for new episodes.
- Keep the 3-word minimum in `tts -- check`; it caught the broken cues immediately.

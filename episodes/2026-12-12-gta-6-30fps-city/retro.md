# Retro — GTA 6: The 30fps City

- Date: 2026-12-12
- Episode / cut: 2026-12-12-gta-6-30fps-city / longform-16x9 + short-01-9x16
- Environment: 2 cores, 4.1 GiB RAM, 7 GB free disk, Bun 1.3.14 local (repo pins 1.4.5), HyperFrames 0.10.36, screenshot capture + software GPU.
- Outcome: long-form 422 s at 24 fps, 9 scenes, 84 cues, 6.5 MB score; short 85 s at 30 fps, 7 scenes, 22 cues, 1.3 MB score, 6.1 MB draft render. Final QA on both cuts: 0 errors, 0 warnings. Short draft render: 2 m 19.9 s, 6.1 MB, 1080×1920, 30 fps. Long-form draft render: 9 m 21.4 s, 21.5 MB, 1920×1080, 24 fps, −14.5 LUFS integrated, −1.3 dBTP.
- Cost: one authoring cycle, no paid assets, no third-party samples. Local render time about 12 minutes for both cuts; CI minutes are consumed when the PR renders.

## What worked

- Research before script. Every narration claim has a row in `research.md`; the film never invents a frame-time breakdown that is not public.
- Writing numbers as spoken. The first draft used `3.79`, `32.5`, `33.3`, and `16.7`; the TTS splitter broke them at the decimal. Spoken forms fixed the cue sheet.
- Text-driven draft with an original score. The English voice is not selected in the registry, so the film carries the story with on-screen text and a synthesized bed. The cue sheet is ready for the operator.
- Sub-compositions. Nine long-form scenes and seven short scenes each own a timeline, which made the 422-second build editable and the QA targeted.
- Snapshot review at every scene midpoint. The check found the box collisions; the frames found the reading problems (small labels, a collapsed inline space, a dead stretch).
- Detached renders. The short and long-form renders survived tool timeouts and continued in the background.

## What failed

- TTS decimal split. `bun run tts -- init` produced `s002: "It made 3."` and `s003: "79 billion dollars..."`; `bun run tts -- check` failed with `s002: 2 word(s) is too short`. Fixed by writing the numbers as spoken.
- VO fragments under three words. Lines such as "Hand-built." and "The people." failed the cue check. Fixed by combining them with the next clause.
- First frame empty. The cold open faded the hero numbers from nothing; `check` reported `first_frame_empty` at 0.00 s. Fixed by starting the numbers visible at frame 0.
- Text below floor. Mono labels at 15–22 px failed the 28 px reading floor. Raised every reading label to 28 px.
- Short safe zone. The first short layout used a 64 px left margin; `check` reported `outside_safe_zone` for TikTok and Instagram edges. Fixed by designing to x 140–880, y 340–1220.
- Right-edge values. Right-aligned bar values clipped the TikTok right safe edge. Fixed by putting values next to their labels.
- Collapsed inline spacing. `720p → 1080p` and its note rendered as `1080pSERIES S`; fixed with a 16 px flex gap.
- Dead stretch. The launch scene held for 41 s with no motion; `check` reported `dead_stretch`. Fixed with a slow push-in.

## Rule changes proposed

| Playbook section | Change | Evidence |
|---|---|---|
| 2.4, Story and script | Note the TTS decimal trap: write decimals as spoken. | `docs/lessons/2026-12-12-tts-decimal-split.md` |

No other rule change. The existing rules for text floors, safe areas, and snapshot review held; the fixes were in the composition, not the rulebook.

## Experiments

| Hypothesis | Metric | Threshold | Expiry |
|---|---|---|---|
| A text-driven draft can carry a 7-minute tech explainer with an original score. | Viewer retention; operator review | no held text overlap; QA 0 errors | next episode |

## Next episode

Write decimals and VO sentences correctly on the first draft, design short labels at 28 px from the start, and use the platform intersection (x 120–888, y 288–1248) before the first snapshot. Start the long-form render detached as soon as QA is clean; it is the longest pole.

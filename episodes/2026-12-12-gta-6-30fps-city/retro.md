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

## Addendum — generated VO wired into both cuts (2026-12-14)

- All 106 generated cue files are now referenced by the compositions: longform 84 files (72 Speechify MP3 + 12 Gemini WAV) and short 22 Speechify MP3 — 94 Speechify MP3 and 12 Gemini WAV in total. The audio stays gitignored under each cut's `project/assets/vo/`; compositions reference it by relative `assets/vo/...` paths with the exact filenames from `tts/cues.md`. Cue sheets remain `status: draft`.
- One `<audio>` clip per cue (`data-track-index="2"`, graphics scenes on track 1), placed back-to-back at cumulative offsets from ffprobe-measured durations. Scene host timings in each `index.html` were retimed from the summed VO durations per cue-sheet section, and each scene's slow push-in tween now spans its new scene length. Scene text and entrances are unchanged: every scene's internal tweens finish within the first ~2.2 s (end card and short payoff excepted, both still inside their windows), so no staged reveal is truncated.
- Longform: 422 s → 486.628 s (VO 473.628 s + the unchanged 13 s end card). Per scene: cold open 25 → 25.03, launch 45 → 52.106, delay 44 → 47.784, people 64 → 72, light 78 → 114.348, weather 56 → 59.928, budget 62 → 69.648, payoff 35 → 32.784.
- Short: 85 s → 116.28 s. Per scene: hook 8 → 8.952, launch 12 → 15.12, people 13 → 18.936, light 18 → 25.56, weather 11 → 18.48, budget 12 → 16.296, payoff 11 → 12.936. Note: 116.28 s exceeds the 60–90 s short guideline in `BRIEF.md`; that is the real generated pace, not a timing error. Getting under 90 s would need script cuts or regenerated faster narration — out of scope for the wiring pass, flagged for a human decision.
- Score handling: the score had no ducking (`data-volume="1"`). Measured levels: VO cues average about −21 dB mean volume, the scores −13 to −14 dB, so the bed sat ~7 dB over the voice. Score clips now run at `data-volume="0.25"` (−12 dB, about 5 dB under the voice mean). Both score files end before the new timelines, so a tail clip (`score-longform-b` at 422 s for 64.628 s; `score-short-b` at 85 s for 31.28 s) restarts the score from `data-media-start="0"` at the same ducked gain instead of cutting to silence.
- Placement note: VO clips live in the root `index.html` (absolute starts), next to the score. Scene-local placement inside the sub-composition templates was tried first and rejected: HyperFrames 0.10.36 emits a `nested_media_start_basis_ambiguous` warning for every non-zero local media start (77 warnings on longform). Root placement keeps the same cumulative offsets with one explained warning instead.
- QA after wiring: longform 0 errors, 1 warning (`composition_file_too_large`, 822 lines — the root index carries 84 declarative VO clips; accepted deliberately, see placement note). A `dead_stretch` craft warning in the light scene (its push-in now spans 114.348 s) was resolved with `data-hold` on `#s05-inner`, whose drift is deliberate. Short: 0 errors, 0 warnings. `bun run tts -- check` passes on both cuts (draft), `bun run ci -- verify-files` passes, and snapshots at the new timings (longform 12 s / 254 s / 470 s, short 33 s / 78 s / 110 s) show every reveal landing inside its scene.
- Render probe (short, local draft): 116.30 s, 1080×1920 at 30 fps, AAC audio stream present for the full duration. Speech excerpts measure −19.3 dB mean (30–36 s) and −17.7 dB mean (1–7 s) with peaks near the raw VO peaks, versus ≈ −24.9 dB expected from the ducked score alone — the narration is in the render and sits over the bed. Integrated loudness −16.9 LUFS, true peak −1.0 dBTP (playbook delivery target is −14 LUFS; final loudness normalization is a delivery step, not part of this wiring). The longform local render was skipped; CI renders it on push after review.

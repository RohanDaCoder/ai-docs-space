# First run: the documented workflow, end to end

This is a worked walkthrough of the first episode produced under the current pipeline. It uses
`2026-12-12-gta-6-30fps-city` as the example. The commands are the ones that ran; the timings are
the ones the run produced. Read it alongside `docs/pipeline.md`, not instead of it.

## 0. Intake

The cycle starts with a GitHub `[Episode]` issue, not a chat message. The issue carries the promise,
audience, viewer language, requested cuts, sources, and priority. This run used issue #4.

```bash
gh issue create --repo RohanDaCoder/ai-docs-space \
  --title "[Episode] GTA 6: The 30fps City" \
  --label "episode,priority:P0,cut:longform,cut:short,agent:ready" \
  --body-file /tmp/episode-body.md
```

The promise was one sentence: "GTA 6 buys its living city with a 30-frame-per-second budget."
Everything downstream is a test of that sentence. If the research cannot support it, the episode
changes, not the evidence.

Branch from `main`:

```bash
git checkout -b episode/2026-12-12-gta-6-30fps-city
```

The branch is `episode/<id>` because this is episode work, not an issue-agent task. No direct
pushes to `main`; no merges by the agent.

## 1. Scaffold

```bash
bun run new -- --slug gta-6-30fps-city --title "GTA 6: The 30fps City" --language en
```

This writes `BRIEF.md`, `research.md`, `credits.md`, `scripts/longform.md`,
`scripts/short-01.md`, `retro.md`, and two cuts: `longform-16x9` and `short-01-9x16`. Each cut
gets a `cut.json`, a `project/`, a `tts/` folder, a `thumbnail.md`, and a `qa/vlm-review.md`.

The scaffold does **not** copy the brand fonts into the new project. Copy the three Latin families
used by the composition into each cut's `project/assets/fonts/` before the first check:

```bash
for cut in longform-16x9 short-01-9x16; do
  mkdir -p "episodes/2026-12-12-gta-6-30fps-city/cuts/$cut/project/assets/fonts"
  cp brand/fonts/{Inter,SourceSerif4,JetBrainsMono}-Variable.ttf \
     "episodes/2026-12-12-gta-6-30fps-city/cuts/$cut/project/assets/fonts/"
done
```

## 2. Research

The dossier is the evidence layer. Every claim in the narration has a row in `research.md` with a
link, a confidence level, and the chapter that uses it. This run used:

- Take-Two Interactive for the $3.79B day-one sales, 32.5M pre-release units, and Metacritic 99.
- Wikipedia for the 19 November 2026 release, platforms, RAGE, the 600,000 animation count, the
  weather redesign, and the sales records.
- Digital Foundry for the 1440p target, 30fps target, PSSR, TAA, FSR 4, RTGI, RT reflections, and the
  PS5 Pro's ray-traced shadows.
- 80.lv for the hand-directed NPCs, the localized weather system, and the ray-traced light behavior.
- TechRadar for the 600,000 animation count against GTA 5's 55,000 and Red Dead Redemption 2's
  300,000, and the Los Angeles NPC team.
- Wccftech for FSR 4 on Series S and the 30fps target quote.
- IGN for the 30fps lock and the animation density.

Unknowns stay unknown: the exact frame-time breakdown across CPU, GPU, ray tracing, animation, and
weather is not public, so the film never invents one. The PC port is confirmed but not released, so
its performance is out of scope.

## 3. Script

The long-form script is written at 2.3–2.5 words per second and marked with `**VO:**` blocks. The
short reuses the strongest single idea from the long-form, not a second story.

Two rules that only became obvious during this run:

1. **Write numbers as they are spoken.** The TTS splitter treats a period as the end of a sentence.
   `3.79` became two cues ("3." and "79"). The script now says "three point seven nine"; the
   on-screen text still shows `3.79B`.
2. **Every VO sentence needs at least three words.** Dramatic fragments like "Hand-built." and
   "The people." fail `bun run tts -- check` because a cue must have at least three words. Combine
   them into a sentence or add the next clause.

The long-form VO came to 860 words; the short to 212. At 2.4–2.5 words per second that is about
358 seconds of speech in a 422-second cut, with the rest held as pauses and scene transitions.

## 4. Cue sheet

```bash
bun run tts -- init 2026-12-12-gta-6-30fps-city longform-16x9 --force
bun run tts -- init 2026-12-12-gta-6-30fps-city short-01-9x16 --force
bun run tts -- check 2026-12-12-gta-6-30fps-city longform-16x9
bun run tts -- check 2026-12-12-gta-6-30fps-city short-01-9x16
```

Result: 84 cues for the long-form, 22 for the short, both `draft` and passing. The agent does not
synthesize the audio. The operator converts each cue and saves it at `project/assets/vo/<audio>`,
then sets `status: ready` and runs the release check. This draft renders text-driven because the
English voice is not selected in `brand/voices.md`; the cue sheet is ready for the operator.

## 5. Thumbnails

```bash
bun run thumbnail -- check 2026-12-12-gta-6-30fps-city longform-16x9
bun run thumbnail -- check 2026-12-12-gta-6-30fps-city short-01-9x16
```

Both prompts are story-specific: a matte-black controller under one shaft of light, with a
storm-window reflection and one accent thread. The long-form prompt reserves the left 45%; the
short reserves the top 40%. No baked lettering. The image is generated by the operator; the
`status` stays `draft` until the file exists.

## 6. Build

The compositions use HyperFrames sub-compositions: a root `index.html` mounts one scene file per
beat, and each scene registers its own paused timeline. The long-form has nine scenes; the short has
seven. The root carries the audio and the progress bar.

The build rules that mattered most:

- `data-duration` on the root is the render length. Every scene host and every clip must fit
  inside it.
- Each scene root is `#root` inside its template and registers
  `window.__timelines["<scene-id>"]` at the end of its script.
- Animate the inner elements, never the timed `.clip`. The scene hosts are the timed clips; the
  text and bars inside are what moves.
- The long-form uses a 96 px grid and 120–160 px text margins. The short uses the platform
  intersection x 120–888, y 288–1248; this run designed to x 140–880, y 340–1220 for margin.
- Music is original and synthesized locally (numpy + FFmpeg), with no third-party samples. The
  long-form bed is 422 seconds; the short bed is 85 seconds.

## 7. QA

```bash
bun run qa -- episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/project
bun run qa -- episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/project
```

The first pass was not clean. The fixes, in order:

- **First frame empty.** The cold open faded the hero numbers from nothing, so frame 0 was only the
  ground. The numbers now start visible at frame 0 and settle into place.
- **Text below floor.** Mono labels at 15–22 px failed the 28 px reading floor. Every reading label
  was raised to 28 px; the remaining small type is decorative and ignored by the audit.
- **Safe zone.** The short's first layout used the brand's 64 px left margin. The platform check
  rejected it. All short text now sits inside x 140–880, y 340–1220.
- **Right-edge values.** In the short's animation bars, right-aligned values clipped the TikTok
  right safe edge. The values now sit next to the game names, left-aligned.
- **Resolution line spacing.** `720p → 1080p` and its note were separate inline items with a
  collapsed space. The line is now a flex row with a 16 px gap.
- **Dead stretch.** The launch scene held for 41 seconds with no motion. It now has a slow push-in
  like the other scenes.

Final result: both cuts clean, 0 errors and 0 warnings. The remaining 5–6 infos are intentional
container overflow from the slow push-ins; no text leaves the frame.

## 8. Visual review

```bash
bunx hyperframes@0.10.36 snapshot <project> --at 1,30,75,120,185,260,320,380,412,421 --no-end \
  -o episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/qa/snapshots
bunx hyperframes@0.10.36 snapshot <project> --at 1,10,25,40,55,68,80,84 --no-end \
  -o episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/qa/snapshots
```

The snapshots are the real review. The check proves the boxes do not collide; the frames prove the
composition reads. Both cuts were inspected at every scene midpoint. The review is recorded in
each cut's `qa/vlm-review.md`. The text-overlap audit found no held overlap, clipping, or
collision in any sampled frame.

The common overlap failure in this workflow is not a chart or a photo: it is small mono labels
crowding a rule, a value hugging a bar's right edge, or two text blocks sharing a baseline. Fix it
by moving one block into its own row, not by shrinking the type.

## 9. Render

```bash
bun run render -- 2026-12-12-gta-6-30fps-city short-01-9x16 \
  --quality draft --low-memory \
  --output /home/z/my-project/download/gta6_short-01_en_v01.mp4 --detach
```

The `--detach` flag is mandatory for the long-form and a good habit for the short. The render
writes its log to `renders/` and prints a PID. Poll the log; do not `pgrep -f`, which matches its own
loop. The sandbox is 4 GB, so `--low-memory` is required.

The short rendered in 2 m 20 s; the long-form, 422 seconds at 24 fps, rendered in 9 m 21 s on the
2-core sandbox. Both were verified with FFprobe and a loudness pass. The short was 1080×1920, 30 fps,
6.1 MB, −14.2 LUFS, −2.6 dBTP; the long-form was 1920×1080, 24 fps, 21.5 MB, −14.5 LUFS,
−1.3 dBTP.

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,r_frame_rate \
  -of json /home/z/my-project/download/gta6_short-01_en_v01.mp4
ffmpeg -i /home/z/my-project/download/gta6_short-01_en_v01.mp4 \
  -af loudnorm=print_format=json -f null -
```

Expected: one video stream, one audio stream, 1080×1920 or 1920×1080, 30/24 fps, duration within a
second of the composition, and integrated loudness near −14 LUFS.

## 10. PR and handoff

- One PR, one issue, `Closes #4`.
- Fill every section of the PR template: what changed, QA result, snapshots, playbook change or
  "none".
- Add `agent:review`; remove `agent:in-progress`. Do not merge.
- The operator still owns: converting the cue sheet, generating the thumbnail, reviewing the draft
  render, and merging.

## What the first run changed

The playbook held. No rule needed weakening. The concrete lessons are recorded here and in the
episode retro:

- Spoken numbers prevent the TTS splitter from breaking decimals.
- VO sentences need at least three words to survive the cue check.
- The 28 px reading floor is real; design labels at 28 px from the start.
- The short safe area is an intersection, not a suggestion; design inside x 140–880 and y 340–1220.
- Right-aligned values on a 9:16 bar chart are a safe-zone trap; keep values next to their labels.
- Detached renders are the only reliable way to survive a tool timeout.

## Cost of this run

- Long-form: 422 s at 24 fps, 9 scenes, 84 cues, 6.5 MB score, 1920×1080.
- Short: 85 s at 30 fps, 7 scenes, 22 cues, 1.3 MB score, 1080×1920.
- No paid assets, no external images, no third-party samples. The only inherent cost is the
  authoring model and the sandbox time.

# PLAYBOOK.md

The canonical, versioned production rules. This file evolves from evidence in `docs/lessons/`, not from preference. Every change adds a changelog row and cites its evidence.

Current version: **0.5**

## 1. Technology

1. HyperFrames is the only renderer. No Rust, fframes, Remotion, or alternative stacks.
2. Bun is the only JavaScript runtime and package manager. No `npm`/`npx`/`pnpm`/`yarn`.
3. CLI version is pinned in `skills.lock`. Upgrade deliberately, then re-run `check` on both slates.
4. Authoring happens in the sandbox; the canonical render happens in CI. Local renders are smoke tests.

## 2. Story and script

1. One episode states one promise in one sentence. If it needs two, it is two episodes.
2. The first three seconds (short) or fifteen seconds (long-form) carry a hook: a claim, a contrast, a question, or a number.
3. Narration runs at 2.3–2.5 words per second. Long-form: 150 words ≈ 60 seconds.
4. Write numbers as they are spoken. The visual may show the exact figure. The TTS cue splitter treats a period as a sentence end, so write decimals as spoken ("three point seven nine"), not "3.79".
5. Every claim in the narration traces to `research.md`. No orphan facts.
6. Shorts are cut from the long-form's strongest single idea, not a separate story.
7. Retention is an experiment, not a style rewrite: put a re-hook (chapter-end question)
   at roughly 25% / 50% / 75% of the long-form script and log the pattern-change type per
   scene in `shotlist.md`. Do not cut every pause wholesale; silence before a reveal stays
   sanctioned. Measure via the retro Experiments table (average view duration, drop timestamps).

## 3. Voice

1. Never convert a language until one sample round-trips through ASR and is confirmed.
2. Bengali: `bn-BD-PradeepNeural` via edge-tts is the verified voice. z-ai does not support Bengali.
3. English: choose and verify a voice per `docs/voices.md` before first use.
4. The agent writes `cuts/<cut>/tts/cues.md`; the operator converts each cue manually and saves
   the audio under `project/assets/vo/`.
5. One cue is one breath group: 8–25 words, one style, at most two `<expression>` tags. Only the
   tags and styles in `docs/tts.md` are valid.
6. Store every voice decision with language, engine, verification date, and sample path.
7. Word-boundary timings from TTS drive captions and scene timing.
8. `status: silent` is allowed only when the cut has no narration by design.

## 4. Visuals

1. Sourced public-domain/CC assets first. AI stills are optional and never required on CI.
2. Gate every asset: license, watermark (visual review), factual match, resolution.
3. No scene may depend on an unverified image. Typographic and graphic treatments are the fallback.
4. Record provenance and license in the episode's `credits.md`.
5. Camera motion lives on an inner wrapper, never on the timed `.clip` element.
6. Text over a busy plate needs a scrim; verify contrast in `check`.
7. Every cut carries `thumbnail.md` with the ratio, master size, story-specific prompt, negative
   prompt, rationale, and alt text. The image is generated outside the render path.
8. Thumbnail images contain no baked lettering. Reserve title space and add the 3–5 word title in
   the edit with the brand fonts.
9. Never generate fake archival footage or imagery of real events or people. Generated b-roll
   must be visibly illustrative or disclosed under section 9, rule 7.
10. Exception to rule 8: baked hook text is allowed ONLY when the operator directs a
    text-capable generator for that thumbnail, the exact hook strings are specified in the
    prompt, and the generated output is proofread before `status: ready` (model-mangled text
    is rejected and regenerated). The default no-baked-lettering rule applies otherwise.
    See `docs/lessons/2026-12-15-thumbnail-baked-text-exception.md`.

## 5. Composition

1. One paused `gsap.timeline` per composition, registered on `window.__timelines["<composition-id>"]`.
2. `data-duration` on the root is the render length. Do not rely on the timeline's length.
3. VO manifest timings are the source of truth for scene boundaries.
4. Captions animate their inner text, never the `.clip` element.
5. No `<br>` in body text; no render-time clocks; no `Math.random`; no network fetches.
6. Bengali text is animated per word, not per letter. Counters need Bengali-metric height checks.

## 6. QA

1. `check` to 0 errors before any render. `check --json` is the machine gate.
2. Fix by finding code, not by reading 192 KB of output. Use `bun run qa`.
3. Inspect snapshots. `check` does not judge whether a frame looks good.
4. Record the visual review in `qa/vlm-review.md` with the frames examined.
5. Known bug classes: ID-vs-class selectors, caption hard-kill on the clip, escaped HTML in counters, title contrast on busy plates.

## 7. Render and delivery

1. PR renders use `--quality draft`; release renders use `--quality delivery`.
2. CI is the render farm. Use the low-memory profile on runners with 8 GB or less.
3. Detach long local renders; never let a shell call own the render process.
4. Verify every output with FFprobe: duration, streams, resolution, frame rate.
5. Loudness target: −14 LUFS integrated for social delivery.
6. MP4s live in GitHub Releases. Never commit renders or deliverables.
7. Keep at least 2 GB free before a render; clean segments after success.
8. A release requires `thumbnail.md` at `status: ready` and the image file present; the thumbnail
   is not a frame grab.

## 8. Automation

1. One cycle, one issue, one branch, one PR. WIP=1.
2. Claim with a lease; reclaim stale leases after 90 minutes.
3. Never merge. Stop at `agent:review`.
4. Two failures on one issue → `needs-human`.
5. If `main` is red, fix or escalate before new work.
6. The status branch is machine-written; agents never edit `STATUS.md` by hand.

## 9. Language and ethics

1. English only in the chat with the operator, the playbook, docs, code, commits, PRs, issues, comments, and prompts. There is no bilingual documentation.
2. Language varies in exactly one place: the viewer-facing text of a cut — narration, on-screen text, captions, titles, thumbnail alt text. A cut ships in one language and `cut.json` records it.
3. A Bengali cue sheet is still an English document. Its headings, status fields, and notes stay English; only the spoken and on-screen lines are Bengali.
4. No fabricated sources, credits, or quotes. Unknowns stay marked as unknown.
5. Reject watermarked or license-unclear media, even when it is visually perfect.
6. Public repository means the research trail is public. Write it that way.
7. Record a GenAI-disclosure decision per cut before publish: does it contain realistic AI
   imagery or narration (a real person made to appear to say/do something, altered footage of
   a real event or place, or a realistic scene that did not occur)? Record the basis in
   `social/metadata.md` and set the Studio AI-use field accordingly. Undisclosed realistic
   content risks labelling, removal, or YPP suspension.

## Changelog

| Date | Version | Change | Evidence |
|---|---|---|---|
| 2026-12-12 | 0.1 | Initial playbook from the Plassey production run and workspace design | `docs/lessons/2026-12-12-workspace-bootstrap.md` |
| 2026-12-12 | 0.2 | Add the TTS cue contract and the thumbnail prompt package | `docs/lessons/2026-12-12-thumbnail-and-tts-contract.md` |
| 2026-12-12 | 0.3 | Note the decimal trap in TTS cue splitting | `docs/lessons/2026-12-12-tts-decimal-split.md` |
| 2026-12-15 | 0.4 | Add monetization disclosure, CTR/A-B, and retention-experiment rules (P0) | `docs/lessons/2026-12-15-monetization-optimization.md` |
| 2026-12-15 | 0.5 | Add operator-directed thumbnail baked-text exception to section 4 rule 8 (proofread before ready) | `docs/lessons/2026-12-15-thumbnail-baked-text-exception.md` |

## Changing this file

1. Write or update `docs/lessons/<date>-<slug>.md` with the observation, command output, frame, or metric.
2. Edit the rule in the same PR.
3. Add a changelog row: date, version, change, evidence.
4. `bun run playbook lint` must pass.
5. A CODEOWNER merges. Removing a rule or weakening QA, language, or secrets needs explicit approval.

# Lesson — motion, karaoke captions, mix levels, and artifact provenance

Date: 2026-12-15
Version: 0.5 (thumbnail-exception bump landed via Bun E2; motion/karaoke/mix rules below still proposed)

## Observation

The first real episode (GTA 6) passed every automated gate and still felt
wrong to watch. Four findings, each found by a human watching the render
rather than by `check`:

1. **Slideshow feel.** Typographic scenes held for 40–115 seconds with a
   single slow push-in tween read as static slides, even though QA motion
   checks passed. Long holds need *internal* motion with narrative beats
   (counters finishing as the narration lands, bars racing, beams drawing),
   not just camera drift.
2. **Audible score bed.** The synthesized score source measures −13.3 dB mean
   (a loud noise texture). Ducked to 0.25 (−12 dB) it still measured
   −24.8 dB mean during speech pauses against speech at −16.6 dB — an 8 dB
   bed-to-voice gap that reads as constant hiss. Integrated loudness was
   simultaneously −16.9 LUFS vs the −14 target: the mix was both too noisy
   *and* too quiet overall.
3. **Wrong-artifact upload.** The social kit's long-form MP4 was copied from a
   CI artifact whose head commit (2266982) predated the captions commit
   (66a94a9; `git merge-base --is-ancestor` = 1). The upload therefore had
   voiceover but no burned-in captions, while the short (a later local render)
   had them. `renders/` mixes generations; a filename is not provenance.
4. **Word timing is obtainable exactly, but only from the TTS itself.**
   Speechify `speech_marks` (word chunks, millisecond absolute times in the
   streaming types; undocumented for the non-streaming response) normalized
   to seconds landed within 0.073 s of ffprobe durations on all 106 cues,
   with internal pauses at exactly 400 ms / 1000 ms. Proportional estimates
   were rejected for the karaoke pill on that evidence. Regeneration drifted
   long-form VO by +25.0 s total (short was deterministic), forcing a retime.

## Change

Applied on the GTA episode branch (each step reviewed separately):

- **Retime** (`6170e32`): scenes rebuilt from ffprobe sums of regenerated
  audio; asserted-old-then-rewrite scripted retime, captions regenerated.
- **Motion + plates** (`9f51ac0`): count-ups, bar races, beam draws,
  weather-cell pulses, gauge sweep, staggered reveals — inner elements only,
  seek-safe tweens, one paused timeline per composition. Licensed plates
  (PD/CC0/CC-BY pool, four gates, `credits.md` rows) Ken-Burnsed under
  scrims; slots 3/6 restricted to generic metaphor (never captioned as named
  places); slot 8 honestly left empty; slot 5 swapped to the source's
  4000×6000 original after review.
- **Mix** (`d23602a`): score `data-volume` 0.25 → 0.08 on both cuts after
  `volumedetect` measurement (speech vs score-only segments), not by ear alone.
- **Karaoke captions** (`fc4a467`): generator emits per-word spans plus a
  generated script region tweening `backgroundColor`/`color` on
  `window.__timelines["main"]` (property tweens only, no `tl.call`);
  plain-text fallback when timings are absent. Tuned layout departed from
  spec constants under QA evidence (long-form bottom 36px/30px below-band
  slot, short bottom 400px/76%): the spec positions overlapped scene text,
  and the short's 28px clear band above the safe line cannot hold a legible
  pill — the short pill therefore sits below the content zone with 10
  explained `outside_safe_zone` warnings (platform UI begins far lower;
  human platform-preview check still outstanding).
- **Provenance guard (process, from finding 3):** kit videos must be verified
  by head SHA / frame grab before upload, never by filename or directory age.

## Evidence

- Motion math vs snapshots: $2.97B at 3s, 21.8M at 36s, 595,801 at 150s all
  reproduce the tween curves exactly; beams/weather/gauge states read from
  `qa` snapshots at 7+ times per cut (`9f51ac0`, review re-ran QA 0 errors).
- Karaoke: cooked short render frame at sped 2.722s shows exactly one word
  ("dollars") pill-highlighted; word timings monotonic, 0 empty, max
  end-deviation 0.073s across 106 cues (`61a1421`).
- Mix: speech segment −16.6 dB mean vs score-only −24.8 dB at volume 0.25;
  source score −13.3 dB mean. Post-fix (0.08) on the final CI artifact:
  score-only −34.7 dB vs speech −19.6 dB — a ~15 dB bed-to-voice gap,
  verified by `volumedetect` on the downloaded render (run 49513121912).
- Artifact provenance: `git merge-base --is-ancestor 66a94a9 2266982` exit 1;
  kit long-form frame at 30s shows no caption pill, short frame at 10s does.

## Addendum — post-review verification (2026-12-15)

- All four enhancement steps passed independent review (spec ✅ / Approved):
  A1 speech marks (`61a1421`, ms-units proven empirically — max deviation
  0.073 s over 106 cues), A2 imagery (`4f72f53`, slots 3/6 generic-metaphor
  caveats held, slot 5 swapped to the source 4000×6000 original), B retime +
  motion (`6170e32` + `9f51ac0`, counter math reproduced from tween curves),
  C karaoke (`71b900b` + `fc4a467`, reviewer re-extracted the sped 2.722s
  frame: exactly "dollars" highlighted).
- Long-form cooked karaoke is now also verified: kit refreshed from run
  49513121912 (393.625 s after the 1.3× pass); frame at 30s shows the Miami
  plate, duotone scrim, and "release," pill-highlighted mid-sentence.
- Process: two subagents returned while their background shells (TTS
  regeneration, short render) were still running; both completed orphaned
  and were verified by process/file state, not by the return message.
  Controller rule: never commit on a subagent's word alone when it spawned
  background work — check process completion, artifacts, and gates first.
- Worktree tooling: the native `worktree_create` tool forks a detached HEAD
  from the main checkout (`b2e1817` at probe time) with no base-branch
  parameter, so it cannot target the episode branch (also locked by the
  existing manual worktree). Manual `git worktree` on the episode branch
  remains the correct fallback; the native probe worktree was removed.
- Social kit refreshed from final artifacts (LF 393.625 s / 58.0 MB,
  SH 89.5 s / 16.4 MB) after the mix fix; the earlier wrong-artifact upload
  (finding 3) is superseded by these files.

## Rules affected (proposed — adopt via PLAYBOOK changelog process)

- §5 Composition: captions may animate word spans via seek-safe property
  tweens from `tts/word-timings.json`; fall back to plain text without marks.
- §6 QA: snapshot review must include mid-animation frames (counter/bar
  mid-states), not only settled frames; a green `check` does not prove a
  scene feels alive.
- §7 Render/delivery: measure speech vs score-only loudness
  (`volumedetect`) before calling a mix done — bed target ≥15 dB below
  speech mean; loudness normalization to −14 LUFS happens at delivery
  (still open: current integrated ≈−17 LUFS after ducking).
- §4 Visuals: licensed plates are generic metaphor unless factual match is
  proven; never caption a stock plate as a named place it merely resembles.
- Pipeline stage 5/8: verify kit video provenance (source head SHA + frame
  grab) before upload; `renders/` is a mixed-generation directory.

## Open questions

- Short caption pill: does real platform UI (TikTok/Reels bottom chrome)
  occlude it at the tuned position? Needs a human platform preview.
- Loudness mastering to −14 LUFS at delivery without raising the bed
  (gate/duck automation is a future experiment, P1-6 territory).
- Counters show `0` before their beat (~2.5s on the short hook); fade-in
  at beat may read better — cosmetic, judge on the next human watch.

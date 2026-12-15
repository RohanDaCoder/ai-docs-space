# Visual review — short-01-9x16

- Cut: short-01-9x16
- Project: `project/`
- Render / snapshot artifact: `qa/snapshots/` (11 frames at 4, 10, 20, 30, 42, 55, 62, 72, 79, 84, 93 s, pre-speed timeline); plus local draft render `renders/2026-12-15-bun-aot-compilation_short-01-9x16_draft_20261215-105321.mp4` (73.433 s after 1.3× speed pass), frames extracted at 3.1 s and 64.6 s cooked time and read
- Frames examined: all 11 snapshot PNGs + 2 cooked-render frames read individually
- QA: `bun run qa -- episodes/2026-12-15-bun-aot-compilation/cuts/short-01-9x16/project` — 0 errors, 11 warnings inspected (see below)

## Verdict

Pass.

## Findings

- 4 s (h01): eyebrow, terminal card with blinking cursor, hexagonal chip with waveform mid-draw, hook line 1. Caption pill below content zone, clear.
- 10 s (h01): line 2 swapped in ("It rewrote the compiler instead."), waveform dimmed. No overlap with line 1 (cross-faded).
- 20 s (h02): three tax bars full (parse/interpret amber, compile red) with labels above each bar.
- 30 s (h02): bars cleared to stubs, rows dimmed; red AOT slab present with bytecode caveat subline. One message at a time.
- 42 s (h03): Proven/Expected rows lit on their cues; Unknown dimmed amber pending its cue.
- 55 s (h04): red TypeError card only, stamped in on its cue.
- 62 s (h04): grey eval card added below, TypeError card dimmed. Stacked cards, no overlap.
- 72 s (h05): LINUX X64 chip pinned solid red (className-set bug fix verified), neighbours grey; experimental badge in amber outline. Pin triangle merges into the red chip fill.
- 79 s (h06): numeral reads `0.34 s → 0.16 s` before its count tween; source tag "THE NEW STACK — LINUX TEST" below.
- 84 s (h06): numeral settled 0.34 → 0.16 with "0.16" pill-highlighted in caption. Correct pair.
- 93 s (h07): hook frame returned — terminal card, chip waveform flat at zero, "Compile once. Launch faster." plus subline. Loops to h01 frame.
- Cooked render 3.1 s: hook frame at speed; caption shows exactly one word ("for") highlighted.
- Cooked render 64.6 s: h06 at speed; caption shows exactly one word ("0.16") highlighted; numeral pair correct. ffprobe duration 73.433 s (95.376 / 1.3 = 73.37 s + container rounding). Expected ≈73.4 s.

Text-overlap audit: no held text overlap, clipping, or collision in any sampled frame. Content sits inside the GTA short safe padding (340px top / 200px right / 700px bottom / 140px left); the first pass at 190/100px padding produced 54 warnings with content in platform chrome zones and was rebuilt.

Caption numerals: "0.34" / "0.16" render correctly in pills (h06 payoff cue). No chained-point versions occur in the short script.

Defects found in first-pass snapshots and fixed before this final set: (1) pinned platform chip lost its classes under GSAP `className:"+="` set (tiny text, missing box) — replaced with an explicit style set; (2) numeral pair settled 0.16→0.16 — right-hand value now counts old→new with `immediateRender:false`; (3) content padding outside platform safe zones — rebuilt to GTA short padding with compact type.

Warnings explained (11 total, 0 errors): 1× `composition_file_too_large` on the root index (generated karaoke script inflates it, same pattern as GTA); 9× caption-pill `outside_safe_zone` findings at the generator's GTA-tuned portrait position (bottom 400px — the pill deliberately sits below the content zone; human platform-preview check still outstanding, same as GTA); 1× `container_overflow` warning plus 6 info-level notes for the intentional push-ins on scene inners. No scene (non-caption) text sits outside the safe area in the final frames. The h02 bar-fill repeated-fromTo lint warnings from the first pass were fixed with explicit baselines and do not reappear.

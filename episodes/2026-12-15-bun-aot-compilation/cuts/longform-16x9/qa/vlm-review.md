# Visual review — longform-16x9

- Cut: longform-16x9
- Project: `project/`
- Render / snapshot artifact: `qa/snapshots/` (24 frames at 20, 34, 41, 52, 85, 110, 154, 185, 210, 252, 290, 340, 355, 362, 403, 435, 445, 465, 495, 523, 552, 572, 575.5, 582 s, pre-speed timeline)
- Frames examined: all 24 PNGs read individually
- QA: `bun run qa -- episodes/2026-12-15-bun-aot-compilation/cuts/longform-16x9/project` — 0 errors, 8 warnings inspected (see below)

## Verdict

Pass.

## Findings

- 20 s (s01): parse/bytecode/JIT bars full, counter at 4, "Compiled once — at build time" line in lime at full opacity. No overlap; caption pill clear of content.
- 34 s (s01): result numeral reads `0.34 s → 0.16 s` correctly before its count tween; source label "CLAUDE CODE WELCOME SCREEN — THE NEW STACK, LINUX TEST" present. Bars dimmed behind.
- 41 s (s01): numeral settled at 0.34 → 0.16 with karaoke on "Linux". Correct pair, no pile-up.
- 52 s (s02): session cards left, ≈½ donut right with amber source tag "SUMNER TALK CLAIM — HIS WORKLOAD, NOT A UNIVERSAL LAW". Legible, separated.
- 85 s (s02): question panel in lime, cards dimmed to background. No overlap.
- 110 s (s03): pipeline chips TRANSPILE and .PILE CACHE lit lime as their cues land; hash and 4 KB gauge cards full opacity below. Later chips still dim (pending cues).
- 154 s (s03): all chips lit (lime tiers, amber LLINT/BAIL OUT) at reduced pipe opacity; red re-hook verdict below. Readable, no collisions.
- 185 s (s04): four `--target` chips lit lime; musl chip still dim pending its cue. Tag line below in amber.
- 210 s (s04): recipe terminal card during the minify/sourcemap cues; minify bar shrunk, sourcemap bar about to shrink on its cue.
- 252 s (s04): "Still text inside the binary" with launch arrow line and re-hook question visible (visibility-bug fix verified).
- 290 s (s05): size bars settled — SOURCE 1× short bar, BYTECODE .JSC 2–8× long bar, "VENDOR FIGURE" tag in amber above the version-lock note. Correct proportions and labelling.
- 340 s (s05): blocks in original order (hot/cold/cold/used/rare); pairs read `1.01 s → 0.53 s` and `59.5 MB → 20.5 MB` before their count tweens (immediateRender fix verified). Caption pill shows the spelled version string (see report).
- 355 s (s05): blocks reordered used/hot/cold/cold/rare with no overlaps; time numeral mid-count (0.98 s) on its cue.
- 362 s (s05): time pair settled 1.01 → 0.53 s; memory pair mid-count toward 20.5 MB on its cue.
- 403 s (s05): JIT-policy dial panel with needle flipped back; decode bar at −6.3% labelled "Bun reports"; final question visible.
- 435 s (s06): Link web schematic (green proven / amber generic, labelled "SCHEMATIC") with triptych cards dimmed pending their cues.
- 445 s (s06): Proven card lit during the proven-access cue; Expected/Unknown lit amber-grey from the types cue.
- 465 s (s06): frozen-built-in cards stacked in sequence — push→TypeError, own method allowed, eval→LLInt. No simultaneous pile-up; each card landed on its cue.
- 495 s (s06): vendor bars (amber, tagged "VENDOR SET — ANTHROPIC REPORTS", −47% / −50%) above TNS bars (lime, tagged "INDEPENDENT TEST — THE NEW STACK, LINUX", 167→104 MB settled; binary row labelled 428→295 MB before its bar grows on the next cue). Sources clearly separated.
- 523 s (s06): limits lines with first two dimmed, experimental line full; trim card below tagged "THIRD-PARTY CANARY TEST — HELLO-WORLD SIZE" with bars 140.4 / 68.2 / 25.6 MB settled. No overlap with caption pill.
- 552 s (s07): decision questions dimmed, `--explain` terminal card visible, stay-on-JIT line full in lightened evidence tint.
- 572 s (s07): final lines full opacity; questions/terminal/stay-line dimmed to background. Karaoke mid-transition on "preview" is a seek-boundary artifact of the snapshot instant.
- 575.5 s (s08): quiet beat — payoff line centred, slow push-in, no caption (cue-less hold correct).
- 582 s (s09): end card title/rule/2026/label stacked and separated. No overlap.

Text-overlap audit: no held text overlap, clipping, or collision in any sampled frame. Dense scenes (s04, s05, s06) sequence one panel per cue group and fade prior panels; settled frames show at most one dimmed background summary plus the active panel.

Caption numerals: decimals render correctly in pills ("0.34", "0.16", "1.01", "0.53", "59.5", "6.3 percent", "2,300", "2,000"). Chained-point versions do NOT convert — pills show "zero point six point zero" (s026), "one point one point thirty" (s041), "one point four point three" (s052) verbatim. Flagged in the E3 report; `scripts/captions.ts` not edited per dispatch.

Defects found in first-pass snapshots and fixed before this final set: (1) GSAP `className:"+=" set()` did not light chips — replaced with explicit style sets (s03/s04/s06 steps, short h05 pin); (2) numeral pairs settled equal (0.16→0.16) — right-hand value now counts old→new with `immediateRender:false`; (3) s05 reorder blocks overlapped — slot offsets corrected; (4) s04 re-hook question stuck hidden — visibility tween removed; (5) one-cue-late panel/bar starts in s04 (recipe card), s05 (−17% bar), s06 (vendor/TNS bars, triptych, frozen cards) — retimed to ffprobe cue starts; (6) s01 "Compiled once" line ghosted by container dim — dim now targets bars/labels only.

Warnings explained: `composition_file_too_large` (index.html 2240 lines — generated karaoke script for 90 cues, same pattern as GTA) and 7× `text_below_floor` for diagram labels/tags at 19–28 px CSS on the 1920 canvas; all primary headlines, numerals, bars and source tags are legible at full resolution in the frames above. Layout infos are the intentional full-frame push-ins on scene inners.

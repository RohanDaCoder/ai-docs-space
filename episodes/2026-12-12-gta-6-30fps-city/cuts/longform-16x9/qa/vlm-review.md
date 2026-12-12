# Visual review — longform-16x9

- Cut: longform-16x9
- Project: `project/`
- Render / snapshot artifact: `qa/snapshots/` (frames at 1, 30, 75, 120, 185, 260, 320, 380, 412, 421 s)
- Frames examined: 1 s, 30 s, 75 s, 120 s, 185 s, 260 s, 320 s, 380 s, 412 s, 421 s
- QA: `bun run qa -- episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/project` — clean, 0 errors, 0 warnings (5 informational container-overflow findings from intentional push-ins).

## Verdict

Pass.

## Findings

- Frame 1 s: 3.79B and 30 are both visible at frame 0; the labels sit below the numbers with a clear gap. No overlap.
- Frame 30 s: the timeline dot sits beside the 19 NOV 2026 text, not on it. The 99 and METACRITIC share a baseline without touching.
- Frame 75 s: the two dates sit at the ends of the polish line; the gap label is below the line; the payoff line is in its own band.
- Frame 120 s: the 600,000 number and the three bars occupy separate columns; the labels are above each bar; the quote band is below the bars. No text collisions.
- Frame 185 s: the resolution lines now use a flex gap, so "720p → 1080p SERIES S, FSR 4" and "1440p → 4K PS5 / PS5 PRO / SERIES X" read as separate labels. The schematic is separate from the text columns.
- Frame 260 s: the 12 weather cells each hold one label at the bottom; the 16 px grid gap keeps the labels apart. The title and subtitle sit above the grid.
- Frame 320 s: the 33.3 and 16.7 numbers are left of the bars; the bar labels sit above the bars; the Series S line and the payoff line are in separate rows.
- Frame 380 s: the payoff line, rule, and subline are stacked with 28 px gaps; no overlap.
- Frame 421 s: the end card title, year, and label are stacked and separated; no overlap.

Text-overlap audit: no held text overlap, clipping, or collision was found in any sampled frame. The only layout infos are the intentional full-frame push-ins on the scene inner wrappers; no text leaves the safe area. The `check` layout audit reports 0 errors and 0 warnings.

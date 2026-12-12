# Visual review — longform-16x9

- Cut: longform-16x9
- Project: `project/`
- Render / snapshot artifact: `qa/snapshots/` (0.5 s, 2 s, 4 s, 5.9 s)
- Frames examined: 0.5 s, 2 s, 4 s, 5.9 s

## Verdict

Pass

## Findings

- Frame 0.5 s: labels and the eyebrow are inside the title-safe area; the lime rule begins to draw.
- Frame 2 s: the display line is fully set in Source Serif 4; no clipping at the right edge; the
  progress playhead sits at roughly one third.
- Frame 4 s: subtitle holds two lines with comfortable leading; contrast is clean against the
  botanical ground.
- Frame 5.9 s: progress line reaches the right margin; the playhead is at the end and does not
  overflow; the composition ends on a held frame.
- No static-timeline warning: the progress fill and playhead move continuously across 6 s.
- No audio stream by design; `check` reports one informational audio finding, not an error.

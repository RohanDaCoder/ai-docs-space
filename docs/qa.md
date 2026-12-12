# QA

`check` is the gate. It runs lint, runtime, layout, motion, and contrast in one browser session.

## Commands

```bash
bun run qa -- <project>                 # grouped summary, non-zero on errors
bun run qa -- <project> --snapshots     # also write overview frames
bun run qa -- <project> --json          # raw envelope
bunx hyperframes check <project> --strict
bunx hyperframes snapshot <project> --at 1,3,5
```

## Workflow

1. Run `lint` after the first HTML pass.
2. Run `qa` at the first full pass with `--snapshots`.
3. Read the grouped finding codes and selectors, not the 192 KB raw output.
4. Fix by code, re-run, repeat until 0 errors.
5. Inspect snapshots. A passing check does not mean it looks good.
6. Record the visual review in `qa/vlm-review.md`.

## Finding priority

1. Runtime errors and failed requests
2. Layout errors (overflow, clipping, held overlap)
3. Contrast errors
4. Motion sidecar failures
5. Warnings: inspect before dismissing
6. Info: only with `--verbose`

## Known bug classes

| Symptom | Cause | Fix |
|---|---|---|
| Element unpositioned top-left | CSS uses `#id` but the node has a class | Match the selector to the actual attribute |
| Caption disappears instantly | Tween or hard-kill targets the `.clip` | Animate the inner element instead |
| Counter shows escaped HTML | Text set via `innerHTML`-ish path or wrong argument order | Set text content; verify argument order |
| Title unreadable on a busy plate | No scrim | Add a dark/light scrim and re-check contrast |
| Static-timeline failure | No geometry change across samples | Keep a slow continuous move or spread reveals |
| Bengali counter overflows | Latin metric assumptions | Measure the Bengali line height, resize or reposition |
| Caption collides with UI | Text in the platform safe zone | Move inside the safe area |

## Contrast

- 4.5:1 for normal text, 3:1 for large text (24px+, or 19px+ bold).
- `check` returns sampled foreground/background and a suggested compliant color.
- Fix in the palette family, then re-run.

## Motion sidecar

Optional but useful for motion-heavy cuts. Put `<composition>.motion.json` next to the HTML:

```json
{
  "duration": 6,
  "assertions": [
    { "kind": "appearsBy", "selector": "#title", "bySec": 0.6 },
    { "kind": "staysInFrame", "selector": ".plate" },
    { "kind": "keepsMoving", "withinSelector": ".scene" }
  ]
}
```

## Visual review file

Each cut stores `qa/vlm-review.md`:

```markdown
# Visual review

- Cut:
- Render / snapshot artifact:
- Frames examined: 0.5s, 2s, 4s, 6s

## Verdict
Pass / fix required

## Findings
- Frame 2s: caption overlaps the lower-third rule; moved to y=...
```

CI verifies the file exists and has a verdict. It does not judge the images.

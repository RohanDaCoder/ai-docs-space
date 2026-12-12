# Retro — House Slate

- Date: 2026-12-12
- Episode / cut: 000-blank / both slates
- Environment: Windows 11 authoring host, Bun 1.4.5, HyperFrames CLI 0.10.36
- Outcome: reference slates authored; check results recorded per cut
- Cost: no model cycles, no CI minutes (local checks only)

## What worked

- Typographic slates avoid the asset pipeline entirely, so the scaffold can be verified before a
  single image is licensed.
- Local `@font-face` declarations with a variable weight range render identically in check and in
  preview.
- A full-width progress line gives the motion check a continuous geometry change across the whole
  timeline, so the static-timeline warning cannot fire.
- `bun check` type-checks the tooling without a build step.

## What failed

- The first generated project shipped `npx --yes hyperframes@0.10.36` in `package.json`. `npx` is
  broken on this host and violates the bun-only rule. Fixed by the project template.
- The first generated project included its own `AGENTS.md` and `CLAUDE.md`, which duplicate and
  contradict the repository rules. Removed by the scaffold.

## Rule changes proposed

| Playbook section | Change | Evidence |
|---|---|---|
| Tooling | scripts are TypeScript and use Bun APIs | this document |

If no change: the existing rules held.

## Experiments

| Hypothesis | Metric | Threshold | Expiry |
|---|---|---|---|
| A 6 s slate is enough to catch font and motion regressions | check duration coverage | 6 s of sampled timeline | next episode |

## Next episode

Replace the slate with a real story only after both slates pass check and a snapshot review.

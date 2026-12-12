# Workspace bootstrap lessons

- Date: 2026-12-12
- Episode / cut: `000-blank` (long-form and short slates)
- Environment: Windows dev host; Linux sandbox target; Bun 1.4.5; HyperFrames CLI 0.10.36
- Outcome: scaffold only; both slates check clean; no delivered video

## What worked

- `bunx hyperframes@0.10.36 init` scaffolds a usable project non-interactively with `--resolution` and `--skip-skills`.
- Pinning the CLI in generated `package.json` scripts and rewriting them to `bunx` keeps the project reproducible and avoids the broken `npx` shim on the Windows host.
- Google Fonts OFL variable fonts (Inter, Source Serif 4, JetBrains Mono, Noto Serif/Sans Bengali) download small and cover both languages.
- A 6-second slate with a continuous background scale passes the static-timeline check without a motion sidecar.

## What failed

- The Windows host's `npx.exe` shim points at a missing npm install (`C:\Users\User\.bun\install\global\node_modules\npm\bin\npx-cli.js`). `bunx` works; `npx` does not. The sandbox must use `bunx` only.
- The CLI's first `check` downloads Chrome and can wait on another HyperFrames process; budget 2–4 minutes on a cold cache.
- A blank 10-second composition fails with a single `sweep_static` warning. Slates need real motion, not just a title.

## Rule changes proposed

- Playbook v0.1: bun-only, HyperFrames-only, CI as render farm, sourced assets, VO verification before bulk synthesis.
- `AGENTS.md`: add the explicit ban on alternative renderers, learned from the Plassey run's Rust/fframes detour.

## Experiments

- None yet. First experiment will be caption grouping once a real narration exists.

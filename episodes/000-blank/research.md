---
episode: "000-blank"
status: reference
last_verified: "2026-12-12"
---

# Research — House Slate

## The claim

There is no historical claim. This episode is a pipeline proof: it exists so the frame, the
fonts, the timing contract, and the render path can be tested without a story attached.

## Why it exists

A blank HyperFrames project renders a black frame with the word "Title". That passes lint and
fails the visual review. The house slate replaces it with a composition that exercises every
part of the contract the playbook depends on:

- local `@font-face` declarations for three families,
- a paused GSAP timeline registered on `window.__timelines`,
- one `.clip` root with `data-start`, `data-duration`, and `data-track-index`,
- continuous geometry change so the motion check has something to see,
- captions and labels inside the safe area.

## Timeline

| Date | Event | Source |
|---|---|---|
| 2026-12-12 | Slate authored and checked | repository history |

## Claims

| # | Claim | Source | Confidence | Used in |
|---|---|---|---|---|
| 1 | No claim is made in this cut | this file | high | both cuts |

Rules:

- A reference episode still records provenance for every asset it loads.
- Fonts are the only third-party material here; their hashes are in `brand/fonts/manifest.json`.

## Names and places

| Name | Script spelling | Pronunciation note |
|---|---|---|
| Botanical Archive | Botanical Archive | preset name, English |
| Signal Dark | Signal Dark | preset name, English |

## Visual evidence

| Asset idea | Source | License | Gate |
|---|---|---|---|
| Typographic slate | original | repository | pass |
| Local fonts | Google Fonts repo | OFL 1.1 | pass |

## Open questions

- [ ] None. This episode stays a reference and is not published.

## Source log

| Date | URL | What it supports |
|---|---|---|
| 2026-12-12 | https://github.com/google/fonts | font provenance |
| 2026-12-12 | https://hyperframes.heygen.com/ | composition contract |

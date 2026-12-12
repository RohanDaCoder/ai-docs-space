---
id: "000-blank"
title: "House Slate"
date: "2026-12-12"
issue: 0
status: reference
languages: [en]
cuts:
  longform: 1
  shorts: 1
preset: botanical-archive
---

# House Slate

## Promise

This is the reference cut: six seconds that prove the frame, the fonts, the motion, and the
render pipeline work before a real story is written.

## Audience

The production agent and the human reviewer. No public audience; this episode is not released.

## Angle

Technical. One composition per aspect ratio, built only from typography, rules, and a progress
line. No assets, no narration, no claims.

## Must-cite facts

- None. This episode makes no factual claim about the world.
- The palette and type choices are recorded in `brand/frame.md`.

## Constraints

- 6 seconds per cut, silent, English-only on-screen text.
- Local fonts only; no network dependency except the pinned GSAP CDN.
- No image assets, so licensing cannot block the build.

## Cut list

| Cut | Type | Length | Status |
|---|---|---|---|
| longform-16x9 | long-form slate | 6 s | reference |
| short-01-9x16 | short slate | 6 s | reference |

## Acceptance

- [x] Research makes no claims to source.
- [x] Script describes the slate rather than inventing narration.
- [x] No voice is synthesized for this episode.
- [x] No external asset is used; fonts are verified OFL files.
- [ ] `check` reports 0 errors for both cuts.
- [ ] Snapshots reviewed and recorded in each cut's `qa/vlm-review.md`.
- [ ] Draft render reviewed by a human.
- [ ] Retro written once the first real episode ships.

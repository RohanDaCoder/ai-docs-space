# Credits — GTA 6: The 30fps City

Every asset used in any cut, recorded at download time. A missing row means the asset does not ship.

## Visuals

| Asset | File | Source | License | Author | Gates |
|---|---|---|---|---|---|
| Split-number cold open | `project/index.html` | Original CSS type | original | AI Docs Space | license / watermark / fact / resolution |
| Launch ledger | `project/compositions/` | Original CSS type and rules | original | AI Docs Space | license / watermark / fact / resolution |
| Animation-count bars | `project/compositions/` | Original CSS bars; figures from TechRadar | original | AI Docs Space | license / watermark / fact / resolution |
| Ray-tracing schematic | `project/compositions/` | Original SVG diagram | original | AI Docs Space | license / watermark / fact / resolution |
| Resolution ladder | `project/compositions/` | Original CSS type | original | AI Docs Space | license / watermark / fact / resolution |
| Localized weather grid | `project/compositions/` | Original CSS grid | original | AI Docs Space | license / watermark / fact / resolution |
| Frame-budget bars | `project/compositions/` | Original CSS bars; arithmetic from 30/60fps | original | AI Docs Space | license / watermark / fact / resolution |

No external images, footage, logos, screenshots, or likenesses are used in compositions. Thumbnails (release assets, never shown in-video) are operator-generated from `thumbnail.md` prompts using operator-supplied GTA VI reference imagery — see the Thumbnail row below. Diagrams that could be mistaken for a capture are labeled "schematic" in the composition.

## Audio

| Asset | File | Source | License | Notes |
|---|---|---|---|---|
| Narration | `project/assets/vo/` (per cut) | Generated from `tts/cues.md`: Speechify `simba-3.5` voice `geffen_32` (94 cues, `scripts/tts-speechify.ts`) + Google Gemini TTS `Alnilam` (12 cues, quota-limited first batch) | generated | Wired into both cuts (see `retro.md` VO addendum); cue sheets remain `status: draft` pending ASR verification |
| Thumbnail | `assets/img/thumbnail.png` (both cuts) | Operator-generated from `thumbnail.md` prompts using operator-supplied GTA VI reference images (long-form includes the GTA 6 logo and both protagonists from those references) | operator-owned (includes operator-supplied third-party game artwork) | Generated 2026-12-15, `status: ready`; hook text baked in by the generator |
| Music bed (long-form) | `assets/audio/score-longform.mp3` | Original synthesized score, generated locally with numpy and FFmpeg | original | no third-party samples |
| Music bed (short) | `assets/audio/score-short.mp3` | Original synthesized score, generated locally with numpy and FFmpeg | original | no third-party samples |

## Fonts

All fonts are SIL Open Font License 1.1, shipped from `brand/fonts/`. See `brand/fonts/manifest.json`.

- Source Serif 4 — display, titles
- Inter — body
- JetBrains Mono — labels, dates

## Research sources

- Take-Two Interactive, "Grand Theft Auto VI Shatters Entertainment Box Office Records with $3.79 Billion in Day One Retail Sales," 20 November 2026. https://www.take2games.com/ir/news/grand-theft-auto-vi-shatters-entertainment-box-office-records
- Wikipedia, "Grand Theft Auto VI," release date, platforms, engine, animation count, weather, sales. https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI
- Digital Foundry, "GTA 6: PS5 vs PS5 Pro, Xbox Series X and Series S: Which Console Plays Best," 18 November 2026. https://www.digitalfoundry.net/features/gta-6-ps5-vs-ps5-pro-xbox-series-x-and-series-s-which-console-plays-best
- 80.lv, "Behind the Incredible New Tech and Systems Rockstar Built to Make GTA 6 Feel Alive," 18 November 2026. https://80.lv/articles/behind-the-incredible-new-tech-and-systems-rockstar-built-to-make-gta-6-feel-alive
- TechRadar, "Rockstar reveals it built a GTA 6 team that focused solely on creating more realistic NPCs with over 600,000 animations," 28 August 2026. https://www.techradar.com/gaming/rockstar-reveals-it-built-a-gta-6-team-that-focused-solely-on-creating-more-realistic-npcs-with-over-600-000-animations-twice-as-many-as-red-dead-redemption-2-had
- Wccftech, "Grand Theft Auto VI Uses AMD FSR 4 On Xbox Series S," 18 November 2026. https://wccftech.com/grand-theft-auto-vi-amd-fsr-4-xbox-series-s-ray-tracing
- IGN, "GTA 6 Review: One of The Most Impressive Games Ever Made," 18 November 2026. https://www.ign.com/articles/grand-theft-auto-vi-review

## Release copy

GTA 6 just had the biggest launch in entertainment history: $3.79 billion in a day, 32.5 million pre-orders, and a 99 on Metacritic. It also runs at 30 frames per second on every console. This short documentary follows the frame budget instead of the feature list, through the hand-built NPCs, the ray-traced light, and the localized weather that make Leonida feel alive. Narrated, with an original synthesized score. Sources: Take-Two Interactive, Digital Foundry, 80.lv, TechRadar, Wccftech, and IGN. No third-party footage or images in-video.

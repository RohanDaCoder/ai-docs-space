# Image candidates — GTA 6: The 30fps City (assets-pool v1)

- Retrieved: 2026-12-15
- Pool: `episodes/2026-12-12-gta-6-30fps-city/assets-pool/<slot>/plate-01.<ext>`
- Purpose: standalone licensed plate pool for a later integration pass into the cuts.
  This file does **not** edit `credits.md`; the integration agent copies attribution
  rows from here when a plate is actually placed in a composition.
- Sources used (only the allowed list in `docs/sources.md`): Wikimedia Commons API
  and Openverse API (which aggregates Commons/Flickr/WordPress.org Photos/Rawpixel).
  No Pexels. No GTA / Rockstar screenshots, logos, or artwork anywhere in the pool.
- License rule applied: public domain / CC0 / CC-BY only. CC BY-SA, BY-NC, BY-ND,
  BY-NC-SA and BY-NC-ND candidates were rejected on license alone.
- Gates applied per `docs/assets.md`: license, watermark (inspected pixels, not
  filenames), factual match, resolution (long edge ≥1920 preferred, ≥1080 minimum).
  Depicted street/building signage is scene content; baked-in captions, stock
  watermarks, and prominent product logos are watermark-gate failures.
- Every pool file below was downloaded, then viewed at full size with the read tool.
  960px previews in a temp folder were used to compare 2–4 candidates per slot first;
  rejected previews are not in the repository.

## Chosen plates

| Slot | File | Source page | Direct file URL | License | Author | Dimensions (stored file) | Gates: license / watermark / factual / resolution | Notes |
|---|---|---|---|---|---|---|---|---|
| 1. Neon coastal city street at dusk | `1-neon-coastal-street-dusk/plate-01.jpg` (1.14 MiB) | https://commons.wikimedia.org/wiki/File:Miami_FL_Ocean_Drive-02.jpg | https://upload.wikimedia.org/wikipedia/commons/9/93/Miami_FL_Ocean_Drive-02.jpg | CC BY 2.0 | LEONARDO DASILVA | 2816×1880 | PASS / PASS / PASS / PASS (≥1920) | Ocean Drive, Miami Beach at night: blue Colony Hotel neon, red Boulevard Hotel neon, palm, wet street, cars. Real hotel neon is the subject (scene content, no watermark). Vice-City-like establishing without any game asset. Attribution required. |
| 2. Game controller close-up | `2-game-controller-closeup/plate-01.jpg` (0.98 MiB) | https://commons.wikimedia.org/wiki/File:Hands_holding_video_game_controller_(50811892858).jpg | https://upload.wikimedia.org/wikipedia/commons/4/4b/Hands_holding_video_game_controller_%2850811892858%29.jpg (original 5880×4200, 12.3 MB — over the ~8 MB pool guidance, so the Commons 3840px rendition is stored) | CC BY 2.0 | Vu Hoang | 3840×2743 (stored rendition) | PASS / PASS / PASS / PASS (≥1920) | Hands holding a grey unbranded third-party controller on white; no visible logo. White background will need a dark crop/scrim from the integrator to sit in the Botanical Archive frame. Attribution required. |
| 3. Crowded city street pedestrians | `3-crowded-city-street-pedestrians/plate-01.jpeg` (1.76 MiB) | https://commons.wikimedia.org/wiki/File:Pedestrian_Street_(218428029).jpeg | https://upload.wikimedia.org/wikipedia/commons/5/54/Pedestrian_Street_%28218428029%29.jpeg | CC BY 3.0 | Francisco Anzola | 2048×1922 | PASS / PASS / PASS* / PASS (≥1920) | Crowded neon pedestrian street at night, pedestrians walking toward/away from camera; no face dominates the frame (nearest suited man is back-to-camera). *Factual caveat: signage is Japanese — use strictly as a generic NPC/city-life metaphor; do not caption it as Miami/Leonida or any named place. Attribution required. |
| 4. GPU/chip macro | `4-gpu-chip-macro/plate-01.jpg` (8.48 MiB) | https://commons.wikimedia.org/wiki/File:AMD@14nm@GCN_5th_gen@Vega10@Radeon_RX_Vega_64@ES-Sample@_DSC01129.jpg | https://upload.wikimedia.org/wikipedia/commons/d/d1/AMD%4014nm%40GCN_5th_gen%40Vega10%40Radeon_RX_Vega_64%40ES-Sample%40_DSC01129.jpg | CC0 | FritzchensFritz | 6000×4000 | PASS / PASS / PASS / PASS (≥1920) | Macro photograph of a Vega 10 GPU package (die + HBM stacks on teal substrate, copper bokeh). Tiny etched part markings only. Largest file in the pool: 8,896,198 bytes (~8 MB guidance, under the 25 MB repo cap); kept at original resolution, no downscale. |
| 5. Data center server corridor | `5-data-center-server-corridor/plate-01.jpg` (1.50 MiB) | https://wordpress.org/photos/photo/61563ef3d9/ (via Openverse) | https://pd.w.org/2023/02/61563ef3d974215a2.78012139.jpg (original, 4000×6000, 1,575,355 bytes; replaces the 1365×2048 Large variant per reviewer correction) | CC0 1.0 | Javier Salinas | 4000×6000 (portrait, original) | PASS / PASS / PASS / PASS (long edge 6000 ≥1920) | Data-processing-centre hall: black rack cabinets both sides, operator workstation/chair mid-frame, tiled floor. Portrait orientation — integrator crops to 16:9 (a 16:9 crop yields 4000×2250; rack tops/floor afford it). No visible logos. |
| 6. Rainy city street / storm | `6-rainy-city-street-storm/plate-01.jpg` (1.28 MiB) | https://commons.wikimedia.org/wiki/File:New_York_night_during_a_break_in_the_rain_(9492518284).jpg | https://upload.wikimedia.org/wikipedia/commons/9/90/New_York_night_during_a_break_in_the_rain_%289492518284%29.jpg | CC BY 2.0 | Angelo DeSantis | 2400×1881 | PASS / PASS / PASS / PASS (≥1920) | Wet Manhattan avenue at night just after rain: reflective wet pavement, fog, yellow cab, headlights. Honest description: post-rain wet street rather than falling rain. NYC identifiers (cab, Chrysler spire) are visible — use as generic weather-systems mood, do not caption as Leonida. Cab roof sign text is small street content. Attribution required. |
| 7. Miami/coastal skyline aerial | `7-miami-coastal-skyline-aerial/plate-01.jpg` (5.10 MiB) | https://commons.wikimedia.org/wiki/File:Downtown_Miami_historic_CBD.jpg | https://upload.wikimedia.org/wikipedia/commons/c/c6/Downtown_Miami_historic_CBD.jpg | CC0 | B137 | 3915×2595 | PASS / PASS / PASS / PASS (≥1920) | Elevated/aerial view over downtown Miami towers toward Biscayne Bay and the port — matches the "aerial" slot literally and establishes Leonida's real-world model. Small building signs (SunTrust, Macy's) are distant scene content. Overcast daylight; integrator may grade/scrim. |
| 8. Dark studio/desk with monitor glow | — NO-MATCH — | — | — | — | — | — | FAIL (no candidate passed all four gates) | Optional slot left empty rather than lowering gates. See rejected list below. Integrator should carry any budget/engineering beat typographically or reuse slot 5's workstation detail. |

Slots filled: **7 / 8**.

## Rejected candidates (per slot, why)

### Slot 1 — neon coastal street
- "Boulevard Hotel (Neon sign), Miami Beach" — Radomianin, PD, 3372×2250 (Commons).
  Tight single-sign close-up, monochrome red; no street, cars, or establishing sense. Composition reject.
- "The Carlyle (neon sign), Miami Beach" — Radomianin, PD, 5486×3674 (Commons).
  Facade-only shot at dusk, mostly blank white wall; no street life. Composition reject.

### Slot 2 — controller
- "Xbox-360-Controller-Black.jpg" — Evan-Amos, PD, 3360×2540 (Commons).
  Prominent Xbox sphere logo button centre-frame. Watermark/logo gate FAIL.
- "Nintendo-Wii-U-Pro-Controller-Black.jpg" — Evan-Amos, PD, 3800×2700 (Commons).
  "Wii U" logo printed centre-frame. Watermark/logo gate FAIL.
- "Nintendo-Switch-Pro-Controller-FL.jpg" — Evan-Amos, PD, 4500×3500 (Commons).
  Faint "Nintendo Switch" lettering centre-top; usable product shot but strictly worse on the logo gate than the chosen logo-free hands shot. Reserve only.

### Slot 3 — crowded street
- "New York City - Times Square (16727268647)" — Sam valadi, CC BY 2.0, 1600×869 (Commons).
  Frame dominated by brand billboards (LG etc.); pedestrians are minor. Watermark/logo + factual FAIL.
- "030524-Moscow-IMG 9865-2" — Safa.daneshvar, CC BY 4.0, 4200×2800 (Commons).
  Strong crowd crossing, but large identifiable foreground faces, including children. Face-prominence reject per slot brief.
- "Crowd crossing the street, Hungary 2011" — Keymeulen, CC0, 2450×1628 (Commons).
  Prominent identifiable foreground faces (sunglasses portraits centre-frame). Face-prominence reject.
- "010 London pedestrians - Neal Street" — Marek Ślusarczyk, CC BY 3.0, 1728×2592 (Commons).
  Foreground faces large and identifiable (two blurred close faces, several sharp mid-ground faces). Face-prominence reject.
- Shibuya Scramble via Openverse/Rawpixel CC0 (metadata 5721×3332) — direct file is only 1024×597 actual pixels. Resolution FAIL (below 1080 minimum; metadata did not match the served file — verified with ffprobe).
- Shibuya Scramble — Yoshikazu Takada, CC BY 2.0 (Flickr via Openverse) and Dimitry B, CC BY 2.0 — best photographic content (wide crossing, faces distant/blurred), but Flickr serves only 1024×683 (`_b`); larger `_k`/`_h` variants return 410. Resolution FAIL.
- "Pedestrians crowding The Shambles in York" — Human2923, CC0, 5184×3456 (Commons).
  Christmas wreaths/garlands and medieval street; factual mismatch for a modern NPC-city beat. Factual FAIL.
- Helsinki archival crossing photos (Erkki Salmela / Eeva Rista, CC BY 4.0, ~3900px, Commons) — 1971-era crowd/clothing/cars. Factual (era) reject for this beat.

### Slot 4 — GPU/chip
- "AMD Vega 20 DSCx1 polysilicon layer IR Makro" — FritzchensFritz, CC0, 4912×3264, 11.8 MB (Commons).
  Monochrome infrared die micrograph with wide black borders; reads abstract, not as a GPU at plate size. Composition + size reject.
- "AMD Vega 20 DSCx2 polysilicon layer IR Makro" — FritzchensFritz, CC0, 7162×4532 (Commons).
  Full-frame scratched dark die texture; too dark/abstract and oversized. Composition reject.
- Openverse Flickr GPU/board photos (Asus/NVIDIA/PNY product shots) — CC BY-NC / BY-NC-SA. License FAIL.

### Slot 5 — data center
- "Suite Hallway.jpg" — GAP, PD, 2000×1333 (Commons).
  Viewed: brick-and-glass office corridor with "Suite 240D" door — not a server hall. Factual FAIL (filename/metadata suggested a suite hallway; pixels say office corridor).
- "Cern datacenter.jpg" — Hugovanmeijeren, CC BY-SA 3.0, 4272×2848 (Commons/Openverse).
  License FAIL (SA not accepted).
- Rawpixel CC0 corridor via Openverse (metadata 2336×4160) — direct file only 575×1024 actual. Resolution FAIL.
- Rawpixel CC0 "Original public domain image from Flickr" via Openverse (image_1300, 867×1300 actual) — corridor is factual, but a diagonal "rawpixel" watermark is baked across the frame. Watermark FAIL.

### Slot 6 — rainy street / storm
- "Delhi, India, Rain, Street at night" — Vyacheslav Argenberg, CC BY 4.0, 3072×2048 (Commons).
  Viewed: subject is a parked scooter/bicycle in rain haze, street blurred behind. Factual/composition reject (not a rainy-street establishing shot).
- "Thunderstorm Over the City" — NU iGEM, CC BY 4.0, 3812×2801 (Commons).
  Blown-out cyan lightning over low rooftops; city barely reads. Factual/quality reject.
- "City skyline under a stormy sky, Quebec City" — Wilfredo Rodríguez, CC0, 7906×5271 (Commons).
  Real storm clouds over a skyline, but daytime with the skyline small/low in frame. Viable alternate for a storm-clouds beat; rejected here in favour of the night wet-street mood. Reserve only, subject to file-size check (32 MP original).
- Openverse Flickr rainy-night photos (Ktoine "Rainy Night" CC BY 2.0 etc.) — 1024px `max` served. Resolution FAIL.

### Slot 7 — Miami aerial
- "Miami skyline across Biscayne Bay 01" — Wilfredo Rodríguez, CC0, 8256×5504 (Commons).
  Beautiful sunset skyline, but shot from water level, not aerial. Slot asks aerial; kept as reserve note only (also 45 MP original, size check needed).
- "Miami - City Skyline from Biscayne Bay 1" — P. Hughes, CC BY 4.0, 4288×2848 (Commons).
  Skyline distant and small; half the frame is empty water/sky. Composition reject.
- "Aerial View Downtown Miami Vintage Post Card" — Phillip Pessar, CC BY 2.0, 3231×2006 (Commons).
  Baked-in printed caption ("D.C. 46 — Downtown Miami…") plus hand-coloured historic skyline. Watermark + factual FAIL.
- Downtown Miami aerials by B137/Marc Averette/Murray Foubister — CC BY-SA variants. License FAIL (the CC0 B137 frame was chosen instead).

### Slot 8 — dark desk/monitor (NO-MATCH)
Tried three search rounds (Commons + Openverse): "computer dark room", "monitor glow night desk",
"working late night computer", "dark office night computer", "programmer working night computer screen dark",
"person coding computer night dark room", plus Rawpixel/Openverse variants. Best candidates all failed a gate:
- "Woman in a dark room looking to a mac computer" — Beercha, CC BY 2.0, 2560×1707 (Commons).
  Large glowing Apple logo on the laptop lid dominates the right third. Watermark/logo FAIL.
- "A Hacker Works at a Computer in a Dark Room" — Microbiz Mag, CC BY 2.0, 5824×3264 PNG (Commons).
  Hooded-hacker cliché in front of world-map screens; implies cybercrime, factually wrong for a budget/engineering beat. Factual FAIL (PNG also risks the size cap).
- "Late-Night Digital Frustration" — exit78, CC0 1.0, 1024×683 (Flickr via Openverse).
  Monitor screen shows a large "ChatGPT" logo/wordmark; second screen shows garbled mirrored broadcast text (AI-looking). Watermark/logo + factual FAIL, and 1024px.
- "Overtime" — Go-tea, CC BY 2.0, 1024×576 (Flickr via Openverse).
  Black-and-white retail storefront ("FOOD COURT" reversed) with a silhouetted person at laptops — a shop window, not a dark studio/desk; small Apple logos; 1024px. Factual + resolution FAIL.
- Remaining Openverse hits were CC BY-NC / BY-NC-ND / BY-ND. License FAIL.

## Integration notes for the next agent

- Attribution-ready rows (copy into `credits.md` only for plates actually used):
  1. `assets-pool/1-neon-coastal-street-dusk/plate-01.jpg` — Photo: LEONARDO DASILVA, CC BY 2.0, Wikimedia Commons.
  2. `assets-pool/2-game-controller-closeup/plate-01.jpg` — Photo: Vu Hoang, CC BY 2.0, Wikimedia Commons (3840px Commons rendition of the 5880×4200 original).
  3. `assets-pool/3-crowded-city-street-pedestrians/plate-01.jpeg` — Photo: Francisco Anzola, CC BY 3.0, Wikimedia Commons.
  4. `assets-pool/4-gpu-chip-macro/plate-01.jpg` — Photo: FritzchensFritz, CC0, Wikimedia Commons.
  5. `assets-pool/5-data-center-server-corridor/plate-01.jpg` — Photo: Javier Salinas, CC0 1.0, WordPress.org Photos via Openverse.
  6. `assets-pool/6-rainy-city-street-storm/plate-01.jpg` — Photo: Angelo DeSantis, CC BY 2.0, Wikimedia Commons.
  7. `assets-pool/7-miami-coastal-skyline-aerial/plate-01.jpg` — Photo: B137, CC0, Wikimedia Commons.
- Slot 8 intentionally empty. Do not backfill it with a stock-Pexels or NC/ND image without a docs change adopting that source.
- Slots 3 and 6 carry place-identifiability caveats (Japanese signage; NYC cab/Chrysler Building). Both are generic-metaphor plates only — no on-screen caption naming a real city for them.
- Slot 2 (white background) needs a dark crop/scrim for the 16:9 Botanical Archive frame; slot 5 is stored as the 4000×6000 original (portrait — a 16:9 crop yields 4000×2250).

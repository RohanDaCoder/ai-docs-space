# Thumbnails

A thumbnail is a prompt package first and an image second. The agent writes a detailed,
story-specific prompt; the operator generates the image outside the repository; the image is
saved at `cuts/<cut>/thumbnail.md`'s `image` path and attached to the Release.

Text inside a generated image is a defect. The image model reserves negative space; the 3–5 word
title is added in the edit with the brand fonts.

## Formats

| Cut | Ratio | Master size | Title space | Readable at |
|---|---|---|---|---|
| Long-form | 16:9 | 1280×720 (generate 1920×1080, downscale) | left 45% | 320 px wide |
| Short | 9:16 | 1080×1920 | top 40% | 120 px wide |

`thumbnail.md` records `ratio` and `size` in front matter. `bun run thumbnail -- check` fails if
they disagree with `cut.json`.

If the image generator accepts a flag, append `--ar 16:9` for a long-form cut or `--ar 9:16` for
a short. The prompt itself also states the ratio and master size, so a generator that ignores
flags still gets the instruction.

## Prompt anatomy

Every prompt answers these in order:

1. **Scenario** — what the episode is about, in one sentence. No genre labels alone.
2. **Subject and action** — one object or one place, doing something visible.
3. **Setting and era** — materials, wear, weather, room, period.
4. **Palette** — the preset's ground, paper, and single accent, with hex values.
5. **Composition** — subject placement and the reserved title space.
6. **Light** — direction, quality, shadow, highlights.
7. **Camera and texture** — lens, aperture, height, grain, realism.
8. **Exclusions** — no text, no logo, no watermark, no invented faces.
9. **Aspect ratio** — explicit, with the master size.

The negative prompt handles the rest: lettering, stock overlays, collage, plastic, extra fingers,
HDR halos.

## Rules

- **One subject.** A thumbnail is read at phone size; a collage is noise.
- **No baked text.** Reserve space and add the title in the edit.
- **Evoke, do not fabricate.** For a historical episode, photograph an object, a document, a
  landscape, or a texture. Do not prompt a fake archival portrait of a real person.
- **Match the film.** Use the cut's preset palette so the thumbnail and the first frame belong
  together.
- **Keep the platform UI clear.** Shorts: subject in the lower third, title space at the top.
- **No watermarks, no logos, no signatures.** The negative prompt names them; the human still
  inspects the output.
- **Alt text is required.** Describe what is visible, not the episode's argument.

## A/B variants

For the long-form cut, YouTube Studio can test up to 3 titles and/or thumbnails (desktop
only; Shorts are excluded by YouTube). The single-thumbnail workflow above stays the
default; A/B is an optional publish-time overlay on top of it.

- **Variants:** control plus challengers, each changing exactly one variable: subject
  crop, accent colour, or title wording (use the 3–5 title options already required in
  `docs/platform-specs.md`). Too-similar variants run longer and often end inconclusive.
- **Export size:** upload at least 1920 px wide, preferably a 3840x2160 master. Never
  upload below 1280 wide: YouTube downscales all variants to 480p in that case.
- **Run and judge:** run the test in desktop Studio for the full ~2 weeks and judge by
  watch-time share (Winner / Performed Same / Inconclusive), not CTR alone. Changing a
  title or thumbnail mid-test stops it.
- **Record:** write the outcome (variant, variable changed, result) in the episode
  retro Audience results table.

## Agent workflow

```bash
bun run thumbnail -- scaffold <episode-id> <cut>   # valid base from episode.json, BRIEF, preset
# rewrite the Prompt for this story; keep the ratio, palette, and exclusions
bun run thumbnail -- check <episode-id> <cut>
bun run thumbnail -- prompt <episode-id> <cut>    # paste-ready prompt with aspect ratio
```

`scaffold` reads the cut's preset and dimensions, writes `thumbnail.md`, and produces a complete
but generic scene. The agent must replace the scene with evidence from `research.md`: the actual
object, place, document, or texture the episode turns on.

After the operator generates the image:

1. Save it at `project/assets/img/thumbnail.jpg` (or the path in `image`).
2. Set `status: ready` in `thumbnail.md`.
3. Run `bun run thumbnail -- check <episode-id> <cut> --release`.
4. Record the file and license in `credits.md`. A generated image is `original` only when the
   operator owns the output; note the generator and date.

## Worked example: Plassey 1757, long-form

This is the kind of prompt an agent writes after reading the brief and research. It is specific
to the story, not a generic "history documentary" cover.

````text
Editorial documentary cover for "Plassey 1757", 16:9. A single 18th-century Bengali merchant's ledger lies open on a dark teak table, its foxed pages water-stained, one column of ink figures bleeding into the paper. Beside it: a pair of brass dividers, a small pile of raw cotton, and a faded East India Company seal stamped in vermilion. Low raking window light from camera left, deep botanical-green shadows (#152c2b), warm paper highlights (#eeeae2), one lime-green chalk mark (#d2f87a) circling a single figure. Shot on a 50mm lens at f/2.8, eye level, shallow depth of field, fine 35mm film grain, museum-catalogue realism. No people, no faces, no lettering, no logo, no watermark. The left 45 percent stays quiet for a three-word title added in the edit. Aspect ratio 16:9, 1280×720 master from a 1920×1080 render.
````

Negative prompt:

````text
text, letters, typography, watermark, logo, signature, stock-photo overlay, fake archival border, collage, cluttered background, modern plastic, deformed hands, extra fingers, oversaturation, HDR halos, low resolution, blurry, duplicate subject
````

Why it works:

- The ledger and the seal are the episode's evidence, not decoration.
- The cotton and dividers give the eye a second and third stop without a collage.
- The lime chalk mark is the only saturated element, matching Botanical Archive.
- The left 45 percent is empty for "The Ledger That Won" or another 3–5 word title.
- No people means no fabricated likeness and no uncanny hands.

## Worked example: Plassey 1757, short

````text
Editorial short-form cover for "Plassey 1757", 9:16. A weathered Bengali ledger page fills the lower third, its ink columns running off the edge of the frame, one vermilion seal pressed into the paper. The page sits on a dark teak surface under a single hard side light from camera left; deep green-black shadow (#152c2b) fills the rest of the frame. One lime-green thread (#d2f87a) crosses the page diagonally and disappears under the bottom edge. Camera: 35mm at f/2.8, slightly above eye level, shallow depth of field, fine film grain, readable at 120 pixels wide. No people, no faces, no lettering, no logo, no watermark. The top 40 percent stays quiet for a three-word title added in the edit. Aspect ratio 9:16, 1080×1920 master.
````

The vertical crop changes the composition, not the story: the page moves low, the title space
moves high, and the thread gives the eye a vertical path that survives the platform interface.

## Paste page (local server)

```bash
bun run thumbnail -- serve <episode-id>            # http://localhost:4178 (--port, --no-open)
```

A local Bun server page for the operator's image generator loop:

1. Copy a cut's prompt from the page (or `bun run thumbnail -- prompt`).
2. Generate the image externally; copy it to the clipboard.
3. Back in the page: **Paste Image** (or Ctrl+V), preview, then **Confirm Save**.
   The server writes the image to the cut's `image:` path (default
   `assets/img/thumbnail.<ext>` relative to the cut dir, extension follows the real
   format), flips `status: ready`, and serves the saved file back for preview.
4. Optionally edit the prompt text before saving and/or add feedback — a changed
   prompt or any feedback is appended to `episodes/<id>/social/thumbnail-feedback.md`
   for the next generation round. The stored `thumbnail.md` prompt is not rewritten.

Binds to 127.0.0.1 only; the episode is fixed at startup and cuts are allowlisted.
The server closes itself automatically once every cut of the episode has a saved
image (the save response carries `serverClosing: true`), so the loop is: agent
gives prompts and starts the server, operator iterates in the image generator and
pastes each keeper, server exits when the last cut is saved.

## Validation

`bun run thumbnail -- check` enforces:

- `thumbnail.md` exists and the front matter has `ratio`, `size`, `title`, `status`, `image`.
- ratio and size match `cut.json`.
- the prompt is at least 50 words and states the aspect ratio.
- the negative prompt, rationale, and alt text are present and substantial.
- no `{{...}}`, `TODO`, `TBD`, or `Lorem` remains.
- `--release` requires `status: ready` and the image file to exist.

`bun run ci -- verify-files <episode>` runs the same check for every cut, so a missing prompt
fails CI before a render is attempted.

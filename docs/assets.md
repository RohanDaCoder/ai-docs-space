# Assets

Every asset passes four gates before it enters a composition. A beautiful image with an unclear license is a defect.

## The four gates

1. **License** — public domain, CC0, CC-BY (with attribution), or original. Anything else is rejected.
2. **Watermark** — no stock-agency marks, no visible logos, no "preview" overlays. Inspect the pixels, not the filename.
3. **Factual match** — the image depicts the person, place, or event the narration names. A later durbar scene is not a portrait of the person you are describing.
4. **Resolution** — enough pixels for the frame. Long-form plates need at least 1920 px on the long edge; shorts need 1080.

## Sources

Free, credible, and stable:

| Source | License | Best for |
|---|---|---|
| Metropolitan Museum Open Access | CC0 | paintings, objects, prints |
| Smithsonian Open Access | CC0 | photographs, objects, archives |
| Rijksmuseum | public domain | paintings, prints, maps |
| Library of Congress | mostly PD | photographs, maps, documents |
| Openverse | CC search | broad CC discovery |
| Wikimedia Commons | PD / CC | historical images (rate-limited) |
| Internet Archive | mixed, check item | books, footage, audio |
| NASA / NOAA | PD | space, earth, weather |

For music and sound effects:

- Synthesize beds with FFmpeg (drone, rain, boom, room tone) — zero license risk.
- Free Music Archive and Pixabay Music for CC beds, recorded in credits.

## Download etiquette

- One request at a time, with a delay.
- Retry on 429 with exponential backoff; after three failures, switch sources.
- Never loop a blocked host. Never scrape a page that forbids it.
- Prefer an API or a direct file URL over HTML scraping.

## Placement

- Files go in `cuts/<cut>/project/assets/`.
- Paths inside the project only. Relative paths like `../assets` break the render contract.
- Register every file in `credits.md` when it is downloaded, not after the edit.
- Large source files are converted (images to WebP/JPEG, audio to MP3/Opus) before commit.

## Credits

`episodes/<id>/credits.md`:

```markdown
| Asset | File | Source | License | Author | Notes |
|---|---|---|---|---|---|
| Plassey engraving | assets/plassey.jpg | Wikimedia Commons | PD | Unknown, 18th c. | Verified no watermark |
```

The release description copies this table. If a row is missing, the asset does not ship.

## Thumbnails

A thumbnail is an original asset with its own prompt, not a frame grab.

- The prompt package lives at `cuts/<cut>/thumbnail.md`; see `docs/thumbnails.md`.
- The generated image is saved under the cut's `project/assets/img/`.
- Generated images contain no baked lettering; add the 3–5 word title in the edit.
- Record the generator, date, and license in `credits.md`. An image the operator generated is
  `operator-owned`, not public domain.
- A thumbnail that uses a sourced photograph follows the same four gates as any other asset.

## Fallback

No scene may depend on an unverified image. If an asset fails a gate:

1. Replace it with another verified source.
2. Or carry the scene with typography, a year line, a map, or a data graphic.
3. Or cut the sentence that needed it.

A typographic scene is always better than a wrong or unlicensed image.

## Storage

- Keep source images under 2 MB each where possible.
- Delete rejects immediately; do not keep a "maybe" folder.
- Never commit a video file; put renders in Releases.

# Platform specs

## Long-form (16:9)

| Spec | Value |
|---|---|
| Canvas | 1920×1080 |
| Frame rate | 24 fps |
| Codec | H.264 High, AAC |
| Loudness | −14 LUFS integrated |
| True peak | −1 dBTP |
| Container | MP4 |
| Target size | under 500 MB for 12 minutes |
| Captions | sentence-level + chapter cards |
| Title-safe | 5% margin |

## Shorts (9:16)

| Spec | Value |
|---|---|
| Canvas | 1080×1920 |
| Frame rate | 30 fps |
| Codec | H.264 High, AAC |
| Loudness | −14 LUFS integrated |
| True peak | −1 dBTP |
| Container | MP4 |
| Target size | under 40 MB for 90 seconds |
| Captions | burned in, 2–4 words per line |
| Safe area | x 120–888, y 288–1248 (1080×1920) |

The bottom 35% belongs to the platform interface. The strictest overlay is YouTube Shorts:
content is checked inside x 48–888 and y 288–1248; TikTok narrows the sides to 120–960 and
Instagram Reels to 65–1015. Design to the intersection: x 120–888, y 288–1248.

## Caption placement

- Shorts: horizontal center, baseline around 55–62% of the height, above the 65% safe line.
- Long-form: lower third, above the bottom 8%.
- Never place text under a platform control cluster.

## Thumbnails

| Format | Ratio | Master size | Notes |
|---|---|---|---|
| Long-form | 16:9 | 1280×720 | one subject, 3–5 word title, title space on the left |
| Short cover | 9:16 | 1080×1920 | subject low, title space at the top, readable at 120 px wide |

The prompt package lives at `cuts/<cut>/thumbnail.md`. The image is generated outside the
repository and saved under the cut's `project/assets/img/`. Generated images never contain
lettering; the title is added in the edit. See `docs/thumbnails.md`.

## Naming

```
<episode-id>_<cut>_<language>_v<NN>.mp4
2026-12-plassey-1757_longform_bn_v01.mp4
2026-12-plassey-1757_short-01_bn_v01.mp4
```

Release tag: `release/<episode-id>/<cut>-v<NN>`.

## Metadata

Each release includes a package:

- title options (3–5)
- description with chapter timestamps
- credits table copied from `credits.md`
- thumbnail (long-form: up to 3 A/B variants, see `docs/thumbnails.md` §A/B variants)
- language and audience

Upload preparation and YouTube publishing live in `docs/social.md` (`bun run social`).

## Verification

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,r_frame_rate \
  -of json <file>
```

Then a loudness pass:

```bash
ffmpeg -i <file> -af loudnorm=print_format=json -f null -
```

Both must match this page before a Release is published.

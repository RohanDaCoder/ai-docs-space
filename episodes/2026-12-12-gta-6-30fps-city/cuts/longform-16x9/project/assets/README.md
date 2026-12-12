# Assets

Everything the composition loads lives in this folder. Paths are relative to the project root, so `assets/...` works the same in preview, check, and render.

```
assets/
  fonts/   # copied from brand/fonts by `bun run cut`
  img/     # verified stills, converted to WebP/JPEG
  audio/   # music beds and sound effects
  vo/      # narration per sentence + manifest.json
  video/   # only if a cut genuinely needs motion footage
```

Rules:

- No file here without a row in the episode's `credits.md`.
- No linked or external URLs in the composition; download the file.
- Keep stills under 2 MB where possible; convert before commit.
- Renders never live here. They go to `renders/` at the repository root and are gitignored.

Delete rejects immediately. A "maybe" folder becomes an unlicensed asset in the final cut.

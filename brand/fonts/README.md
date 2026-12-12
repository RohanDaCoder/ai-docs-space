# Fonts

Five SIL Open Font License families, fetched from the Google Fonts repository. `manifest.json` pins each file's size and SHA-256; `bun run bootstrap` verifies them.

| File | Family | Use |
|---|---|---|
| `Inter-Variable.ttf` | Inter | body, captions |
| `SourceSerif4-Variable.ttf` | Source Serif 4 | display, titles |
| `JetBrainsMono-Variable.ttf` | JetBrains Mono | labels, dates |
| `NotoSerifBengali-Variable.ttf` | Noto Serif Bengali | Bengali display |
| `NotoSansBengali-Variable.ttf` | Noto Sans Bengali | Bengali UI |

## Using a font in a composition

Fonts are copied into each cut's `project/assets/fonts/`. Declare every named family with an in-file `@font-face` — HyperFrames rejects a named font without one.

```css
@font-face {
  font-family: "Source Serif 4";
  src: url("assets/fonts/SourceSerif4-Variable.ttf") format("truetype");
  font-weight: 100 900;
  font-style: normal;
  font-display: block;
}
```

Variable fonts take a weight range. Do not use a `font-family` value that has no matching `@font-face`.

## License

SIL Open Font License 1.1 permits embedding and redistribution. Keep this directory with the fonts when redistributing the repository or a project that uses them.

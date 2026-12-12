# Free sources

A short list of sources that are free, legitimate, and usable in a public repository. Check each item's license page before use; APIs and terms change.

## Images and objects

| Source | API / entry | Notes |
|---|---|---|
| Metropolitan Museum | `https://collectionapi.metmuseum.org/public/collection/v1/` | Open Access images are CC0 |
| Smithsonian | `https://api.si.edu/openaccess/api/v1.0/` | Needs a free API key; CC0 subset |
| Rijksmuseum | `https://data.rijksmuseum.nl/` | Public-domain images; API key |
| Library of Congress | `https://www.loc.gov/pictures/` | Mostly PD; check each item |
| Openverse | `https://api.openverse.org/v1/images/` | Aggregates CC sources |
| Wikimedia Commons | `https://api.wikimedia.org/` | Rate-limited; use the API gateway |
| Internet Archive | `https://archive.org/advancedsearch.php` | Mixed licenses; verify per item |
| NASA | `https://images-api.nasa.gov/` | Public domain |
| NOAA | `https://www.ncei.noaa.gov/` | Public domain |

## Music and SFX

| Source | Notes |
|---|---|
| FFmpeg synthesis | Drone, rain, boom, room tone; zero license risk |
| Free Music Archive | CC licenses; record the track license |
| Pixabay Music | Free to use; record the source |
| Freesound | Mixed CC; download only CC0/CC-BY |

## Fonts

All fonts in this repository are SIL Open Font License, fetched from the Google Fonts repository:

- Inter
- Source Serif 4
- JetBrains Mono
- Noto Serif Bengali
- Noto Sans Bengali

`brand/fonts/manifest.json` pins size and SHA-256. Bootstrap verifies them.

## Rules

1. Prefer APIs over HTML scraping.
2. One request at a time; respect `429` and `Retry-After`.
3. Record the source URL, license, author, and retrieval date in `credits.md`.
4. If the license is unclear, reject it. No exceptions for "probably fine".
5. A blocked host is a routing problem, not a reason to retry forever.

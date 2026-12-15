# Design: social upload preparation + YouTube API

Date: 2026-12-15
Status: approved design (pending spec review)
First target episode: `2026-12-12-gta-6-30fps-city`

## Problem

Episodes finish as GitHub Release assets (delivery MP4, thumbnail, notes) but
nothing prepares or publishes them on YouTube/Instagram. Uploading by hand means
retyping titles, descriptions, chapter timestamps, tags and captions per episode,
and there is no reusable carousel asset at all.

## Decisions made during brainstorming

1. **Hybrid automation**: YouTube uploads via the Data API; Instagram via
   prepared manual packages. (Full-API Instagram needs a Meta app + linked
   professional account + permission review — rejected for v1. Manual-only
   everywhere — rejected for YouTube upload toil.)
2. **Formats**: YouTube long-form video + YouTube Short (API), Instagram Reel +
   Instagram carousel (manual packages). A YouTube community-post copy is
   included as text in the kit (community posts cannot be published via API).
3. **Trigger**: manual local commands after a release. No secrets in GitHub;
   the release workflow is unchanged.
4. **Carousel**: designed from scratch as HTML and screenshotted to PNGs
   (HyperFrames template + snapshot), not video frame grabs.
5. **Slide authorship**: the agent writes slide content at prepare time from the
   finished episode (brief, research, script, retro).
6. **YouTube privacy**: uploads land **unlisted**; the operator previews in
   YouTube Studio and publishes manually.

## New tool: `scripts/social.ts`

Exposed as `bun run social -- <command>`. Bun-only TypeScript, no new
dependencies (direct `fetch` against Google endpoints, `Bun.file` for upload
bodies and `.env` writes).

### `auth` (one-time setup)

- Reads `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET` from the environment
  (Bun auto-loads repo-root `.env`).
- Prints a Google OAuth consent URL (scope: `youtube.upload`, offline access,
  consent prompt forced), reads the pasted authorization code from stdin,
  exchanges it at `https://oauth2.googleapis.com/token`, and writes
  `YOUTUBE_REFRESH_TOKEN` into `.env` (replacing that line if present,
  preserving other keys). The token is never printed.
- Known constraint (documented in `docs/social.md`): an OAuth app in Google
  "Testing" consent mode issues refresh tokens that expire after 7 days.
  Re-running `auth` renews them; publishing the app to Production avoids expiry
  but may require Google scope verification. Either path is free.

### `prepare <episode-id>` (build the kit)

Inputs (all must exist or the command fails listing every missing item):
delivery MP4 + Short MP4 (found in `renders/` locally or accepted via
`--video-longform`/`--video-short` path overrides), generated thumbnail images
for both cuts (`cuts/<cut>/thumbnail.md` must be `status: ready` with the image
present), `BRIEF.md`, `research.md`, `scripts/*.md`, `credits.md`, `retro.md`.

Outputs:

- `episodes/<id>/social/metadata.md` (committed text the agent authors at
  prepare time; script scaffolds headings if absent, never overwrites human or
  agent edits wholesale — re-runs regenerate only missing/stub sections):
  - `## YouTube long-form` — chosen `Title:` line, `Description:` block with
    chapter timestamps derived from script section timings, credits table,
    links line.
  - `## YouTube Short` — chosen title, one-line description.
  - `## Tags` — comma-separated YouTube tags.
  - `## Instagram caption` — reel caption with hashtags, plus carousel caption.
  - `## Community post` — manual-paste text (ignored by the API uploader).
- `episodes/<id>/social/slides.md` (committed; agent-authored): ordered slides,
  each with `Headline:`, `Body:` (1–2 lines), optional `Visual:` note.
  Default shape 6 slides: cover (promise) → 3 evidence/stat slides → takeaway →
  end card (CTA). Supported range 4–8 slides; generator rejects other counts.
- `episodes/<id>/social/manifest.json` (committed): episode id, prepared date,
  per-surface entries (files, sizes). YouTube entries gain `videoId`/`url`/
  `privacy` after upload; Instagram entries keep `postedUrl: null` for the
  operator to fill after manual posting.
- `social-out/<episode-id>/` (local, gitignored binaries): renamed copies
  (`youtube-longform.mp4`, `youtube-short.mp4`, `instagram-reel.mp4`,
  `thumbnail-longform.jpg`, `thumbnail-short.jpg`), carousel PNGs
  (`carousel/01.png` …), and `checklist.md` (ordered manual steps for IG reel,
  carousel with alt texts, and the community post).

### Carousel rendering (part of `prepare`, also standalone)

`bun run social -- carousel <episode-id>` renders `slides.md` to PNGs:

- Template project `templates/carousel/` (1080×1350, 4:5; Botanical Archive
  preset palette/type). At render time the script copies the template to a temp
  build dir, injects the slides as one scene per slide (title/body/visual-note
  slots), and runs the pinned HyperFrames CLI `snapshot` at each slide midpoint.
- Output: `social-out/<episode>/carousel/NN.png`, numbered in slide order.
- Standalone `carousel` command re-renders PNGs without touching metadata.

### `upload-youtube <episode-id> [--dry-run] [--private|--unlisted|--public]`

- Default privacy `unlisted` (operator decision above); flags override.
- Refreshes an access token from `YOUTUBE_REFRESH_TOKEN`, then per video:
  resumable `videos.insert` (`snippet`: title, description, tags, categoryId
  `28`, `defaultLanguage: en`, `madeForKids: false`; `status.privacyStatus`),
  then `thumbnails.set`. Shorts use the same endpoint (9:16 + ≤3 min classifies
  as a Short automatically).
- `--dry-run` prints the exact plan (files, titles, privacy, quota estimate
  1600 + 50 units per video) and makes no network calls beyond none at all.
- On quota/HTTP errors it stops, reports how many uploads remain, and leaves
  already-uploaded IDs recorded in `manifest.json` (resume-safe: videos with an
  ID already in the manifest are skipped unless `--force`).
- After success each manifest entry records `videoId`, `url`, `privacy`, date.

## Instagram manual flow (checklist content)

1. Reel: upload `instagram-reel.mp4`, cover from `thumbnail-short.jpg`, paste
   caption + hashtags from `metadata.md`.
2. Carousel: upload `carousel/01.png`… in order, caption from `metadata.md`,
   alt text per slide from `checklist.md` alt-text lines (derived from slide
   headline/body).
3. Community post: paste text into YouTube Studio (manual; API cannot post).
4. Record resulting URLs in `manifest.json` Instagram entries.

## Configuration / secrets

New `.env.example` keys (names only committed): `YOUTUBE_CLIENT_ID`,
`YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`. No secrets in GitHub
workflows; PR workflows remain secret-free and read-only.

## Docs

- New `docs/social.md`: Google Cloud setup steps (create project, enable
  YouTube Data API v3, OAuth consent/desktop client), the 7-day testing-token
  caveat and renewal, quota notes (default 10,000 units/day), command usage,
  IG manual checklist explanation.
- `AGENTS.md` Commands list gains the three `social` commands.
- `docs/platform-specs.md` Metadata section gains a pointer to `docs/social.md`.

## Verification

1. `bun check`, `bun run playbook lint`, `bun run ci -- verify-files <episode>`.
2. `prepare` on the GTA episode with local render artifacts: kit produced,
   missing-asset failures are explicit (run once before thumbnails exist to
   prove the failure message).
3. Carousel PNGs eyeballed (read 2–3 images): type legible at feed size, no
   overflow, preset colors correct.
4. `upload-youtube --dry-run` prints the plan with zero network calls
   (verifiable by running with no token set: dry-run must not require auth).
5. First real upload is operator-run with their OAuth setup; agent verifies
   manifest IDs + unlisted status via `videos.list` afterwards if asked.

## Out of scope

- Instagram Graph API publishing (app review, account linking).
- Scheduling/publishing automation (videos land unlisted; humans publish).
- YouTube community-post publishing (no API exists).
- Analytics/reporting, cross-posting to TikTok/X, comment management.
- Auto-upload from the release GitHub workflow (no secrets in CI for v1).

## Risks

- **OAuth testing-mode token expiry (7 days)** — mitigated by documented
  one-command renewal; production-mode verification is the durable fix.
- **API quota** — default daily quota covers ~6 inserts; an episode needs 2.
  Quota failures stop cleanly and resume from the manifest.
- **Carousel template drift** — template is versioned in-repo like other
  project templates; snapshot QA is the guard.
- **Manual IG steps skipped** — manifest Instagram fields stay `null` until
  the operator records URLs; prepare checklist makes the steps explicit.

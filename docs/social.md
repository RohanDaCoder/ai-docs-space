# Social uploads

Hybrid distribution: YouTube uploads via API, Instagram via prepared manual
packages. Spec: `docs/superpowers/specs/2026-12-15-social-upload-design.md`.

## One-time YouTube setup

### 0. Create the channel as a Brand Account

The channel lives on a fresh **Brand Account** under your Google login — its own
name/handle and clean monetization history, separate from any personal channel:

1. Go to myaccount.google.com/brandaccounts → **Create** → name it (working
   title is fine; the channel name/handle can be changed later in Studio).
2. On youtube.com, open the account switcher (avatar, top right) → select the
   new Brand Account → if prompted, create/confirm the channel there.
3. Optional now, required before monetization thresholds matter: set an `@`
   handle, profile picture and banner in YouTube Studio → Customization.

Brand Accounts have no separate password: you sign in with the manager Google
account and pick the brand identity in the account switcher. During
`bun run social -- auth`, make sure the Google account/identity you approve
with is the one that owns the Brand Account, and after the first unlisted
upload confirm in Studio that the video landed on the brand channel (not a
personal one) before publishing anything.

### 1. Google Cloud OAuth (API access)

1. Create/select a project at console.cloud.google.com.
2. Enable **YouTube Data API v3**.
3. OAuth consent screen: External, scopes `youtube.upload`; add your Google
   account as a test user while the app is in Testing.
4. Credentials: OAuth client ID (Desktop app). Copy ID + secret into `.env`
   as `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET` (see `.env.example`).
5. Run `bun run social -- auth`, approve, paste the code. The refresh token is
   saved to `.env` automatically as `YOUTUBE_REFRESH_TOKEN` (never printed).

Caveats:

- Testing-mode refresh tokens expire after 7 days — re-run `auth`. Publishing
  the app to Production removes expiry but may trigger Google verification.
- Default quota is 10,000 units/day; one video costs 1,600 (insert) + 50
  (thumbnail), and a thumbnail-only retry costs 50. Two videos per episode
  fits comfortably; quota errors stop the run cleanly and resume from the
  manifest.

## Per-episode flow

```bash
bun run social -- prepare <episode-id>     # validate assets, scaffold text, build kit
# agent/operator fills episodes/<id>/social/metadata.md + slides.md
bun run social -- carousel <episode-id>    # render carousel PNGs
bun run social -- upload-youtube <episode-id> --dry-run
bun run social -- upload-youtube <episode-id>   # unlisted by default
```

`prepare` fails closed: it lists every missing asset by name (delivery videos,
ready thumbnails, research/credits/retro/scripts) and builds nothing on
partial input. It scaffolds `metadata.md`/`slides.md` stubs only when absent,
never overwriting authored text, and assembles `social-out/<episode>/`
(`youtube-longform.mp4`, `youtube-short.mp4`, `instagram-reel.mp4`,
`thumbnail-longform.*`, `thumbnail-short.*`, `checklist.md`) while keeping the
committed `episodes/<id>/social/manifest.json` upload state. When several
files share a thumbnail prefix in the kit, the newest by modification time is
the one used.

`upload-youtube` behaviour:

- `--dry-run` prints the exact plan (files, titles, privacy, quota estimate)
  with no network calls and no YouTube env vars required.
- Real mode first preflights every thumbnail it is about to use by sniffing
  its magic bytes (JPEG or PNG required); an unrecognised format aborts
  before any token fetch or insert, so no quota is burned.
- A fresh access token is fetched per video, so a long run cannot outlive a
  single token.
- The video ID is recorded in the manifest immediately after insert, before
  the thumbnail step. If the thumbnail step then fails, re-running
  `upload-youtube` retries the thumbnail only for the existing video
  (`thumbnailSet: true` is recorded on success) — the video is never
  re-uploaded unless `--force` is passed. Thumbnails are applied from the
  newest matching kit file.
- Uploads land **unlisted** by default; `--private` / `--public` override.

Then follow `social-out/<episode-id>/checklist.md` for Instagram (reel +
carousel + community post), and record posted URLs in
`episodes/<id>/social/manifest.json`.

## Rules

- Uploads are manual local commands; no tokens in GitHub, no CI uploading.
- Videos land unlisted — publish from YouTube Studio after preview.
- `social-out/` is local-only (gitignored); text kit + manifest are committed.
- Thumbnail images are generated externally by the operator from the
  committed `cuts/<cut>/thumbnail.md` prompts (which name the aspect ratio)
  and must be saved at the `image:` path with `status: ready` before
  `prepare` will accept them.
- GenAI disclosure is decided at publish in YouTube Studio and recorded per
  cut in `episodes/<id>/social/metadata.md` (`PLAYBOOK.md` section 9, rule 7):
  realistic AI imagery or narration? basis? Set the Studio AI-use field to
  match. No disclosure field is set via the API/upload tooling.
- For a Short, set the Related Video link to the companion long-form cut in
  Studio at publish (metadata link, not a trailer edit).

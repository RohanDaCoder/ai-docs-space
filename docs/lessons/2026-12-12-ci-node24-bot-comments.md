# Lesson — Node 24 actions and named bot comments

Date: 2026-12-12

## Observation

An annotations audit of the recent Actions runs (Validate `48962537708`, Render
`48962537611`, Metrics `48956543792`/`48955113165`, and the earlier
`chore/ci-workflows` runs) showed exactly one live warning, repeated on every
job:

> Node.js 20 is deprecated. The following actions target Node.js 20 but are
> being forced to run on Node.js 24: actions/checkout@v4 (and, in render jobs,
> actions/cache@v4 and actions/upload-artifact@v4).

The older `edge-tts` failures in runs `48949465756`/`48949465791` were already
fixed by `5b4e907` (missing optional executables return 127 instead of
throwing); no current-since-fix run fails that way.

Separately, PR #5 accumulated four identical `github-actions[bot]` "Validation
report" comments — one per push. Anonymous, duplicated bot noise is what makes
a PR feel unowned.

## Change

- `actions/checkout@v7`, `actions/cache@v6`, and `actions/upload-artifact@v7`
  (all Node 24, same inputs) replace the v4 pins in every workflow.
- Job and step names carry emojis so the Checks list scans at a glance.
- Named bot personas with hidden markers — 🧪 Validate Bot
  (`ai-docs:validate-bot`) and 🎬 Render Bot (`ai-docs:render-bot`) — upsert a
  single PR comment each instead of posting duplicates. 🚀 Release Bot brands
  the release notes and summary; 📊 Metrics Bot brands its summary and emits
  `::error::` annotations for regressions.

## Evidence

- Annotations on runs `48962537708`, `48962537611`, `48956543792`,
  `48955113165`: only the Node 20 deprecation warning, on every job using the
  v4 actions.
- PR #5 comments before this change: four identical validation reports from
  `github-actions[bot]`.
- Action inputs verified against the v7/v6/v7 `action.yml` files (all
  `using: node24`; `fetch-depth`, `path`/`key`/`restore-keys`, and
  `name`/`path`/`retention-days`/`if-no-files-found` unchanged).

## Open question

- [ ] Confirm zero annotations on the first PR run after this change lands.

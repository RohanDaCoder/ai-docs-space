# CONTRIBUTING.md

## Setup

Requirements: Git, Bun (version in `.bun-version`), FFmpeg/FFprobe, and `gh` for GitHub operations. `edge-tts` is optional and only needed to generate narration.

```bash
bun run bootstrap
```

Bootstrap verifies the toolchain, installs the pinned skills bundle, checks fonts, and syncs labels. It fails loudly instead of continuing half-configured.

## Branches

| Work | Branch |
|---|---|
| Episode or cut | `episode/<YYYY-MM-DD>-<slug>` |
| Issue-driven agent work | `issue/<number>-<slug>` |
| Playbook or tooling change | `chore/<short-slug>` |

`main` is protected: no direct pushes, no force-push, no deletion.

## Commits

Conventional Commits, imperative, scoped:

```
feat(episode-001): add sourced research dossier
feat(cut-longform): build chapter 1 scenes
fix(qa): target caption inner element, not the clip
docs(playbook): add render OOM rule from episode 001
chore(ci): cache the pinned skills bundle
```

Commit after each verified step, then push immediately — the sandbox is ephemeral. Never commit generated renders, deliverables, `.env`, or caches.

## Pull requests

- One PR per issue or episode. WIP=1.
- Link the issue: `Closes #N`.
- Include: what changed, the `qa` result, snapshot evidence, and any playbook change with its evidence.
- The PR template is authoritative; fill every section.
- A human merges. Agents label `agent:review` and stop.

## Verification

```bash
bun run qa -- <project-dir>
bun run playbook lint
bun run ci -- verify-files <episode-id>
```

`qa` must report 0 errors. Warnings need a reason or a fix. A passing check is not a visual review — inspect snapshots and record the result in `qa/vlm-review.md`.

## Secrets

- `.env` is gitignored. `.env.example` contains names only.
- `GH_TOKEN` is a fine-grained token with contents, issues, and pull requests write access.
- Never echo the token, never pass it on a command line that is logged, never commit it.
- If a token is exposed, rotate it before continuing.

## Storage and time

- Keep at least 2 GB free before a render.
- One file above 25 MB is a stop-and-ask.
- Renders and deliverables are uploaded to GitHub Releases, not committed.
- A cycle has a ~45 minute budget; report status instead of grinding.

## Language

English everywhere except one place: the viewer-facing text of a video. Code, docs, commits, PRs, issue comments, chat with the operator, and agent prose are English, full stop. A cut's narration, on-screen text, captions, and titles may be Bengali or English depending on the audience; that choice never leaks into the repository's prose. `bun run playbook lint` rejects CJK prose.

## Changing the playbook

The playbook evolves from evidence, not preference:

1. Add an entry to `docs/lessons/<date>-<slug>.md` with the observation and its evidence.
2. Propose the edit to `PLAYBOOK.md` in the same PR.
3. Add a row to the playbook changelog (date, change, evidence, PR).
4. A human with CODEOWNERS approval merges.

Rules may be appended or refined freely. Deleting a rule, or weakening QA, language, or secrets rules, requires explicit maintainer approval.

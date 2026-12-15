# AGENTS.md

Read this file before doing anything in this repository.

## Session start

1. `AGENTS.md` (this file)
2. `CONTRIBUTING.md`
3. `skills.md` — required skills and how to load them
4. `docs/pipeline.md` — the production loop
5. `PLAYBOOK.md` — the current, versioned rules
6. If you are an unattended run: `AUTONOMY.md`

If a conflict exists, the order above wins: this file overrides every other document.

## What this repository is

A production workspace for documentary videos.

- **One episode = one story** under `episodes/<YYYY-MM-DD>-<slug>/`.
- **One cut = one video** under `episodes/<id>/cuts/<type>/`.
- Long-form is 16:9 (6–12 minutes). Shorts are 9:16 (60–90 seconds) derived from the same research and script.
- A cut ships in one language: Bengali or English. That language applies **only to what a viewer sees and hears** — narration, on-screen text, captions, titles, thumbnail alt text.
- Everything else is **English only**: conversation with the operator, docs, commits, PRs, issues, code comments, file names, and prompts. There is no bilingual documentation.

## Non-negotiables

- **Bun only.** Use `bun run`, `bunx`, and `bun` scripts. No `npm`, `npx`, `pnpm`, or `yarn` in docs, scripts, or `package.json`.
- **HyperFrames only.** HyperFrames is the renderer. Do not install Rust, fframes, Remotion, or alternative video stacks. Do not scaffold a second renderer.
- **English only in agent output.** Only viewer-facing video text may be Bengali. Prose in any other language, including Bengali, is a defect outside that boundary. `bun run playbook lint` checks for CJK prose.
- **No secrets.** Never print, log, or commit `GH_TOKEN`, model keys, or OAuth tokens. Use `.env` (gitignored) and `gh auth status` to verify.
- **No direct pushes to `main`.** Work on `issue/<n>-<slug>` or `episode/<id>` and open a PR.
- **Never merge.** The agent stops at `agent:review`. A human merges.
- **No render without approval.** PRs may render draft quality; a `release/...` tag is the approval for a delivery render.
- **No committed videos.** `renders/` and `deliverables/` are gitignored. Source assets belong in the cut's `project/assets/`.
- **Keep the repository small.** Stop and report before a single file exceeds 25 MB or free disk drops below 2 GB.
- **Commit after each verified step and push immediately.** The sandbox is ephemeral.
- **Conventional Commits.** `feat(episode): ...`, `fix(qa): ...`, `docs(playbook): ...`, `chore(ci): ...`.

## Repository map

| Path | Purpose |
|---|---|
| `episodes/` | stories and their cuts |
| `brand/` | canonical `frame.md`, presets, fonts, voice registry |
| `docs/` | environment, pipeline, QA, render, assets, voices, TTS, thumbnails, CI, style |
| `templates/` | episode brief, research, credits, script, thumbnail, retro |
| `scripts/` | bun tooling: bootstrap, episode, qa, render, ci, agent, thumbnail, tts, playbook |
| `PLAYBOOK.md` | the evolving rulebook; change it only with evidence |
| `.github/` | issue forms, labels, CI, CODEOWNERS |
| `status` branch | generated dashboard, lease, progress log, metrics |

## Commands

```bash
bun run bootstrap
bun run new -- --slug my-story --title "My Story"
bun run cut -- <episode-id> --type longform
bun run cut -- <episode-id> --type short --index 01
bun run tts -- init <episode-id> <cut>
bun run tts -- check <episode-id> <cut>
bun run thumbnail -- scaffold <episode-id> <cut>
bun run thumbnail -- check <episode-id> <cut>
bun run social -- prepare <episode-id>
bun run social -- upload-youtube <episode-id>
bun run captions -- <episode-id> <cut>
bun run preview -- <project-dir> --background
bun run qa -- <project-dir>
bun run render -- <episode-id> <cut-dir> --quality draft
bun run ci -- changed-cuts
bun run agent -- lease-check
bun run playbook lint
```

## Definition of done

For a cut:

- `bun run qa -- <project>` reports 0 errors and no unexplained warnings.
- Snapshots were inspected; `qa/vlm-review.md` records the frame review.
- `bun run tts -- check <episode> <cut>` passes; every cue has a style and valid tags.
- `bun run thumbnail -- check <episode> <cut>` passes; the prompt names the aspect ratio.
- Script, research, credits, and retro exist for the episode.
- The PR links its issue with `Closes #N` and includes check + snapshot evidence.
- A human has approved the rendered preview.

For the repository:

- `bun run playbook lint` passes.
- `bun run ci -- verify-files <episode-id>` passes.
- No secrets, no renders, no files over the size cap.

## Operating limits

- One cycle: one issue, one branch, one PR, about 45 minutes, then stop and report.
- Two failed attempts on the same issue: label `needs-human` and move on.
- If `main` is red, fixing `main` comes before new work.
- If storage is low or a command is destructive, stop and ask.

## Autonomy

Unattended runs follow `AUTONOMY.md` exactly. The short version: claim one ready issue, work with WIP=1, push a PR, update the status branch, release the lease, never merge. A stale lease (over 90 minutes) may be reclaimed.

# AI Docs Space

A free, agent-operated workspace for documentary videos. One story becomes a 16:9 long-form film and a set of 9:16 shorts, built with [HyperFrames](https://hyperframes.heygen.com), narrated with TTS, and rendered in GitHub Actions.

## Quickstart

```bash
bun run bootstrap
bun run new -- --slug plassey-1757 --title "Plassey 1757"
bun run cut -- 2026-12-plassey-1757 --type longform
bun run preview -- episodes/2026-12-plassey-1757/cuts/longform-16x9/project --background
```

Then write the brief, research, and script. Build the TTS cue sheet and the thumbnail prompt:

```bash
bun run tts -- init 2026-12-plassey-1757 longform-16x9
bun run thumbnail -- scaffold 2026-12-plassey-1757 longform-16x9
```

Convert every cue manually, save the audio under `project/assets/vo/`, and generate the
thumbnail from the story-specific prompt. Then run:

```bash
bun run qa -- episodes/2026-12-plassey-1757/cuts/longform-16x9/project
bun run render -- 2026-12-plassey-1757 longform-16x9 --quality draft
```

## How it fits together

```
sandbox scheduler (5x/day)
  → claim issue → branch → work → PR
      → CI validates and renders a draft
          → human reviews and merges
              → release tag renders delivery
                  → GitHub Release
```

- **Episodes** live in `episodes/<YYYY-MM-DD>-<slug>/`.
- **Cuts** live in `episodes/<id>/cuts/<cut>/project/`.
- **Brand** rules live in `brand/frame.md` and are copied into every cut.
- **The playbook** (`PLAYBOOK.md`) evolves from `docs/lessons/` with evidence.
- **Status** is generated on the `status` branch: `STATUS.md`, progress log, metrics.

## Requirements

- Bun (pinned in `.bun-version`)
- FFmpeg and FFprobe
- `gh` (GitHub CLI) for issue, PR, and release work
- `edge-tts` for narration (optional; the operator may use any TTS system)

## What is free

Public-repo GitHub Actions minutes, Releases, edge-tts, public-domain/CC assets, OFL fonts, and FFmpeg-synthesized music. The only inherent cost is the authoring model.

## Documentation

| Doc | Read it for |
|---|---|
| `AGENTS.md` | rules for any agent working here |
| `CONTRIBUTING.md` | branches, commits, PRs, secrets |
| `AUTONOMY.md` | the unattended cycle protocol |
| `docs/pipeline.md` | the nine production stages |
| `docs/environment.md` | sandbox limits and toolchain |
| `docs/qa.md` | check loop and known bug classes |
| `docs/render.md` | memory, detach, resume, disk |
| `docs/assets.md` | free sourcing and license gates |
| `docs/voices.md` | TTS verification and voice registry |
| `docs/tts.md` | cue sheet, styles, expression tags |
| `docs/thumbnails.md` | image prompt anatomy and ratios |
| `docs/first-run.md` | a worked walkthrough of the first episode, with commands and fixes |

## License

Repository code and playbook: CC0 1.0 (see `LICENSE`). Episode media keeps the license recorded in its `credits.md`.

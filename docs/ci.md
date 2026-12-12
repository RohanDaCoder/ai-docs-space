# CI

Public repository, GitHub-hosted runners, free minutes. CI is the render farm and the deterministic gate.

## Workflows

| Workflow | Trigger | Job |
|---|---|---|
| `validate.yml` | PR | language lint, playbook lint, required files, snapshots, PR comment |
| `render.yml` | PR | full draft render of changed cuts, FFprobe check, artifact |
| `release.yml` | tag `release/**` | delivery render, FFprobe + loudness check, GitHub Release |
| `metrics.yml` | push to `main` + weekly | append run metrics, flag regressions |

## PR behaviour

- `concurrency` cancels an older run for the same PR. Batch fixes before pushing.
- Only changed cuts render. `bun run ci -- changed-cuts` builds the matrix.
- Draft quality only. Delivery quality is reserved for release tags.
- Artifacts are retained for 7 days.

## Release behaviour

- Tag format: `release/<episode-id>/<cut>-v1`.
- The workflow renders delivery quality, verifies the file, and creates a Release.
- Assets: MP4, thumbnail, description package, credits. Never the full project.

## Security

- PR workflows run with `permissions: contents: read` and no secrets.
- Never use `pull_request_target`.
- Release workflows run only on protected tags with `contents: write`.
- Do not run PR code on a self-hosted runner.
- First-time contributors may need manual approval; keep that setting on.

## Caching

Cache these between runs:

| Path | Key |
|---|---|
| `~/.bun/install/cache` | bun version |
| `.skills/hyperframes` | `skills.lock` ref |
| `~/.cache/hyperframes` / browser cache | CLI version |
| `brand/fonts` | manifest hash |

A cold run downloads Chrome and the CLI; budget 2–4 minutes.

## Free minutes

Public repositories get free standard-runner minutes. A 10-minute 1080p film still costs 30–90 minutes of wall time, so:

- cancel superseded PR renders,
- render only changed cuts,
- keep draft quality on PRs,
- use `workflow_dispatch` for one-off re-renders.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Render job exits 137 | OOM; low-memory mode, fewer workers, shorter range |
| Artifact too large | Render draft/720p for review; delivery lives on the tag |
| Slow cold start | Cache skills, fonts, and browser; verify keys |
| `check` passes but render blank | Media path outside the project, or a failed request |
| Release missing an asset | Check the file exists before the upload step |

## Required files

`bun run ci -- verify-files <episode-id>` enforces:

- `BRIEF.md`, `research.md`, `credits.md`
- at least one script under `scripts/`
- `retro.md`
- `qa/vlm-review.md` for every cut
- `thumbnail.md` for every cut, with a valid ratio and prompt
- `tts/cues.md` for every cut; `status: silent` is valid for a silent cut

## Status

The status branch is written by the cycle, not by CI. `metrics.yml` only reads `metrics/runs.jsonl` and flags regressions. It never writes to a feature branch.

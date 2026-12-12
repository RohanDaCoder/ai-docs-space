# Environment

## Target

The production agent runs in a **fresh Linux sandbox** with a fresh clone of this repository. Assume:

- 4 GB memory cgroup, no GPU, small `/dev/shm`
- ephemeral disk and an unstable process supervisor
- no pre-installed project skills
- network available, but rate-limited and occasionally blocked per host

The Windows host in this repository is for authoring and review only. Scripts must work on both.

## Toolchain

| Tool | Required | Check |
|---|---|---|
| Bun | yes | `bun --version` |
| Git | yes | `git --version` |
| FFmpeg / FFprobe | yes | `ffmpeg -version`, `ffprobe -version` |
| GitHub CLI | yes | `gh auth status` |
| Python 3 + edge-tts | for narration | `edge-tts --list-voices` |
| Chrome | auto-downloaded by HyperFrames | first `check` |

Bootstrap verifies all of these and fails loudly.

```bash
bun run bootstrap
```

## Bun only

- Use `bun run` and `bunx` everywhere.
- No `npm`, `npx`, `pnpm`, or `yarn` in scripts or docs.
- The pinned CLI is in `skills.lock`; modify it deliberately.

Known host issue: on the Windows dev machine, `npx.exe` points at a missing npm install. `bunx` works. Do not "fix" scripts by falling back to `npx`.

## Processes

The sandbox kills the process group when a tool call ends, even with `nohup`. A long render must be detached:

```bash
bun run render -- <episode-id> <cut> --quality draft --detach
```

`render.ts` spawns a detached process group, writes `renders/render.log`, and returns the PID. In CI, run in the foreground so the job owns the exit code.

## Storage

- Keep 2 GB free before a render.
- One file over 25 MB is a stop-and-ask.
- Renders and deliverables are uploaded to GitHub Releases, never committed.
- Clean segments after a successful render unless you need resume.

## Network

Some hosts rate-limit aggressively (Wikimedia is the common offender). The asset pipeline is paced, retries with backoff, and never blocks a build on one source. If a host is blocked, switch sources; do not loop.

## Telemetry

HyperFrames collects pseudonymous usage data. Disable it if the operator prefers:

```bash
bunx hyperframes telemetry disable
```

## CI runner

Public-repo GitHub-hosted runners are free and larger than the sandbox. That is why the canonical render runs in CI:

- PR: validate + full draft render of changed cuts
- tag: delivery render attached to a Release

See `docs/ci.md`.

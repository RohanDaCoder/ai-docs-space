# Lesson — bootstrap must tolerate a missing optional tool

Date: 2026-12-12
Trigger: first CI run of `validate.yml` and `render.yml` on the CI scaffold PR (#2)

## Observation

`bun run bootstrap -- --ci` is the first step of every CI job that checks or renders a cut. On a
clean GitHub-hosted runner it crashed before reaching the fonts, skills, or CLI steps:

```
error: Executable not found in $PATH: "edge-tts"
error: script "bootstrap" exited with code 1
```

`docs/environment.md` lists edge-tts as optional ("for narration"), and `scripts/bootstrap.ts`
passes `required = false` for it. The intent is a warning. The crash happened because
`capture()` in `scripts/lib.ts` calls `Bun.spawnSync`, and Bun throws when the executable does
not exist, so `checkCommand` never reached its warn path. Any environment without edge-tts
(a fresh runner, a clean sandbox) could not bootstrap at all.

## Change

- `capture()` in `scripts/lib.ts` now catches a missing executable and returns exit code 127
  with an explanatory stderr line instead of throwing.
- Required tools keep the loud `die(...)` message; optional tools now reach their warn path.

## Evidence

- Failed runs on PR #2: Validate `48949465756` and Render `48949465791`, step "Bootstrap the
  toolchain", both cut legs failing identically at `checkCommand("edge-tts")`.
- The same crash reproduced locally in a sandbox without edge-tts (ENOENT at
  `scripts/lib.ts:182`).
- After the fix: `capture` of a nonexistent command returns code 127 instead of throwing, and
  `bun run bootstrap -- --ci` completes to `ready` with `warn: edge-tts not available`.

## Rules affected

None. No playbook rule changed; the code now matches `docs/environment.md`, which already
lists edge-tts as optional.

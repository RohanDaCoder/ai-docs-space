# Render

## Division of labour

- **Sandbox:** author, `check`, snapshots, optional short smoke render.
- **CI:** the canonical full render. Public-repo runners have more memory than the sandbox.
- **Tag:** delivery quality, attached to a Release.

## Commands

```bash
bun run render -- <episode-id> <cut-dir> --quality draft
bun run render -- <episode-id> <cut-dir> --quality delivery
bun run render -- <episode-id> <cut-dir> --detach
bun run render -- <episode-id> <cut-dir> --range 0,20
```

The script:

1. checks free disk (2 GB minimum),
2. builds the CLI command with the pinned version,
3. optionally detaches the process group,
4. writes a log under the cut's `renders/`,
5. verifies the output with FFprobe and prints duration, streams, resolution, and frame rate.

## Quality

| Flag | Use |
|---|---|
| `--quality draft` | PR iteration |
| `--quality looks` | default first real encode |
| `--quality delivery` | release tag only |

Frame rate: 24 for long-form documentary, 30 for shorts unless the cut says otherwise.

## Playback speed

A cut can set `"speed": 1.3` in `cut.json` (valid range 0.5–2.5; absent means 1x).
Foreground renders then run one FFmpeg pass after encoding — `setpts` on video and
pitch-preserved `atempo` on audio — so the finished video itself plays back at that
speed, and FFprobe verification runs on the sped file. This is currently used on the
GTA cuts while Speechify narration pace runs long; remove the field when the TTS
engine changes. `--detach` renders ignore speed (a warning is logged) — CI renders
are foreground, so they are unaffected.

## Low memory

The low-memory profile pins one worker, uses screenshot capture, and skips worker calibration.

```bash
--low-memory-mode
```

Enable it when RAM is 8 GB or less. On a 4 GB sandbox it is mandatory.

## Detach

The sandbox kills a process group when the tool call ends. `render.ts --detach` uses a detached spawn and `unref()`, which is the cross-platform equivalent of `setsid`. It prints the PID and log path.

Never rely on `nohup` alone. Never keep the render in the foreground of a tool call that will time out.

## Resume and segments

Segmented capture requires the environment flag:

```bash
HF_SEGMENTED_CAPTURE=true \
bunx hyperframes render <project> \
  --low-memory-mode --resume --keep-segments \
  --quality draft --output <file>
```

- `--resume` reuses finished segments from the same composition and settings.
- `--keep-segments` keeps them after success; clean them when the render is final.
- A resumed run can still die on memory. Reduce scope with `--range` and concatenate if needed.

## Expected throughput

On a 4 GB / 2-core sandbox: roughly 5–7 fps capture at 1080p. A 9-minute film is 45–90 minutes. On a public CI runner with 4 vCPU / 16 GB: substantially faster.

## Verify

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,r_frame_rate \
  -of json <file>
```

Expected: one video stream, one audio stream, 1920×1080 or 1080×1920, 24/30 fps, duration within a second of the composition.

## Loudness

Target −14 LUFS integrated for social delivery. Check with:

```bash
ffmpeg -i <file> -af loudnorm=print_format=json -f null -
```

If it is far off, normalize the mix before the final render, not the MP4.

## Failure checklist

1. OOM during audio: kill stray Chrome, use low-memory, render in ranges.
2. Dies at a fixed frame: process group killed; detach properly.
3. Disk full: clean segments, move the frame cache, shorten the range.
4. Blank frames: verify media paths are inside the project and the asset plays in preview.
5. Render succeeds but silent: every `<audio>` needs an `id`; check the mix.

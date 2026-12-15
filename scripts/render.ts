import {
  ROOT,
  capture,
  cliVersion,
  cutInfo,
  die,
  ensureDir,
  exists,
  freeBytes,
  humanBytes,
  joinPath,
  log,
  nowIso,
  parseArgs,
  readJson,
  removePath,
  resolveProject,
  warn,
} from "./lib.ts";

const QUALITIES = new Set(["draft", "looks", "delivery", "standard", "high"]);

const { positional, flags } = parseArgs(process.argv.slice(2));
if (!positional.length) {
  die(
    "usage: bun run render -- <episode-id> <cut> [--quality draft|looks|delivery] [--detach] [--range 0,20]",
  );
}

const project = await resolveProject(positional[0]!, positional[1]);
const cut = await cutInfo(project);
const quality = String(flags.quality || "draft");
if (!QUALITIES.has(quality)) die(`unknown quality: ${quality}`);

const stamp = nowIso().replace(/[-:]/g, "").replace(/\..*$/, "").replace("T", "-");
const name = `${cut.episode}_${cut.cut}_${quality}_${stamp}`;
const rendersDir = await ensureDir(joinPath(ROOT, "renders"));
const output = flags.output ? String(flags.output) : joinPath(rendersDir, `${name}.mp4`);
const logPath = joinPath(rendersDir, `${name}.log`);

function diskGuard(): void {
  const free = freeBytes(ROOT);
  if (free === null) {
    warn("could not read free disk space");
    return;
  }
  log(`disk    ${humanBytes(free)} free`);
  if (free < 2 * 1024 * 1024 * 1024) {
    if (flags.force) warn("less than 2 GB free — continuing because --force was passed");
    else die("less than 2 GB free; clean renders or segments, or pass --force");
  }
}

async function buildArgs(): Promise<string[]> {
  const args = [
    `hyperframes@${await cliVersion()}`,
    "render",
    project,
    "--quality",
    quality,
    "--output",
    output,
  ];
  if (flags.fps) args.push("--fps", String(flags.fps));
  if (flags.workers) args.push("--workers", String(flags.workers));
  if (flags.range) {
    const [start, end] = String(flags.range).split(",");
    if (start) args.push("--start", start.trim());
    if (end) args.push("--end", end.trim());
  }
  if (flags.start) args.push("--start", String(flags.start));
  if (flags.end) args.push("--end", String(flags.end));
  if (flags["low-memory"]) args.push("--low-memory-mode");
  if (flags.resume) args.push("--resume");
  if (flags["keep-segments"]) args.push("--keep-segments");
  if (flags["include-outside-files"]) args.push("--include-outside-files");
  if (flags.strict) args.push("--strict");
  return args;
}

function resumeEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = { ...process.env };
  if (flags.resume || flags["keep-segments"]) env.HF_SEGMENTED_CAPTURE = "true";
  return env;
}

// --- Render progress condenser (foreground mode only) ---
// HyperFrames emits, per progress event, a bar line
// ("  █████░░░  42%  Streaming frame 3211/10128") immediately followed by a
// machine line (`@hf-progress {"code":"capture","done":..,"total":..,"pct":52}`).
// On a 7-minute long-form that is ~2,350 lines of a ~2,386-line CI step.
// We stream both child streams line-by-line (never buffering whole output),
// convert progress events to `render <pct>% · <stage>` and emit only when the
// 5% bucket or the stage changes. Everything else passes through unchanged,
// and lines mentioning error/fail/warn are never swallowed.

const CODE_LABELS: Record<string, string> = {
  compile: "Compiling composition",
  extract_video: "Extracting video frames",
  process_audio: "Processing audio tracks",
  start_browsers: "Starting frame capture",
  capture: "Capturing frames",
  encode: "Encoding video",
  assemble: "Assembling final video",
};

interface ProgressEvent {
  pct: number;
  stageKey: string;
  label: string;
}

const ANSI_RE = /\x1b\[[0-9;]*m/g;
const BLOCK_RE = /[█░]/;

function barStageKey(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("compiling")) return "compile";
  if (lower.includes("extracting")) return "extract_video";
  if (lower.includes("processing audio")) return "process_audio";
  if (lower.includes("render complete")) return "complete";
  if (lower.includes("streaming frame") || /^capturing frame\b/.test(lower)) return "capture";
  if (lower.includes("encoding")) return "encode";
  if (lower.includes("assembling")) return "assemble";
  if (
    lower.includes("starting") ||
    lower.includes("checking browser gpu") ||
    lower.includes("measuring capture")
  ) {
    return "start_browsers";
  }
  return lower.replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
}

function jsonProgress(obj: Record<string, unknown>): ProgressEvent | null {
  const pctRaw = Number(obj.pct ?? obj.percent ?? obj.progress);
  if (!Number.isFinite(pctRaw)) return null;
  const code = String(obj.code ?? obj.stage ?? obj.label ?? "render");
  const done = Number(obj.done);
  const total = Number(obj.total);
  const hasCounts = Number.isFinite(done) && Number.isFinite(total) && total > 0;
  let label = CODE_LABELS[code] ?? code;
  if (hasCounts && code === "capture") label = `Capturing frame ${done}/${total}`;
  else if (hasCounts && code === "start_browsers") label = `Starting browsers (${done}/${total} ready)`;
  else if (hasCounts) label = `${label} ${done}/${total}`;
  return { pct: pctRaw, stageKey: code, label };
}

/** Null = pass through unchanged; "suppress" = progress with no usable pct. */
function classifyLine(raw: string): ProgressEvent | "suppress" | null {
  if (/error|fail|warn/i.test(raw)) return null;
  const clean = raw.replace(ANSI_RE, "").trim();
  if (!clean) return null;
  if (clean.startsWith("@hf-progress")) {
    const brace = clean.indexOf("{");
    if (brace === -1) return "suppress";
    try {
      const event = jsonProgress(JSON.parse(clean.slice(brace)) as Record<string, unknown>);
      return event ?? "suppress";
    } catch {
      return "suppress";
    }
  }
  if (BLOCK_RE.test(clean)) {
    const match = clean.match(/(\d{1,3})\s*%/);
    if (!match) return "suppress";
    const label = clean.slice((match.index ?? 0) + match[0].length).trim() || "Rendering";
    return { pct: Number(match[1]), stageKey: barStageKey(label), label };
  }
  if (clean.startsWith("{")) {
    try {
      const event = jsonProgress(JSON.parse(clean) as Record<string, unknown>);
      if (event) return event;
    } catch {
      // Not JSON after all; fall through to passthrough.
    }
  }
  return null;
}

interface CondenseState {
  lastKey: string;
  statusOnLine: boolean;
}

function emitLine(state: CondenseState, line: string, isStdout: boolean): void {
  const event = classifyLine(line);
  if (event === "suppress") return;
  if (event) {
    const key = `${Math.floor(event.pct / 5)}|${event.stageKey}`;
    if (key === state.lastKey) return;
    state.lastKey = key;
    const text = `render ${event.pct}% · ${event.label}`;
    if (isStdout && process.stdout.isTTY) {
      process.stdout.write(`\r\x1b[K${text}`);
      state.statusOnLine = true;
    } else if (isStdout) {
      process.stdout.write(`${text}\n`);
    } else {
      process.stderr.write(`${text}\n`);
    }
    return;
  }
  if (isStdout && state.statusOnLine) {
    process.stdout.write("\n");
    state.statusOnLine = false;
  }
  if (isStdout) process.stdout.write(`${line}\n`);
  else process.stderr.write(`${line}\n`);
}

async function pumpCondensed(
  stream: ReadableStream<Uint8Array>,
  isStdout: boolean,
  state: CondenseState,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const drain = (flush: boolean): void => {
    for (;;) {
      const match = buffer.match(/[\r\n]/);
      if (!match || match.index === undefined) break;
      const at = match.index;
      // A trailing \r may be half of a \r\n split across chunks; wait for more.
      if (buffer[at] === "\r" && at === buffer.length - 1 && !flush) break;
      emitLine(state, buffer.slice(0, at), isStdout);
      buffer = buffer.slice(buffer[at] === "\r" && buffer[at + 1] === "\n" ? at + 2 : at + 1);
    }
    if (flush && buffer.length) {
      emitLine(state, buffer, isStdout);
      buffer = "";
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    drain(false);
  }
  buffer += decoder.decode();
  drain(true);
}

async function runRenderCondensed(
  args: string[],
  env: Record<string, string | undefined>,
): Promise<number> {
  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn(["bunx", ...args], {
      cwd: ROOT,
      stdin: "inherit",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, ...env },
    });
  } catch (err) {
    process.stderr.write(`error: failed to start render: ${String(err)}\n`);
    return 127;
  }
  const state: CondenseState = { lastKey: "", statusOnLine: false };
  const stdoutPipe = proc.stdout as unknown as ReadableStream<Uint8Array>;
  const stderrPipe = proc.stderr as unknown as ReadableStream<Uint8Array>;
  await Promise.all([
    pumpCondensed(stdoutPipe, true, state),
    pumpCondensed(stderrPipe, false, state),
  ]);
  const code = await proc.exited;
  if (state.statusOnLine) process.stdout.write("\n");
  return code ?? 1;
}

interface ProbeResult {
  format?: { duration?: string; size?: string };
  streams?: Array<{ codec_type?: string; codec_name?: string; width?: number; height?: number; r_frame_rate?: string }>;
}

async function verify(file: string): Promise<boolean> {
  if (!(await exists(file))) {
    warn(`output not found: ${file}`);
    return false;
  }
  const probe = capture("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration,size",
    "-show_entries",
    "stream=codec_type,codec_name,width,height,r_frame_rate",
    "-of",
    "json",
    file,
  ]);
  if (probe.code !== 0) {
    process.stderr.write(probe.stderr);
    warn("ffprobe failed");
    return false;
  }
  const data = JSON.parse(probe.stdout || "{}") as ProbeResult;
  const streams = data.streams ?? [];
  const video = streams.find((stream) => stream.codec_type === "video");
  const audio = streams.find((stream) => stream.codec_type === "audio");
  const duration = Number(data.format?.duration ?? 0);
  const size = Number(data.format?.size ?? 0);
  log(
    `output  ${file}\n        ${video?.width ?? "?"}x${video?.height ?? "?"} ${video?.r_frame_rate ?? "?"} fps  ${duration.toFixed(2)}s  ${humanBytes(size)}`,
  );
  if (!video) warn("no video stream");
  if (!audio) log("audio   no audio stream (expected for a slate; a delivery cut needs one)");

  const expected = await readJson<{ width?: number; height?: number }>(joinPath(cut.cutDir, "cut.json"), {});
  if (expected.width && video?.width !== expected.width) {
    warn(`width ${video?.width} does not match cut.json (${expected.width})`);
  }
  if (expected.height && video?.height !== expected.height) {
    warn(`height ${video?.height} does not match cut.json (${expected.height})`);
  }
  return Boolean(video);
}

/**
 * Optional per-cut playback speed from `cut.json` (`"speed": 1.3`).
 * Currently used while Speechify is the active TTS engine: its narration
 * pace runs long, so finished videos play back faster. Remove the field
 * from `cut.json` when the engine changes. Foreground renders only;
 * `--detach` logs a warning and renders at 1x.
 */
async function cutSpeed(): Promise<number> {
  const meta = await readJson<{ speed?: number }>(joinPath(cut.cutDir, "cut.json"), {});
  const speed = meta.speed ?? 1;
  if (!Number.isFinite(speed) || speed < 0.5 || speed > 2.5) {
    die(`cut.json speed must be between 0.5 and 2.5 (found ${String(meta.speed)})`);
  }
  return speed;
}

async function applySpeed(file: string, speed: number): Promise<void> {
  if (speed === 1) return;
  const tmp = `${file}.speed.mp4`;
  log(`speed   ${speed}x playback (setpts + atempo)`);
  const result = capture("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    file,
    "-filter:v",
    `setpts=PTS/${speed}`,
    "-filter:a",
    `atempo=${speed}`,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "18",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    tmp,
  ]);
  if (result.code !== 0) {
    const tail = result.stderr.trim().split("\n").slice(-3).join(" ");
    die(`speed pass failed: ${tail || `ffmpeg exit ${result.code}`}`);
  }
  await Bun.write(file, Bun.file(tmp));
  await removePath(tmp);
}

async function main(): Promise<void> {
  diskGuard();
  const args = await buildArgs();
  const speed = await cutSpeed();
  log(`render  ${cut.episode}/${cut.cut}  ${quality}`);
  log(`        ${project}`);
  log(`        ${output}`);

  if (flags.detach) {
    await Bun.write(logPath, "");
    const child = Bun.spawn(["bunx", ...args], {
      cwd: ROOT,
      detached: true,
      stdin: "ignore",
      stdout: Bun.file(logPath),
      stderr: Bun.file(logPath),
      env: resumeEnv(),
    });
    child.unref();
    if (speed !== 1) warn(`cut.json speed ${speed}x ignored in --detach mode; use a foreground render`);
    await Bun.write(joinPath(rendersDir, `${name}.pid`), `${child.pid}\n${output}\n${logPath}\n`);
    log(`detached pid ${child.pid}`);
    log(`log     ${logPath}`);
    return;
  }

  const code = await runRenderCondensed(args, resumeEnv());
  if (code !== 0) die(`render failed with exit ${code}`);
  await applySpeed(output, speed);
  if (flags["skip-probe"]) return;
  if (await verify(output)) log("verify  ok");
  else die("render finished but the output did not verify");
}

const started = Bun.nanoseconds();
await main();
log(`elapsed ${((Bun.nanoseconds() - started) / 1e9).toFixed(1)}s`);

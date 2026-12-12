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
  resolveProject,
  runInherit,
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

async function main(): Promise<void> {
  diskGuard();
  const args = await buildArgs();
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
    await Bun.write(joinPath(rendersDir, `${name}.pid`), `${child.pid}\n${output}\n${logPath}\n`);
    log(`detached pid ${child.pid}`);
    log(`log     ${logPath}`);
    return;
  }

  const code = runInherit("bunx", args, { env: resumeEnv() });
  if (code !== 0) die(`render failed with exit ${code}`);
  if (flags["skip-probe"]) return;
  if (await verify(output)) log("verify  ok");
  else die("render finished but the output did not verify");
}

const started = Bun.nanoseconds();
await main();
log(`elapsed ${((Bun.nanoseconds() - started) / 1e9).toFixed(1)}s`);

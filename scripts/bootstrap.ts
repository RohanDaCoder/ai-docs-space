import {
  ROOT,
  capture,
  cliVersion,
  die,
  ensureDir,
  exists,
  freeBytes,
  humanBytes,
  joinPath,
  lock,
  log,
  parseArgs,
  readJson,
  runInherit,
  warn,
} from "./lib.ts";

interface FontManifest {
  fonts: Array<{ family: string; file: string; bytes: number; sha256: string }>;
}

const { flags } = parseArgs(process.argv.slice(2));
const ci = Boolean(flags.ci);
const skipSkills = Boolean(flags["skip-skills"]) || process.env.HYPERFRAMES_SKIP_SKILLS === "1";
const noNetwork = Boolean(flags["no-network"]);
const runDoctor = Boolean(flags.doctor);
const syncLabels = flags.labels === undefined ? !ci : Boolean(flags.labels);

function checkBun(): void {
  const version = Bun.version;
  const [major = 0, minor = 0] = version.split(".").map(Number);
  if (major < 1 || (major === 1 && minor < 3)) die(`Bun 1.3+ required, found ${version}`);
  log(`bun            ${version}`);
}

function checkCommand(name: string, args = ["--version"], required = true): boolean {
  const result = capture(name, args);
  if (result.code !== 0) {
    if (required) die(`${name} is required but not available (${args.join(" ")})`);
    warn(`${name} not available`);
    return false;
  }
  const line = `${result.stdout}${result.stderr}`.split("\n")[0]?.trim() ?? "";
  log(`${name.padEnd(14)} ${line}`);
  return true;
}

async function checkFonts(): Promise<void> {
  const manifest = await readJson<FontManifest | null>(joinPath(ROOT, "brand", "fonts", "manifest.json"), null);
  if (!manifest?.fonts?.length) die("brand/fonts/manifest.json is missing or empty");
  for (const font of manifest.fonts) {
    const path = joinPath(ROOT, "brand", "fonts", font.file);
    if (!(await exists(path))) die(`missing font: ${font.file}`);
    const buffer = await Bun.file(path).arrayBuffer();
    if (buffer.byteLength !== font.bytes) {
      die(`font size mismatch: ${font.file} (${buffer.byteLength} != ${font.bytes})`);
    }
    const hash = new Bun.CryptoHasher("sha256").update(buffer).digest("hex");
    if (hash !== font.sha256) die(`font hash mismatch: ${font.file}`);
  }
  log(`fonts          ${manifest.fonts.length} verified`);
}

async function ensureSkills(): Promise<void> {
  if (skipSkills) {
    log("skills         skipped");
    return;
  }
  if (noNetwork) {
    warn("skills skipped (--no-network)");
    return;
  }
  const locked = await lock();
  const target = joinPath(ROOT, ".skills", "hyperframes");
  const ref = locked?.hyperframes.ref;
  const repo = locked?.hyperframes.repo;
  if (!ref || !repo) die("skills.lock is missing hyperframes.ref or hyperframes.repo");

  if (await exists(joinPath(target, ".git"))) {
    const head = capture("git", ["-C", target, "rev-parse", "HEAD"]).stdout.trim();
    if (head === ref) {
      log(`skills         pinned ${ref.slice(0, 8)}`);
      return;
    }
  } else {
    await ensureDir(joinPath(ROOT, ".skills"));
    if (capture("git", ["init", target]).code !== 0) {
      warn("could not initialize .skills/hyperframes; continuing without skills");
      return;
    }
    capture("git", ["-C", target, "remote", "add", "origin", repo]);
  }

  let fetched = capture("git", ["-C", target, "fetch", "--depth", "1", "origin", ref]);
  if (fetched.code !== 0) {
    warn(`pinned ref ${ref.slice(0, 8)} not fetchable; falling back to main`);
    fetched = capture("git", ["-C", target, "fetch", "--depth", "1", "origin", "main"]);
  }
  if (fetched.code !== 0) {
    warn("could not fetch the skills bundle; continuing without it");
    return;
  }
  capture("git", ["-C", target, "checkout", "--detach", "FETCH_HEAD"]);
  log("skills         installed at .skills/hyperframes");
}

function checkDisk(): void {
  const free = freeBytes(ROOT);
  if (free === null) {
    warn("could not determine free disk space (df unavailable)");
    return;
  }
  log(`disk free      ${humanBytes(free)}`);
  if (free < 500 * 1024 * 1024) die("less than 500 MB free; refusing to continue");
  if (free < 2 * 1024 * 1024 * 1024) warn("less than 2 GB free; renders may fail");
}

async function checkCli(): Promise<void> {
  const version = await cliVersion();
  const result = capture("bunx", [`hyperframes@${version}`, "--version"]);
  if (result.code !== 0) {
    if (ci) die(`HyperFrames CLI ${version} could not be started`);
    warn(`HyperFrames CLI ${version} could not be started`);
    return;
  }
  const actual = `${result.stdout}${result.stderr}`.trim().split("\n").at(-1) ?? "";
  if (!actual.includes(version)) warn(`expected CLI ${version}, got ${actual}`);
  else log(`hyperframes    ${actual}`);
}

async function maybeDoctor(): Promise<void> {
  if (!runDoctor) return;
  log("doctor         running");
  const code = runInherit("bunx", [`hyperframes@${await cliVersion()}`, "doctor"]);
  if (code !== 0) warn("doctor reported problems; see output above");
}

async function maybeLabels(): Promise<void> {
  if (!syncLabels) return;
  if (capture("gh", ["auth", "status"]).code !== 0) {
    warn("gh is not authenticated; labels not synced");
    return;
  }
  const code = runInherit("bun", ["scripts/agent.ts", "labels"]);
  if (code !== 0) warn("label sync failed");
}

log("bootstrap");
checkBun();
checkCommand("git");
checkCommand("ffmpeg", ["-version"]);
checkCommand("ffprobe", ["-version"]);
checkCommand("gh", ["--version"], false);
checkCommand("edge-tts", ["--version"], false);
await checkFonts();
checkDisk();
await ensureSkills();
await checkCli();
maybeDoctor();
await maybeLabels();
log("");
log("ready");

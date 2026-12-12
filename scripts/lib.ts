import { $ } from "bun";

export const ROOT = normalizePath(`${import.meta.dir}/..`);
export const isWindows = process.platform === "win32";

/** Normalize any path to forward slashes and resolve "." / ".." segments. */
export function normalizePath(input: string): string {
  const raw = input.replaceAll("\\", "/");
  const drive = raw.match(/^[A-Za-z]:/)?.[0] ?? "";
  const body = drive ? raw.slice(drive.length) : raw;
  const rooted = drive !== "" || body.startsWith("/");
  const parts: string[] = [];
  for (const part of body.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  const joined = parts.join("/");
  if (drive) return `${drive}/${joined}`;
  return rooted ? `/${joined}` : joined;
}

export function joinPath(...parts: string[]): string {
  return normalizePath(parts.filter((part) => part && part !== ".").join("/"));
}

export function isAbsolutePath(path: string): boolean {
  return path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path);
}

export function absolutePath(path: string): string {
  return isAbsolutePath(path) ? normalizePath(path) : joinPath(ROOT, path);
}

export function relativeToRoot(path: string): string {
  const normalized = normalizePath(path);
  return normalized.startsWith(`${ROOT}/`) ? normalized.slice(ROOT.length + 1) : normalized;
}

export function dirName(path: string): string {
  const normalized = normalizePath(path);
  const index = normalized.lastIndexOf("/");
  return index <= 0 ? normalized.slice(0, index + 1) || "." : normalized.slice(0, index);
}

export function baseName(path: string): string {
  const normalized = normalizePath(path);
  return normalized.slice(normalized.lastIndexOf("/") + 1);
}

export async function exists(path: string): Promise<boolean> {
  if (await Bun.file(path).exists()) return true;
  // Bun.file() only sees files; ls is a Bun Shell builtin and works for directories.
  const result = await $`ls ${path}`.quiet().nothrow();
  return result.exitCode === 0;
}

export async function readText(path: string, fallback = ""): Promise<string> {
  const file = Bun.file(path);
  return (await file.exists()) ? file.text() : fallback;
}

export async function readJson<T>(path: string, fallback: T): Promise<T> {
  const text = await readText(path, "");
  if (!text.trim()) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

export async function writeText(path: string, value: string): Promise<void> {
  await Bun.write(path, value);
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await writeText(path, `${JSON.stringify(value, null, 2)}\n`);
}

export async function ensureDir(path: string): Promise<string> {
  await $`mkdir -p ${path}`.quiet();
  return path;
}

export async function removePath(path: string): Promise<void> {
  await $`rm -rf ${path}`.quiet();
}

export async function copyFile(from: string, to: string): Promise<void> {
  await Bun.write(to, Bun.file(from));
}

/** Directory entries, files and folders, relative to `dir`. */
export function listDir(dir: string): string[] {
  return [...new Bun.Glob("*").scanSync({ cwd: dir, onlyFiles: false })];
}

/** File entries matching a glob, relative to `dir`. */
export function listFiles(dir: string, pattern = "*"): string[] {
  return [...new Bun.Glob(pattern).scanSync({ cwd: dir })];
}

export interface Flags {
  [key: string]: string | boolean | undefined;
}

export interface ParsedArgs {
  positional: string[];
  flags: Flags;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags: Flags = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === "--") {
      positional.push(...argv.slice(index + 1));
      break;
    }
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const equals = arg.indexOf("=");
    let key = equals === -1 ? arg.slice(2) : arg.slice(2, equals);
    let value: string | boolean = equals === -1 ? true : arg.slice(equals + 1);
    if (equals === -1) {
      const next = argv[index + 1];
      if (next !== undefined && !next.startsWith("--")) {
        value = next;
        index += 1;
      }
    }
    if (key.startsWith("no-") && value === true) {
      key = key.slice(3);
      flags[key] = false;
    } else {
      flags[key] = value;
    }
  }
  return { positional, flags };
}

export interface SkillsLock {
  hyperframes: {
    repo: string;
    ref: string;
    cli: string;
    installedTo: string;
    requiredSkills: string[];
  };
  fonts: { manifest: string };
}

export async function lock(): Promise<SkillsLock | null> {
  return readJson<SkillsLock | null>(joinPath(ROOT, "skills.lock"), null);
}

export async function cliVersion(): Promise<string> {
  if (process.env.HF_CLI_VERSION) return process.env.HF_CLI_VERSION;
  const data = await lock();
  return data?.hyperframes.cli ?? "0.10.36";
}

export interface CaptureResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface SpawnOptions {
  cwd?: string;
  env?: Record<string, string | undefined>;
}

export function capture(cmd: string, args: string[], opts: SpawnOptions = {}): CaptureResult {
  try {
    const result = Bun.spawnSync([cmd, ...args], {
      cwd: opts.cwd ?? ROOT,
      env: opts.env ? { ...process.env, ...opts.env } : process.env,
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    return {
      code: result.exitCode ?? 1,
      stdout: new TextDecoder().decode(result.stdout),
      stderr: new TextDecoder().decode(result.stderr),
    };
  } catch {
    // Bun.spawnSync throws when the executable is missing; treat that as a
    // failed command (127) so required tools die in checkCommand and optional
    // tools only warn instead of crashing the script.
    return { code: 127, stdout: "", stderr: `error: ${cmd}: executable not found\n` };
  }
}

export function runInherit(cmd: string, args: string[], opts: SpawnOptions = {}): number {
  const result = Bun.spawnSync([cmd, ...args], {
    cwd: opts.cwd ?? ROOT,
    env: opts.env ? { ...process.env, ...opts.env } : process.env,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  return result.exitCode ?? 1;
}

export async function hf(args: string[], opts: SpawnOptions = {}): Promise<CaptureResult> {
  return capture("bunx", [`hyperframes@${await cliVersion()}`, ...args], opts);
}

export function die(message: string, code = 1): never {
  console.error(`error: ${message}`);
  process.exit(code);
}

export function log(message = ""): void {
  console.log(message);
}

export function warn(message: string): void {
  console.warn(`warn: ${message}`);
}

/** Available bytes on the filesystem holding `path`; null where df is unavailable. */
export function freeBytes(path = ROOT): number | null {
  const result = capture("df", ["-Pk", path]);
  if (result.code !== 0) return null;
  const line = result.stdout.trim().split("\n").at(-1) ?? "";
  const columns = line.split(/\s+/);
  const available = Number(columns[3] ?? "");
  return Number.isFinite(available) ? available * 1024 : null;
}

export function humanBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "unknown";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function listEpisodes(): Promise<string[]> {
  const dir = joinPath(ROOT, "episodes");
  if (!(await exists(dir))) return [];
  return listDir(dir)
    .filter((entry) => /^\d{4}-\d{2}-\d{2}-/.test(entry) || entry === "000-blank")
    .sort();
}

export async function episodeDir(id: string): Promise<string> {
  const dir = joinPath(ROOT, "episodes", id);
  if (!(await exists(joinPath(dir, "BRIEF.md")))) die(`episode not found: ${id}`);
  return dir;
}

export interface CutInfo {
  episode: string;
  cut: string;
  cutDir: string;
  project: string;
}

export async function cutInfo(project: string): Promise<CutInfo> {
  const normalized = normalizePath(project);
  const parts = normalized.split("/");
  const cutDirPath = dirName(normalized);
  const saved = await readJson<{ episode?: string; id?: string } | null>(
    joinPath(cutDirPath, "cut.json"),
    null,
  );
  return {
    episode: saved?.episode ?? parts.at(-4) ?? "unknown",
    cut: saved?.id ?? parts.at(-2) ?? "unknown",
    cutDir: cutDirPath,
    project: normalized,
  };
}

export async function resolveProject(arg: string, cut?: string): Promise<string> {
  if (!arg) die("missing project argument");
  const candidates: string[] = [];
  if (cut) {
    candidates.push(joinPath(ROOT, "episodes", arg, "cuts", cut, "project"));
    candidates.push(joinPath(ROOT, "episodes", arg, "cuts", cut));
  }
  const direct = absolutePath(arg);
  candidates.push(direct, joinPath(direct, "project"));
  for (const candidate of candidates) {
    if (await exists(joinPath(candidate, "index.html"))) return candidate;
  }
  die(`not a HyperFrames project: ${arg}`);
}

export async function projectAspect(project: string): Promise<{
  width: number;
  height: number;
  portrait: boolean;
}> {
  const html = await readText(joinPath(project, "index.html"));
  const width = Number(html.match(/data-width="(\d+)"/)?.[1] ?? 0);
  const height = Number(html.match(/data-height="(\d+)"/)?.[1] ?? 0);
  return { width, height, portrait: width > 0 && height > 0 && height > width };
}

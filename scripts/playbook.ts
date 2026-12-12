import {
  ROOT,
  capture,
  die,
  exists,
  joinPath,
  log,
  parseArgs,
  readText,
} from "./lib.ts";

const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60]/;
const TEXT_EXT = new Set([
  ".md",
  ".ts",
  ".js",
  ".mjs",
  ".json",
  ".yml",
  ".yaml",
  ".html",
  ".css",
  ".txt",
  ".sh",
  ".toml",
]);
const CODE_PATHS = [/^scripts\//, /^\.github\/workflows\//, /^package\.json$/, /^templates\/project\/package\.json$/];
const SELF = "scripts/playbook.ts";
const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{20,}/,
  /gho_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /sk-[A-Za-z0-9]{24,}/,
];
const REQUIRED = [
  "AGENTS.md",
  "CONTRIBUTING.md",
  "README.md",
  "skills.md",
  "skills.lock",
  "PLAYBOOK.md",
  "AUTONOMY.md",
  "bun.lock",
  "tsconfig.json",
  "docs/pipeline.md",
  "docs/qa.md",
  "docs/render.md",
  "docs/tts.md",
  "docs/thumbnails.md",
  "brand/frame.md",
  "brand/fonts/manifest.json",
  "templates/episode/BRIEF.md",
  "templates/thumbnail.md",
  "templates/project/index.landscape.html",
  "templates/project/index.portrait.html",
];

function extension(path: string): string {
  const base = path.slice(path.lastIndexOf("/") + 1);
  const dot = base.lastIndexOf(".");
  return dot <= 0 ? "" : base.slice(dot);
}

function trackedFiles(): string[] {
  const result = capture("git", ["ls-files", "-z"], { cwd: ROOT });
  if (result.code !== 0) die("playbook lint needs a git repository");
  return result.stdout.split("\0").filter(Boolean);
}

async function readable(path: string): Promise<boolean> {
  if (!TEXT_EXT.has(extension(path))) return false;
  const file = Bun.file(joinPath(ROOT, path));
  return (await file.exists()) && file.size <= 2 * 1024 * 1024;
}

async function checkCjk(files: string[], errors: string[]): Promise<void> {
  for (const file of files) {
    if (!(await readable(file))) continue;
    const lines = (await readText(joinPath(ROOT, file))).split("\n");
    lines.forEach((line, index) => {
      if (CJK.test(line)) errors.push(`${file}:${index + 1} non-English (CJK) prose`);
    });
  }
}

async function checkTooling(files: string[], errors: string[]): Promise<void> {
  const banned = /(^|\s|")(npm|npx|pnpm|yarn)\s+(run|install|i|exec|add|create|dlx|ci|test|build)\b/;
  for (const file of files) {
    if (!CODE_PATHS.some((pattern) => pattern.test(file))) continue;
    const text = await readText(joinPath(ROOT, file));
    if (file.endsWith("package.json")) {
      let parsed: { scripts?: Record<string, string> };
      try {
        parsed = JSON.parse(text) as { scripts?: Record<string, string> };
      } catch {
        errors.push(`${file} is not valid JSON`);
        continue;
      }
      for (const [name, value] of Object.entries(parsed.scripts ?? {})) {
        if (/\b(npm|npx|pnpm|yarn)\b/.test(value)) errors.push(`${file} script "${name}" uses a non-bun runner`);
      }
    }
    text.split("\n").forEach((line, index) => {
      if (banned.test(line)) errors.push(`${file}:${index + 1} uses a non-bun runner`);
    });
  }
}

async function checkStacks(files: string[], errors: string[]): Promise<void> {
  const banned = /\b(remotion|fframes)\b/i;
  for (const file of files) {
    if (file === SELF) continue;
    if (!CODE_PATHS.some((pattern) => pattern.test(file))) continue;
    const lines = (await readText(joinPath(ROOT, file))).split("\n");
    lines.forEach((line, index) => {
      if (banned.test(line)) errors.push(`${file}:${index + 1} references a second video stack`);
    });
  }
}

async function checkSecrets(files: string[], errors: string[]): Promise<void> {
  for (const file of files) {
    if (!(await readable(file))) continue;
    const text = await readText(joinPath(ROOT, file));
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(text)) errors.push(`${file} contains something shaped like a token`);
    }
  }
}

async function checkArtifacts(files: string[], errors: string[]): Promise<void> {
  for (const file of files) {
    if (file.startsWith(".skills/")) errors.push(`${file} is a vendored skill; keep it out of git`);
    if (file.startsWith("renders/") || file.startsWith("deliverables/")) {
      errors.push(`${file} is a render; publish it as a Release asset`);
    }
    if (file.includes("/.hyperframes/") || file.startsWith(".hyperframes/")) {
      errors.push(`${file} is a HyperFrames artifact; it is gitignored`);
    }
    const path = joinPath(ROOT, file);
    if ((await exists(path)) && Bun.file(path).size > 25 * 1024 * 1024) {
      errors.push(`${file} is over the 25 MB cap`);
    }
  }
}

async function checkRequired(errors: string[]): Promise<void> {
  for (const file of REQUIRED) {
    if (!(await exists(joinPath(ROOT, file)))) errors.push(`missing ${file}`);
  }
}

const { positional } = parseArgs(process.argv.slice(2));
const command = positional[0] || "lint";
if (command !== "lint") die("usage: bun run playbook -- lint");

const files = trackedFiles();
const errors: string[] = [];

await checkRequired(errors);
await checkCjk(files, errors);
await checkTooling(files, errors);
await checkStacks(files, errors);
await checkSecrets(files, errors);
await checkArtifacts(files, errors);

if (errors.length) {
  for (const error of errors) log(`FAIL  ${error}`);
  log(`${errors.length} problem(s)`);
  process.exit(1);
}

log(`playbook  ${files.length} tracked file(s)  ok`);

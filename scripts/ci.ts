import {
  ROOT,
  capture,
  cutInfo,
  die,
  episodeDir,
  exists,
  joinPath,
  listDir,
  listFiles,
  log,
  parseArgs,
  readJson,
  readText,
  resolveProject,
  runInherit,
  warn,
  writeText,
  type Flags,
} from "./lib.ts";
import { checkCues } from "./tts.ts";
import { checkThumbnail } from "./thumbnail.ts";

const SHARED = [
  "scripts/",
  "templates/",
  "brand/",
  "package.json",
  "skills.lock",
  "tsconfig.json",
  "PLAYBOOK.md",
  ".github/workflows/",
];

interface CutEntry {
  episode: string;
  cut: string;
}

interface MatrixEntry extends CutEntry {
  project: string;
}

async function setOutput(key: string, value: string): Promise<void> {
  const file = process.env.GITHUB_OUTPUT;
  if (!file) return;
  const current = await readText(file, "");
  await writeText(file, `${current}${key}=${value}\n`);
}

function diffFiles(base: string): string[] | null {
  const candidates = [
    ["diff", "--name-only", `origin/${base}...HEAD`],
    ["diff", "--name-only", `${base}...HEAD`],
    ["diff", "--name-only", "HEAD~1"],
  ];
  for (const args of candidates) {
    const result = capture("git", args, { cwd: ROOT });
    if (result.code === 0) return result.stdout.split("\n").filter(Boolean);
  }
  warn("could not compute a diff; falling back to every cut");
  return null;
}

async function allCuts(): Promise<CutEntry[]> {
  const cuts: CutEntry[] = [];
  const episodesRoot = joinPath(ROOT, "episodes");
  if (!(await exists(episodesRoot))) return cuts;
  for (const episode of listDir(episodesRoot)) {
    const root = joinPath(episodesRoot, episode, "cuts");
    if (!(await exists(root))) continue;
    for (const cut of listDir(root)) {
      if (await exists(joinPath(root, cut, "project", "index.html"))) cuts.push({ episode, cut });
    }
  }
  return cuts;
}

async function changedCuts(flags: Flags): Promise<CutEntry[]> {
  if (flags.all) return allCuts();
  const base = String(flags.base || process.env.GITHUB_BASE_REF || "main");
  const files = diffFiles(base);
  if (files === null) return allCuts();

  const cuts = new Map<string, CutEntry>();
  let shared = false;
  for (const file of files) {
    const match = file.match(/^episodes\/([^/]+)\/cuts\/([^/]+)\//);
    if (match) {
      const episode = match[1]!;
      const cut = match[2]!;
      if (await exists(joinPath(ROOT, "episodes", episode, "cuts", cut, "project", "index.html"))) {
        cuts.set(`${episode}/${cut}`, { episode, cut });
      }
      continue;
    }
    if (SHARED.some((prefix) => file === prefix || file.startsWith(prefix))) shared = true;
  }

  if (!cuts.size && shared) {
    for (const cut of await allCuts()) {
      if (cut.episode === "000-blank") cuts.set(`${cut.episode}/${cut.cut}`, cut);
    }
  }
  return [...cuts.values()];
}

async function cmdChangedCuts(flags: Flags): Promise<void> {
  const cuts = await changedCuts(flags);
  const include: MatrixEntry[] = cuts.map((cut) => ({
    ...cut,
    project: `episodes/${cut.episode}/cuts/${cut.cut}/project`,
  }));
  const matrix = { include };
  await setOutput("matrix", JSON.stringify(matrix));
  await setOutput("count", String(include.length));
  for (const item of include) log(`cut  ${item.episode}/${item.cut}`);
  if (!include.length) log("no changed cuts");
  process.stdout.write(`${JSON.stringify(matrix)}\n`);
}

function verdictOf(text: string): string {
  return text.match(/^##\s+Verdict\s*\n+([^\n]+)/m)?.[1]?.trim() ?? "";
}

function tableRows(text: string): number {
  return text
    .split("\n")
    .filter((line) => /^\|/.test(line) && !/^\|[\s|:-]+\|$/.test(line)).length;
}

async function cmdVerifyFiles(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0] || String(flags.episode || "");
  if (!episode) die("usage: bun run ci -- verify-files <episode-id> [--release]");
  const dir = await episodeDir(episode);
  const release = Boolean(flags.release);
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const file of ["BRIEF.md", "research.md", "credits.md", "episode.json", "retro.md"]) {
    if (!(await exists(joinPath(dir, file)))) errors.push(`missing ${file}`);
  }

  const credits = await readText(joinPath(dir, "credits.md"));
  if (tableRows(credits) < 2) errors.push("credits.md has no recorded asset rows");

  const scriptsDir = joinPath(dir, "scripts");
  if (!(await exists(scriptsDir))) errors.push("missing scripts/");
  else if (!listFiles(scriptsDir, "*.md").length) errors.push("missing scripts/*.md");

  const cutsRoot = joinPath(dir, "cuts");
  const cuts = (await exists(cutsRoot)) ? listDir(cutsRoot) : [];
  if (!cuts.length) errors.push("no cuts");

  for (const cut of cuts) {
    const cutPath = joinPath(cutsRoot, cut);
    if (!(await exists(joinPath(cutPath, "cut.json")))) errors.push(`${cut}: missing cut.json`);
    if (!(await exists(joinPath(cutPath, "project", "index.html")))) {
      errors.push(`${cut}: missing project/index.html`);
    }
    const reviewPath = joinPath(cutPath, "qa", "vlm-review.md");
    if (!(await exists(reviewPath))) {
      errors.push(`${cut}: missing qa/vlm-review.md`);
      continue;
    }
    const verdict = verdictOf(await readText(reviewPath));
    if (!verdict) errors.push(`${cut}: vlm-review.md has no Verdict line`);
    if (release && !/^pass\b/i.test(verdict)) {
      errors.push(`${cut}: verdict is "${verdict || "empty"}" — release needs Pass`);
    }

    const thumbnail = await checkThumbnail(cutPath, { release });
    for (const error of thumbnail.errors) errors.push(`${cut}: thumbnail: ${error}`);
    for (const warning of thumbnail.warnings) warnings.push(`${cut}: thumbnail: ${warning}`);

    const cues = await checkCues(cutPath, { release });
    for (const error of cues.errors) errors.push(`${cut}: tts: ${error}`);
    for (const warning of cues.warnings) warnings.push(`${cut}: tts: ${warning}`);
  }

  for (const file of ["BRIEF.md", "research.md", "credits.md", "retro.md"]) {
    const path = joinPath(dir, file);
    if ((await exists(path)) && (await readText(path)).includes("{{")) {
      errors.push(`${file}: unfilled template variable`);
    }
  }

  if (errors.length) {
    for (const warning of warnings) log(`warn  ${warning}`);
    for (const error of errors) log(`FAIL  ${error}`);
    process.exit(1);
  }
  for (const warning of warnings) log(`warn  ${warning}`);
  log(`verify  episodes/${episode}  ok  (${cuts.length} cut(s))`);
}

async function cmdHygiene(positional: string[]): Promise<void> {
  const project = await resolveProject(positional[0]!);
  const html = await readText(joinPath(project, "index.html"));
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!/data-composition-id="[^"]+"/.test(html)) errors.push("no data-composition-id");
  if (!/data-duration="[\d.]+"/.test(html)) errors.push("no numeric data-duration");
  if (/\bnpx\b/.test(html)) errors.push("uses npx; use bunx");
  if (/http:\/\//.test(html)) errors.push("plain http:// reference");

  for (const match of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
    const src = match[1]!;
    if (/^https?:\/\//.test(src) && !/^https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@3/.test(src)) {
      errors.push(`external script outside the gsap CDN allowlist: ${src}`);
    }
  }

  const assetRefs = new Set<string>();
  for (const match of html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) assetRefs.add(match[1]!);
  for (const match of html.matchAll(/url\(["']?(assets\/[^"')]+)["']?\)/g)) assetRefs.add(match[1]!);
  for (const ref of assetRefs) {
    if (!(await exists(joinPath(project, ref)))) errors.push(`missing asset: ${ref}`);
  }

  const declared = new Set(
    [...html.matchAll(/@font-face\s*\{[^}]*?font-family:\s*["']([^"']+)["']/gs)].map((match) => match[1]!),
  );
  for (const match of html.matchAll(/font-family:\s*([^;}]+)/g)) {
    const value = match[1]!.trim();
    if (value.startsWith("var(")) continue;
    for (const token of value.split(",")) {
      const name = token.trim().replace(/^["']|["']$/g, "");
      if (!name || ["serif", "sans-serif", "monospace", "system-ui", "inherit"].includes(name)) continue;
      if (!/^[A-Za-z][\w -]*$/.test(name)) continue;
      if (!declared.has(name)) warnings.push(`font-family "${name}" has no @font-face`);
    }
  }

  if (html.includes("assets/../") || /(?:src|href)="\.\.\//.test(html)) {
    errors.push("asset path escapes the project folder");
  }

  const info = await cutInfo(project);
  const expected = await readJson<{ width?: number; height?: number } | null>(
    joinPath(info.cutDir, "cut.json"),
    null,
  );
  if (expected) {
    const width = Number(html.match(/data-width="(\d+)"/)?.[1] ?? 0);
    const height = Number(html.match(/data-height="(\d+)"/)?.[1] ?? 0);
    if (expected.width && width !== expected.width) errors.push(`data-width ${width} != cut.json ${expected.width}`);
    if (expected.height && height !== expected.height) {
      errors.push(`data-height ${height} != cut.json ${expected.height}`);
    }
  }

  for (const warning of warnings) log(`warn  ${warning}`);
  if (errors.length) {
    for (const error of errors) log(`FAIL  ${error}`);
    process.exit(1);
  }
  log("hygiene ok");
}

interface EpisodeMeta {
  id: string;
  title: string;
  language?: string;
  /** Legacy field; read when `language` is absent. */
  languages?: string[];
}

interface CutMeta {
  width?: number;
  height?: number;
  fps?: number;
  aspect?: string;
  preset?: string;
  language?: string;
}

async function cmdReleaseNotes(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  if (!episode) die("usage: bun run ci -- release-notes <episode-id> [cut] [--output file]");
  const cut = positional[1] || "longform-16x9";
  const dir = await episodeDir(episode);
  const meta = await readJson<EpisodeMeta>(joinPath(dir, "episode.json"), { id: episode, title: episode });
  const brief = await readText(joinPath(dir, "BRIEF.md"));
  const promise = brief.match(/##\s+Promise\s*\n+([\s\S]*?)\n##/)?.[1]?.trim() ?? "";
  const credits = (await readText(joinPath(dir, "credits.md"))).trim();
  const cutMeta = await readJson<CutMeta>(
    joinPath(dir, "cuts", cut, "cut.json"),
    {},
  );
  const review = await readText(joinPath(dir, "cuts", cut, "qa", "vlm-review.md"));
  const verdict = verdictOf(review);

  const lines = [
    `# ${meta.title} — ${cut}`,
    "",
    promise || "One episode, one story.",
    "",
    "## Specs",
    "",
    `- Cut: ${cut}`,
    `- Frame: ${cutMeta.width ?? "?"}x${cutMeta.height ?? "?"} @ ${cutMeta.fps ?? "?"} fps`,
    `- Language: ${cutMeta.language ?? meta.language ?? meta.languages?.[0] ?? "?"}`,
    `- Preset: ${cutMeta.preset ?? "?"}`,
    `- Review: ${verdict || "pending"}`,
    "",
    "## Credits",
    "",
    credits.replace(/^#.*\n+/, ""),
    "",
    "## Note",
    "",
    "Research, script, and the full composition live in the repository. This release contains the finished film and its thumbnail only.",
  ];

  const text = `${lines.join("\n")}\n`;
  if (flags.output) {
    await writeText(String(flags.output), text);
    log(`notes   ${flags.output}`);
  } else {
    process.stdout.write(text);
  }
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const command = positional[0];

if (command === "changed-cuts") await cmdChangedCuts(flags);
else if (command === "verify-files") await cmdVerifyFiles(positional.slice(1), flags);
else if (command === "hygiene") await cmdHygiene(positional.slice(1));
else if (command === "release-notes") await cmdReleaseNotes(positional.slice(1), flags);
else if (command === "verify-cut") {
  const project = await resolveProject(positional[1]!);
  const args = ["scripts/qa.ts", project];
  if (flags.snapshots) args.push("--snapshots");
  if (flags.frames) args.push("--frames");
  if (flags.strict) args.push("--strict");
  process.exit(runInherit("bun", args));
} else {
  die(
    "usage: bun run ci -- changed-cuts|verify-files <episode-id>|verify-cut <project>|hygiene <project>|release-notes <episode-id> [cut]",
  );
}

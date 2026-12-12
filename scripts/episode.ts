import {
  ROOT,
  copyFile,
  cliVersion,
  die,
  ensureDir,
  episodeDir,
  exists,
  joinPath,
  listDir,
  listEpisodes,
  log,
  normalizePath,
  nowIso,
  parseArgs,
  readJson,
  readText,
  removePath,
  slugify,
  today,
  writeJson,
  writeText,
  type Flags,
} from "./lib.ts";
import { sectionBody } from "./spec.ts";
import { scaffoldThumbnail } from "./thumbnail.ts";

const TEMPLATES = joinPath(ROOT, "templates");
const PRESETS: Record<string, { aspect: "landscape" | "portrait"; width: number; height: number; fps: number }> = {
  "botanical-archive": { aspect: "landscape", width: 1920, height: 1080, fps: 24 },
  "signal-dark": { aspect: "portrait", width: 1080, height: 1920, fps: 30 },
};

interface CutJson {
  id: string;
  episode: string;
  type: "longform" | "short";
  aspect: "landscape" | "portrait";
  width: number;
  height: number;
  fps: number;
  preset: string;
  language: string;
  createdAt: string;
}

interface EpisodeJson {
  id: string;
  title: string;
  createdAt: string;
  language: string;
  /** Legacy field; read when `language` is absent. */
  languages?: string[];
  preset: string;
  cuts: Array<{ id: string; type: string; preset: string }>;
}

function episodeLanguage(data: { language?: string; languages?: string[] }): string {
  return data.language ?? data.languages?.[0] ?? "bn";
}

async function fill(path: string, vars: Record<string, string>): Promise<string> {
  let text = await readText(path);
  if (!text) die(`missing template: ${path}`);
  for (const [key, value] of Object.entries(vars)) text = text.replaceAll(`{{${key}}}`, value);
  if (/\{\{[A-Z_]+\}\}/.test(text)) die(`unfilled template variable in ${path}`);
  return text;
}

function defaultPreset(type: string): string {
  return type === "short" ? "signal-dark" : "botanical-archive";
}

function voiceFor(language: string): string {
  if (language === "bn") return "bn-BD-PradeepNeural";
  return "";
}

function cutName(type: string, index: string): string {
  if (type === "longform") return "longform-16x9";
  if (type === "short") return `short-${index.padStart(2, "0")}-9x16`;
  die(`unknown cut type: ${type} (expected longform or short)`);
}

function cutType(name: string): "longform" | "short" {
  return name.startsWith("short") ? "short" : "longform";
}

async function copyFonts(project: string, all = false): Promise<string[]> {
  const fontDir = joinPath(ROOT, "brand", "fonts");
  const target = await ensureDir(joinPath(project, "assets", "fonts"));
  const html = await readText(joinPath(project, "index.html"));
  const manifest = await readJson<{ fonts: Array<{ file: string }> }>(
    joinPath(fontDir, "manifest.json"),
    { fonts: [] },
  );
  const copied: string[] = [];
  for (const font of manifest.fonts) {
    if (!all && !html.includes(`assets/fonts/${font.file}`)) continue;
    await copyFile(joinPath(fontDir, font.file), joinPath(target, font.file));
    copied.push(font.file);
  }
  if (!copied.length) die(`no fonts referenced by ${project}/index.html`);
  return copied;
}

interface WriteProjectOptions {
  preset: string;
  episode: string;
  cut: string;
  force: boolean;
}

async function writeProject(project: string, options: WriteProjectOptions): Promise<void> {
  const aspect = PRESETS[options.preset]?.aspect ?? "landscape";
  const indexPath = joinPath(project, "index.html");
  if (!(await exists(indexPath)) || options.force) {
    await writeText(indexPath, await fill(joinPath(TEMPLATES, "project", `index.${aspect}.html`), {}));
  }

  await writeText(
    joinPath(project, "package.json"),
    await fill(joinPath(TEMPLATES, "project", "package.json"), {
      CUT: options.cut,
      CLI: await cliVersion(),
    }),
  );

  if (!(await exists(joinPath(project, "hyperframes.json")))) {
    await copyFile(joinPath(TEMPLATES, "project", "hyperframes.json"), joinPath(project, "hyperframes.json"));
  }

  const meta = await readJson<{ createdAt?: string }>(joinPath(project, "meta.json"), {});
  await writeJson(joinPath(project, "meta.json"), {
    id: `${options.episode}/${options.cut}`,
    name: options.cut,
    createdAt: meta.createdAt ?? nowIso(),
  });

  const frame = joinPath(project, "frame.md");
  if (!(await exists(frame))) {
    const presetFrame = joinPath(ROOT, "brand", "presets", options.preset, "frame.md");
    await copyFile(
      (await exists(presetFrame)) ? presetFrame : joinPath(ROOT, "brand", "frame.md"),
      frame,
    );
  }

  for (const dir of ["img", "audio", "vo"]) {
    await ensureDir(joinPath(project, "assets", dir));
  }
  const assetsReadme = joinPath(project, "assets", "README.md");
  if (!(await exists(assetsReadme))) {
    await copyFile(joinPath(TEMPLATES, "project", "assets", "README.md"), assetsReadme);
  }

  // HyperFrames init drops its own agent notes; this repository has one source of truth.
  for (const name of ["AGENTS.md", "CLAUDE.md"]) {
    const path = joinPath(project, name);
    if (await exists(path)) await removePath(path);
  }
}

async function writeCut(
  episode: string,
  name: string,
  options: { title: string; promise?: string; preset: string; language: string; force: boolean },
): Promise<CutJson> {
  const dir = joinPath(ROOT, "episodes", episode, "cuts", name);
  const project = joinPath(dir, "project");
  const existing = await readJson<CutJson | null>(joinPath(dir, "cut.json"), null);
  if (existing && !options.force) die(`cut already exists: ${episode}/cuts/${name}`);

  const preset = PRESETS[options.preset] ?? PRESETS["botanical-archive"]!;
  await ensureDir(project);
  await writeProject(project, {
    preset: options.preset,
    episode,
    cut: name,
    force: options.force,
  });

  const info: CutJson = {
    id: name,
    episode,
    type: cutType(name),
    aspect: preset.aspect,
    width: preset.width,
    height: preset.height,
    fps: preset.fps,
    preset: options.preset,
    language: options.language,
    createdAt: existing?.createdAt ?? nowIso(),
  };
  await writeJson(joinPath(dir, "cut.json"), info);

  await scaffoldThumbnail({
    episode,
    cut: name,
    dir,
    title: options.title,
    promise: options.promise,
    preset: options.preset,
    width: preset.width,
    height: preset.height,
    force: options.force,
  });

  const review = joinPath(dir, "qa", "vlm-review.md");
  if (!(await exists(review))) {
    await writeText(
      review,
      `# Visual review — ${name}

- Cut: ${name}
- Project: \`project/\`
- Render / snapshot artifact: pending
- Frames examined: pending

## Verdict

Pending — no frames reviewed yet.

## Findings

- None recorded.
`,
    );
  }

  return info;
}

async function updateEpisodeJson(episode: string, mutate: (data: EpisodeJson) => void): Promise<void> {
  const path = joinPath(ROOT, "episodes", episode, "episode.json");
  const data = await readJson<EpisodeJson>(path, {
    id: episode,
    title: episode,
    createdAt: nowIso(),
    language: "bn",
    preset: "botanical-archive",
    cuts: [],
  });
  mutate(data);
  await writeJson(path, data);
}

function parseLanguage(value: string | boolean | undefined): string {
  if (!value || value === true) return "bn";
  const first = value.split(",")[0]?.trim();
  return first || "bn";
}

function briefPromise(text: string): string | undefined {
  const promise = sectionBody(text, "Promise").replace(/\s+/g, " ").trim();
  if (!promise || /^one sentence\b/i.test(promise)) return undefined;
  return promise;
}

async function cmdNew(positional: string[], flags: Flags): Promise<void> {
  const slug = slugify(String(flags.slug || positional[0] || ""));
  if (!slug) die("--slug is required (for example --slug plassey-1757)");
  const title = String(flags.title || slug);
  const date = String(flags.date || today());
  const id = `${date}-${slug}`;
  const dir = joinPath(ROOT, "episodes", id);
  if (await exists(dir)) die(`episode already exists: ${id}`);

  const language = parseLanguage(flags.language || flags.languages);
  const preset = String(flags.preset || "botanical-archive");
  const withShort = flags.short !== false;

  await ensureDir(joinPath(dir, "scripts"));
  const vars = { ID: id, TITLE: title, DATE: date, LANGUAGE: language, VOICE: voiceFor(language) };

  await writeText(joinPath(dir, "BRIEF.md"), await fill(joinPath(TEMPLATES, "episode", "BRIEF.md"), vars));
  await writeText(joinPath(dir, "research.md"), await fill(joinPath(TEMPLATES, "episode", "research.md"), vars));
  await writeText(joinPath(dir, "credits.md"), await fill(joinPath(TEMPLATES, "episode", "credits.md"), vars));
  await writeText(
    joinPath(dir, "scripts", "longform.md"),
    await fill(joinPath(TEMPLATES, "scripts", "longform.md"), vars),
  );
  if (withShort) {
    await writeText(
      joinPath(dir, "scripts", "short-01.md"),
      await fill(joinPath(TEMPLATES, "scripts", "short.md"), vars),
    );
  }
  const retro = await fill(joinPath(TEMPLATES, "retro.md"), vars);
  await writeText(
    joinPath(dir, "retro.md"),
    retro.replace("## What worked", "Status: open — write this after the first delivery render.\n\n## What worked"),
  );

  if (!withShort) {
    const brief = (await readText(joinPath(dir, "BRIEF.md"))).replace(
      "| short-01-9x16 | short | 60–90 s | planned |\n",
      "",
    );
    await writeText(joinPath(dir, "BRIEF.md"), brief);
  }

  await updateEpisodeJson(id, (data) => {
    Object.assign(data, { id, title, createdAt: nowIso(), language, preset, cuts: [] });
  });

  const cuts: CutJson[] = [];
  const promise = briefPromise(await readText(joinPath(dir, "BRIEF.md")));
  cuts.push(
    await writeCut(id, "longform-16x9", {
      title,
      promise,
      preset,
      language,
      force: false,
    }),
  );
  if (withShort) {
    cuts.push(
      await writeCut(id, "short-01-9x16", {
        title,
        promise,
        preset: "signal-dark",
        language,
        force: false,
      }),
    );
  }
  await updateEpisodeJson(id, (data) => {
    data.cuts = cuts.map((cut) => ({ id: cut.id, type: cut.type, preset: cut.preset }));
  });

  log(`episode  episodes/${id}`);
  for (const cut of cuts) log(`cut      episodes/${id}/cuts/${cut.id}/project`);
  log("");
  log("next:");
  log(`  write scripts/longform.md, then bun run tts -- init ${id} longform-16x9`);
  log(`  refine cuts/longform-16x9/thumbnail.md for this story`);
  log(`  bun run qa -- episodes/${id}/cuts/longform-16x9/project --frames`);
  log(`  bun run render -- ${id} longform-16x9 --quality draft`);
}

async function cmdCut(positional: string[], flags: Flags): Promise<void> {
  const episode = String(flags.episode || positional[0] || "");
  if (!episode) die("usage: bun run cut -- <episode-id> --type longform|short [--index 01]");
  await episodeDir(episode);

  const type = String(flags.type || "longform");
  const name = cutName(type, String(flags.index || "01"));
  const dir = joinPath(ROOT, "episodes", episode, "cuts", name);
  if (await exists(joinPath(dir, "cut.json"))) die(`cut already exists: ${name}`);

  const meta = await readJson<Partial<EpisodeJson>>(joinPath(ROOT, "episodes", episode, "episode.json"), {});
  const language = String(flags.language || episodeLanguage(meta) || "bn");
  const preset = String(flags.preset || defaultPreset(type));
  const title = String(meta.title || episode);
  const promise = briefPromise(await readText(joinPath(ROOT, "episodes", episode, "BRIEF.md")));
  const cut = await writeCut(episode, name, { title, promise, preset, language, force: false });

  await updateEpisodeJson(episode, (data) => {
    data.cuts = Array.isArray(data.cuts) ? data.cuts : [];
    data.cuts.push({ id: name, type: cut.type, preset });
  });

  log(`cut      episodes/${episode}/cuts/${name}`);
  log(`project  episodes/${episode}/cuts/${name}/project`);
  log(`fonts    copied into project/assets/fonts`);
  log(`thumbnail episodes/${episode}/cuts/${name}/thumbnail.md`);
  log("");
  log("next: add a row to BRIEF.md, write the script, then run bun run tts -- init");
}

async function cmdSync(positional: string[], flags: Flags): Promise<void> {
  const episode = String(positional[0] || flags.episode || "");
  if (!episode) die("usage: bun run sync -- <episode-id> [--force]");
  const cutsRoot = joinPath(await episodeDir(episode), "cuts");
  if (!(await exists(cutsRoot))) die(`no cuts for ${episode}`);

  for (const name of listDir(cutsRoot)) {
    const dir = joinPath(cutsRoot, name);
    if (!(await exists(joinPath(dir, "project", "index.html")))) continue;
    const meta = await readJson<CutJson | null>(joinPath(dir, "cut.json"), null);
    if (!meta) die(`missing cut.json for ${name}; run bun run cut to recreate it`);
    const project = joinPath(dir, "project");
    await writeProject(project, {
      preset: meta.preset,
      episode,
      cut: name,
      force: Boolean(flags.force),
    });
    const fonts = await copyFonts(project, Boolean(flags["all-fonts"]));
    log(`synced  ${normalizePath(project).replace(`${ROOT}/`, "")}  (${fonts.length} fonts)`);
  }
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const command = positional[0] || "new";

if (command === "new") await cmdNew(positional.slice(1), flags);
else if (command === "cut") await cmdCut(positional.slice(1), flags);
else if (command === "sync") await cmdSync(positional.slice(1), flags);
else if (command === "list") {
  for (const id of await listEpisodes()) log(id);
} else {
  die(`unknown command: ${command} (expected new, cut, sync, list)`);
}

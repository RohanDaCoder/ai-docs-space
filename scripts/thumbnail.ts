import {
  ROOT,
  die,
  ensureDir,
  episodeDir,
  exists,
  joinPath,
  listDir,
  log,
  nowIso,
  parseArgs,
  readJson,
  readText,
  relativeToRoot,
  warn,
  writeText,
  type Flags,
} from "./lib.ts";
import {
  countWords,
  parseFrontMatter,
  sectionBody,
  thumbnailFormat,
  type ThumbnailFormat,
} from "./spec.ts";
import { sniffImageMime } from "./social.ts";

interface CutMeta {
  id?: string;
  episode?: string;
  preset?: string;
  width?: number;
  height?: number;
}

interface EpisodeMeta {
  id?: string;
  title?: string;
}

interface Look {
  ground: string;
  paper: string;
  accent: string;
  scene: string;
  texture: string;
}

const LOOKS: Record<string, Look> = {
  "botanical-archive": {
    ground: "#152c2b",
    paper: "#eeeae2",
    accent: "#d2f87a",
    scene:
      "an archival tabletop still life: one period document with foxed edges, one brass instrument, and a single sprig of foliage, arranged like a museum catalogue plate",
    texture: "fine 35mm film grain, matte paper, museum-catalogue realism",
  },
  "signal-dark": {
    ground: "#0a0a0b",
    paper: "#f5f2ea",
    accent: "#ff4d3d",
    scene:
      "a high-contrast night studio still life: one matte object with a single signal-red edge, a hard geometric shadow, and a bare surface",
    texture: "clean digital texture, restrained editorial minimalism, no gloss",
  },
};

const DEFAULT_LOOK = LOOKS["botanical-archive"]!;

const NEGATIVE =
  "text, letters, typography, watermark, logo, signature, stock-photo overlay, fake archival border, collage, cluttered background, modern plastic, deformed hands, extra fingers, oversaturation, HDR halos, low resolution, blurry, duplicate subject";

function overlayTitle(title: string): string {
  return countWords(title) < 3 ? `${title} — the full story` : title;
}

function promiseOf(brief: string, title: string): string {
  const promise = sectionBody(brief, "Promise").replace(/\s+/g, " ").trim();
  if (!promise || /^one sentence\b/i.test(promise)) return `A documentary story about ${title}.`;
  return promise;
}

function buildPrompt(input: {
  title: string;
  promise: string;
  preset: string;
  format: ThumbnailFormat;
}): string {
  const look = LOOKS[input.preset] ?? DEFAULT_LOOK;
  const composition =
    input.format.ratio === "9:16"
      ? "subject in the lower third; the top 40% stays quiet for the title; strong vertical leading lines; readable at 120 px wide"
      : "subject on the right third; the left 45% stays quiet for the title; level horizon; no centered symmetry";
  const safe = input.format.ratio === "9:16" ? "the top 40%" : "the left 45%";

  return [
    `Editorial documentary cover for "${input.title}".`,
    input.promise,
    `Scene: ${look.scene}.`,
    `Palette: deep ground ${look.ground}, warm paper ${look.paper}, one accent ${look.accent}; keep every other color neutral.`,
    `Composition: ${composition}.`,
    "Lighting: one soft directional source from camera left, deep controlled shadows, no blown highlights.",
    `Camera: 50mm at f/2.8, eye level, shallow depth of field, ${look.texture}.`,
    "No lettering, no logo, no watermark inside the image.",
    `Reserve ${safe} for a 3–5 word title added in the edit.`,
    `Aspect ratio ${input.format.ratio} (${input.format.size} master).`,
  ].join(" ");
}

function buildRationale(title: string, preset: string, format: ThumbnailFormat): string {
  const look = LOOKS[preset] ?? DEFAULT_LOOK;
  return [
    `The cover sells "${title}" with one object and one accent, not a crowded collage.`,
    `The ${look.ground} ground and ${look.paper} paper match the ${preset} preset, so the thumbnail and the first frame read as the same film.`,
    `The ${format.ratio} crop keeps ${format.ratio === "9:16" ? "the top 40%" : "the left 45%"} free for the title, which is added in the edit so the image model never mangles lettering.`,
    "The scene is an evocation, not a fabricated archival photograph of a real person; the research stays in the film.",
  ].join(" ");
}

function buildAlt(title: string, preset: string): string {
  const look = LOOKS[preset] ?? DEFAULT_LOOK;
  return `Documentary cover for ${title}: ${look.scene}, deep green and warm paper tones with one lime accent, title space reserved, no lettering in the image.`;
}

async function fillTemplate(values: Record<string, string>): Promise<string> {
  let text = await readText(joinPath(ROOT, "templates", "thumbnail.md"));
  if (!text) die("missing templates/thumbnail.md");
  for (const [key, value] of Object.entries(values)) text = text.replaceAll(`{{${key}}}`, value);
  if (/\{\{[A-Z_]+\}\}/.test(text)) die("unfilled thumbnail template variable");
  return text;
}

export interface ScaffoldOptions {
  episode: string;
  cut: string;
  dir: string;
  title: string;
  promise?: string;
  preset: string;
  width: number;
  height: number;
  force?: boolean;
}

export async function scaffoldThumbnail(options: ScaffoldOptions): Promise<boolean> {
  const path = joinPath(options.dir, "thumbnail.md");
  if ((await exists(path)) && !options.force) return false;

  const format = thumbnailFormat(options.width, options.height);
  const text = await fillTemplate({
    ID: options.episode,
    CUT: options.cut,
    RATIO: format.ratio,
    SIZE: format.size,
    TITLE: overlayTitle(options.title),
    IMAGE: "assets/img/thumbnail.jpg",
    PROMPT: buildPrompt({
      title: options.title,
      promise: options.promise ?? `A documentary story about ${options.title}.`,
      preset: options.preset,
      format,
    }),
    NEGATIVE,
    RATIONALE: buildRationale(options.title, options.preset, format),
    ALT: buildAlt(options.title, options.preset),
  });
  await ensureDir(options.dir);
  await writeText(path, text);
  return true;
}

async function cmdScaffold(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run thumbnail -- scaffold <episode-id> <cut> [--force]");

  const dir = joinPath(await episodeDir(episode), "cuts", cut);
  if (!(await exists(joinPath(dir, "cut.json")))) die(`cut not found: ${episode}/${cut}`);
  const cutMeta = await readJson<CutMeta>(joinPath(dir, "cut.json"), {});
  const episodeMeta = await readJson<EpisodeMeta>(
    joinPath(ROOT, "episodes", episode, "episode.json"),
    { id: episode, title: episode },
  );
  const brief = await readText(joinPath(ROOT, "episodes", episode, "BRIEF.md"));
  const title = episodeMeta.title || episode;
  const promise = promiseOf(brief, title);
  const format = thumbnailFormat(cutMeta.width ?? 1920, cutMeta.height ?? 1080);
  const preset = cutMeta.preset || "botanical-archive";

  const path = joinPath(dir, "thumbnail.md");
  if ((await exists(path)) && !flags.force) die(`thumbnail.md exists; pass --force to regenerate`);

  const body = await fillTemplate({
    ID: episode,
    CUT: cut,
    RATIO: format.ratio,
    SIZE: format.size,
    TITLE: overlayTitle(title),
    IMAGE: "assets/img/thumbnail.jpg",
    PROMPT: buildPrompt({ title, promise, preset, format }),
    NEGATIVE,
    RATIONALE: buildRationale(title, preset, format),
    ALT: buildAlt(title, preset),
  });
  await writeText(path, body);
  log(`thumbnail  ${relativeToRoot(path)}`);
  log(`next       edit the prompt for this story, then bun run thumbnail -- check ${episode} ${cut}`);
}

export interface ThumbnailCheck {
  errors: string[];
  warnings: string[];
}

export async function checkThumbnail(
  cutDir: string,
  options: { release?: boolean } = {},
): Promise<ThumbnailCheck> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const path = joinPath(cutDir, "thumbnail.md");

  if (!(await exists(path))) {
    return { errors: ["missing thumbnail.md (run bun run thumbnail -- scaffold)"], warnings };
  }

  const markdown = await readText(path);
  const front = parseFrontMatter(markdown);
  const cutMeta = await readJson<CutMeta>(joinPath(cutDir, "cut.json"), {});
  const expected = thumbnailFormat(cutMeta.width ?? 1920, cutMeta.height ?? 1080);

  if (front.ratio !== expected.ratio) errors.push(`ratio "${front.ratio}" should be ${expected.ratio}`);
  if (front.size !== expected.size) errors.push(`size "${front.size}" should be ${expected.size}`);
  if (!front.title) errors.push("front matter has no title");
  if (!front.status) errors.push("front matter has no status");
  if (front.status && !["draft", "ready"].includes(front.status.toLowerCase())) {
    errors.push("status must be draft or ready");
  }

  const titleWords = countWords(front.title ?? "");
  if (titleWords < 3 || titleWords > 5) {
    warnings.push(`title has ${titleWords} words; the platform target is 3–5`);
  }

  const prompt = sectionBody(markdown, "Prompt");
  const negative = sectionBody(markdown, "Negative prompt");
  const rationale = sectionBody(markdown, "Rationale");
  const alt = sectionBody(markdown, "Alt text");

  if (countWords(prompt) < 50) errors.push("prompt is shorter than 50 words");
  if (!/aspect ratio/i.test(prompt)) errors.push("prompt does not state the aspect ratio");
  if (!prompt.includes(expected.ratio)) errors.push(`prompt does not include ${expected.ratio}`);
  if (countWords(negative) < 5) errors.push("negative prompt is shorter than 5 words");
  if (countWords(rationale) < 10) errors.push("rationale is shorter than 10 words");
  if (countWords(alt) < 8) errors.push("alt text is shorter than 8 words");
  if (!/no (?:text|lettering)/i.test(prompt)) warnings.push("prompt does not forbid baked-in text");

  if (/\{\{[A-Z_]+\}\}|\bTODO\b|\bTBD\b|\bLorem\b/i.test(markdown)) {
    errors.push("thumbnail.md still contains a placeholder");
  }

  if (options.release) {
    if (front.status?.toLowerCase() !== "ready") errors.push("release needs status: ready");
    const image = front.image ?? "";
    if (!image) errors.push("release needs an image path");
    else if (!(await exists(joinPath(cutDir, image)))) errors.push(`missing image: ${image}`);
  }

  return { errors, warnings };
}

async function cmdCheck(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run thumbnail -- check <episode-id> <cut> [--release]");

  const dir = joinPath(await episodeDir(episode), "cuts", cut);
  if (!(await exists(joinPath(dir, "cut.json")))) die(`cut not found: ${episode}/${cut}`);
  const result = await checkThumbnail(dir, { release: Boolean(flags.release) });

  for (const warning of result.warnings) log(`warn  ${warning}`);
  if (result.errors.length) {
    for (const error of result.errors) log(`FAIL  ${error}`);
    process.exit(1);
  }
  log(`thumbnail  ${episode}/${cut}  ok`);
}

async function cmdPrompt(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run thumbnail -- prompt <episode-id> <cut> [--json]");

  const dir = joinPath(await episodeDir(episode), "cuts", cut);
  const path = joinPath(dir, "thumbnail.md");
  if (!(await exists(path))) die(`missing ${relativeToRoot(path)}`);
  const markdown = await readText(path);
  const front = parseFrontMatter(markdown);
  const prompt = sectionBody(markdown, "Prompt");
  const negative = sectionBody(markdown, "Negative prompt");

  if (flags.json) {
    process.stdout.write(
      `${JSON.stringify({ ratio: front.ratio, size: front.size, title: front.title, prompt, negative }, null, 2)}\n`,
    );
    return;
  }

  process.stdout.write(`${prompt}\n\nNegative prompt: ${negative}\n`);
}

interface ThumbCutData {
  id: string;
  cutDir: string;
  ratio: string;
  size: string;
  title: string;
  status: string;
  image: string;
  hasImage: boolean;
  prompt: string;
  negative: string;
}

async function loadThumbCuts(epDir: string): Promise<ThumbCutData[]> {
  const cutsRoot = joinPath(epDir, "cuts");
  const out: ThumbCutData[] = [];
  if (!(await exists(cutsRoot))) return out;
  for (const id of listDir(cutsRoot).sort()) {
    const cutDir = joinPath(cutsRoot, id);
    const mdPath = joinPath(cutDir, "thumbnail.md");
    if (!(await exists(mdPath))) continue;
    const markdown = await readText(mdPath);
    const front = parseFrontMatter(markdown);
    const image = front.image ?? "";
    out.push({
      id,
      cutDir,
      ratio: front.ratio ?? "",
      size: front.size ?? "",
      title: front.title ?? "",
      status: (front.status ?? "draft").toLowerCase(),
      image,
      hasImage: Boolean(image) && (await exists(joinPath(cutDir, image))),
      prompt: sectionBody(markdown, "Prompt"),
      negative: sectionBody(markdown, "Negative prompt"),
    });
  }
  return out;
}

function extForMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

export async function cmdServe(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  if (!episode) die("usage: bun run thumbnail -- serve <episode-id> [--port 4178] [--no-open]");
  const epDir = await episodeDir(episode);
  const templatePath = joinPath(ROOT, "templates", "thumbnail-paste.html");
  const template = await readText(templatePath);
  if (!template.includes("__THUMB_DATA_JSON__")) {
    die(`missing __THUMB_DATA_JSON__ placeholder in ${templatePath}`);
  }
  const port = flags.port ? Number(flags.port) : 4178;
  if (!Number.isInteger(port) || port < 1 || port > 65535) die(`invalid --port: ${String(flags.port)}`);

  const publicCuts = (cuts: ThumbCutData[]) =>
    cuts.map((cut) => ({
      id: cut.id,
      ratio: cut.ratio,
      size: cut.size,
      title: cut.title,
      status: cut.status,
      image: cut.image,
      hasImage: cut.hasImage,
      prompt: cut.prompt,
      negative: cut.negative,
    }));

  let server: ReturnType<typeof Bun.serve> | undefined;

  const saveCut = async (
    cutId: string,
    body: { image?: unknown; prompt?: unknown; feedback?: unknown },
  ): Promise<Response> => {
    const cuts = await loadThumbCuts(epDir);
    const cut = cuts.find((entry) => entry.id === cutId);
    if (!cut) return Response.json({ error: `unknown cut ${cutId}` }, { status: 400 });

    const dataUrl = typeof body.image === "string" ? body.image : "";
    const comma = dataUrl.indexOf(",");
    if (!dataUrl.startsWith("data:image/") || comma === -1) {
      return Response.json({ error: "image must be an image data URL" }, { status: 400 });
    }
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.fromBase64(dataUrl.slice(comma + 1));
    } catch {
      return Response.json({ error: "image data is not valid base64" }, { status: 400 });
    }
    if (bytes.length === 0) return Response.json({ error: "image is empty" }, { status: 400 });
    if (bytes.length > 25 * 1024 * 1024) {
      return Response.json({ error: "image exceeds the 25 MB cap" }, { status: 413 });
    }
    const mime = sniffImageMime(bytes);
    if (!mime) {
      return Response.json({ error: "unsupported image format (JPEG or PNG expected)" }, { status: 400 });
    }

    const targetName = `thumbnail.${extForMime(mime)}`;
    const imgDir = joinPath(cut.cutDir, "assets", "img");
    await ensureDir(imgDir);
    await Bun.write(joinPath(imgDir, targetName), bytes);

    const mdPath = joinPath(cut.cutDir, "thumbnail.md");
    let markdown = await readText(mdPath);
    const newImage = `assets/img/${targetName}`;
    if (/^image:.*$/m.test(markdown)) markdown = markdown.replace(/^image:.*$/m, `image: "${newImage}"`);
    if (/^status:.*$/m.test(markdown)) markdown = markdown.replace(/^status:.*$/m, "status: ready");
    await writeText(mdPath, markdown);

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
    const promptChanged = prompt.length > 0 && prompt !== cut.prompt.trim();
    if (promptChanged || feedback) {
      const socialDir = joinPath(epDir, "social");
      await ensureDir(socialDir);
      const fbPath = joinPath(socialDir, "thumbnail-feedback.md");
      const existing = (await exists(fbPath)) ? await readText(fbPath) : `# Thumbnail feedback — ${episode}\n`;
      const entry =
        `\n## ${nowIso()} — ${cut.id}\n\n` +
        (promptChanged ? `### Prompt used\n\n${prompt}\n` : "") +
        (feedback ? `### Feedback\n\n${feedback}\n` : "");
      await writeText(fbPath, existing.endsWith("\n") ? `${existing}${entry}` : `${existing}\n${entry}`);
    }

    const after = await loadThumbCuts(epDir);
    const allSaved = after.length > 0 && after.every((entry) => entry.hasImage);
    if (allSaved) {
      log("all cuts have images — closing thumbnail server");
      setTimeout(() => {
        try {
          server?.stop(true);
        } catch {
          // already stopped
        }
        process.exit(0);
      }, 600);
    }
    return Response.json({
      ok: true,
      file: newImage,
      bytes: bytes.length,
      format: extForMime(mime),
      status: "ready",
      serverClosing: allSaved,
    });
  };

  try {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port,
      async fetch(req) {
        const url = new URL(req.url);
        if (req.method === "GET" && url.pathname === "/") {
          const payload = { episode, cuts: publicCuts(await loadThumbCuts(epDir)) };
          const json = JSON.stringify(payload).replace(/</g, "\\u003c");
          return new Response(template.replace("__THUMB_DATA_JSON__", () => json), {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
        const thumbMatch = url.pathname.match(/^\/thumb\/([^/]+)$/);
        if (req.method === "GET" && thumbMatch) {
          const cutId = decodeURIComponent(thumbMatch[1]!);
          const cut = (await loadThumbCuts(epDir)).find((entry) => entry.id === cutId);
          if (!cut?.hasImage) return Response.json({ error: "no saved image" }, { status: 404 });
          return new Response(Bun.file(joinPath(cut.cutDir, cut.image)));
        }
        const saveMatch = url.pathname.match(/^\/save\/([^/]+)$/);
        if (req.method === "POST" && saveMatch) {
          let body: { image?: unknown; prompt?: unknown; feedback?: unknown };
          try {
            body = (await req.json()) as { image?: unknown; prompt?: unknown; feedback?: unknown };
          } catch {
            return Response.json({ error: "invalid JSON body" }, { status: 400 });
          }
          return saveCut(decodeURIComponent(saveMatch[1]!), body);
        }
        return new Response("not found", { status: 404 });
      },
    });
  } catch (error) {
    die(`could not bind 127.0.0.1:${port} (${error instanceof Error ? error.message : String(error)}); try --port <free-port>`);
  }

  const url = `http://localhost:${server.port}`;
  log(`thumbnail server ${url}  episode ${episode}`);
  log("Paste Image or Ctrl+V in the page, then Confirm Save. Ctrl+C to stop.");
  if (flags.open !== false) {
    const opener =
      process.platform === "win32"
        ? ["cmd", "/c", "start", "", url]
        : process.platform === "darwin"
          ? ["open", url]
          : ["xdg-open", url];
    try {
      const child = Bun.spawn(opener, { stdin: "ignore", stdout: "ignore", stderr: "ignore" });
      child.unref();
    } catch {
      warn(`could not open browser; visit ${url}`);
    }
  }
  await new Promise<void>(() => {});
}

if (import.meta.main) {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const command = positional[0];
  if (command === "scaffold") await cmdScaffold(positional.slice(1), flags);
  else if (command === "check") await cmdCheck(positional.slice(1), flags);
  else if (command === "prompt") await cmdPrompt(positional.slice(1), flags);
  else if (command === "serve") await cmdServe(positional.slice(1), flags);
  else die("usage: bun run thumbnail -- scaffold|check|prompt <episode-id> <cut> | serve <episode-id> [--port 4178] [--no-open]");
}

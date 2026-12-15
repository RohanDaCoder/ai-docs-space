import {
  ROOT,
  capture,
  cliVersion,
  copyFile,
  die,
  ensureDir,
  episodeDir,
  exists,
  joinPath,
  listFiles,
  log,
  nowIso,
  parseArgs,
  readJson,
  readText,
  relativeToRoot,
  removePath,
  warn,
  writeJson,
  writeText,
  type Flags,
} from "./lib.ts";
import { parseFrontMatter, sectionBody } from "./spec.ts";

export interface EpisodeMetadata {
  longformTitle: string;
  longformDescription: string;
  shortTitle: string;
  shortDescription: string;
  tags: string[];
  instagramCaption: string;
  communityPost: string;
}

export interface Slide {
  headline: string;
  body: string;
  visual: string;
}

export interface ManifestEntry {
  file: string;
  videoId: string | null;
  url: string | null;
  privacy: string | null;
}

export interface SocialManifest {
  episode: string;
  preparedAt: string;
  youtubeLongform: ManifestEntry;
  youtubeShort: ManifestEntry;
  instagramReel: { file: string; postedUrl: string | null };
  carousel: { files: string[]; postedUrl: string | null };
}

export function parseMetadata(markdown: string): EpisodeMetadata {
  const block = (heading: string): string => sectionBody(markdown, heading);
  const titleOf = (heading: string): string =>
    block(heading).match(/^Title:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const descriptionOf = (heading: string): string => {
    const match = block(heading).match(/^Description:[ \t]*([^\n]*)\n?([\s\S]*)$/m);
    if (!match) return "";
    const first = (match[1] ?? "").trim();
    const rest = match[2] ?? "";
    return `${first ? `${first}\n` : ""}${rest}`.trim();
  };

  const meta: EpisodeMetadata = {
    longformTitle: titleOf("YouTube long-form"),
    longformDescription: descriptionOf("YouTube long-form"),
    shortTitle: titleOf("YouTube Short"),
    shortDescription: descriptionOf("YouTube Short"),
    tags: block("Tags").split(/[,\n]/).map((tag) => tag.trim()).filter(Boolean),
    instagramCaption: block("Instagram caption").trim(),
    communityPost: block("Community post").trim(),
  };

  const missing = (Object.keys(meta) as Array<keyof EpisodeMetadata>).filter((key) => {
    const value = meta[key];
    return Array.isArray(value) ? value.length === 0 : !value;
  });
  if (missing.length) throw new Error(`metadata.md missing/empty: ${missing.join(", ")}`);
  return meta;
}

export function parseSlides(markdown: string): Slide[] {
  const blocks = markdown.split(/\n(?=## Slide \d+\b)/).filter((part) => /^## Slide \d+\b/.test(part.trim()));
  const slides = blocks.map((block, index) => ({
    headline: block.match(/^Headline:\s*(.+)$/m)?.[1]?.trim() ?? "",
    body: block.match(/^Body:\s*(.+)$/m)?.[1]?.trim() ?? "",
    visual: block.match(/^Visual:\s*(.+)$/m)?.[1]?.trim() ?? "",
    index,
  }));
  if (slides.length < 4 || slides.length > 8) {
    throw new Error(`slides.md must have 4-8 slides (found ${slides.length})`);
  }
  for (const slide of slides) {
    if (!slide.headline) throw new Error(`slide ${slide.index + 1} is missing Headline:`);
  }
  return slides.map(({ headline, body, visual }) => ({ headline, body, visual }));
}

export function injectSlidesJson(template: string, json: string): string {
  return template.replace("__SLIDES_JSON__", () => json);
}

export function upsertEnvValue(text: string, key: string, value: string): string {
  const line = `${key}=${value}`;
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped}=.*$`, "m");
  if (pattern.test(text)) return text.replace(pattern, () => line);
  return text.endsWith("\n") || text === "" ? `${text}${line}\n` : `${text}\n${line}\n`;
}

export function socialDirOf(epDir: string): string {
  return joinPath(epDir, "social");
}

export function kitDir(episode: string): string {
  return joinPath(ROOT, "social-out", episode);
}

const METADATA_STUB = `# Social metadata — {{EPISODE}}

## YouTube long-form

Title:
Description:
TODO: agent fills from BRIEF/research/scripts (chapters + credits).

## YouTube Short

Title:
Description:
TODO

## Tags

TODO

## Instagram caption

TODO

## Community post

TODO
`;

const SLIDES_STUB = `# Carousel slides — {{EPISODE}}

Default shape (6): cover -> 3 evidence/stat slides -> takeaway -> end card.

## Slide 1
Headline:
Body:
Visual:

## Slide 2
Headline:
Body:
Visual:

## Slide 3
Headline:
Body:
Visual:

## Slide 4
Headline:
Body:
Visual:

## Slide 5
Headline:
Body:
Visual:

## Slide 6
Headline:
Body:
Visual:
`;

async function latestRender(episode: string, marker: string): Promise<string | null> {
  const dir = joinPath(ROOT, "renders");
  if (!(await exists(dir))) return null;
  const candidates = listFiles(dir, `${episode}_${marker}_*.mp4`).sort();
  return candidates.length ? joinPath(dir, candidates.at(-1)!) : null;
}

async function thumbnailOf(cutDir: string): Promise<{ image: string; ready: boolean } | null> {
  const path = joinPath(cutDir, "thumbnail.md");
  if (!(await exists(path))) return null;
  const front = parseFrontMatter(await readText(path));
  const image = front.image ?? "";
  if (!image) return null;
  return { image, ready: (front.status ?? "").toLowerCase() === "ready" && (await exists(joinPath(cutDir, image))) };
}

export async function prepareEpisode(episode: string, flags: Flags): Promise<void> {
  const epDir = await episodeDir(episode);
  const socialDir = socialDirOf(epDir);
  await ensureDir(socialDir);

  const missing: string[] = [];
  const longformFlag = flags["video-longform"];
  const longformVideo =
    typeof longformFlag === "string"
      ? longformFlag
      : longformFlag === undefined
        ? await latestRender(episode, "longform-16x9")
        : null;
  const shortFlag = flags["video-short"];
  const shortVideo =
    typeof shortFlag === "string"
      ? shortFlag
      : shortFlag === undefined
        ? await latestRender(episode, "short-01-9x16")
        : null;
  if (!longformVideo || typeof longformVideo !== "string" || !(await exists(longformVideo))) missing.push("long-form MP4 (renders/ or --video-longform)");
  if (!shortVideo || typeof shortVideo !== "string" || !(await exists(shortVideo))) missing.push("short MP4 (renders/ or --video-short)");

  for (const name of ["research.md", "credits.md", "retro.md"] as const) {
    if (!(await exists(joinPath(epDir, name)))) missing.push(name);
  }
  const scriptsDir = joinPath(epDir, "scripts");
  const scriptFiles = (await exists(scriptsDir)) ? listFiles(scriptsDir, "*.md") : [];
  if (!scriptFiles.length) missing.push("scripts/*.md (at least one script)");

  const longCut = joinPath(epDir, "cuts", "longform-16x9");
  const shortCut = joinPath(epDir, "cuts", "short-01-9x16");
  const longThumb = await thumbnailOf(longCut);
  const shortThumb = await thumbnailOf(shortCut);
  if (!longThumb?.ready) missing.push(`long-form thumbnail ready (generate from ${relativeToRoot(joinPath(longCut, "thumbnail.md"))})`);
  if (!shortThumb?.ready) missing.push(`short thumbnail ready (generate from ${relativeToRoot(joinPath(shortCut, "thumbnail.md"))})`);

  // Scaffold text stubs only when absent — never overwrite authored content.
  for (const [name, stub] of [["metadata.md", METADATA_STUB], ["slides.md", SLIDES_STUB]] as const) {
    const path = joinPath(socialDir, name);
    if (!(await exists(path))) await writeText(path, stub.replaceAll("{{EPISODE}}", episode));
  }

  if (missing.length) {
    for (const item of missing) warn(`missing: ${item}`);
    die(`prepare incomplete for ${episode}: ${missing.length} asset(s) missing`);
  }

  const kit = kitDir(episode);
  await ensureDir(kit);
  await copyFile(longformVideo!, joinPath(kit, "youtube-longform.mp4"));
  await copyFile(shortVideo!, joinPath(kit, "youtube-short.mp4"));
  await copyFile(shortVideo!, joinPath(kit, "instagram-reel.mp4"));
  await copyFile(joinPath(longCut, longThumb!.image), joinPath(kit, `thumbnail-longform${extOf(longThumb!.image)}`));
  await copyFile(joinPath(shortCut, shortThumb!.image), joinPath(kit, `thumbnail-short${extOf(shortThumb!.image)}`));

  const manifestPath = joinPath(socialDir, "manifest.json");
  const previous = await readJson<SocialManifest | null>(manifestPath, null);
  const manifest: SocialManifest = {
    episode,
    preparedAt: nowIso(),
    youtubeLongform: previous?.youtubeLongform ?? { file: "youtube-longform.mp4", videoId: null, url: null, privacy: null },
    youtubeShort: previous?.youtubeShort ?? { file: "youtube-short.mp4", videoId: null, url: null, privacy: null },
    instagramReel: previous?.instagramReel ?? { file: "instagram-reel.mp4", postedUrl: null },
    carousel: previous?.carousel ?? { files: [], postedUrl: null },
  };
  await writeJson(manifestPath, manifest);

  const slidesRaw = await readText(joinPath(socialDir, "slides.md"));
  let altLines = "TODO: run carousel after slides.md is authored.";
  try {
    const slides = parseSlides(slidesRaw);
    altLines = slides.map((slide, i) => `- Slide ${i + 1}: ${slide.headline}`).join("\n");
  } catch {
    altLines = "TODO: slides.md is still a stub (needs 4-8 slides with Headline: lines).";
  }
  await writeText(
    joinPath(kit, "checklist.md"),
    [
      `# Upload checklist — ${episode}`,
      "",
      "## YouTube (API)",
      "",
      `- [ ] Long-form: bun run social -- upload-youtube ${episode} (unlisted, then publish in Studio)`,
      "- [ ] Short: same command uploads both cuts",
      "",
      "## Instagram Reel (manual)",
      "",
      "- [ ] Upload instagram-reel.mp4, cover = thumbnail-short image",
      "- [ ] Paste caption + hashtags from episodes/<id>/social/metadata.md",
      "",
      "## Instagram carousel (manual)",
      "",
      altLines,
      "",
      "## Community post (manual)",
      "",
      "- [ ] Paste text from metadata.md ## Community post",
      "",
      "## Record",
      "",
      `- [ ] Fill postedUrls in episodes/${episode}/social/manifest.json`,
      "",
    ].join("\n"),
  );

  log(`kit     ${relativeToRoot(kit)}`);
  log(`social  ${relativeToRoot(socialDir)}`);
  log("next    author metadata.md + slides.md, then bun run social -- carousel " + episode);
}

function extOf(path: string): string {
  const match = path.match(/\.[A-Za-z0-9]+$/);
  return match?.[0] ?? ".jpg";
}

export async function carouselEpisode(episode: string): Promise<void> {
  const epDir = await episodeDir(episode);
  const slidesPath = joinPath(socialDirOf(epDir), "slides.md");
  if (!(await exists(slidesPath))) die(`missing ${slidesPath} (run prepare first)`);
  const slides = parseSlides(await readText(slidesPath));

  const templateDir = joinPath(ROOT, "templates", "carousel");
  const template = await readText(joinPath(templateDir, "index.html"));
  if (!template || !template.includes("__SLIDES_JSON__")) die("templates/carousel/index.html missing __SLIDES_JSON__ placeholder");

  const kit = kitDir(episode);
  const buildDir = joinPath(kit, "carousel-build");
  const outDir = joinPath(kit, "carousel");
  await ensureDir(joinPath(buildDir, "assets", "fonts"));
  await ensureDir(outDir);

  const fontDir = joinPath(ROOT, "brand", "fonts");
  for (const file of ["Inter-Variable.ttf", "SourceSerif4-Variable.ttf", "JetBrainsMono-Variable.ttf"]) {
    await copyFile(joinPath(fontDir, file), joinPath(buildDir, "assets", "fonts", file));
  }
  for (const file of ["hyperframes.json", "meta.json"]) {
    await copyFile(joinPath(templateDir, file), joinPath(buildDir, file));
  }
  const json = JSON.stringify(slides).replace(/</g, "\\u003c");
  await writeText(joinPath(buildDir, "index.html"), injectSlidesJson(template, json));

  for (const stale of listFiles(outDir, "*.png")) {
    await removePath(joinPath(outDir, stale));
  }

  const version = await cliVersion();
  const times = slides.map((_, i) => i * 2 + 1).join(",");
  const result = capture("bunx", [
    `hyperframes@${version}`, "snapshot", buildDir,
    "--at", times, "--no-end", "-o", outDir,
  ]);
  if (result.code !== 0) {
    process.stderr.write(result.stderr);
    die(`carousel snapshot failed (exit ${result.code})`);
  }

  const frames = listFiles(outDir, "*.png").sort();
  if (frames.length !== slides.length) {
    die(`expected ${slides.length} slide PNGs, found ${frames.length} in ${outDir}`);
  }
  const names: string[] = [];
  for (let i = 0; i < frames.length; i += 1) {
    const name = `${String(i + 1).padStart(2, "0")}.png`;
    const from = joinPath(outDir, frames[i]!);
    const to = joinPath(outDir, name);
    if (from !== to) await copyFile(from, to);
    names.push(name);
    if (from !== to) await removePath(from);
  }

  const manifestPath = joinPath(socialDirOf(epDir), "manifest.json");
  const manifest = await readJson<SocialManifest | null>(manifestPath, null);
  if (!manifest) {
    warn("carousel rendered without manifest; run prepare to create one");
    log(`carousel ${episode}  ${names.length} slide(s) -> ${relativeToRoot(outDir)}`);
    return;
  }
  manifest.carousel.files = names;
  await writeJson(manifestPath, manifest);
  log(`carousel ${episode}  ${names.length} slide(s) -> ${relativeToRoot(outDir)}`);
}

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const command = positional[0];
  const episode = positional[1];
  if (command === "prepare") {
    if (!episode) die("usage: bun run social -- prepare <episode-id> [--video-longform <path>] [--video-short <path>]");
    await prepareEpisode(episode, flags);
    return;
  }
  if (command === "carousel") {
    if (!episode) die("usage: bun run social -- carousel <episode-id>");
    await carouselEpisode(episode);
    return;
  }
  die("usage: bun run social -- prepare|carousel|auth|upload-youtube (auth/upload-youtube arrive in later tasks)");
}

if (import.meta.main) {
  await main();
}

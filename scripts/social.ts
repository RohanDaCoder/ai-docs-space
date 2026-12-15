import {
  ROOT,
  baseName,
  capture,
  cliVersion,
  copyFile,
  die,
  ensureDir,
  episodeDir,
  exists,
  joinPath,
  listDir,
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
  thumbnailSet?: boolean;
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
    youtubeLongform: previous?.youtubeLongform ?? { file: "youtube-longform.mp4", videoId: null, url: null, privacy: null, thumbnailSet: false },
    youtubeShort: previous?.youtubeShort ?? { file: "youtube-short.mp4", videoId: null, url: null, privacy: null, thumbnailSet: false },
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

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos";
const REDIRECT_URI = "http://127.0.0.1:8765";

export function buildAuthUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/youtube.upload",
    access_type: "offline",
    prompt: "consent",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export function buildVideoBody(
  meta: { title: string; description: string; tags: string[] },
  privacy: string,
): unknown {
  return {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags,
      categoryId: "28",
      defaultLanguage: "en",
      defaultAudioLanguage: "en",
    },
    // madeForKids:false is the load-bearing status field. selfDeclaredMadeForKids
    // is omitted: its insert semantics are API-derived/uncertain, and sending it
    // risks a rejected insert for no benefit.
    status: { privacyStatus: privacy, madeForKids: false },
  };
}

export function findThumbnailFile(files: readonly string[], prefix: string, dir?: string): string | null {
  const stem = `${prefix}.`;
  const matches = files.filter((file) => file.startsWith(stem));
  if (!matches.length) return null;
  if (!dir) return [...matches].sort()[0] ?? null;
  let newest: string | null = null;
  let newestMtime = -Infinity;
  for (const file of matches) {
    const mtime = Bun.file(joinPath(dir, file)).lastModified;
    if (mtime > newestMtime || (mtime === newestMtime && newest !== null && file < newest)) {
      newest = file;
      newestMtime = mtime;
    }
  }
  return newest;
}

export function sniffImageMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  return null;
}

export function sniffThumbnailMimeType(bytes: Uint8Array): string {
  return sniffImageMime(bytes) ?? "application/octet-stream";
}

async function resolveThumbnail(kit: string, prefix: string): Promise<string | null> {
  if (!(await exists(kit))) return null;
  const name = findThumbnailFile(listDir(kit), prefix, kit);
  return name ? joinPath(kit, name) : null;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) die(`${name} is not set (add it to .env; see docs/social.md)`);
  return value;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

async function tokenRequest(body: Record<string, string>): Promise<{ access_token: string; refresh_token?: string }> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  let data: TokenResponse;
  try {
    data = (await response.json()) as TokenResponse;
  } catch {
    die(`token request failed (${response.status}): invalid JSON response`);
  }
  if (!response.ok || !data.access_token) {
    die(`token request failed (${response.status}): ${data.error_description ?? data.error ?? "no access_token"}`);
  }
  return { access_token: data.access_token, refresh_token: data.refresh_token };
}

async function readOneLineFromStdin(): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  const reader = Bun.stdin.stream().getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) text += decoder.decode(value, { stream: true });
      if (text.includes("\n")) break;
    }
  } catch {
    // Fall through with whatever was decoded before EOF/error.
  }
  text += decoder.decode();
  await reader.cancel().catch(() => undefined);
  return (text.split("\n")[0] ?? "").trim();
}

export async function authCommand(): Promise<void> {
  const clientId = requireEnv("YOUTUBE_CLIENT_ID");
  const clientSecret = requireEnv("YOUTUBE_CLIENT_SECRET");
  log("Open this URL, approve access, then paste the code (or full redirect URL) from the browser address bar:");
  log(buildAuthUrl(clientId));
  process.stdout.write("code: ");
  const answer = await readOneLineFromStdin();
  const pasted = answer.match(/[?&]code=([^&\s]+)/)?.[1] ?? answer;
  if (!pasted) die("no authorization code received");
  let code = pasted;
  try {
    code = decodeURIComponent(pasted);
  } catch {
    // Keep the pasted value as-is if it is not valid percent-encoding.
  }
  const tokens = await tokenRequest({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    grant_type: "authorization_code",
    redirect_uri: REDIRECT_URI,
  });
  if (!tokens.refresh_token) die("Google returned no refresh_token (force prompt=consent and retry)");
  const envPath = joinPath(ROOT, ".env");
  const current = (await exists(envPath)) ? await readText(envPath) : "";
  await writeText(envPath, upsertEnvValue(current, "YOUTUBE_REFRESH_TOKEN", tokens.refresh_token));
  log("saved    YOUTUBE_REFRESH_TOKEN to .env (value not shown)");
}

async function freshAccessToken(): Promise<string> {
  const data = await tokenRequest({
    client_id: requireEnv("YOUTUBE_CLIENT_ID"),
    client_secret: requireEnv("YOUTUBE_CLIENT_SECRET"),
    refresh_token: requireEnv("YOUTUBE_REFRESH_TOKEN"),
    grant_type: "refresh_token",
  });
  return data.access_token;
}

async function resumableUpload(accessToken: string, filePath: string, body: unknown): Promise<string> {
  const size = Bun.file(filePath).size;
  const init = await fetch(`${UPLOAD_URL}?uploadType=resumable&part=snippet,status`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Upload-Content-Type": "video/mp4",
      "X-Upload-Content-Length": String(size),
    },
    body: JSON.stringify(body),
  });
  const location = init.headers.get("location");
  if (!init.ok || !location) throw new Error(`upload init failed (${init.status}): ${await init.text()}`);
  const put = await fetch(location, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(size) },
    body: Bun.file(filePath),
  });
  let data: { id?: string; error?: { message?: string } };
  try {
    data = (await put.json()) as { id?: string; error?: { message?: string } };
  } catch {
    throw new Error(`upload failed (${put.status}): invalid JSON response`);
  }
  if (!put.ok || !data.id) throw new Error(`upload failed (${put.status}): ${data.error?.message ?? "no video id"}`);
  return data.id;
}

async function setThumbnail(accessToken: string, videoId: string, thumbPath: string): Promise<void> {
  const buffer = await Bun.file(thumbPath).arrayBuffer();
  const mime = sniffImageMime(new Uint8Array(buffer));
  if (!mime) {
    throw new Error(`thumbnail ${relativeToRoot(thumbPath)} is not JPEG or PNG (magic bytes unrecognised)`);
  }
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mime }), baseName(thumbPath));
  const response = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: form },
  );
  if (!response.ok) {
    const detail = (await response.text()).trim().slice(0, 500);
    throw new Error(`thumbnail upload failed for ${videoId} (${response.status})${detail ? `: ${detail}` : ""}`);
  }
}

function flagTrue(flags: Flags, key: string): boolean {
  return flags[key] === true || flags[key] === "true";
}

export async function uploadYouTube(episode: string, flags: Flags): Promise<void> {
  const epDir = await episodeDir(episode);
  const socialDir = socialDirOf(epDir);
  const metadataPath = joinPath(socialDir, "metadata.md");
  const manifestPath = joinPath(socialDir, "manifest.json");
  const privacy = flagTrue(flags, "private") ? "private" : flagTrue(flags, "public") ? "public" : "unlisted";
  const dryRun = flagTrue(flags, "dry-run");
  const force = flagTrue(flags, "force");
  const kit = kitDir(episode);

  let meta: EpisodeMetadata | null = null;
  let metaError: string | null = null;
  if (!(await exists(metadataPath))) {
    metaError = `missing ${metadataPath} (run prepare first)`;
  } else {
    try {
      meta = parseMetadata(await readText(metadataPath));
    } catch (error) {
      metaError = error instanceof Error ? error.message : String(error);
    }
  }
  if (metaError && !dryRun) die(metaError);
  if (metaError) warn(metaError);

  const storedManifest = await readJson<SocialManifest | null>(manifestPath, null);
  const manifestMissing = storedManifest === null;
  if (manifestMissing && !dryRun) die(`missing ${manifestPath} (run prepare first)`);
  if (manifestMissing) {
    warn(`missing manifest ${relativeToRoot(manifestPath)} (run prepare first); dry-run assumes no prior uploads`);
  }
  const manifest: SocialManifest = storedManifest ?? {
    episode,
    preparedAt: "",
    youtubeLongform: { file: "youtube-longform.mp4", videoId: null, url: null, privacy: null, thumbnailSet: false },
    youtubeShort: { file: "youtube-short.mp4", videoId: null, url: null, privacy: null, thumbnailSet: false },
    instagramReel: { file: "instagram-reel.mp4", postedUrl: null },
    carousel: { files: [], postedUrl: null },
  };

  const jobs = [
    {
      entry: manifest.youtubeLongform,
      label: "long-form",
      title: meta?.longformTitle ?? "(missing metadata)",
      description: meta?.longformDescription ?? "",
      thumbPrefix: "thumbnail-longform",
    },
    {
      entry: manifest.youtubeShort,
      label: "short",
      title: meta?.shortTitle ?? "(missing metadata)",
      description: meta?.shortDescription ?? "",
      thumbPrefix: "thumbnail-short",
    },
  ];
  const planned = [];
  for (const job of jobs) {
    const videoPath = joinPath(kit, job.entry.file);
    planned.push({
      ...job,
      videoPath,
      videoPresent: await exists(videoPath),
      thumbPath: await resolveThumbnail(kit, job.thumbPrefix),
    });
  }

  if (dryRun) {
    let uploads = 0;
    let thumbnailRetries = 0;
    for (const job of planned) {
      const alreadyUploaded = Boolean(job.entry.videoId) && !force;
      const needsThumbnailRetry = alreadyUploaded && job.entry.thumbnailSet !== true && Boolean(job.thumbPath);
      if (!alreadyUploaded) uploads += 1;
      if (needsThumbnailRetry) thumbnailRetries += 1;
      const action = alreadyUploaded
        ? needsThumbnailRetry
          ? "thumbnail retry (already uploaded)"
          : "skip (already uploaded)"
        : "upload";
      const videoState = job.videoPresent ? relativeToRoot(job.videoPath) : `missing (${relativeToRoot(job.videoPath)})`;
      const thumbState = job.thumbPath
        ? relativeToRoot(job.thumbPath)
        : `missing (${job.thumbPrefix}.* in ${relativeToRoot(kit)})`;
      log(`${action} ${job.entry.file}  privacy=${privacy}  title="${job.title}"  video=${videoState}  thumbnail=${thumbState}`);
      if (job.entry.videoId) log(`  already on YouTube: ${job.entry.url ?? job.entry.videoId}`);
    }
    if (thumbnailRetries > 0) {
      log(
        `dry-run quota estimate: ${uploads * 1650 + thumbnailRetries * 50} units (${uploads} video(s) x (1600 insert + 50 thumbnail) + ${thumbnailRetries} thumbnail-only retry(ies) x 50)`,
      );
    } else {
      log(`dry-run quota estimate: ${uploads * 1650} units (${uploads} video(s) x (1600 insert + 50 thumbnail))`);
    }
    log("dry-run no network calls were made and no YouTube env vars were required");
    return;
  }

  if (!meta) die(metaError ?? `missing ${metadataPath} (run prepare first)`);

  // Fail closed before any network/token work: both the video and a
  // prefix-resolved thumbnail must exist for every job we will upload.
  const missing: string[] = [];
  if (!(await exists(kit))) missing.push(`kit dir ${relativeToRoot(kit)} (run prepare first)`);
  for (const job of planned) {
    if (job.entry.videoId && !force) continue;
    if (!job.videoPresent) missing.push(`video ${relativeToRoot(job.videoPath)} (run prepare first)`);
    if (!job.thumbPath) missing.push(`thumbnail ${job.thumbPrefix}.* in ${relativeToRoot(kit)} (run prepare first)`);
  }
  if (missing.length) {
    for (const item of missing) warn(`missing: ${item}`);
    die(`cannot upload ${episode}: ${missing.length} asset(s) missing`);
  }

  // Preflight: sniff every thumbnail we are about to use before any token or
  // insert call, so an unrecognised format burns no quota.
  const unrecognised: string[] = [];
  for (const job of planned) {
    const needsThumbnail =
      !job.entry.videoId || force || (job.entry.thumbnailSet !== true && Boolean(job.thumbPath));
    if (!needsThumbnail || !job.thumbPath) continue;
    const bytes = new Uint8Array(await Bun.file(job.thumbPath).arrayBuffer());
    if (!sniffImageMime(bytes)) unrecognised.push(relativeToRoot(job.thumbPath));
  }
  if (unrecognised.length) {
    die(
      `thumbnail format not recognised (expected JPEG or PNG magic bytes): ${unrecognised.join(", ")}`,
    );
  }

  for (let index = 0; index < planned.length; index += 1) {
    const job = planned[index]!;
    if (job.entry.videoId && !force) {
      if (job.entry.thumbnailSet !== true && job.thumbPath) {
        try {
          const accessToken = await freshAccessToken();
          await setThumbnail(accessToken, job.entry.videoId, job.thumbPath);
          job.entry.thumbnailSet = true;
          await writeJson(manifestPath, manifest);
          log(`thumbnail set for ${job.entry.videoId}`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          warn(`THUMBNAIL RETRY FAILED for ${job.entry.videoId}: ${message}`);
          warn(`continuing without re-uploading ${job.entry.file}; re-run retries the thumbnail only`);
        }
        continue;
      }
      log(`skip    ${job.entry.file} already on YouTube (${job.entry.url})`);
      continue;
    }
    let uploadedId: string | null = null;
    try {
      const accessToken = await freshAccessToken();
      const body = buildVideoBody({ title: job.title, description: job.description, tags: meta.tags }, privacy);
      uploadedId = await resumableUpload(accessToken, job.videoPath, body);
      // Record the id before the thumbnail step so a thumbnail/quota failure
      // is resume-safe and never re-uploads a duplicate video.
      job.entry.videoId = uploadedId;
      job.entry.url = `https://youtu.be/${uploadedId}`;
      job.entry.privacy = privacy;
      job.entry.thumbnailSet = false;
      await writeJson(manifestPath, manifest);
      await setThumbnail(accessToken, uploadedId, job.thumbPath!);
      job.entry.thumbnailSet = true;
      await writeJson(manifestPath, manifest);
      log(`uploaded ${job.entry.file} -> ${job.entry.url} (${privacy})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const remaining = planned.filter((candidate, candidateIndex) => {
        if (candidateIndex < index) return false;
        if (candidateIndex === index) return !uploadedId;
        return !(candidate.entry.videoId && !force);
      }).length;
      warn(`stopping: ${message}`);
      warn(`remaining: ${remaining} video(s); manifest holds completed uploads — re-run resumes the rest`);
      if (uploadedId) {
        warn(`uploaded but thumbnail step did not finish: https://youtu.be/${uploadedId} (recorded in manifest; re-run retries the thumbnail only — the video will not be re-uploaded)`);
      }
      process.exit(1);
    }
  }
  log("done    publish from YouTube Studio when ready (uploads are unlisted by default)");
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
  if (command === "auth") {
    await authCommand();
    return;
  }
  if (command === "upload-youtube") {
    if (!episode) die("usage: bun run social -- upload-youtube <episode-id> [--dry-run] [--private|--public|--unlisted]");
    await uploadYouTube(episode, flags);
    return;
  }
  die("usage: bun run social -- prepare|carousel|auth|upload-youtube");
}

if (import.meta.main) {
  await main();
}

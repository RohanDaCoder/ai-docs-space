# Social Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prepare per-episode social kits (YouTube metadata, Instagram reel/carousel assets, checklists) and upload YouTube videos via API as unlisted, with Instagram handled manually from the kit.

**Architecture:** New `scripts/social.ts` (Bun/TypeScript, direct `fetch`, no Google SDK dependency) with three commands — `auth` (one-time OAuth, refresh token saved to `.env`), `prepare` (validate assets, scaffold/author kit text, assemble `social-out/<episode>/`), `carousel` (render `slides.md` to PNGs via a HyperFrames template + snapshot), and `upload-youtube` (resumable upload + thumbnails, manifest-tracked, resume-safe). Text kit files live committed under `episodes/<id>/social/`; binaries stay in gitignored `social-out/`.

**Tech Stack:** Bun 1.4.5, TypeScript strict (`bun check`), HyperFrames CLI 0.10.36 pinned (`bunx`), FFprobe for verification.

**Spec:** `docs/superpowers/specs/2026-12-15-social-upload-design.md` (commit `d4a7ef6`)

## Global Constraints

- Bun only (no npm/npx/pnpm/yarn); TypeScript only; **no new dependencies** (YouTube via direct `fetch`).
- No secrets in GitHub or commit history: tokens only in gitignored `.env`, never printed (log key names/lengths at most).
- YouTube uploads land **unlisted** by default; `--private`/`--public` override. Uploads are manual local commands only — no workflow changes.
- Prepare fails closed: every missing asset listed by name, nothing uploaded on partial metadata.
- Carousel: 1080×1350 (4:5), 4–8 slides (default 6: cover → 3 evidence → takeaway → end), Botanical Archive palette/type.
- Existing files are never overwritten by scaffolding: `metadata.md`/`slides.md` stubs are created only when absent.
- `social-out/` is gitignored; `episodes/<id>/social/` text + `manifest.json` are committed.
- No playback-speed, composition, cue, or TTS changes. Loudness/mastering unchanged.

## File Map

- Create: `scripts/social.ts` — all four commands + pure parsers/builders.
- Create: `tests/social.test.ts` — `bun:test` for pure helpers.
- Create: `templates/carousel/index.html`, `templates/carousel/hyperframes.json`, `templates/carousel/meta.json` — 1080×1350 slide template.
- Create (generated, committed): `episodes/2026-12-12-gta-6-30fps-city/social/metadata.md`, `slides.md`, `manifest.json`.
- Create: `docs/social.md`; Modify: `.gitignore` (`social-out/`), `.env.example` (YouTube keys), `AGENTS.md` (commands), `docs/platform-specs.md` (pointer).

---

### Task 1: social.ts foundation — parsers, env, manifest, prepare

**Files:**
- Create: `scripts/social.ts`
- Create: `tests/social.test.ts`
- Modify: `.gitignore` (add `social-out/`)

**Interfaces:**
- Consumes: `sectionBody`, `parseFrontMatter` from `./spec.ts`; `die`, `ensureDir`, `episodeDir`, `exists`, `humanBytes`, `joinPath`, `listDir`, `log`, `nowIso`, `parseArgs`, `readJson`, `readText`, `relativeToRoot`, `warn`, `writeJson`, `writeText`, `copyFile`, `type Flags` from `./lib.ts`.
- Produces (exact):
  - `interface EpisodeMetadata { longformTitle: string; longformDescription: string; shortTitle: string; shortDescription: string; tags: string[]; instagramCaption: string; communityPost: string }`
  - `interface Slide { headline: string; body: string; visual: string }`
  - `interface ManifestEntry { file: string; videoId: string | null; url: string | null; privacy: string | null }`
  - `interface SocialManifest { episode: string; preparedAt: string; youtubeLongform: ManifestEntry; youtubeShort: ManifestEntry; instagramReel: { file: string; postedUrl: string | null }; carousel: { files: string[]; postedUrl: string | null } }`
  - `parseMetadata(markdown: string): EpisodeMetadata` (throws listing missing fields)
  - `parseSlides(markdown: string): Slide[]` (throws unless 4–8 slides, each with Headline)
  - `upsertEnvValue(text: string, key: string, value: string): string`
  - `socialDir(epDir)`, `kitDir(episode): string` (absolute `social-out/<episode>` under ROOT)
  - `prepareEpisode(episode, flags): Promise<void>` (exported for Task 2 reuse), `carouselCommand(episode, flags)` and `authCommand/uploads` are Tasks 2–3 — in Task 1 their dispatch prints `not wired yet`.

- [ ] **Step 1: Write failing tests**

Create `tests/social.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import { parseMetadata, parseSlides, upsertEnvValue } from "../scripts/social.ts";

describe("parseMetadata", () => {
  const md = [
    "## YouTube long-form",
    "Title: GTA 6: The 30fps City",
    "Description:",
    "Line one.",
    "Line two.",
    "",
    "## YouTube Short",
    "Title: Why GTA 6 is locked at 30fps",
    "Description:",
    "One minute. One budget.",
    "",
    "## Tags",
    "gta 6, fps, optimization",
    "",
    "## Instagram caption",
    "The city is a budget. #gta6",
    "",
    "## Community post",
    "Which matters more: fidelity or fps?",
  ].join("\n");

  test("parses titles, descriptions, tags, captions", () => {
    const meta = parseMetadata(md);
    expect(meta.longformTitle).toBe("GTA 6: The 30fps City");
    expect(meta.longformDescription).toBe("Line one.\nLine two.");
    expect(meta.shortTitle).toBe("Why GTA 6 is locked at 30fps");
    expect(meta.tags).toEqual(["gta 6", "fps", "optimization"]);
    expect(meta.instagramCaption).toContain("#gta6");
    expect(meta.communityPost).toContain("fidelity or fps");
  });

  test("throws listing missing fields", () => {
    expect(() => parseMetadata("## Tags\nfps\n")).toThrow(/longformTitle/);
  });
});

describe("parseSlides", () => {
  test("parses 4 slides with fields", () => {
    const md = [1, 2, 3, 4]
      .map((n) => `## Slide ${n}\nHeadline: Head ${n}\nBody: Body ${n}\nVisual: note ${n}\n`)
      .join("\n");
    const slides = parseSlides(md);
    expect(slides).toHaveLength(4);
    expect(slides[1]).toEqual({ headline: "Head 2", body: "Body 2", visual: "note 2" });
  });

  test("rejects out-of-range counts and missing headlines", () => {
    expect(() => parseSlides("## Slide 1\nHeadline: Only\n")).toThrow(/4-8/);
    const bad = [1, 2, 3, 4].map((n) => `## Slide ${n}\nBody: no headline\n`).join("\n");
    expect(() => parseSlides(bad)).toThrow(/Headline/);
  });
});

describe("upsertEnvValue", () => {
  test("replaces existing and appends missing, preserving other keys", () => {
    expect(upsertEnvValue("A=1\nB=2\n", "B", "9")).toBe("A=1\nB=9\n");
    expect(upsertEnvValue("A=1\n", "C", "3")).toBe("A=1\nC=3\n");
    expect(upsertEnvValue("", "C", "3")).toBe("C=3\n");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test tests/social.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `scripts/social.ts` foundation**

```ts
import {
  ROOT,
  copyFile,
  die,
  ensureDir,
  episodeDir,
  exists,
  humanBytes,
  joinPath,
  log,
  nowIso,
  parseArgs,
  readJson,
  readText,
  relativeToRoot,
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
  const descriptionOf = (heading: string): string =>
    block(heading).replace(/^[\s\S]*?^Description:\s*\n/m, "").trim();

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

export function upsertEnvValue(text: string, key: string, value: string): string {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(text)) return text.replace(pattern, line);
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
  const { listFiles } = await import("./lib.ts");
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
  const longformVideo =
    (flags["video-longform"] as string | undefined) ??
    (await latestRender(episode, "longform-16x9"));
  const shortVideo =
    (flags["video-short"] as string | undefined) ??
    (await latestRender(episode, "short-01-9x16"));
  if (!longformVideo || !(await exists(longformVideo))) missing.push("long-form MP4 (renders/ or --video-longform)");
  if (!shortVideo || !(await exists(shortVideo))) missing.push("short MP4 (renders/ or --video-short)");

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

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const command = positional[0];
  const episode = positional[1];
  if (command === "prepare") {
    if (!episode) die("usage: bun run social -- prepare <episode-id> [--video-longform <path>] [--video-short <path>]");
    await prepareEpisode(episode, flags);
    return;
  }
  die("usage: bun run social -- prepare|carousel|auth|upload-youtube (carousel/auth/upload-youtube arrive in later tasks)");
}

if (import.meta.main) {
  await main();
}
```

Also add `social-out/` to `.gitignore` (under render artifacts): `social-out/`.

Note: `latestRender` dynamic-imports `listFiles` to keep the import block in Step 3 verbatim; instead add `listFiles` to the static import list from `./lib.ts` and drop the dynamic import. Either is acceptable if tests/typecheck pass — prefer the static import.

- [ ] **Step 4: Run tests + typecheck**

Run: `bun test tests/social.test.ts && bun check && bun run playbook lint`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/social.ts tests/social.test.ts .gitignore
git commit -m "feat(social): add prepare kit and social text parsers"
```

---

### Task 2: Carousel template + renderer + GTA kit content

**Files:**
- Create: `templates/carousel/index.html`, `templates/carousel/hyperframes.json`, `templates/carousel/meta.json`
- Modify: `scripts/social.ts` (add `carouselEpisode` + dispatch)
- Create (agent-authored, committed): `episodes/2026-12-12-gta-6-30fps-city/social/metadata.md`, `slides.md`, `manifest.json` (via prepare)

**Interfaces:**
- Consumes: `parseSlides` (Task 1), `episodeDir`, `kitDir`, `socialDirOf`, `capture`, `cliVersion` from `./lib.ts`.
- Produces: `carouselEpisode(episode: string): Promise<void>` — writes `social-out/<episode>/carousel/NN.png` (1080×1350) and updates `manifest.carousel.files`.

- [ ] **Step 1: Create the carousel template**

Read `templates/project/hyperframes.json` and mirror its shape into `templates/carousel/hyperframes.json` (same fields; `name: "carousel"` if the file carries one). Create `templates/carousel/meta.json`:

```json
{
  "id": "carousel",
  "name": "carousel",
  "createdAt": "2026-12-15T00:00:00.000Z"
}
```

Create `templates/carousel/index.html` (complete file):

```html
<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=1080, height=1350" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      @font-face {
        font-family: "Source Serif 4";
        src: url("assets/fonts/SourceSerif4-Variable.ttf") format("truetype");
        font-weight: 100 900;
        font-display: block;
      }
      @font-face {
        font-family: "Inter";
        src: url("assets/fonts/Inter-Variable.ttf") format("truetype");
        font-weight: 100 900;
        font-display: block;
      }
      @font-face {
        font-family: "JetBrains Mono";
        src: url("assets/fonts/JetBrainsMono-Variable.ttf") format("truetype");
        font-weight: 100 800;
        font-display: block;
      }
      :root {
        --ground: #152c2b;
        --ink: #eeeae2;
        --muted: #c9d3c6;
        --accent: #d2f87a;
      }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1080px; height: 1350px; overflow: hidden; background: var(--ground); color: var(--ink); }
      #root, #scene { position: relative; width: 1080px; height: 1350px; overflow: hidden; }
      .slide {
        position: absolute; inset: 0; padding: 84px 76px;
        display: flex; flex-direction: column;
        background: radial-gradient(700px 520px at 18% 8%, rgba(210,248,122,.10), transparent 65%), var(--ground);
      }
      .kicker { font-family: "JetBrains Mono", monospace; font-size: 24px; letter-spacing: .22em; color: var(--accent); text-transform: uppercase; }
      .headline { font-family: "Source Serif 4", serif; font-weight: 400; font-size: 92px; line-height: 1.02; letter-spacing: -.02em; margin-top: 40px; }
      .body { font-family: "Inter", sans-serif; font-size: 38px; line-height: 1.45; color: var(--muted); margin-top: 36px; max-width: 88%; }
      .rule { width: 180px; height: 4px; background: var(--accent); margin-top: 48px; }
      .pagenum { position: absolute; right: 76px; bottom: 56px; font-family: "JetBrains Mono", monospace; font-size: 24px; color: var(--muted); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-width="1080" data-height="1350" data-fps="30">
      <div id="scene"></div>
    </div>
    <script type="application/json" id="slides-data">__SLIDES_JSON__</script>
    <script>
      const SLIDES = JSON.parse(document.getElementById("slides-data").textContent || "[]");
      const scene = document.getElementById("scene");
      const tl = gsap.timeline({ paused: true });
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
      SLIDES.forEach(function (slide, i) {
        const el = document.createElement("div");
        el.className = "clip slide";
        el.id = "slide-" + (i + 1);
        el.dataset.start = String(i * 2);
        el.dataset.duration = "2";
        el.dataset.trackIndex = "1";
        el.innerHTML =
          '<div class="kicker">AI Docs Space</div>' +
          '<h1 class="headline"></h1>' +
          '<p class="body"></p>' +
          '<div class="rule"></div>' +
          '<div class="pagenum">' + (i + 1) + " / " + SLIDES.length + "</div>";
        el.querySelector(".headline").textContent = slide.headline;
        el.querySelector(".body").textContent = slide.body;
        scene.appendChild(el);
        tl.from(el, { opacity: 0, y: 24, duration: 0.4, ease: "power2.out" }, i * 2);
      });
      const last = SLIDES.length * 2;
      const root = document.getElementById("root");
      root.dataset.duration = String(last);
      tl.seek(0);
    </script>
  </body>
</html>
```

Note for the implementer: `prompt` fields above (`headline`/`body`) are set via `textContent` after construction — never inject slide text via `innerHTML`. If HyperFrames lint objects to building clips in JS, fall back to generating static slide divs in `carouselEpisode` (template string per slide) — decide from the first `snapshot`/`check` result and note it in the report.

- [ ] **Step 2: Add `carouselEpisode` to `scripts/social.ts`**

Insert before `main` and add dispatch `else if (command === "carousel")`:

```ts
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
  await writeText(joinPath(buildDir, "index.html"), template.replace("__SLIDES_JSON__", json));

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

  const { listFiles, removePath } = await import("./lib.ts");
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
  if (!manifest) die(`missing ${manifestPath} (run prepare first)`);
  manifest.carousel.files = names;
  await writeJson(manifestPath, manifest);
  log(`carousel ${episode}  ${names.length} slide(s) -> ${relativeToRoot(outDir)}`);
}
```

- [ ] **Step 3: Author GTA kit text (agent work, committed)**

In `episodes/2026-12-12-gta-6-30fps-city/social/` write real `metadata.md` and `slides.md` from `BRIEF.md`, `research.md`, `scripts/longform.md` + `short-01.md`, `credits.md`, and `retro.md` (chapter timestamps from the retimed scene durations in the retro VO addendum: cumulative mm:ss). Requirements: `Title:` lines present, descriptions non-empty, tags ≥5, IG caption with hashtags, community post question. Slides: 6 slides, headlines ≤7 words where possible, body ≤2 short lines — no overflow at 92px/38px in a 1080×1350 frame.

- [ ] **Step 4: Prepare (with real assets), render carousel, eyeball**

GTA thumbnails currently have prompts but may lack generated images: if `prepare` reports missing thumbnails, generate them from the `thumbnail.md` prompts with the available image tool, save at the `image:` paths, set `status: ready` in both `thumbnail.md` files.
Video inputs: use the latest local draft renders in `renders/` via the default search, or pass `--video-longform/--video-short`.

Run:
```bash
bun run social -- prepare 2026-12-12-gta-6-30fps-city
bun run social -- carousel 2026-12-12-gta-6-30fps-city
```
Expected: kit assembled; 6 PNGs in `social-out/.../carousel/`. Read at least slides 1, 3, 6 as images — no overflow/clipping, legible, preset colors. Adjust slide text or template font sizes if needed (template edits allowed; slides text edits allowed).

- [ ] **Step 5: Gates + commit**

Run: `bun check && bun run playbook lint && bun test tests/social.test.ts && bun run tts -- check 2026-12-12-gta-6-30fps-city longform-16x9 && bun run ci -- verify-files 2026-12-12-gta-6-30fps-city`
Expected: all pass.

```bash
git add scripts/social.ts templates/carousel episodes/2026-12-12-gta-6-30fps-city/social/metadata.md episodes/2026-12-12-gta-6-30fps-city/social/slides.md episodes/2026-12-12-gta-6-30fps-city/social/manifest.json episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/thumbnail.md episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/thumbnail.md
git commit -m "feat(social): add carousel renderer and GTA social kit"
```
(Thumbnail files themselves, if generated under `project/assets/img/`, are committed too — add their exact paths.)

---

### Task 3: YouTube auth + upload

**Files:**
- Modify: `scripts/social.ts` (add `authCommand`, `uploadYouTube`, dispatch)

**Interfaces:**
- Consumes: `parseMetadata`, `kitDir`, `socialDirOf`, manifest types (Task 1); env keys `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`.
- Produces:
  - `buildAuthUrl(clientId: string): string`
  - `buildVideoBody(meta: {title, description, tags}, privacy: string): unknown` (exact object below)
  - `uploadYouTube(episode: string, flags: Flags): Promise<void>` handling dry-run/skip/quota-stop/manifest updates.

- [ ] **Step 1: Add unit tests for builders**

Append to `tests/social.test.ts`:

```ts
import { buildAuthUrl, buildVideoBody } from "../scripts/social.ts";

describe("buildAuthUrl", () => {
  test("requests offline youtube.upload scope", () => {
    const url = buildAuthUrl("cid123");
    expect(url).toContain("accounts.google.com/o/oauth2/v2/auth");
    expect(url).toContain("client_id=cid123");
    expect(url).toContain(encodeURIComponent("https://www.googleapis.com/auth/youtube.upload"));
    expect(url).toContain("access_type=offline");
    expect(url).toContain("prompt=consent");
  });
});

describe("buildVideoBody", () => {
  test("builds snippet+status with category 28", () => {
    const body = buildVideoBody({ title: "T", description: "D", tags: ["a", "b"] }, "unlisted") as {
      snippet: { title: string; categoryId: string; defaultLanguage: string };
      status: { privacyStatus: string; madeForKids: boolean };
    };
    expect(body.snippet.title).toBe("T");
    expect(body.snippet.categoryId).toBe("28");
    expect(body.snippet.defaultLanguage).toBe("en");
    expect(body.status.privacyStatus).toBe("unlisted");
    expect(body.status.madeForKids).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify fail/pass appropriately**

Run: `bun test tests/social.test.ts`
Expected: new tests FAIL (exports missing) before implementation.

- [ ] **Step 3: Implement auth + upload in `scripts/social.ts`**

Add imports: `capture` not needed; use global `fetch`. Append:

```ts
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos";

export function buildAuthUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: "http://127.0.0.1:8765",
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
    status: { privacyStatus: privacy, madeForKids: false, selfDeclaredMadeForKids: false },
  };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) die(`${name} is not set (add it to .env; see docs/social.md)`);
  return value!;
}

async function tokenRequest(body: Record<string, string>): Promise<{ access_token?: string; refresh_token?: string }> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const data = (await response.json()) as { access_token?: string; refresh_token?: string; error?: string };
  if (!response.ok || !data.access_token) {
    // A refresh response may carry only a new access token.
    if (!data.refresh_token) die(`token request failed (${response.status}): ${data.error ?? "no access_token"}`);
  }
  return data;
}

export async function authCommand(): Promise<void> {
  const clientId = requireEnv("YOUTUBE_CLIENT_ID");
  const clientSecret = requireEnv("YOUTUBE_CLIENT_SECRET");
  log("Open this URL, approve access, then paste the code (or full redirect URL) from the browser address bar:");
  log(buildAuthUrl(clientId));
  process.stdout.write("code: ");
  const answer = await new Promise<string>((resolve) => {
    // stdin one-line read via Bun stdin stream
    const chunks: Uint8Array[] = [];
    const reader = Bun.stdin.stream().getReader();
    void (async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        if (value.includes(10)) break;
      }
      resolve(new TextDecoder().decode(Buffer.concat(chunks.map((c) => Uint8Array.from(c as unknown as Iterable<number>))))).trim());
    })();
  });
  const code = answer.match(/[?&]code=([^&\s]+)/)?.[1] ?? answer;
  if (!code) die("no authorization code received");
  const tokens = await tokenRequest({
    client_id: clientId,
    client_secret: clientSecret,
    code: decodeURIComponent(code),
    grant_type: "authorization_code",
    redirect_uri: "http://127.0.0.1:8765",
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
  return data.access_token!;
}

async function resumableUpload(
  accessToken: string,
  filePath: string,
  body: unknown,
): Promise<string> {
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
  if (!init.ok || !location) die(`upload init failed (${init.status}): ${await init.text()}`);
  const put = await fetch(location, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(size) },
    body: Bun.file(filePath),
  });
  const data = (await put.json()) as { id?: string; error?: { message?: string } };
  if (!put.ok || !data.id) die(`upload failed (${put.status}): ${data.error?.message ?? "no video id"}`);
  return data.id;
}

async function setThumbnail(accessToken: string, videoId: string, thumbPath: string): Promise<void> {
  const form = new FormData();
  const bytes = await Bun.file(thumbPath).arrayBuffer();
  form.append("file", new Blob([bytes], { type: "image/jpeg" }), "thumbnail.jpg");
  const response = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: form },
  );
  if (!response.ok) die(`thumbnail upload failed for ${videoId} (${response.status})`);
}

export async function uploadYouTube(episode: string, flags: Flags): Promise<void> {
  const epDir = await episodeDir(episode);
  const socialDir = socialDirOf(epDir);
  const metadataPath = joinPath(socialDir, "metadata.md");
  const manifestPath = joinPath(socialDir, "manifest.json");
  if (!(await exists(metadataPath))) die(`missing ${metadataPath} (run prepare first)`);
  const meta = parseMetadata(await readText(metadataPath));
  const manifest = await readJson<SocialManifest | null>(manifestPath, null);
  if (!manifest) die(`missing ${manifestPath} (run prepare first)`);

  const privacy = String(flags.private ? "private" : flags.public ? "public" : "unlisted");
  const dryRun = Boolean(flags["dry-run"]);
  const force = Boolean(flags.force);
  const kit = kitDir(episode);

  const jobs = [
    { entry: manifest.youtubeLongform, title: meta.longformTitle, description: meta.longformDescription, thumb: joinPath(kit, "thumbnail-longform.jpg") },
    { entry: manifest.youtubeShort, title: meta.shortTitle, description: meta.shortDescription, thumb: joinPath(kit, "thumbnail-short.jpg") },
  ];

  if (dryRun) {
    for (const job of jobs) {
      const action = job.entry.videoId && !force ? "skip (already uploaded)" : "upload";
      log(`${action} ${job.entry.file}  privacy=${privacy}  title="${job.title}"`);
    }
    log(`dry-run quota estimate: ${jobs.length * 1650} units (1600 insert + 50 thumbnail per video)`);
    return;
  }

  const accessToken = await freshAccessToken();
  for (const job of jobs) {
    if (job.entry.videoId && !force) {
      log(`skip    ${job.entry.file} already on YouTube (${job.entry.url})`);
      continue;
    }
    try {
      const body = buildVideoBody({ title: job.title, description: job.description, tags: meta.tags }, privacy);
      const id = await resumableUpload(accessToken, joinPath(kit, job.entry.file), body);
      await setThumbnail(accessToken, id, job.thumb);
      job.entry.videoId = id;
      job.entry.url = `https://youtu.be/${id}`;
      job.entry.privacy = privacy;
      await writeJson(manifestPath, manifest);
      log(`uploaded ${job.entry.file} -> ${job.entry.url} (${privacy})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      warn(`stopping: ${message}`);
      warn("manifest holds completed uploads; re-run resumes the rest");
      process.exit(1);
    }
  }
  log("done    publish from YouTube Studio when ready (uploads are unlisted by default)");
}
```

Wire dispatch in `main`: `auth` (no episode arg) and `upload-youtube <episode>`. Update usage error to list all four commands. Fix the stdin-reading snippet if `Buffer.concat` typing fights `bun check` — simplest typed alternative: accumulate strings via `Bun.stdin.text()` whole-read is interactive-hostile; keep a `TextDecoder` streaming decode per chunk and resolve on newline.

Known trap to avoid: `selfDeclaredMadeForKids` is a valid `status` field; omit it if the API/types reject — the dry-run/tests do not call the API, so correctness is judged by the operator's first real run; note that in the report.

- [ ] **Step 4: Verify**

Run: `bun test tests/social.test.ts && bun check && bun run playbook lint`
Run: `bun run social -- upload-youtube 2026-12-12-gta-6-30fps-city --dry-run` **without** any YouTube env vars set (unset in that shell) — must print the plan and exit 0.
Expected: tests pass; dry-run works token-free; no network calls in dry-run (code inspection: token fetched only after dry-run early return).

- [ ] **Step 5: Commit**

```bash
git add scripts/social.ts tests/social.test.ts
git commit -m "feat(social): add YouTube auth and unlisted upload"
```

---

### Task 4: Docs, env example, end-to-end dry runs

**Files:**
- Create: `docs/social.md`
- Modify: `.env.example`, `AGENTS.md`, `docs/platform-specs.md`

- [ ] **Step 1: `.env.example`**

Append after `SPEECHIFY_API_KEY=`:

```dotenv
# YouTube Data API (bun run social -- auth). Never log the values.
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
YOUTUBE_REFRESH_TOKEN=
```

- [ ] **Step 2: `docs/social.md`**

```markdown
# Social uploads

Hybrid distribution: YouTube uploads via API, Instagram via prepared manual
packages. Spec: `docs/superpowers/specs/2026-12-15-social-upload-design.md`.

## One-time YouTube setup

1. Create/select a project at console.cloud.google.com.
2. Enable **YouTube Data API v3**.
3. OAuth consent screen: External, scopes `youtube.upload`; add your Google
   account as a test user while the app is in Testing.
4. Credentials: OAuth client ID (Desktop app). Copy ID + secret into `.env`
   as `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET`.
5. Run `bun run social -- auth`, approve, paste the code. The refresh token is
   saved to `.env` automatically.

Caveats:

- Testing-mode refresh tokens expire after 7 days — re-run `auth`. Publishing
  the app to Production removes expiry but may trigger Google verification.
- Default quota is 10,000 units/day; one video costs 1,600 (insert) + 50
  (thumbnail). Two videos per episode fits comfortably; quota errors stop the
  run cleanly and resume from the manifest.

## Per-episode flow

```bash
bun run social -- prepare <episode-id>     # validate assets, scaffold text, build kit
# agent/operator fills episodes/<id>/social/metadata.md + slides.md
bun run social -- carousel <episode-id>    # render carousel PNGs
bun run social -- upload-youtube <episode-id> --dry-run
bun run social -- upload-youtube <episode-id>   # unlisted by default
```

Then follow `social-out/<episode-id>/checklist.md` for Instagram (reel +
carousel + community post), and record posted URLs in
`episodes/<id>/social/manifest.json`.

## Rules

- Uploads are manual local commands; no tokens in GitHub, no CI uploading.
- Videos land unlisted — publish from YouTube Studio after preview.
- `social-out/` is local-only (gitignored); text kit + manifest are committed.
```

- [ ] **Step 3: AGENTS.md + platform-specs pointer**

- `AGENTS.md` Commands: add after thumbnail lines:
  `bun run social -- prepare <episode-id>`, `bun run social -- upload-youtube <episode-id>`.
- `docs/platform-specs.md` Metadata section: append sentence: "Upload preparation and YouTube publishing live in `docs/social.md` (`bun run social`)."

- [ ] **Step 4: End-to-end dry runs + gates**

Run:
```bash
bun check && bun run playbook lint && bun test tests/social.test.ts tests/captions.test.ts
bun run ci -- verify-files 2026-12-12-gta-6-30fps-city
bun run social -- prepare 2026-12-12-gta-6-30fps-city   # kit already built in Task 2; must succeed idempotently without clobbering authored metadata/slides
bun run social -- upload-youtube 2026-12-12-gta-6-30fps-city --dry-run
```
Expected: all pass; prepare re-run preserves authored text files (diff only in manifest timestamps/kit copies); dry-run prints plan token-free.

- [ ] **Step 5: Commit**

```bash
git add docs/social.md .env.example AGENTS.md docs/platform-specs.md scripts/social.ts
git commit -m "docs(social): document YouTube setup and upload flow"
```

---

## Self-Review Notes

- Spec coverage: auth+7-day caveat → Task 3 + Task 4 docs; prepare validation/scaffolding/kit/manifest → Task 1; carousel template+snapshot+slides contract → Task 2; upload unlisted/resumable/thumbnail/resume/quota-stop → Task 3; manual IG checklist → Task 1 checklist + Task 4 docs; env keys → Task 4; verification (dry-run token-free, eyeball PNGs, gates) → Tasks 2–4. ✔
- Type consistency: `Cue`/`parseCues` untouched; social types defined once in Task 1 and consumed verbatim in Tasks 2–3 (`SocialManifest`, `ManifestEntry`, `Slide`, `EpisodeMetadata`). ✔
- No placeholders: stub texts are literal template strings in code (authored content replaces them in Task 2 Step 3 for GTA specifically); every command has expected output. ✔

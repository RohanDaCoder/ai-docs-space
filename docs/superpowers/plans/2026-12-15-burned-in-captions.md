# Burned-in Captions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate burned-in, cue-level pill captions for the GTA cuts from the existing VO timing data, via a reusable `bun run captions` generator.

**Architecture:** A new TypeScript generator (`scripts/captions.ts`) reads `tts/cues.md` (via `parseCues`) and the timed VO `<audio>` clips already in each root `project/index.html`, strips expression tags, and injects one caption `<div class="clip">` per cue plus a managed `<style>` block between HTML comment markers. Regeneration replaces the marked regions wholesale (idempotent). Per-aspect layout constants (bottom offset, max-width, font size) live in one object the implementer tunes against QA overlap reports.

**Tech Stack:** Bun 1.4.5, TypeScript (strict, `bun check`), HyperFrames CLI 0.10.36 (pinned, via `bunx`), FFmpeg/FFprobe for verification frames.

**Spec:** `docs/superpowers/specs/2026-12-15-burned-in-captions-design.md` (commit `4b4ddc1`)

## Global Constraints

- Bun only (no npm/npx/pnpm/yarn); TypeScript only; no new dependencies.
- Captions are burned-in cue-level blocks: one per cue, exact clip timing, hard cuts in/out, no GSAP animation in v1 (never animate the `.clip` element itself).
- Pill style: `background: rgba(10,10,11,.82)`, white bold Inter (stack includes `"Noto Sans Bengali", "Noto Serif Bengali"` fallbacks), `border-radius: 22px`, centered text.
- Long-form: 36px weight 700, max-width 68%, bottom 72px. Short: 46px weight 800, max-width 84%, container bottom at the y=1248 safe line (`bottom: 672px` at 1920 height).
- Track indexes: graphics 1, VO audio 2, captions 3. Score untouched.
- Fail closed: any cue/clip without a partner aborts with names listed; no partial writes.
- No audio regeneration, no cue text/status changes (`status: draft` stays), no composition scene-text edits, no PLAYBOOK changes.
- The 1.3× speed pass needs no caption changes (uniform post-render scale).
- Long-form `composition_file_too_large` warning is pre-existing and explicitly accepted; target is 0 errors both cuts.

## File Map

- Create: `scripts/captions.ts` — pure helpers (`parseAudioClips`, `stripExpressionTags`, `escapeHtml`, `captionStyle`, `captionBlock`, `injectCaptions`) + CLI `main`.
- Create: `tests/captions.test.ts` — `bun:test` unit tests for the pure helpers.
- Modify: `package.json` — add `"captions": "bun scripts/captions.ts"` script.
- Modify: `episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/project/index.html` — generated style + caption regions (via generator only, never by hand).
- Modify: `episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/project/index.html` — same.
- Create: `docs/captions.md` — usage/design doc.
- Modify: `AGENTS.md` (Commands list: add captions line), `docs/tts.md` (Manual conversion: one pointer sentence after the copy-page paragraph).

---

### Task 1: Captions generator core + tests

**Files:**
- Create: `scripts/captions.ts`
- Create: `tests/captions.test.ts`

**Interfaces:**
- Consumes: `parseCues` + `Cue` type from `./tts.ts`; `die`, `episodeDir`, `exists`, `joinPath`, `log`, `parseArgs`, `readJson`, `readText`, `writeText`, `type Flags` from `./lib.ts`.
- Produces (exact signatures later tasks rely on):
  - `interface AudioClipTiming { src: string; start: number; duration: number }`
  - `parseAudioClips(html: string): AudioClipTiming[]` — VO clips only (`src` basename matches a cue is checked in `captionBlock`; here: `src` containing `/vo/`)
  - `stripExpressionTags(text: string): string`
  - `escapeHtml(text: string): string`
  - `captionStyle(portrait: boolean): string` — full `<style id="captions-style">…</style>` block
  - `captionBlock(cues: Cue[], clips: AudioClipTiming[], portrait: boolean): string` — throws `Error` listing unmatched names
  - `injectCaptions(html: string, style: string, block: string): string` — marker-aware, idempotent
  - `CAPTION_LAYOUT` constant: `{ landscape: { bottom: 72, maxWidth: 68, fontSize: 36, weight: 700 }, portrait: { bottom: 672, maxWidth: 84, fontSize: 46, weight: 800 } }`

- [ ] **Step 1: Write the failing tests**

Create `tests/captions.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import {
  captionBlock,
  captionStyle,
  injectCaptions,
  parseAudioClips,
  stripExpressionTags,
  type AudioClipTiming,
} from "../scripts/captions.ts";
import type { Cue } from "../scripts/tts.ts";

const cue = (id: string, audio: string, text: string): Cue => ({
  id,
  audio,
  style: "narration",
  expression: "none",
  section: "Test",
  text,
});

describe("parseAudioClips", () => {
  test("extracts VO clips regardless of attribute order, ignores score", () => {
    const html = [
      `<audio data-track-index="2" src="assets/vo/s001_en.wav" data-duration="9.99" data-start="13"></audio>`,
      `<audio src="assets/audio/score-longform.mp3" data-duration="422"></audio>`,
      `<audio data-start="22.99" src="assets/vo/s002_en.mp3" data-duration="5"></audio>`,
    ].join("\n");
    expect(parseAudioClips(html)).toEqual([
      { src: "assets/vo/s001_en.wav", start: 13, duration: 9.99 },
      { src: "assets/vo/s002_en.mp3", start: 22.99, duration: 5 },
    ]);
  });
});

describe("stripExpressionTags", () => {
  test("removes tags and collapses whitespace", () => {
    expect(stripExpressionTags("hello <short pause>  world <sighs> again")).toBe("hello world again");
  });
});

describe("captionBlock", () => {
  const clips: AudioClipTiming[] = [
    { src: "assets/vo/s001_en.mp3", start: 0, duration: 4 },
    { src: "assets/vo/s002_en.mp3", start: 4, duration: 6 },
  ];

  test("emits one clip per cue with stripped, escaped text on track 3", () => {
    const block = captionBlock(
      [cue("s001", "s001_en.mp3", "Hello <short pause> & welcome"), cue("s002", "s002_en.mp3", "Second line")],
      clips,
      false,
    );
    expect(block).toContain('data-start="0" data-duration="4" data-track-index="3"');
    expect(block).toContain('data-start="4" data-duration="6"');
    expect(block).toContain("Hello &amp; welcome");
    expect(block).not.toContain("<short pause>");
  });

  test("throws and lists unmatched names in both directions", () => {
    expect(() =>
      captionBlock([cue("s001", "s001_en.mp3", "Hi")], [...clips, { src: "assets/vo/s003_en.mp3", start: 10, duration: 2 }], false),
    ).toThrow(/s003_en\.mp3/);
    expect(() => captionBlock([cue("s009", "s009_en.mp3", "Hi")], clips, false)).toThrow(/s009_en\.mp3/);
  });
});

describe("captionStyle", () => {
  test("portrait uses safe-line bottom and 46px", () => {
    const style = captionStyle(true);
    expect(style).toContain("bottom:672px");
    expect(style).toContain("font-size:46px");
    expect(style).toContain("max-width:84%");
  });

  test("landscape uses 72px bottom and 36px", () => {
    const style = captionStyle(false);
    expect(style).toContain("bottom:72px");
    expect(style).toContain("font-size:36px");
    expect(style).toContain("max-width:68%");
  });
});

describe("injectCaptions", () => {
  const html = `<html><head><title>x</title></head><body><div id="scene"><audio src="assets/vo/s001_en.mp3" data-start="0" data-duration="4"></audio></div></body></html>`;

  test("inserts style before </head> and block after last VO audio; idempotent", () => {
    const once = injectCaptions(html, captionStyle(false), captionBlock([cue("s001", "s001_en.mp3", "Hi")], [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }], false));
    const twice = injectCaptions(once, captionStyle(false), captionBlock([cue("s001", "s001_en.mp3", "Hi")], [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }], false));
    expect(twice).toBe(once);
    expect(once).toContain(`id="captions-style"`);
    expect(once).toContain(`class="clip caption"`);
    expect(once.indexOf(`id="captions-style"`)).toBeLessThan(once.indexOf("</head>"));
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test tests/captions.test.ts`
Expected: FAIL — module `../scripts/captions.ts` not found.

- [ ] **Step 3: Implement `scripts/captions.ts` core (pure helpers)**

Create `scripts/captions.ts` with exactly these exports and this CLI stub (Task 2 fills `main`):

```ts
import {
  die,
  episodeDir,
  exists,
  joinPath,
  log,
  parseArgs,
  readJson,
  readText,
  writeText,
  type Flags,
} from "./lib.ts";
import { parseCues, type Cue } from "./tts.ts";

export const CAPTION_LAYOUT = {
  landscape: { bottom: 72, maxWidth: 68, fontSize: 36, weight: 700 },
  portrait: { bottom: 672, maxWidth: 84, fontSize: 46, weight: 800 },
} as const;

export interface AudioClipTiming {
  src: string;
  start: number;
  duration: number;
}

export function parseAudioClips(html: string): AudioClipTiming[] {
  const clips: AudioClipTiming[] = [];
  for (const match of html.matchAll(/<audio\b[^>]*>/g)) {
    const tag = match[0];
    const src = tag.match(/\bsrc="([^"]+)"/)?.[1] ?? "";
    if (!src.includes("/vo/")) continue;
    const start = Number(tag.match(/\bdata-start="([\d.]+)"/)?.[1] ?? Number.NaN);
    const duration = Number(tag.match(/\bdata-duration="([\d.]+)"/)?.[1] ?? Number.NaN);
    if (!Number.isFinite(start) || !Number.isFinite(duration)) continue;
    clips.push({ src, start, duration });
  }
  return clips;
}

export function stripExpressionTags(text: string): string {
  return text.replace(/<[^<>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function captionStyle(portrait: boolean): string {
  const layout = portrait ? CAPTION_LAYOUT.portrait : CAPTION_LAYOUT.landscape;
  return [
    "<!-- captions-style:start -->",
    '<style id="captions-style">',
    `.caption{position:absolute;left:0;right:0;bottom:${layout.bottom}px;display:flex;justify-content:center;pointer-events:none}`,
    `.caption-pill{background:rgba(10,10,11,.82);color:#fff;font-family:"Inter","Noto Sans Bengali","Noto Serif Bengali",sans-serif;font-weight:${layout.weight};font-size:${layout.fontSize}px;line-height:1.35;text-align:center;padding:14px 26px;border-radius:22px;max-width:${layout.maxWidth}%}`,
    "</style>",
    "<!-- captions-style:end -->",
  ].join("\n");
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function captionBlock(cues: Cue[], clips: AudioClipTiming[], portrait: boolean): string {
  void portrait;
  const byAudio = new Map(cues.map((cue) => [cue.audio, cue]));
  const seen = new Set<string>();
  const lines: string[] = ["<!-- captions:start -->"];
  for (const clip of clips) {
    const name = baseName(clip.src);
    const cue = byAudio.get(name);
    if (!cue) throw new Error(`audio clip has no cue: ${name}`);
    seen.add(name);
    const text = escapeHtml(stripExpressionTags(cue.text));
    lines.push(
      `<div class="clip caption" data-start="${clip.start}" data-duration="${clip.duration}" data-track-index="3"><span class="caption-pill">${text}</span></div>`,
    );
  }
  const unmatched = cues.filter((cue) => !seen.has(cue.audio)).map((cue) => cue.audio);
  if (unmatched.length) throw new Error(`cues without audio clips: ${unmatched.join(", ")}`);
  lines.push("<!-- captions:end -->");
  return lines.join("\n");
}

function replaceRegion(html: string, start: string, end: string, block: string): string | null {
  const head = html.indexOf(start);
  const tail = html.indexOf(end, head);
  if (head === -1 || tail === -1) return null;
  return `${html.slice(0, head)}${block}${html.slice(tail + end.length)}`;
}

export function injectCaptions(html: string, style: string, block: string): string {
  let out = replaceRegion(html, "<!-- captions-style:start -->", "<!-- captions-style:end -->", style);
  if (!out) {
    if (!html.includes("</head>")) throw new Error("index.html has no </head> for captions style");
    out = html.replace("</head>", `${style}\n</head>`);
  }

  const replaced = replaceRegion(out, "<!-- captions:start -->", "<!-- captions:end -->", block);
  if (replaced) return replaced;

  let insertAt = -1;
  for (const match of out.matchAll(/<audio\b[^>]*>(?:<\/audio>)?/g)) {
    const src = match[0].match(/\bsrc="([^"]+)"/)?.[1] ?? "";
    if (src.includes("/vo/")) insertAt = match.index + match[0].length;
  }
  if (insertAt === -1) throw new Error("no VO <audio> clips found to anchor captions");
  return `${out.slice(0, insertAt)}\n${block}${out.slice(insertAt)}`;
}

async function main(_flags: Flags): Promise<void> {
  die("captions CLI not wired yet (Task 2)");
}

if (import.meta.main) {
  const { flags } = parseArgs(process.argv.slice(2));
  await main(flags);
}
```

Note: `parseAudioClips` uses `src.includes("/vo/")` — the root index uses `src="assets/vo/…"` so this matches; the test uses the same form. If the real index differs, fix the filter to `src.startsWith("assets/vo/")` in both places and keep the test green by using that form there too.

- [ ] **Step 4: Run tests + typecheck**

Run: `bun test tests/captions.test.ts && bun check`
Expected: all tests PASS; `✓ No type errors`.

- [ ] **Step 5: Commit**

```bash
git add scripts/captions.ts tests/captions.test.ts
git commit -m "feat(captions): add caption block generator core"
```

---

### Task 2: CLI wiring, apply to GTA cuts, QA placement loop, docs

**Files:**
- Modify: `scripts/captions.ts` (`main` only)
- Modify: `package.json` (add `captions` script)
- Modify (generated only): both GTA root `project/index.html` files
- Create: `docs/captions.md`
- Modify: `AGENTS.md` (Commands list), `docs/tts.md` (Manual conversion pointer)

**Interfaces:**
- Consumes: all Task 1 exports; `cut.json` (`width`/`height`) via `readJson` to pick portrait.
- Produces: `bun run captions -- <episode-id> <cut> [--dry-run]`; generated caption regions in both GTA indexes.

- [ ] **Step 1: Wire the CLI in `scripts/captions.ts`**

Replace the `main` stub with:

```ts
async function main(flags: Flags): Promise<void> {
  const { positional } = parseArgs(process.argv.slice(2));
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run captions -- <episode-id> <cut> [--dry-run]");

  const epDir = await episodeDir(episode);
  const cutDir = joinPath(epDir, "cuts", cut);
  const project = joinPath(cutDir, "project");
  const indexPath = joinPath(project, "index.html");
  const cuesPath = joinPath(cutDir, "tts", "cues.md");
  if (!(await exists(indexPath))) die(`missing ${indexPath}`);
  if (!(await exists(cuesPath))) die(`missing ${cuesPath} (run bun run tts -- init first)`);

  const meta = await readJson<{ width?: number; height?: number }>(joinPath(cutDir, "cut.json"), {});
  const portrait = (meta.height ?? 0) > (meta.width ?? 0);

  const cues = parseCues(await readText(cuesPath));
  if (!cues.length) die(`no cues in ${cuesPath}`);

  const html = await readText(indexPath);
  const clips = parseAudioClips(html);
  if (!clips.length) die(`no VO audio clips in ${indexPath}`);

  let block: string;
  try {
    block = captionBlock(cues, clips, portrait);
  } catch (error) {
    die(error instanceof Error ? error.message : String(error));
  }
  const next = injectCaptions(html, captionStyle(portrait), block);

  if (flags["dry-run"]) {
    log(`dry-run ${episode}/${cut}  ${clips.length} caption(s)  ${portrait ? "portrait" : "landscape"}`);
    return;
  }
  if (next === html) {
    log(`captions ${episode}/${cut}  already up to date (${clips.length})`);
    return;
  }
  await writeText(indexPath, next);
  log(`captions ${episode}/${cut}  wrote ${clips.length} caption(s)`);
}
```

Also add to `package.json` scripts (alphabetical near `tts`): `"captions": "bun scripts/captions.ts",`

- [ ] **Step 2: Dry-run both cuts, then generate**

Run: `bun run captions -- 2026-12-12-gta-6-30fps-city longform-16x9 --dry-run` then without `--dry-run`; same for `short-01-9x16`.
Expected: dry-run prints `84 caption(s) landscape` / `22 caption(s) portrait`; generation prints `wrote 84/22 caption(s)`; second run prints `already up to date` (idempotent).

- [ ] **Step 3: QA placement loop (both cuts)**

Run: `bun run qa -- episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/project --frames` and the short equivalent.
Expected: 0 errors. Long-form may keep the one pre-existing explained warning (`composition_file_too_large`). If layout reports held overlaps between `.caption-pill` and scene text, adjust ONLY `CAPTION_LAYOUT` values in `scripts/captions.ts` (bottom/maxWidth/fontSize per aspect), regenerate, and re-run QA until clean. Eyeball 2 snapshot frames per cut: pill inside safe areas, ≤3 lines, no scene-text collision.

- [ ] **Step 4: Gates + local render proof (short)**

Run:
```bash
bun check
bun run playbook lint
bun run tts -- check 2026-12-12-gta-6-30fps-city longform-16x9
bun run tts -- check 2026-12-12-gta-6-30fps-city short-01-9x16
bun run ci -- verify-files 2026-12-12-gta-6-30fps-city
bun run render -- 2026-12-12-gta-6-30fps-city short-01-9x16 --quality draft
ffmpeg -y -ss 5 -i renders/<latest short draft>.mp4 -frames:v 1 /tmp/caption-frame.png
```
Expected: all pass; ffprobe duration ≈ 89.5s (116.28 / 1.3); frame image shows the pill caption rendered in the cooked video. Read the frame image and confirm placement/legibility before committing.

- [ ] **Step 5: Docs**

Create `docs/captions.md`:

```markdown
# Captions

Burned-in, cue-level pill captions generated from the VO timing already in each
composition. Spec: `docs/superpowers/specs/2026-12-15-burned-in-captions-design.md`.

```bash
bun run captions -- <episode-id> <cut>            # (re)generate caption track
bun run captions -- <episode-id> <cut> --dry-run  # count only
```

- Timing/text sources of truth: VO `<audio>` clips in the root `index.html`
  (`data-start`/`data-duration`) and `tts/cues.md` (matched by audio filename).
  Expression tags are stripped for display.
- Output lives between `<!-- captions:start/end -->` markers (style between
  `captions-style:start/end`); regeneration replaces those regions wholesale.
  Never hand-edit inside the markers.
- Layout constants per aspect live in `CAPTION_LAYOUT` in `scripts/captions.ts`
  (bottom offset, max-width, font size). Tune there against `bun run qa`
  overlap findings — never per-cue.
- Hard cuts only (no entrance animation in v1). The 1.3x speed pass in
  `render.ts` needs no caption changes.
- After generating or retiming audio, re-run this command, then `bun run qa`.
```

- `AGENTS.md`: under Commands add `bun run captions -- <episode-id> <cut>` after the thumbnail lines.
- `docs/tts.md`: after the copy-page paragraph in Manual conversion add one sentence: "Burned-in captions for renders are generated separately: `bun run captions -- <episode> <cut>` (see `docs/captions.md`)."

- [ ] **Step 6: Verify docs gates and commit**

Run: `bun run playbook lint && bun test tests/captions.test.ts`
Expected: both pass.

```bash
git add scripts/captions.ts package.json docs/captions.md AGENTS.md docs/tts.md episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/project/index.html episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/project/index.html
git commit -m "feat(episodes): add burned-in pill captions to GTA cuts"
```

---

## Self-Review Notes (for the plan author/reviewer)

- Spec coverage: generator+markers → Task 1/2; pill styling constants → Task 1 `CAPTION_LAYOUT`; timing from VO clips → Task 1 `parseAudioClips` + Task 2 CLI; fail-closed unmatched → Task 1 tests; QA placement loop → Task 2 Step 3; speed-pass interaction → docs (Task 2 Step 5); verification (qa/snapshots/render frame) → Task 2 Steps 3–4. Bengali font stack → Task 1 CSS. Out-of-scope items (karaoke, sidecar, animation) appear in no task. ✔
- Type consistency: `Cue` fields used (`id`, `audio`, `text`) match `scripts/tts.ts`; `parseCues` signature `(markdown: string) => Cue[]` per existing code. ✔
- No placeholders: all code blocks are complete; the only conditional is the `/vo/` filter note in Task 1 Step 3, which resolves to one of two stated forms with the test adjusted to match.

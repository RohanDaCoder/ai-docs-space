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
  landscape: { bottom: 36, maxWidth: 68, fontSize: 30, weight: 700 },
  portrait: { bottom: 400, maxWidth: 76, fontSize: 46, weight: 800 },
} as const;

export interface AudioClipTiming {
  src: string;
  start: number;
  duration: number;
}

export interface WordTiming {
  text: string;
  start: number;
  end: number;
}

export interface WordTimingsFile {
  episode?: string;
  generatedAt?: string;
  cues?: Array<{ id?: string; audio?: string; words?: WordTiming[] }>;
}

export const CAPTION_ACCENTS = {
  landscape: { bg: "#d2f87a", ink: "#11150c" },
  portrait: { bg: "#ff4d3d", ink: "#ffffff" },
} as const;

export type WordIndex = Map<string, WordTiming[]>;

/**
 * Index word timings by cue id. Entries that are missing entirely, or whose
 * words are empty/malformed, are dropped so their cues fall back to plain
 * text captions (e.g. a cue skipped by a quota-limited regen).
 */
export function wordIndexFromTimings(data: WordTimingsFile | null | undefined): WordIndex {
  const index: WordIndex = new Map();
  if (!data || !Array.isArray(data.cues)) return index;
  for (const entry of data.cues) {
    if (!entry || typeof entry.id !== "string" || !entry.id) continue;
    if (!Array.isArray(entry.words)) continue;
    const words = entry.words.filter(
      (w): w is WordTiming =>
        Boolean(w) &&
        typeof w.text === "string" &&
        w.text.trim().length > 0 &&
        Number.isFinite(w.start) &&
        Number.isFinite(w.end),
    );
    if (words.length) index.set(entry.id, words);
  }
  return index;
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
    `@font-face{font-family:"Noto Sans Bengali";src:url("assets/fonts/NotoSansBengali-Variable.ttf") format("truetype");font-weight:100 900;font-style:normal;font-display:block}`,
    `@font-face{font-family:"Noto Serif Bengali";src:url("assets/fonts/NotoSerifBengali-Variable.ttf") format("truetype");font-weight:100 900;font-style:normal;font-display:block}`,
    `.caption{position:absolute;left:0;right:0;bottom:${layout.bottom}px;display:flex;justify-content:center;pointer-events:none}`,
    `.caption-pill{background:rgba(10,10,11,.82);color:#fff;font-family:"Inter","Noto Sans Bengali","Noto Serif Bengali",sans-serif;font-weight:${layout.weight};font-size:${layout.fontSize}px;line-height:1.35;text-align:center;padding:14px 26px;border-radius:22px;max-width:${layout.maxWidth}%}`,
    `.caption-pill .w{display:inline-block;border-radius:999px;padding:0 .18em}`,
    "</style>",
    "<!-- captions-style:end -->",
  ].join("\n");
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function captionBlock(
  cues: Cue[],
  clips: AudioClipTiming[],
  portrait: boolean,
  wordIndex?: WordIndex | null,
): string {
  void portrait;
  const byAudio = new Map(cues.map((cue) => [cue.audio, cue]));
  const clipNames = clips.map((clip) => baseName(clip.src));
  const unmatchedClips = clipNames.filter((name) => !byAudio.has(name));
  const clipNameSet = new Set(clipNames);
  const unmatchedCues = cues.filter((cue) => !clipNameSet.has(cue.audio)).map((cue) => cue.audio);
  if (unmatchedClips.length || unmatchedCues.length) {
    const parts: string[] = [];
    if (unmatchedClips.length) parts.push(`audio clips without cues: ${unmatchedClips.join(", ")}`);
    if (unmatchedCues.length) parts.push(`cues without audio clips: ${unmatchedCues.join(", ")}`);
    throw new Error(parts.join("; "));
  }
  const lines: string[] = ["<!-- captions:start -->"];
  for (const clip of clips) {
    const cue = byAudio.get(baseName(clip.src))!;
    const words = wordIndex?.get(cue.id);
    const text = words?.length
      ? words.map((word, i) => `<span class="w" id="w-${cue.id}-${i}">${escapeHtml(word.text)}</span>`).join(" ")
      : escapeHtml(stripExpressionTags(cue.text));
    lines.push(
      `<div class="clip caption" id="caption-${cue.id}" data-start="${clip.start}" data-duration="${clip.duration}" data-track-index="3"><span class="caption-pill">${text}</span></div>`,
    );
  }
  lines.push("<!-- captions:end -->");
  return lines.join("\n");
}

function fmtTime(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

/**
 * Generated script region: seek-safe tweens on the root `main` timeline that
 * highlight each spoken word at clip.start + word.start (word timings are
 * cue-relative seconds; clip timing is timeline seconds) and revert at the
 * next word start or clip end. If the root has no `main` timeline yet, the
 * script creates and registers one.
 */
export function captionWordScript(
  cues: Cue[],
  clips: AudioClipTiming[],
  portrait: boolean,
  wordIndex: WordIndex | null | undefined,
): string {
  const accent = portrait ? CAPTION_ACCENTS.portrait : CAPTION_ACCENTS.landscape;
  const byAudio = new Map(cues.map((cue) => [cue.audio, cue]));
  const lines: string[] = [
    "<!-- captions-script:start -->",
    "<script>",
    "(function () {",
    "  window.__timelines = window.__timelines || {};",
    '  if (!window.__timelines["main"]) {',
    '    window.__timelines["main"] = gsap.timeline({ paused: true });',
    "  }",
    '  const tl = window.__timelines["main"];',
  ];
  for (const clip of clips) {
    const cue = byAudio.get(baseName(clip.src));
    if (!cue) continue;
    const words = wordIndex?.get(cue.id) ?? [];
    words.forEach((word, i) => {
      const el = `#w-${cue.id}-${i}`;
      const tStart = clip.start + word.start;
      const next = words[i + 1];
      const tEnd = next ? clip.start + next.start : clip.start + clip.duration;
      lines.push(
        `  tl.to("${el}", { backgroundColor: "${accent.bg}", color: "${accent.ink}", duration: 0.06, ease: "none" }, ${fmtTime(tStart)});`,
      );
      lines.push(
        `  tl.to("${el}", { backgroundColor: "rgba(0,0,0,0)", color: "#fff", duration: 0.06, ease: "none" }, ${fmtTime(tEnd)});`,
      );
    });
  }
  lines.push("})();", "</script>", "<!-- captions-script:end -->");
  return lines.join("\n");
}

function replaceRegion(html: string, start: string, end: string, block: string): string | null {
  const head = html.indexOf(start);
  const tail = html.indexOf(end, head);
  if (head === -1 || tail === -1) return null;
  return `${html.slice(0, head)}${block}${html.slice(tail + end.length)}`;
}

export function injectCaptions(html: string, style: string, block: string, script?: string): string {
  let out = replaceRegion(html, "<!-- captions-style:start -->", "<!-- captions-style:end -->", style);
  if (!out) {
    if (!html.includes("</head>")) throw new Error("index.html has no </head> for captions style");
    out = html.replace("</head>", `${style}\n</head>`);
  }

  let next = replaceRegion(out, "<!-- captions:start -->", "<!-- captions:end -->", block);
  if (!next) {
    let insertAt = -1;
    for (const match of out.matchAll(/<audio\b[^>]*>(?:<\/audio>)?/g)) {
      const src = match[0].match(/\bsrc="([^"]+)"/)?.[1] ?? "";
      if (src.includes("/vo/")) insertAt = match.index + match[0].length;
    }
    if (insertAt === -1) throw new Error("no VO <audio> clips found to anchor captions");
    next = `${out.slice(0, insertAt)}\n${block}${out.slice(insertAt)}`;
  }

  if (script === undefined) return next;

  const replacedScript = replaceRegion(next, "<!-- captions-script:start -->", "<!-- captions-script:end -->", script);
  if (replacedScript) return replacedScript;

  // Insert immediately after the root main-timeline script block (found via
  // its window.__timelines["main"] registration). Roots without one (short)
  // get the region before </body>; the generated script creates and
  // registers the main timeline.
  let anchorEnd = -1;
  for (const match of next.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)) {
    if (match[0].includes('window.__timelines["main"]')) {
      anchorEnd = match.index + match[0].length;
      break;
    }
  }
  if (anchorEnd !== -1) return `${next.slice(0, anchorEnd)}\n${script}${next.slice(anchorEnd)}`;

  const bodyIdx = next.lastIndexOf("</body>");
  if (bodyIdx === -1) {
    throw new Error(
      'no main timeline script (window.__timelines["main"] registration) and no </body> to anchor captions script',
    );
  }
  return `${next.slice(0, bodyIdx)}${script}\n${next.slice(bodyIdx)}`;
}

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

  const wordIndex = wordIndexFromTimings(
    await readJson<WordTimingsFile>(joinPath(cutDir, "tts", "word-timings.json"), {}),
  );

  const html = await readText(indexPath);
  const clips = parseAudioClips(html);
  if (!clips.length) die(`no VO audio clips in ${indexPath}`);

  let block: string;
  let script: string | undefined;
  try {
    block = captionBlock(cues, clips, portrait, wordIndex);
    if (wordIndex.size) script = captionWordScript(cues, clips, portrait, wordIndex);
  } catch (error) {
    die(error instanceof Error ? error.message : String(error));
  }
  const next = injectCaptions(html, captionStyle(portrait), block, script);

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

if (import.meta.main) {
  const { flags } = parseArgs(process.argv.slice(2));
  await main(flags);
}

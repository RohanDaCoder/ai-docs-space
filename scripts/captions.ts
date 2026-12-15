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
    const text = escapeHtml(stripExpressionTags(cue.text));
    lines.push(
      `<div class="clip caption" id="caption-${cue.id}" data-start="${clip.start}" data-duration="${clip.duration}" data-track-index="3"><span class="caption-pill">${text}</span></div>`,
    );
  }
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

if (import.meta.main) {
  const { flags } = parseArgs(process.argv.slice(2));
  await main(flags);
}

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

const UNIT_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
};
const TEEN_WORDS: Record<string, number> = {
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS_WORDS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SCALE_WORDS = new Set(["hundred", "thousand", "million", "billion"]);
const NUMBER_WORDS = new Set([
  ...Object.keys(UNIT_WORDS),
  ...Object.keys(TEEN_WORDS),
  ...Object.keys(TENS_WORDS),
  ...SCALE_WORDS,
]);

interface DisplayToken {
  raw: string;
  prefix: string;
  suffix: string;
  subwords: string[];
  numberish: boolean;
}

function splitDisplayToken(raw: string): DisplayToken {
  const lead = raw.match(/^[^\p{L}\p{N}]*/u)?.[0] ?? "";
  const rest = raw.slice(lead.length);
  const trail = rest.match(/[^\p{L}\p{N}]*$/u)?.[0] ?? "";
  const core = rest.slice(0, rest.length - trail.length);
  const subwords = core ? core.toLowerCase().split("-") : [];
  const numberish =
    subwords.length > 0 &&
    subwords.every((w) => NUMBER_WORDS.has(w) || w === "point" || w === "and");
  return { raw, prefix: lead, suffix: trail, subwords, numberish };
}

function commaFormat(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Thousand-scale integers in the year range 1000-2099 print without a comma
 * ("two thousand twenty-six" -> "2026"); larger magnitudes keep grouping
 * ("six hundred thousand" -> "600,000").
 */
function formatThousandScale(value: number): string {
  return value >= 1000 && value <= 2099 ? String(value) : commaFormat(value);
}

/**
 * One integer segment (no point/million/billion). Back-to-back complete
 * groups concatenate as digit strings, which is how years and resolutions
 * are spoken: "twenty twenty-six" -> "2026", "fourteen forty" -> "1440",
 * "seven twenty" -> "720". A lone group keeps normal comma grouping.
 */
function formatIntegerSegment(words: string[]): string | null {
  const flushed: number[] = [];
  let total = 0;
  let group = 0;
  let stage: "empty" | "unit" | "tens" | "done" | "hundred" = "empty";
  const flush = () => {
    flushed.push(group);
    group = 0;
    stage = "empty";
  };
  for (const w of words) {
    if (w in UNIT_WORDS) {
      const u = UNIT_WORDS[w];
      if (stage === "empty") { group = u; stage = "unit"; }
      else if (stage === "tens" || stage === "hundred") { group += u; stage = "done"; }
      else { flush(); group = u; stage = "unit"; }
    } else if (w in TEEN_WORDS) {
      const t = TEEN_WORDS[w];
      if (stage === "empty") { group = t; stage = "done"; }
      else if (stage === "hundred") { group += t; stage = "done"; }
      else { flush(); group = t; stage = "done"; }
    } else if (w in TENS_WORDS) {
      const t = TENS_WORDS[w];
      if (stage === "empty") { group = t; stage = "tens"; }
      else if (stage === "hundred") { group += t; stage = "tens"; }
      else { flush(); group = t; stage = "tens"; }
    } else if (w === "hundred") {
      if (stage === "hundred") { flush(); group = 100; }
      else if (stage === "empty") { group = 100; }
      else { group = (group === 0 ? 1 : group) * 100; }
      stage = "hundred";
    } else if (w === "thousand") {
      const value = (group === 0 ? 1 : group) * 1000;
      if (flushed.length) flushed.push(value);
      else total += value;
      group = 0;
      stage = "empty";
    }
  }
  if (stage === "empty" && total === 0 && flushed.length === 0) return null;
  if (total > 0 && flushed.length === 0) return formatThousandScale(total + group);
  const parts = [...flushed];
  if (stage !== "empty") parts.push(group);
  if (parts.length === 0) return formatThousandScale(total);
  if (parts.length === 1 && total === 0) return formatThousandScale(parts[0]);
  return `${parts.map(String).join("")}${total > 0 ? String(total) : ""}`;
}

/**
 * One segment of a chained-point version ("1.4.3"): all-single-digit-word
 * segments concatenate digits ("three four" -> "34"); any other segment
 * parses as an integer word-group ("thirty" -> "30", "twenty-one" -> "21").
 * Versions carry no commas, so thousand-scale grouping is stripped.
 */
function formatVersionSegment(words: string[]): string | null {
  if (!words.length) return null;
  if (words.every((w) => w in UNIT_WORDS)) return words.map((w) => String(UNIT_WORDS[w])).join("");
  const formatted = formatIntegerSegment(words);
  return formatted === null ? null : formatted.replaceAll(",", "");
}

/**
 * Convert one maximal run of number-word subwords to digit form, or null
 * when the run is not a well-formed number (callers then keep the words).
 * Million/billion stay as words after their segment ("32.5 million");
 * thousand folds into the digits ("600,000").
 *
 * Chained-point versions (`segInt (point segInt){2,}`) join their integer
 * segments with "." ("one point four point three" -> "1.4.3"). If any
 * segment is unparseable (empty, or a million/billion scale word inside the
 * run), the whole run stays spelled rather than converting partially.
 * Single-point runs keep decimal semantics exactly: digit-words after the
 * point concatenate ("point three four" -> ".34").
 */
function parseNumberRun(subwords: string[]): string | null {
  if (subwords.filter((w) => w === "point").length >= 2) {
    if (subwords.some((w) => w === "million" || w === "billion")) return null;
    const segments: string[][] = [[]];
    for (const w of subwords) {
      if (w === "and") continue;
      if (w === "point") segments.push([]);
      else segments[segments.length - 1].push(w);
    }
    if (segments.length < 3 || segments.some((seg) => seg.length === 0)) return null;
    const parts: string[] = [];
    for (const seg of segments) {
      const text = formatVersionSegment(seg);
      if (text === null) return null;
      parts.push(text);
    }
    return parts.join(".");
  }
  interface Segment { ints: string[]; dec: string[]; scale?: string }
  const segments: Segment[] = [];
  let cur: Segment = { ints: [], dec: [] };
  let inDec = false;
  for (const w of subwords) {
    if (w === "and") continue;
    if (w === "point") {
      if (inDec || cur.ints.length === 0) return null;
      inDec = true;
      continue;
    }
    if (w === "million" || w === "billion") {
      if (cur.ints.length === 0 || (inDec && cur.dec.length === 0)) return null;
      cur.scale = w;
      segments.push(cur);
      cur = { ints: [], dec: [] };
      inDec = false;
      continue;
    }
    if (inDec) {
      if (!(w in UNIT_WORDS)) return null;
      cur.dec.push(String(UNIT_WORDS[w]));
      continue;
    }
    cur.ints.push(w);
  }
  if ((cur.ints.length || cur.dec.length) && !(inDec && cur.dec.length === 0)) segments.push(cur);
  else if (inDec && cur.dec.length === 0) return null;
  if (!segments.length) return null;
  const parts: string[] = [];
  for (const seg of segments) {
    const intText = formatIntegerSegment(seg.ints);
    if (intText === null) return null;
    parts.push(`${intText}${seg.dec.length ? `.${seg.dec.join("")}` : ""}${seg.scale ? ` ${seg.scale}` : ""}`);
  }
  return parts.join(" ");
}

interface DisplayGroup {
  tokens: DisplayToken[];
  display: string | null;
}

function groupDisplayTokens(tokens: DisplayToken[]): DisplayGroup[] {
  const groups: DisplayGroup[] = [];
  let i = 0;
  const filler = (t: DisplayToken) => ({ tokens: [t], display: null });
  while (i < tokens.length) {
    if (!tokens[i].numberish) {
      groups.push(filler(tokens[i]));
      i += 1;
      continue;
    }
    let j = i;
    while (j < tokens.length && tokens[j].numberish) j += 1;
    const run = tokens.slice(i, j);
    let head = 0;
    let tail = run.length;
    const isFiller = (t: DisplayToken) => t.subwords.every((w) => w === "point" || w === "and");
    while (head < tail && isFiller(run[head])) head += 1;
    while (tail > head && isFiller(run[tail - 1])) tail -= 1;
    for (let k = 0; k < head; k += 1) groups.push(filler(run[k]));
    const core = run.slice(head, tail);
    if (core.length) {
      const display = parseNumberRun(core.flatMap((t) => t.subwords));
      groups.push({ tokens: core, display });
    }
    for (let k = tail; k < run.length; k += 1) groups.push(filler(run[k]));
    i = j;
  }
  return groups;
}

/**
 * Display-only numeral conversion for plain caption text: spelled-out
 * number phrases become digits ("thirty frames" -> "30 frames"). Audio
 * and scripts keep the words; only what the viewer reads changes.
 */
export function numeralsInText(text: string): string {
  if (!text.trim()) return text;
  const tokens = text.split(/\s+/).filter(Boolean).map(splitDisplayToken);
  return groupDisplayTokens(tokens)
    .map((g) => (g.display === null ? g.tokens.map((t) => t.raw).join(" ") : `${g.tokens[0].prefix}${g.display}${g.tokens[g.tokens.length - 1].suffix}`))
    .join(" ");
}

/**
 * Word-timing counterpart: a merged numeral run collapses to ONE entry
 * (digit text, first constituent's start, last constituent's end) so the
 * karaoke highlight covers the whole numeral as a single span. All other
 * words pass through with their timings untouched.
 */
export function displayWords(words: WordTiming[]): WordTiming[] {
  const tokens = words.map((w) => splitDisplayToken(w.text));
  const out: WordTiming[] = [];
  let index = 0;
  for (const group of groupDisplayTokens(tokens)) {
    const slice = words.slice(index, index + group.tokens.length);
    index += group.tokens.length;
    if (group.display === null) {
      out.push(...slice);
    } else {
      out.push({
        text: `${group.tokens[0].prefix}${group.display}${group.tokens[group.tokens.length - 1].suffix}`,
        start: slice[0].start,
        end: slice[slice.length - 1].end,
      });
    }
  }
  return out;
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
      ? displayWords(words)
          .map((word, i) => `<span class="w" id="w-${cue.id}-${i}">${escapeHtml(word.text)}</span>`)
          .join(" ")
      : escapeHtml(numeralsInText(stripExpressionTags(cue.text)));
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
    const words = displayWords(wordIndex?.get(cue.id) ?? []);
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

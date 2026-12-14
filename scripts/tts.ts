import {
  absolutePath,
  die,
  dirName,
  ensureDir,
  episodeDir,
  exists,
  joinPath,
  listDir,
  listFiles,
  log,
  parseArgs,
  readJson,
  readText,
  removePath,
  warn,
  writeText,
  type Flags,
} from "./lib.ts";
import {
  EXPRESSIONS,
  VOICE_STYLES,
  countWords,
  inlineExpressions,
  isExpression,
  normalizeExpression,
  parseFrontMatter,
  styleInstruction,
  validVoiceStyle,
} from "./spec.ts";

const ID_PATTERN = /^s\d{3}$/;
const AUDIO_PATTERN = /^s\d{3}_[a-z]{2,3}(?:-[A-Z]{2})?\.(?:mp3|wav)$/;

export interface Cue {
  id: string;
  audio: string;
  style: string;
  expression: string;
  section: string;
  text: string;
}

export interface CueCheck {
  errors: string[];
  warnings: string[];
  cues: Cue[];
  status: string;
}

interface CutMeta {
  id?: string;
  type?: string;
  language?: string;
}

function cleanVoice(text: string): string {
  return text
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(text: string): string[] {
  const matches = text.match(/[^.!?।]+[.!?।]+["'”’)]*|[^.!?।]+$/g) ?? [text];
  return matches.map((sentence) => sentence.trim()).filter(Boolean);
}

function splitLongSentence(sentence: string, maxWords = 26): string[] {
  if (countWords(sentence) <= maxWords) return [sentence];

  const clauses = sentence.split(/(?<=[,;:])\s+/).filter(Boolean);
  if (clauses.length > 1) {
    const groups: string[] = [];
    let current: string[] = [];
    let words = 0;
    for (const clause of clauses) {
      const size = countWords(clause);
      if (current.length > 0 && words + size > maxWords) {
        groups.push(current.join(" "));
        current = [];
        words = 0;
      }
      current.push(clause);
      words += size;
    }
    if (current.length > 0) groups.push(current.join(" "));
    return groups.flatMap((group) => (countWords(group) > maxWords ? chunkWords(group, maxWords) : [group]));
  }
  return chunkWords(sentence, maxWords);
}

function chunkWords(text: string, maxWords: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += maxWords) {
    chunks.push(words.slice(index, index + maxWords).join(" "));
  }
  return chunks;
}

function cueTexts(text: string): string[] {
  return splitSentences(text).flatMap((sentence) => splitLongSentence(sentence));
}

interface VoiceBlock {
  section: string;
  text: string;
}

function extractVoiceBlocks(markdown: string): VoiceBlock[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: VoiceBlock[] = [];
  let section = "Script";

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (line.startsWith("## ")) section = line.slice(3).trim();

    const marker = line.match(/^\*\*VO:\*\*\s*(.*)$/);
    if (!marker) continue;

    const parts: string[] = [];
    if (marker[1]?.trim()) parts.push(marker[1].trim());

    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const next = lines[cursor]!;
      if (next.startsWith(">")) {
        parts.push(next.replace(/^>\s?/, ""));
        continue;
      }
      if (next.trim() === "" && lines[cursor + 1]?.startsWith(">")) {
        parts.push("");
        continue;
      }
      break;
    }

    const text = cleanVoice(parts.join(" "));
    if (!text || /^(none|n\/a|silent|no narration)\b/i.test(text)) continue;
    blocks.push({ section, text });
  }
  return blocks;
}

function scriptPath(cutDir: string, meta: CutMeta): string {
  const episodeParent = cutDir.slice(0, cutDir.lastIndexOf("/cuts/"));
  const scripts = joinPath(episodeParent, "scripts");
  if (meta.type === "short") {
    const index = meta.id?.match(/^short-(\d+)/)?.[1];
    if (index) {
      const direct = joinPath(scripts, `short-${index}.md`);
      if (Bun.file(direct).size > 0) return direct;
    }
    const firstShort = listFiles(scripts, "short-*.md").sort()[0];
    if (firstShort) return joinPath(scripts, firstShort);
  }
  return joinPath(scripts, "longform.md");
}

export function parseCues(markdown: string): Cue[] {
  const blocks = markdown.split(/\r?\n(?=##\s+s\d{3}\b)/).slice(1);
  const cues: Cue[] = [];

  for (const block of blocks) {
    const header = block.match(/^##\s+(s\d{3})\s*(?:—|-)\s*(.*)$/m);
    if (!header) continue;
    const id = header[1]!;
    const section = header[2]!.trim();
    const audio = block.match(/^-\s+audio:\s*(\S+)\s*$/m)?.[1] ?? "";
    const style = block.match(/^-\s+style:\s*(.+?)\s*$/m)?.[1] ?? "";
    const expression = block.match(/^-\s+expression:\s*(.+?)\s*$/m)?.[1] ?? "";
    const fence = block.match(/```(?:text|txt)?\r?\n([\s\S]*?)\r?\n```/);
    const text = fence?.[1]?.trim() ?? "";
    cues.push({ id, audio, style, expression, section, text });
  }
  return cues;
}

function renderCues(
  episode: string,
  cut: string,
  language: string,
  status: string,
  cues: Cue[],
): string {
  const lines = [
    "---",
    `episode: "${episode}"`,
    `cut: "${cut}"`,
    `language: ${language}`,
    `status: ${status}`,
    "---",
    "",
    `# TTS cues — ${episode} / ${cut}`,
    "",
    "Convert each cue manually. Save the audio at `project/assets/vo/<audio>` with the exact",
    "filename. Keep the text and its inline expression tags unchanged.",
    "",
    "## Style key",
    "",
    "| Style | Instruction |",
    "|---|---|",
    ...VOICE_STYLES.map((style) => `| ${style.id} | ${style.instruction} |`),
    "| custom | `custom: <tone, mood, pace>` |",
    "",
    "Tags are listed in `docs/tts.md`. One style per cue; at most two tags.",
    "",
  ];

  for (const cue of cues) {
    lines.push(
      `## ${cue.id} — ${cue.section}`,
      "",
      `- audio: ${cue.audio}`,
      `- style: ${cue.style}`,
      `- expression: ${cue.expression}`,
      `- words: ${countWords(cue.text)}`,
      "",
      "```text",
      cue.text,
      "```",
      "",
    );
  }
  return `${lines.join("\n")}\n`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

interface CueView {
  id: string;
  section: string;
  audio: string;
  style: string;
  expression: string;
  instruction: string;
  styleText: string;
  tone: string;
  words: number;
  text: string;
}

function cueView(cue: Cue): CueView {
  const style = cue.style.trim();
  const instruction = styleInstruction(style);
  const isCustom = style.toLowerCase().startsWith("custom:");
  const styleText = instruction && !isCustom ? `${style} — ${instruction}` : style;
  return {
    id: cue.id,
    section: cue.section,
    audio: cue.audio,
    style,
    expression: cue.expression.trim() || "none",
    instruction,
    styleText,
    tone: instruction || style,
    words: countWords(cue.text),
    text: cue.text,
  };
}

export interface CopyHtmlOptions {
  episode: string;
  cut: string;
  language: string;
  status: string;
  cues: Cue[];
}

export function renderHtml(options: CopyHtmlOptions): string {
  const { episode, cut, language, status, cues } = options;
  const views = cues.map(cueView);

  const payload = views.map((view) => ({
    id: view.id,
    section: view.section,
    audio: view.audio,
    style: view.style,
    instruction: view.instruction,
    tone: view.tone,
    expression: view.expression,
    words: view.words,
    text: view.text,
  }));
  const embedded = JSON.stringify(payload).replace(/<\/script/gi, (match) => `<\\${match.slice(1)}`);
  const lang = /^[a-z]{2,3}$/i.test(language.split("-")[0] ?? "") ? (language.split("-")[0] ?? "en") : "en";

  const styleRows = [
    ...VOICE_STYLES.map(
      (style) =>
        `<tr><td>${escapeHtml(style.id)}</td><td>${escapeHtml(style.label)}</td><td>${escapeHtml(style.instruction)}</td></tr>`,
    ),
    `<tr><td>custom</td><td>Custom</td><td>${escapeHtml("custom: <tone, mood, pace>")}</td></tr>`,
  ].join("\n");

  const chips = EXPRESSIONS.map(
    (tag) => `<button type="button" class="chip" data-tag="${escapeHtml(tag)}">&lt;${escapeHtml(tag)}&gt;</button>`,
  ).join("\n");

  const cards = views
    .map((view, index) => {
      const heading = view.section ? `${view.id} — ${view.section}` : view.id;
      const rows = Math.min(6, Math.max(2, Math.ceil(view.text.length / 80) || 2));
      return `<article class="card" data-index="${index}" data-id="${escapeHtml(view.id)}" data-audio="${escapeHtml(view.audio)}">
<h2>${escapeHtml(heading)}</h2>
<p class="meta">audio: ${escapeHtml(view.audio)}</p>
<p class="meta">style: ${escapeHtml(view.styleText)}</p>
<p class="meta">expression: ${escapeHtml(view.expression)}</p>
<p class="meta">words: ${view.words}</p>
<textarea readonly rows="${rows}" aria-label="Dialogue for ${escapeHtml(view.id)}">${escapeHtml(view.text)}</textarea>
<div class="actions">
<button type="button" class="copy-dialogue">Copy dialogue</button>
<button type="button" class="copy-tone">Copy tone</button>
<label class="done"><input type="checkbox" class="done-check"> Done</label>
</div>
</article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(episode)} / ${escapeHtml(cut)} — TTS copy</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 880px; padding: 0 1rem; line-height: 1.45; color: #1a1a1a; }
  h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
  h2 { font-size: 1.05rem; margin: 0 0 0.5rem; }
  .summary { color: #555; margin-top: 0; }
  .steps li { margin-bottom: 0.25rem; }
  code { background: #f0f0f0; padding: 0.05rem 0.3rem; border-radius: 3px; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 1rem; }
  th, td { border: 1px solid #ccc; padding: 0.35rem 0.5rem; text-align: left; font-size: 0.9rem; }
  th { background: #f5f5f5; }
  .chips { margin-bottom: 0.5rem; }
  .chip { margin: 0 0.3rem 0.3rem 0; padding: 0.25rem 0.55rem; border: 1px solid #bbb; border-radius: 999px; background: #fff; cursor: pointer; font-size: 0.85rem; }
  .chip:hover { background: #eee; }
  .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin: 1rem 0; position: sticky; top: 0; background: #fff; padding: 0.5rem 0; }
  .toolbar input { padding: 0.35rem 0.5rem; min-width: 260px; }
  #done-count { font-weight: 600; white-space: nowrap; }
  .card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem; }
  .card .meta { margin: 0.15rem 0; color: #444; font-size: 0.92rem; }
  .card textarea { width: 100%; box-sizing: border-box; margin-top: 0.5rem; padding: 0.5rem; font: inherit; }
  .actions { display: flex; gap: 0.5rem; align-items: center; margin-top: 0.5rem; flex-wrap: wrap; }
  .actions button { padding: 0.35rem 0.8rem; cursor: pointer; }
  .done { margin-left: auto; }
</style>
</head>
<body>
<header>
<h1>${escapeHtml(episode)} / ${escapeHtml(cut)}</h1>
<p class="summary">Language: ${escapeHtml(language)} · Status: ${escapeHtml(status)} · Cues: ${views.length}</p>
<h2>How to convert</h2>
<ol class="steps">
<li>Copy the dialogue using the first button on each cue card.</li>
<li>Paste it into the TTS engine, and apply the style and expression shown on the card. For a <code>custom: ...</code> style, use <strong>Copy tone</strong> to copy the custom instruction.</li>
<li>Save the audio as the shown filename under <code>project/assets/vo/</code>.</li>
<li>Tick <strong>Done</strong> on each card. When every cue is done, set <code>status: ready</code> in <code>cues.md</code>.</li>
<li>Run <code>bun run tts -- check ${escapeHtml(episode)} ${escapeHtml(cut)} --release</code>.</li>
</ol>
</header>
<section>
<h2>Style key</h2>
<table>
<thead><tr><th>Style</th><th>Label</th><th>Instruction</th></tr></thead>
<tbody>
${styleRows}
</tbody>
</table>
</section>
<section>
<h2>Expression tags</h2>
<p>Click a tag to copy it. Use at most two tags per cue.</p>
<div class="chips">
${chips}
</div>
</section>
<div class="toolbar">
<label>Search <input id="search" type="search" placeholder="Cue text, id, or audio filename" autocomplete="off"></label>
<span id="done-count">done 0/${views.length}</span>
</div>
<main id="cards">
${cards}
</main>
<script>
const CUES = ${embedded};
function copyText(text, button) {
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function markCopied(ok) {
    if (!button) return;
    if (!button.dataset.label) button.dataset.label = button.textContent;
    button.textContent = ok ? "Copied" : "Copy failed";
    if (button.__copyTimer) clearTimeout(button.__copyTimer);
    button.__copyTimer = setTimeout(function () { button.textContent = button.dataset.label; }, 1500);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { markCopied(true); }, function () { markCopied(fallback()); });
  } else {
    markCopied(fallback());
  }
}
var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
var doneCount = document.getElementById("done-count");
function updateDone() {
  var done = document.querySelectorAll(".done-check:checked").length;
  if (doneCount) doneCount.textContent = "done " + done + "/" + CUES.length;
}
cards.forEach(function (card, index) {
  var cue = CUES[index];
  var textarea = card.querySelector("textarea");
  if (textarea && cue) textarea.value = cue.text;
  var dialogueButton = card.querySelector(".copy-dialogue");
  if (dialogueButton) {
    dialogueButton.addEventListener("click", function () {
      copyText(textarea ? textarea.value : (cue ? cue.text : ""), dialogueButton);
    });
  }
  var toneButton = card.querySelector(".copy-tone");
  if (toneButton) {
    toneButton.addEventListener("click", function () {
      copyText(cue ? cue.tone : "", toneButton);
    });
  }
  var doneCheck = card.querySelector(".done-check");
  if (doneCheck) doneCheck.addEventListener("change", updateDone);
});
Array.prototype.slice.call(document.querySelectorAll(".chip")).forEach(function (chip) {
  chip.addEventListener("click", function () {
    copyText("<" + chip.dataset.tag + ">", chip);
  });
});
var searchInput = document.getElementById("search");
if (searchInput) {
  searchInput.addEventListener("input", function () {
    var query = searchInput.value.trim().toLowerCase();
    cards.forEach(function (card, index) {
      var cue = CUES[index];
      var haystack = cue ? (cue.id + " " + cue.audio + " " + cue.text).toLowerCase() : "";
      card.style.display = !query || haystack.indexOf(query) !== -1 ? "" : "none";
    });
  });
}
updateDone();
</script>
</body>
</html>
`;
}

function ttsReadme(episode: string, cut: string): string {
  return `# TTS conversion — ${episode} / ${cut}

The agent writes the cue sheet; the operator converts it. Nothing in this folder is synthesized
automatically.

1. Open \`cues.md\` and pick a cue.
2. Paste the fenced text into the TTS system, including any \`<expression>\` tags.
3. Select the voice style named on the \`style\` line. \`custom: ...\` carries its own instruction.
4. Save the file as the \`audio\` filename under \`project/assets/vo/\`.
5. Repeat. When every cue exists, set \`status: ready\` in \`cues.md\` and run
   \`bun run tts -- check ${episode} ${cut} --release\`.

Rules:

- One cue is one breath group, usually one sentence. Keep it under 30 words.
- Only the tags listed in \`docs/tts.md\` are valid.
- Do not edit a segment after conversion; regenerate the cue sheet instead.
- A silent cut uses \`status: silent\` and has no cues.
`;
}

async function cutDirectory(episode: string, cut: string): Promise<string> {
  const dir = joinPath(await episodeDir(episode), "cuts", cut);
  if (!(await exists(joinPath(dir, "cut.json")))) die(`cut not found: ${episode}/${cut}`);
  return dir;
}

async function cmdInit(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run tts -- init <episode-id> <cut> [--force] [--style narration]");

  const dir = await cutDirectory(episode, cut);
  const cuesPath = joinPath(dir, "tts", "cues.md");
  if ((await exists(cuesPath)) && !flags.force) die(`tts/cues.md exists; pass --force to regenerate`);

  const meta = await readJson<CutMeta>(joinPath(dir, "cut.json"), {});
  const language = String(flags.language || meta.language || "en");
  const script = scriptPath(dir, meta);
  if (!(await exists(script))) die(`script not found: ${script}`);

  const style = String(flags.style || "narration");
  const expression = normalizeExpression(String(flags.expression || "none"));
  const format = String(flags.format || "mp3");
  if (!validVoiceStyle(style)) die(`unknown style: ${style}`);
  if (expression !== "none" && !isExpression(expression)) die(`unknown expression: ${expression}`);
  if (format !== "mp3" && format !== "wav") die("--format must be mp3 or wav");

  const segments = joinPath(dir, "tts", "segments");
  await ensureDir(segments);
  if (flags.force) {
    for (const file of listFiles(segments, "*.txt")) await removePath(joinPath(segments, file));
  }

  const blocks = extractVoiceBlocks(await readText(script));
  const cues: Cue[] = [];
  for (const block of blocks) {
    for (const text of cueTexts(block.text)) {
      const id = `s${String(cues.length + 1).padStart(3, "0")}`;
      cues.push({
        id,
        audio: `${id}_${language}.${format}`,
        style,
        expression: expression === "none" ? "none" : `<${expression}>`,
        section: block.section,
        text,
      });
    }
  }

  const status = cues.length ? "draft" : "silent";
  await writeText(cuesPath, renderCues(episode, cut, language, status, cues));
  await writeText(joinPath(dir, "tts", "README.md"), ttsReadme(episode, cut));
  for (const cue of cues) await writeText(joinPath(segments, `${cue.id}.txt`), `${cue.text}\n`);

  if (!cues.length) {
    log(`tts     no VO blocks in ${script}; wrote a silent cue sheet`);
  } else {
    log(`tts     ${cues.length} cue(s) -> ${joinPath(dir, "tts")}`);
  }
  log(`next    bun run tts -- check ${episode} ${cut}`);
}

export async function checkCues(
  dir: string,
  options: { release?: boolean; strict?: boolean } = {},
): Promise<CueCheck> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cuesPath = joinPath(dir, "tts", "cues.md");

  if (!(await exists(cuesPath))) {
    return { errors: ["missing tts/cues.md (run bun run tts -- init)"], warnings, cues: [], status: "" };
  }

  const markdown = await readText(cuesPath);
  const front = parseFrontMatter(markdown);
  const status = (front.status || "draft").toLowerCase();
  const cues = parseCues(markdown);
  const segments = joinPath(dir, "tts", "segments");

  if (!["draft", "ready", "silent"].includes(status)) {
    errors.push(`front matter status must be draft, ready, or silent (found "${status}")`);
  }
  if (status === "silent") {
    if (cues.length) errors.push("status is silent but cues are present");
    return { errors, warnings, cues, status };
  }
  if (!cues.length) {
    errors.push("no cues; run bun run tts -- init after the script has VO blocks");
    return { errors, warnings, cues, status };
  }

  const seenIds = new Set<string>();
  const seenAudio = new Set<string>();

  for (const cue of cues) {
    const label = cue.id || "(missing id)";
    if (!ID_PATTERN.test(cue.id)) errors.push(`${label}: id must look like s001`);
    if (seenIds.has(cue.id)) errors.push(`${label}: duplicate id`);
    seenIds.add(cue.id);

    if (!AUDIO_PATTERN.test(cue.audio)) {
      errors.push(`${label}: audio must look like s001_bn.mp3 or s001_en.wav`);
    }
    if (seenAudio.has(cue.audio)) errors.push(`${label}: duplicate audio filename ${cue.audio}`);
    seenAudio.add(cue.audio);

    if (!validVoiceStyle(cue.style)) errors.push(`${label}: unknown style "${cue.style}"`);

    const expression = normalizeExpression(cue.expression);
    if (expression !== "none" && !isExpression(expression)) {
      errors.push(`${label}: unknown expression "${cue.expression}"`);
    }

    if (!cue.text.trim()) errors.push(`${label}: empty text`);

    if ((cue.text.match(/</g)?.length ?? 0) !== (cue.text.match(/>/g)?.length ?? 0)) {
      errors.push(`${label}: unbalanced <expression> tags`);
    }
    for (const tag of inlineExpressions(cue.text)) {
      if (!isExpression(tag)) errors.push(`${label}: inline tag <${tag}> is not allowed`);
    }
    const inline = inlineExpressions(cue.text);
    if (inline.length > 2) errors.push(`${label}: ${inline.length} inline tags (max 2)`);

    const words = countWords(cue.text);
    const hasExpression = inline.length > 0;
    if (words > 40) errors.push(`${label}: ${words} words is too long for one cue (max 40)`);
    if (options.strict && words > 30) errors.push(`${label}: ${words} words (strict max 30)`);
    if (words < 3 && !hasExpression) errors.push(`${label}: ${words} word(s) is too short`);

    const segmentPath = joinPath(segments, `${cue.id}.txt`);
    if (!(await exists(segmentPath))) {
      errors.push(`${label}: missing segments/${cue.id}.txt`);
    } else {
      const segment = (await readText(segmentPath)).replace(/\r\n/g, "\n").trim();
      if (segment !== cue.text.replace(/\r\n/g, "\n").trim()) {
        errors.push(`${label}: segments/${cue.id}.txt does not match the cue text`);
      }
    }
  }

  const known = new Set(cues.map((cue) => `${cue.id}.txt`));
  if (await exists(segments)) {
    for (const file of listFiles(segments, "*.txt")) {
      if (!known.has(file)) warnings.push(`orphan segment: segments/${file}`);
    }
  }

  if (options.release) {
    if (status !== "ready") errors.push(`release needs status: ready (found "${status}")`);
    for (const cue of cues) {
      const audio = joinPath(dir, "project", "assets", "vo", cue.audio);
      if (!(await exists(audio))) errors.push(`${cue.id}: missing project/assets/vo/${cue.audio}`);
    }
  }

  return { errors, warnings, cues, status };
}

async function cmdCheck(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) die("usage: bun run tts -- check <episode-id> <cut> [--release] [--strict]");

  const dir = await cutDirectory(episode, cut);
  const result = await checkCues(dir, { release: Boolean(flags.release), strict: Boolean(flags.strict) });

  for (const warning of result.warnings) warn(warning);
  if (result.errors.length) {
    for (const error of result.errors) log(`FAIL  ${error}`);
    process.exit(1);
  }
  log(`tts     ${episode}/${cut}  ${result.cues.length} cue(s)  ${result.status}  ok`);
}

function openFile(path: string): void {
  const args: string[] =
    process.platform === "win32"
      ? ["cmd", "/c", "start", "", path]
      : process.platform === "darwin"
        ? ["open", path]
        : ["xdg-open", path];
  try {
    const child = Bun.spawn(args, { stdin: "ignore", stdout: "ignore", stderr: "ignore", detached: true });
    child.unref();
  } catch {
    warn(`could not open ${path}`);
  }
}

async function writeCopyHtml(
  episode: string,
  cut: string,
  outputOverride: string | undefined,
  open: boolean,
): Promise<boolean> {
  const dir = await cutDirectory(episode, cut);
  const cuesPath = joinPath(dir, "tts", "cues.md");
  if (!(await exists(cuesPath))) {
    die(`cue sheet not found: ${cuesPath} (run bun run tts -- init ${episode} ${cut})`);
  }

  const markdown = await readText(cuesPath);
  const front = parseFrontMatter(markdown);
  const status = (front.status || "draft").trim().toLowerCase();
  if (status === "silent") {
    log(`tts     ${episode}/${cut} silent, nothing to copy`);
    return false;
  }

  const cues = parseCues(markdown);
  if (!cues.length) die(`no cues found in ${cuesPath}`);

  const check = await checkCues(dir);
  for (const warning of check.warnings) warn(warning);
  for (const error of check.errors) warn(error);

  const language = front.language?.trim() || "unknown";
  const html = renderHtml({ episode, cut, language, status, cues });
  const output = outputOverride ? absolutePath(outputOverride) : joinPath(dir, "tts", "copy.html");
  await ensureDir(dirName(output));
  await writeText(output, html);
  log(`tts     ${episode}/${cut}  ${cues.length} cue(s) -> ${output}`);

  if (open) openFile(output);
  return true;
}

async function cmdHtml(positional: string[], flags: Flags): Promise<void> {
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) {
    die("usage: bun run tts -- html <episode-id> <cut|all> [--output <path>] [--open]");
  }

  const open = flags.open === true || flags.open === "true";
  let output: string | undefined;
  if (flags.output !== undefined) {
    if (typeof flags.output !== "string") die("--output requires a path");
    output = flags.output;
  }

  if (cut === "all") {
    if (output) die("--output is only supported for a single cut, not all");
    const cutsDir = joinPath(await episodeDir(episode), "cuts");
    if (!(await exists(cutsDir))) {
      warn(`no cuts directory under ${episode}`);
      return;
    }
    let found = 0;
    for (const name of listDir(cutsDir).sort()) {
      const cutDir = joinPath(cutsDir, name);
      if (!(await exists(joinPath(cutDir, "tts", "cues.md")))) continue;
      if (!(await exists(joinPath(cutDir, "cut.json")))) {
        warn(`skipping ${name}: no cut.json`);
        continue;
      }
      found += 1;
      await writeCopyHtml(episode, name, undefined, open);
    }
    if (!found) warn(`no cuts with tts/cues.md under ${episode}`);
    return;
  }

  await writeCopyHtml(episode, cut, output, open);
}

if (import.meta.main) {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const command = positional[0] || "check";
  if (command === "init") await cmdInit(positional.slice(1), flags);
  else if (command === "check") await cmdCheck(positional.slice(1), flags);
  else if (command === "html") await cmdHtml(positional.slice(1), flags);
  else die("usage: bun run tts -- init|check|html <episode-id> <cut>");
}

/**
 * Generate narration audio for a cut's TTS cues with the Speechify API.
 *
 * The cue sheet stays the source of truth: this tool reads `tts/cues.md` (via
 * `parseCues` from `scripts/tts.ts`), converts each cue to SSML, calls
 * `client.audio.speech`, and writes the returned MP3 under
 * `project/assets/vo/` with the cue's filename.
 *
 * SSML conversion (simba-3.5 applies `<break>` and `<prosody>`):
 * - `<short pause>` / `<long pause>` become `<break time="400ms" />` /
 *   `<break time="1000ms" />`.
 * - Other expression tags (`<sighs>`, `<chuckle>`, …) are stripped — simba
 *   does not apply non-speech sounds, and the words must not be read aloud.
 * - Voice tones map to whole-cue `<prosody>` (see `STYLE_PROSODY`); custom
 *   tones have no prosody equivalent and are sent plain.
 *
 * The API key comes from `SPEECHIFY_API_KEY` in the environment. Bun loads
 * `.env` automatically; the key is never printed.
 *
 * Speech marks: `GetSpeechResponse.speech_marks` is a sentence-level
 * `SpeechMarks` object whose `chunks` are word entries (`type: "word"`,
 * `value` = word text, `start`/`end` = character offsets, `start_time` /
 * `end_time` = absolute milliseconds from synthesis start — the same units
 * the streaming `SpeechChunk` types document). Per cue they are normalized
 * to seconds (`ms / 1000`) and persisted to `tts/word-timings.json` for
 * word-level captions. Cues whose response carries no word marks get an
 * empty `words` array and are counted in the run summary; the run does not
 * abort. When a cue is regenerated under a new extension, stale siblings
 * with the same cue-id prefix (e.g. the old Gemini `.wav`) are deleted.
 */

import { SpeechifyClient } from "@speechify/api";
import {
  die,
  ensureDir,
  episodeDir,
  exists,
  humanBytes,
  joinPath,
  listDir,
  log,
  nowIso,
  parseArgs,
  readJson,
  readText,
  removePath,
  warn,
  writeJson,
  writeText,
} from "./lib.ts";
import { parseCues, type Cue } from "./tts.ts";

/** Chosen voice for this workspace. Override per run with `--voice`. */
const CHOSEN_VOICE_ID = "geffen_32";

const MODEL = "simba-3.5";
const AUDIO_FORMAT = "mp3";

/** Expression tag -> SSML break. simba-3.5 applies `<break>`; other tags strip. */
const BREAKS: Record<string, string> = {
  "short pause": '<break time="400ms" />',
  "long pause": '<break time="1000ms" />',
};

/** Prebuilt tone id -> whole-cue prosody attributes. Custom tones map to plain. */
const STYLE_PROSODY: Record<string, string> = {
  whisper: ' volume="soft" pitch="low"',
  friendly: "",
  narration: ' rate="slow"',
  promote: ' rate="fast" pitch="high"',
  podcast: ' volume="soft"',
};

function escapeSsml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function toSsml(cue: Cue): string {
  let inner = "";
  let last = 0;
  for (const match of cue.text.matchAll(/<([^<>]+)>/g)) {
    inner += escapeSsml(cue.text.slice(last, match.index));
    const tag = (match[1] ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    const replacement = BREAKS[tag];
    if (replacement) inner += ` ${replacement} `;
    last = match.index + match[0].length;
  }
  inner += escapeSsml(cue.text.slice(last));

  const styleId = cue.style.trim().toLowerCase();
  const attrs = styleId.startsWith("custom:") ? "" : (STYLE_PROSODY[styleId] ?? "");
  const body = attrs ? `<prosody${attrs}>${inner.trim()}</prosody>` : inner.trim();
  return `<speak>${body}</speak>`;
}

function extensionFor(format: string): string {
  const normalized = format.trim().toLowerCase();
  if (["mp3", "wav", "ogg", "aac"].includes(normalized)) return normalized;
  return AUDIO_FORMAT;
}

function realizeFilename(cue: Cue, extension: string): string {
  return cue.audio.replace(/\.[^.]+$/, `.${extension}`);
}

interface WordTiming {
  text: string;
  /** Seconds from cue start. */
  start: number;
  /** Seconds from cue start. */
  end: number;
}

interface CueTimings {
  id: string;
  audio: string;
  words: WordTiming[];
}

interface WordTimingsFile {
  episode: string;
  generatedAt: string;
  cues: CueTimings[];
}

interface RawMark {
  text: string;
  startMs: number;
  endMs: number;
}

/**
 * Collect word-level marks from a `speech_marks` payload. The non-streaming
 * response nests words under a sentence object's `chunks`; walk any nesting
 * (arrays, sentence nodes) and keep leaf entries that carry word text plus
 * millisecond `start_time`/`end_time`. Non-word leaves (e.g. a bare sentence
 * node) are ignored, so a marks-less response yields an empty list.
 */
function collectWordMarks(node: unknown, out: RawMark[]): RawMark[] {
  if (Array.isArray(node)) {
    for (const item of node) collectWordMarks(item, out);
    return out;
  }
  if (!node || typeof node !== "object") return out;
  const record = node as Record<string, unknown>;
  const chunks = Array.isArray(record.chunks) ? record.chunks : null;
  if (chunks && chunks.length) {
    for (const chunk of chunks) collectWordMarks(chunk, out);
    return out;
  }
  const { type, value, start_time: startTime, end_time: endTime } = record;
  if (
    (type === undefined || type === "word") &&
    typeof value === "string" &&
    value.trim() &&
    typeof startTime === "number" &&
    Number.isFinite(startTime) &&
    typeof endTime === "number" &&
    Number.isFinite(endTime)
  ) {
    out.push({ text: value.trim(), startMs: startTime, endMs: endTime });
  }
  return out;
}

/** Normalize speech marks to cue-relative seconds (mark times are ms). */
function speechMarksToWords(marks: unknown): WordTiming[] {
  const toSeconds = (ms: number): number => Number((ms / 1000).toFixed(3));
  return collectWordMarks(marks, [])
    .map((mark) => ({ text: mark.text, start: toSeconds(mark.startMs), end: toSeconds(mark.endMs) }))
    .filter((word) => word.end >= word.start)
    .sort((a, b) => a.start - b.start);
}

async function synthesizeCue(
  client: SpeechifyClient,
  cue: Cue,
  voiceId: string,
): Promise<{ bytes: Uint8Array; extension: string; billable: number; words: WordTiming[] }> {
  const response = await client.audio.speech({
    audio_format: AUDIO_FORMAT,
    input: toSsml(cue),
    model: MODEL,
    voice_id: voiceId,
  });
  if (!response.audio_data) throw new Error("Speechify returned no audio_data");
  return {
    bytes: Uint8Array.fromBase64(response.audio_data),
    extension: extensionFor(response.audio_format ?? AUDIO_FORMAT),
    billable: response.billable_characters_count ?? 0,
    words: speechMarksToWords(response.speech_marks),
  };
}

async function renameInCueSheet(
  cuesPath: string,
  renames: Array<{ from: string; to: string }>,
): Promise<void> {
  if (!renames.length) return;
  let text = await readText(cuesPath);
  for (const rename of renames) {
    text = text.replace(`- audio: ${rename.from}`, `- audio: ${rename.to}`);
  }
  await writeText(cuesPath, text);
  log(`cues    updated ${renames.length} audio filename(s) in tts/cues.md`);
}

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) {
    die("usage: bun run tts:speechify -- <episode-id> <cut> [--voice <id>] [--only s001,s002] [--limit N] [--force] [--dry-run]");
  }

  const voiceId = String(flags.voice || CHOSEN_VOICE_ID);
  const dryRun = Boolean(flags["dry-run"]);
  const force = Boolean(flags.force);
  const limit = flags.limit ? Number(flags.limit) : Number.POSITIVE_INFINITY;
  const only = flags.only ? String(flags.only).split(",").map((id) => id.trim()).filter(Boolean) : null;

  const epDir = await episodeDir(episode);
  const cutDir = joinPath(epDir, "cuts", cut);
  const cuesPath = joinPath(cutDir, "tts", "cues.md");
  if (!(await exists(cuesPath))) die(`missing tts/cues.md for ${episode}/${cut} (run bun run tts -- init first)`);

  const cues = parseCues(await readText(cuesPath));
  if (!cues.length) die(`no cues in ${cuesPath}`);

  const selected = cues
    .filter((cue) => !only || only.includes(cue.id))
    .slice(0, Number.isFinite(limit) ? limit : undefined);

  const voDir = joinPath(cutDir, "project", "assets", "vo");
  const existingNames = (await exists(voDir)) ? listDir(voDir) : [];
  const existingFor = (cue: Cue): string | null =>
    existingNames.find((name) => name.startsWith(`${cue.id}_`)) ?? null;

  if (dryRun) {
    for (const cue of selected) {
      const existing = existingFor(cue);
      const state = existing && !force ? `exists (${existing}), will skip` : "will generate";
      log(`${cue.id}  ${cue.audio}  style=${cue.style}  ${state}`);
    }
    log(`dry-run ${selected.length} cue(s)  voice=${voiceId}  model=${MODEL}`);
    return;
  }

  const token = process.env.SPEECHIFY_API_KEY;
  if (!token) die("SPEECHIFY_API_KEY is not set (Bun loads .env automatically; add it there)");

  const client = new SpeechifyClient({ token });
  await ensureDir(voDir);

  const timingsPath = joinPath(cutDir, "tts", "word-timings.json");
  const existingTimings = await readJson<WordTimingsFile | null>(timingsPath, null);
  const preservedTimings = new Map((existingTimings?.cues ?? []).map((entry) => [entry.id, entry]));
  const runTimings = new Map<string, CueTimings>();

  let generated = 0;
  let skipped = 0;
  let failed = 0;
  let missingMarks = 0;
  let totalBytes = 0;
  let totalBillable = 0;
  const renames: Array<{ from: string; to: string }> = [];
  const started = Bun.nanoseconds();

  for (const cue of selected) {
    const existing = existingFor(cue);
    if (existing && !force) {
      skipped += 1;
      if (existing !== cue.audio) renames.push({ from: cue.audio, to: existing });
      continue;
    }

    let result: Awaited<ReturnType<typeof synthesizeCue>> | null = null;
    let lastError: unknown = null;
    let quotaExhausted = false;
    for (let attempt = 1; attempt <= 2 && !result; attempt += 1) {
      try {
        result = await synthesizeCue(client, cue, voiceId);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        if (/429|quota|rate.?limit|too many requests/i.test(message)) {
          quotaExhausted = true;
          break;
        }
        if (attempt === 1) await Bun.sleep(1500);
      }
    }
    if (!result) {
      failed += 1;
      warn(`${cue.id} failed: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
      if (quotaExhausted) {
        warn("quota/rate limit reached — stopping; re-run later to resume");
        break;
      }
      continue;
    }

    const filename = realizeFilename(cue, result.extension);
    await Bun.write(joinPath(voDir, filename), result.bytes);
    // Drop stale siblings for this cue id (e.g. the old Gemini .wav when the
    // regenerated .mp3 lands); same id prefix in the same vo dir only.
    for (const stale of existingNames.filter((name) => name.startsWith(`${cue.id}_`) && name !== filename)) {
      await removePath(joinPath(voDir, stale));
      existingNames.splice(existingNames.indexOf(stale), 1);
      log(`${cue.id}  removed stale ${stale}`);
    }
    existingNames.push(filename);
    if (filename !== cue.audio) renames.push({ from: cue.audio, to: filename });
    runTimings.set(cue.id, { id: cue.id, audio: filename, words: result.words });
    if (!result.words.length) {
      missingMarks += 1;
      warn(`${cue.id} returned no speech marks; writing empty word timings`);
    }
    generated += 1;
    totalBytes += result.bytes.length;
    totalBillable += result.billable;
    log(`${cue.id}  ${filename}  ${humanBytes(result.bytes.length)}  (${result.billable} chars)`);
  }

  await renameInCueSheet(cuesPath, renames);

  // Persist word timings: fresh entries for cues generated this run, merged
  // with prior entries for skipped cues, in cue-sheet order.
  if (runTimings.size || preservedTimings.size) {
    const merged: CueTimings[] = [];
    for (const cue of cues) {
      const fresh = runTimings.get(cue.id);
      if (fresh) {
        merged.push(fresh);
        continue;
      }
      const prior = preservedTimings.get(cue.id);
      if (prior) {
        merged.push({ ...prior, audio: existingFor(cue) ?? prior.audio });
      }
    }
    const timingsFile: WordTimingsFile = { episode, generatedAt: nowIso(), cues: merged };
    await writeJson(timingsPath, timingsFile);
    log(`timings wrote ${merged.length} cue(s) to tts/word-timings.json`);
  }

  const seconds = (Bun.nanoseconds() - started) / 1e9;
  log(`done    generated=${generated} skipped=${skipped} failed=${failed} bytes=${humanBytes(totalBytes)} billable=${totalBillable} chars elapsed=${seconds.toFixed(1)}s`);
  if (missingMarks > 0) warn(`speech marks missing for ${missingMarks} cue(s); empty word timings written (see tts/word-timings.json)`);
  log(`voice   ${voiceId}  model ${MODEL}`);
  if (failed > 0) {
    log("next    re-run the same command to retry only the failed/missing cues");
    process.exit(1);
  }
  log("next    listen to samples, verify (ASR), then set status: ready in tts/cues.md");
  log(`        bun run tts -- check ${episode} ${cut} --release`);
}

if (import.meta.main) {
  await main();
}

/**
 * Generate narration audio for a cut's TTS cues with Google Gemini TTS.
 *
 * The cue sheet stays the source of truth: this tool reads `tts/cues.md` (via
 * `parseCues` from `scripts/tts.ts`), sends each cue's text — style direction
 * plus transcript, expression tags included — to the model, and writes the
 * audio under `project/assets/vo/` with the cue's filename (extension follows
 * the returned audio format; `cues.md` is updated when it differs).
 *
 * The API key comes from `GEMINI_API_KEY` in the environment. Bun loads `.env`
 * automatically; the key is never printed.
 */

import { GoogleGenAI } from "@google/genai";
import {
  die,
  ensureDir,
  episodeDir,
  exists,
  humanBytes,
  joinPath,
  log,
  parseArgs,
  readText,
  warn,
  writeText,
  type Flags,
} from "./lib.ts";
import { styleInstruction } from "./spec.ts";
import { parseCues, type Cue } from "./tts.ts";

/** Chosen voice for this workspace. Override per run with `--voice`. */
const CHOSEN_VOICE = "Alnilam";

const MODEL = "gemini-3.8-flash-tts";
const API_VERSION = "v1beta";

interface PcmFormat {
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
}

function parsePcmMime(mimeType: string): PcmFormat {
  const [fileType, ...params] = mimeType.split(";").map((part) => part.trim());
  const format = fileType?.split("/")[1] ?? "";

  const options: PcmFormat = { channels: 1, sampleRate: 24000, bitsPerSample: 16 };
  if (format.startsWith("L")) {
    const bits = Number.parseInt(format.slice(1), 10);
    if (Number.isFinite(bits) && bits > 0) options.bitsPerSample = bits;
  }
  for (const param of params) {
    const [key, value] = param.split("=").map((part) => part.trim());
    if (key === "rate") {
      const rate = Number.parseInt(value ?? "", 10);
      if (Number.isFinite(rate) && rate > 0) options.sampleRate = rate;
    }
  }
  return options;
}

function wavHeader(dataLength: number, options: PcmFormat): Uint8Array {
  const { channels, sampleRate, bitsPerSample } = options;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);
  const text = (offset: number, value: string): void => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  text(36, "data");
  view.setUint32(40, dataLength, true);
  return new Uint8Array(buffer);
}

function decodeBase64(data: string): Uint8Array {
  return Uint8Array.fromBase64(data);
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

interface AudioPayload {
  bytes: Uint8Array;
  extension: string;
}

function payloadFromChunks(chunks: Array<{ data: string; mimeType: string }>): AudioPayload {
  const mimeType = chunks[0]?.mimeType ?? "";
  const base = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  const decoded = chunks.map((chunk) => decodeBase64(chunk.data));
  const raw = concatBytes(decoded);

  if (base === "audio/wav" || base === "audio/x-wav" || base === "audio/wave") {
    return { bytes: raw, extension: "wav" };
  }
  if (base === "audio/mpeg" || base === "audio/mp3") {
    return { bytes: raw, extension: "mp3" };
  }
  if (base === "audio/ogg") {
    return { bytes: raw, extension: "ogg" };
  }
  // Raw PCM (audio/L16;rate=24000, codec=pcm, …) needs a WAV wrapper.
  const format = parsePcmMime(mimeType);
  const header = wavHeader(raw.length, format);
  return { bytes: concatBytes([header, raw]), extension: "wav" };
}

function realizeFilename(cue: Cue, extension: string): string {
  return cue.audio.replace(/\.[^.]+$/, `.${extension}`);
}

function cuePrompt(cue: Cue): string {
  const direction = styleInstruction(cue.style) || cue.style;
  return `## Style direction:\n${direction}\n\n## Transcript:\n${cue.text}`;
}

async function synthesizeCue(
  ai: GoogleGenAI,
  cue: Cue,
  voice: string,
): Promise<AudioPayload> {
  const config = {
    temperature: 1,
    responseModalities: ["AUDIO"],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName: voice,
        },
      },
    },
  };
  const contents = [{ role: "user", parts: [{ text: cuePrompt(cue) }] }];

  const chunks: Array<{ data: string; mimeType: string }> = [];
  const response = await ai.models.generateContentStream({
    model: MODEL,
    config,
    contents,
  });
  for await (const chunk of response) {
    const part = chunk.candidates?.[0]?.content?.parts?.[0];
    const inline = part?.inlineData;
    if (inline?.data) {
      chunks.push({ data: inline.data, mimeType: inline.mimeType ?? "" });
    }
  }
  if (!chunks.length) throw new Error("model returned no audio");
  return payloadFromChunks(chunks);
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
    die("usage: bun run tts:generate -- <episode-id> <cut> [--voice Name] [--only s001,s002] [--limit N] [--force] [--dry-run]");
  }

  const voice = String(flags.voice || CHOSEN_VOICE);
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

  if (dryRun) {
    for (const cue of selected) {
      const target = joinPath(voDir, cue.audio);
      const state = (await exists(target)) && !force ? "exists, will skip" : "will generate";
      log(`${cue.id}  ${cue.audio}  style=${cue.style}  ${state}`);
    }
    log(`dry-run ${selected.length} cue(s)  voice=${voice}  model=${MODEL}`);
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) die("GEMINI_API_KEY is not set (Bun loads .env automatically; add it there)");

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: API_VERSION },
  });

  await ensureDir(voDir);

  let generated = 0;
  let skipped = 0;
  let failed = 0;
  let totalBytes = 0;
  const renames: Array<{ from: string; to: string }> = [];
  const started = Bun.nanoseconds();

  for (const cue of selected) {
    const existing = await exists(joinPath(voDir, cue.audio));
    const existingWav = await exists(joinPath(voDir, cue.audio.replace(/\.[^.]+$/, ".wav")));
    if ((existing || existingWav) && !force) {
      skipped += 1;
      continue;
    }

    let payload: AudioPayload | null = null;
    let lastError: unknown = null;
    let quotaExhausted = false;
    for (let attempt = 1; attempt <= 2 && !payload; attempt += 1) {
      try {
        payload = await synthesizeCue(ai, cue, voice);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
          quotaExhausted = true;
          break;
        }
        if (attempt === 1) await Bun.sleep(1500);
      }
    }
    if (!payload) {
      failed += 1;
      warn(`${cue.id} failed: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
      if (quotaExhausted) {
        warn("quota exhausted (free tier is requests-per-day limited) — stopping; re-run later to resume");
        break;
      }
      continue;
    }

    const filename = realizeFilename(cue, payload.extension);
    await Bun.write(joinPath(voDir, filename), payload.bytes);
    if (filename !== cue.audio) renames.push({ from: cue.audio, to: filename });
    generated += 1;
    totalBytes += payload.bytes.length;
    log(`${cue.id}  ${filename}  ${humanBytes(payload.bytes.length)}`);
  }

  await renameInCueSheet(cuesPath, renames);

  const seconds = (Bun.nanoseconds() - started) / 1e9;
  log(`done    generated=${generated} skipped=${skipped} failed=${failed} bytes=${humanBytes(totalBytes)} elapsed=${seconds.toFixed(1)}s`);
  log(`voice   ${voice}  model ${MODEL}`);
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

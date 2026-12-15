import { capture, die, log, parseArgs } from "./lib.ts";

/**
 * Deterministic tonal score pad (replaces the broadband-noise "score" assets).
 *
 * Chord loop Am–F–C–G, 6s per chord, 2s raised-cosine crossfades including the
 * wrap from the last chord back to the first (24s cycle). Per note: sine root
 * 1.0 + fifth 0.5 + third 0.35 + octave 0.18. Slow ±10% amplitude LFO at 0.1 Hz,
 * detuned between channels. One-pole lowpass at ~1200 Hz. Peak-normalized to
 * -6 dBFS, 48 kHz stereo. No randomness anywhere: every value is a constant.
 *
 * The generated asset is made seamless over its full length with a 2s wrap
 * crossfade (end blends into start), then given a 1.5s fade-in and fade-out so
 * the composition's second score clip (data-media-start="0") restarts click-free.
 *
 * Usage: bun scripts/make-score.ts <out.mp3> <seconds>
 */

const SAMPLE_RATE = 48000;
const CHORD_SECONDS = 6;
const CROSSFADE_SECONDS = 2;
const CYCLE_SECONDS = CHORD_SECONDS * 4;
const LFO_HZ = 0.1;
const LFO_DEPTH = 0.1;
const LOWPASS_HZ = 1200;
const PEAK_DBFS = -6;
const FADE_SECONDS = 1.5;

interface Chord {
  root: number;
  /** Third interval in semitones: 3 for Am, 4 for the major chords. */
  thirdSemitones: number;
}

const CHORDS: Chord[] = [
  { root: 110, thirdSemitones: 3 }, // Am
  { root: 87.31, thirdSemitones: 4 }, // F
  { root: 130.81, thirdSemitones: 4 }, // C
  { root: 98, thirdSemitones: 4 }, // G
];

interface Note {
  frequency: number;
  gain: number;
}

function chordNotes(chord: Chord): Note[] {
  const semis = (n: number): number => chord.root * 2 ** (n / 12);
  return [
    { frequency: chord.root, gain: 1.0 },
    { frequency: semis(7), gain: 0.5 }, // fifth
    { frequency: semis(chord.thirdSemitones), gain: 0.35 }, // third
    { frequency: semis(12), gain: 0.18 }, // octave
  ];
}

const CHORD_NOTES: Note[][] = CHORDS.map(chordNotes);

/** Raised-cosine weights for the chord pair active at cycle position `p` (0..24s). */
function chordWeights(p: number): { index: number; weight: number; next: number; nextWeight: number } {
  const index = Math.floor(p / CHORD_SECONDS) % 4;
  const local = p - Math.floor(p / CHORD_SECONDS) * CHORD_SECONDS;
  const next = (index + 1) % 4;
  if (local < CHORD_SECONDS - CROSSFADE_SECONDS) return { index, weight: 1, next, nextWeight: 0 };
  const u = (local - (CHORD_SECONDS - CROSSFADE_SECONDS)) / CROSSFADE_SECONDS;
  const fadeIn = 0.5 * (1 - Math.cos(Math.PI * u));
  return { index, weight: 1 - fadeIn, next, nextWeight: fadeIn };
}

function chordSignal(chordIdx: number, t: number): number {
  let sum = 0;
  for (const note of CHORD_NOTES[chordIdx]!) sum += note.gain * Math.sin(2 * Math.PI * note.frequency * t);
  return sum;
}

/** Interleaved 16-bit PCM WAV bytes for the pad at `seconds` length. */
function renderPad(seconds: number): Int16Array {
  const totalSamples = Math.round(seconds * SAMPLE_RATE);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const alpha = 1 - Math.exp((-2 * Math.PI * LOWPASS_HZ) / SAMPLE_RATE);
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const p = t % CYCLE_SECONDS;
    const { index, weight, next, nextWeight } = chordWeights(p);
    const mono = weight * chordSignal(index, t) + nextWeight * chordSignal(next, t);
    const lfoL = 1 + LFO_DEPTH * Math.sin(2 * Math.PI * LFO_HZ * t);
    const lfoR = 1 + LFO_DEPTH * Math.sin(2 * Math.PI * LFO_HZ * t + Math.PI / 2);
    lpL += alpha * (mono * lfoL - lpL);
    lpR += alpha * (mono * lfoR - lpR);
    left[i] = lpL;
    right[i] = lpR;
  }

  // Wrap crossfade: the last 2s blend into the first 2s so the asset loops
  // click-free over its full length (the composition restarts it at media 0).
  const wrap = Math.round(CROSSFADE_SECONDS * SAMPLE_RATE);
  if (totalSamples > wrap * 2) {
    for (let j = 0; j < wrap; j++) {
      const i = totalSamples - wrap + j;
      const u = j / wrap;
      const fadeIn = 0.5 * (1 - Math.cos(Math.PI * u));
      left[i] = (1 - fadeIn) * left[i]! + fadeIn * left[j]!;
      right[i] = (1 - fadeIn) * right[i]! + fadeIn * right[j]!;
    }
  }

  // Peak-normalize to PEAK_DBFS, then 1.5s fade-in / fade-out.
  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!));
  }
  if (peak <= 0) die("pad rendered silent; refusing to encode");
  const scale = 10 ** (PEAK_DBFS / 20) / peak;
  const fade = Math.round(FADE_SECONDS * SAMPLE_RATE);
  const pcm = new Int16Array(totalSamples * 2);
  for (let i = 0; i < totalSamples; i++) {
    let env = 1;
    if (i < fade) env = 0.5 * (1 - Math.cos((Math.PI * i) / fade));
    else if (i >= totalSamples - fade) {
      const j = totalSamples - 1 - i;
      env = 0.5 * (1 - Math.cos((Math.PI * j) / fade));
    }
    pcm[i * 2] = Math.round(Math.max(-1, Math.min(1, left[i]! * scale * env)) * 32767);
    pcm[i * 2 + 1] = Math.round(Math.max(-1, Math.min(1, right[i]! * scale * env)) * 32767);
  }
  return pcm;
}

function wavBytes(pcm: Int16Array): Uint8Array {
  const dataBytes = pcm.byteLength;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string): void => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 2, true); // stereo
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);
  new Int16Array(buffer, 44).set(pcm);
  return new Uint8Array(buffer);
}

const { positional } = parseArgs(process.argv.slice(2));
const out = positional[0];
const seconds = Number(positional[1]);
if (!out || !Number.isFinite(seconds) || seconds <= 0) {
  die("usage: bun scripts/make-score.ts <out.mp3> <seconds>");
}

const pcm = renderPad(seconds);
const wavPath = `${out}.tmp.wav`;
await Bun.write(wavPath, wavBytes(pcm));
const encoded = capture("ffmpeg", [
  "-v", "error",
  "-y",
  "-i", wavPath,
  "-codec:a", "libmp3lame",
  "-b:a", "192k",
  "-ar", String(SAMPLE_RATE),
  "-ac", "2",
  out,
]);
await Bun.file(wavPath).delete().catch(() => undefined);
if (encoded.code !== 0) die(`ffmpeg encode failed: ${encoded.stderr.trim()}`);
log(`wrote ${out} (${seconds}s tonal pad, peak ${PEAK_DBFS} dBFS)`);

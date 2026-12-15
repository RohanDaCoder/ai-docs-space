/**
 * Shared contracts for generated media that is produced outside HyperFrames:
 * thumbnail/image prompts and manually converted TTS.
 *
 * The lists below are canonical. Documentation copies them; code validates them.
 */

export interface VoiceStyle {
  id: string;
  label: string;
  instruction: string;
}

export const TTS_STUDIO_URL =
  "https://aistudio.google.com/generate-speech?model=gemini-3.8-flash-tts";

export const CUSTOM_STYLE = {
  id: "custom",
  label: "Custom",
  instruction: "custom: <tone, mood, pace>",
} as const;

export const VOICE_STYLES: VoiceStyle[] = [
  { id: "whisper", label: "Whisper", instruction: "whisper quietly" },
  { id: "friendly", label: "Friendly", instruction: "Warm and neutral delivery with micro-pauses" },
  {
    id: "narration",
    label: "Narration",
    instruction: "commanding, rich vocal modulation, dramatic pauses",
  },
  { id: "promote", label: "Promote", instruction: "High energy, elongated vowels" },
  { id: "podcast", label: "Podcast", instruction: "Calm, measured delivery" },
];

/** Inline tags accepted by the TTS system. Stored without angle brackets. */
export const EXPRESSIONS = [
  "argh",
  "breath",
  "cackle",
  "cheer",
  "chuckle",
  "chuckles",
  "cough",
  "cry",
  "exhales",
  "gasp",
  "giggle",
  "groan",
  "growl",
  "grr",
  "grunt",
  "heavy breath",
  "hiss",
  "laugh",
  "laughter",
  "long pause",
  "moan",
  "pant",
  "pff",
  "phew",
  "scream",
  "short pause",
  "shout",
  "shriek",
  "sigh",
  "sighs",
  "sneeze",
  "snicker",
  "snort",
  "sob",
  "throat-clearing",
  "tsk",
  "whimper",
  "whispering",
  "whispers",
  "yawn",
] as const;

const EXPRESSION_SET = new Set<string>(EXPRESSIONS);

export function normalizeExpression(value: string): string {
  return value
    .trim()
    .replace(/^</, "")
    .replace(/>$/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function isExpression(value: string): boolean {
  return EXPRESSION_SET.has(normalizeExpression(value));
}

export function validVoiceStyle(value: string): boolean {
  const raw = value.trim().toLowerCase();
  if (raw.startsWith("custom:")) return raw.slice("custom:".length).trim().length >= 8;
  return VOICE_STYLES.some((style) => style.id === raw);
}

export function styleInstruction(value: string): string {
  const raw = value.trim();
  if (raw.toLowerCase().startsWith("custom:")) return raw.slice("custom:".length).trim();
  return VOICE_STYLES.find((style) => style.id === raw.toLowerCase())?.instruction ?? "";
}

/** Minimal YAML front-matter reader for flat scalar keys. */
export function parseFrontMatter(text: string): Record<string, string> {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data: Record<string, string> = {};
  for (const line of match[1]!.split(/\r?\n/)) {
    const parsed = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!parsed) continue;
    data[parsed[1]!] = parsed[2]!.trim().replace(/^["']|["']$/g, "");
  }
  return data;
}

/** Body of a level-two section, without the heading. */
export function sectionBody(text: string, name: string): string {
  const lines = text.split(/\r?\n/);
  const target = name.trim().toLowerCase();
  let start = -1;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (/^##\s+/.test(line) && line.slice(2).trim().toLowerCase() === target) {
      start = index + 1;
      break;
    }
  }
  if (start === -1) return "";
  let end = start;
  while (end < lines.length && !/^##\s+/.test(lines[end]!)) end += 1;
  return lines.slice(start, end).join("\n").trim();
}

export function stripTags(text: string): string {
  return text.replace(/<[^<>]*>/g, " ");
}

export function countWords(text: string): number {
  const visible = stripTags(text)
    .replace(/[*_`#>[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!visible) return 0;
  return visible.split(" ").filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export function inlineExpressions(text: string): string[] {
  return [...text.matchAll(/<([^<>]+)>/g)].map((match) => normalizeExpression(match[1]!));
}

export interface ThumbnailFormat {
  ratio: string;
  size: string;
  width: number;
  height: number;
}

export function thumbnailFormat(width: number, height: number): ThumbnailFormat {
  if (width > 0 && height > 0 && height > width) {
    return { ratio: "9:16", size: "1080x1920", width: 1080, height: 1920 };
  }
  return { ratio: "16:9", size: "1280x720", width: 1280, height: 720 };
}

/**
 * Generate narration audio for a cut's TTS cues by driving the Google AI
 * Studio web UI (Gemini TTS) with Playwright.
 *
 * The browser is the operator's Brave binary when present
 * (`Brave-Browser\Application\brave.exe` under Program Files), falling back
 * to Playwright's bundled Chromium. Either way it runs against a SEPARATE
 * persistent automation profile (`gta-tts-browser-profile` by default) —
 * never the operator's main Brave user-data dir, which would fight the
 * running browser's singleton lock and risk profile corruption. The
 * operator signs in once inside the automation window (headed by default);
 * that session persists in the automation profile. Credentials are never
 * entered by this script: if the login gate is up it waits for the
 * operator to press Enter in the terminal.
 *
 * Live UI flow (verified by snapshot, 2026-12-15): the landing page has
 * no transcript/voice controls — clicking "Create new dialog" opens the
 * speech-block editor. Inside it: a speaker chip button
 * ("Speaker 1 - <voice>") opens a voice panel with a "Search voices"
 * textbox (exact-name voice buttons; "Close panel" dismisses), a
 * "Style" button opens a style menu (preset menuitems plus a
 * "Describe the voice style" textbox for custom instructions), the
 * transcript is the "Speech block text" textbox, and generation is the
 * "Run Ctrl" button (enabled once text is present). One dialog/block is
 * reused across cues: voice and style are re-applied (and the voice
 * re-verified) per cue, and the transcript text is replaced. Live
 * selectors are tried first; the generic fallbacks below them remain
 * for other UI builds.
 *
 * Per cue it fills the transcript (style direction + transcript when the
 * UI has no separate style field, matching the deleted Gemini API
 * generator's `cuePrompt`), selects the voice, clicks Generate, waits
 * for the download affordance, and saves the downloaded audio under
 * `project/assets/vo/` with the cue's filename (extension sniffed from
 * the audio magic bytes / suggested download name).
 *
 * Browser regeneration invalidates that cue's entry in
 * `tts/word-timings.json` (the audio changed, so Speechify speech marks
 * no longer apply; captions fall back to plain text for that cue until
 * marks are recaptured via Speechify).
 *
 * Exit 1 if any cue failed (a screenshot per failed cue is saved to the
 * debug dir). `--probe` launches the browser, screenshots AI Studio in
 * its current (usually logged-out) state, dumps the visible controls,
 * and closes — for selector diagnosis. `--dry-run` prints the plan and
 * never launches a browser.
 */

import { createInterface } from "node:readline";
import { chromium, type Locator, type Page } from "playwright";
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
import { styleInstruction, VOICE_STYLES } from "./spec.ts";
import { parseCues, type Cue } from "./tts.ts";

/** Chosen voice for this workspace. Override per run with `--voice`. */
const CHOSEN_VOICE = "Alnilam";

const STUDIO_URL = "https://aistudio.google.com/generate-speech?model=gemini-3.8-flash-tts";

const DEFAULT_PROFILE =
  "C:/Users/User/AppData/Local/Temp/opencode/gta-tts-browser-profile";
const DEBUG_DIR = "C:/Users/User/AppData/Local/Temp/opencode/gta-tts-browser-debug";

const BRAVE_CANDIDATES = [
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files (x86)/BraveSoftware/Brave-Browser/Application/brave.exe",
];

const GENERATE_TIMEOUT_MS = 120_000;

interface WordTimingsFile {
  episode?: string;
  generatedAt?: string;
  cues: Array<{ id: string; audio: string; words: unknown[] }>;
}

interface ResolvedBrowser {
  executablePath?: string;
  label: string;
}

/** Prompt format from the deleted Gemini API generator (`cuePrompt`). */
function cuePrompt(cue: Cue): string {
  const direction = styleInstruction(cue.style) || cue.style;
  return `## Style direction:\n${direction}\n\n## Transcript:\n${cue.text}`;
}

function realizeFilename(cue: Cue, extension: string): string {
  return cue.audio.replace(/\.[^.]+$/, `.${extension}`);
}

function extensionFromName(name: string): string | null {
  const match = name.toLowerCase().match(/\.(mp3|wav|ogg)$/);
  return match?.[1] ?? null;
}

/** Tiny magic-byte sniff (mp3/wav/ogg), mirroring `sniffImageMime` in social.ts. */
function sniffAudioExtension(bytes: Uint8Array): string | null {
  if (bytes.length >= 12) {
    const head = new TextDecoder().decode(bytes.slice(0, 12));
    if (head.startsWith("RIFF") && head.slice(8, 12) === "WAVE") return "wav";
    if (head.startsWith("OggS")) return "ogg";
  }
  if (bytes.length >= 3 && new TextDecoder().decode(bytes.slice(0, 3)) === "ID3") return "mp3";
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0) return "mp3";
  return null;
}

async function resolveBrowser(requested: string | undefined): Promise<ResolvedBrowser> {
  const wanted = requested?.toLowerCase();
  if (wanted !== undefined && wanted !== "brave" && wanted !== "chromium") {
    die("--browser must be brave or chromium");
  }
  if (wanted !== "chromium") {
    for (const candidate of BRAVE_CANDIDATES) {
      if (await exists(candidate)) return { executablePath: candidate, label: `brave (${candidate})` };
    }
    if (wanted === "brave") {
      die(`--browser brave requested but brave.exe not found under Program Files (checked: ${BRAVE_CANDIDATES.join(", ")})`);
    }
    warn("brave.exe not found — falling back to bundled Chromium (run: bunx playwright install chromium)");
  }
  return { label: "chromium (bundled)" };
}

async function screenshot(page: Page, name: string): Promise<string> {
  const path = joinPath(DEBUG_DIR, name);
  try {
    await ensureDir(DEBUG_DIR);
    await page.screenshot({ path, fullPage: true });
  } catch (error) {
    warn(`screenshot failed (${name}): ${error instanceof Error ? error.message : String(error)}`);
  }
  return path;
}

/** First visible locator among candidates, or null. */
async function firstVisible(candidates: Locator[]): Promise<Locator | null> {
  for (const candidate of candidates) {
    try {
      const count = await candidate.count();
      for (let i = 0; i < count; i += 1) {
        const item = candidate.nth(i);
        if (await item.isVisible().catch(() => false)) return item;
      }
    } catch {
      // Candidate shape not present on this UI build; try the next one.
    }
  }
  return null;
}

async function fillField(locator: Locator, text: string): Promise<void> {
  try {
    await locator.fill(text, { timeout: 5_000 });
    return;
  } catch {
    await locator.click({ timeout: 5_000 });
    await locator.press("Control+A").catch(() => undefined);
    await locator.pressSequentially(text, { timeout: 15_000 }).catch(async () => {
      // Last resort: page keyboard (contenteditable that rejects sequential fill).
      // `locator.page()` is available on every locator.
      await locator.page().keyboard.type(text);
    });
  }
}

function styleFieldCandidates(page: Page): Locator[] {
  return [
    // Live editor: free-text style box inside the "Style" menu.
    page.getByRole("textbox", { name: /describe the voice style/i }),
    page.getByLabel(/describe the voice style/i),
    page.getByLabel(/style instruction/i),
    page.getByLabel(/style direction/i),
    page.getByPlaceholder(/style instruction/i),
    page.getByPlaceholder(/style direction/i),
    page.locator('textarea[aria-label*="style" i]'),
    page.locator('[contenteditable="true"][aria-label*="style" i]'),
  ];
}

function transcriptCandidates(page: Page): Locator[] {
  return [
    // Live editor (verified by snapshot): textbox named "Speech block text".
    page.getByRole("textbox", { name: /speech block text/i }),
    page.getByLabel(/speech block text/i),
    page.getByLabel(/transcript/i),
    page.getByPlaceholder(/transcript/i),
    page.getByLabel(/type here/i),
    page.getByPlaceholder(/type here/i),
    page.locator('textarea[aria-label*="transcript" i]'),
    page.locator('[contenteditable="true"][aria-label*="transcript" i]'),
  ];
}

function createDialogCandidates(page: Page): Locator[] {
  return [
    // Live landing page entry into the editor (accessible name, not refs).
    page.getByRole("button", { name: /create new dialog/i }),
  ];
}

function speakerChipCandidates(page: Page): Locator[] {
  return [
    // Live editor: speaker chip button, e.g. "Speaker 1 - Alnilam".
    page.getByRole("button", { name: /^speaker \d+ - /i }),
  ];
}

function generateCandidates(page: Page): Locator[] {
  return [
    // Live editor: "Run Ctrl" (accessible name includes the shortcut hint).
    page.getByRole("button", { name: /^run ctrl\b/i }),
    page.getByRole("button", { name: /^\s*(run|generate)\b/i }),
    page.getByRole("button", { name: /run|generate/i }),
    page.locator('button[aria-label*="generate" i], button[aria-label*="run" i]'),
  ];
}

function downloadCandidates(page: Page): Locator[] {
  return [
    page.getByRole("button", { name: /download/i }),
    page.getByRole("link", { name: /download/i }),
    page.locator('button[aria-label*="download" i], a[download]'),
  ];
}

async function findTranscriptField(page: Page, styleField: Locator | null): Promise<Locator | null> {
  const specific = await firstVisible(transcriptCandidates(page));
  if (specific) return specific;
  // Generic fallback: first visible textarea/contenteditable that is not
  // the style field (compared by element handle).
  const all = page.locator('textarea, [contenteditable="true"]');
  let styleHandle: unknown = null;
  if (styleField) styleHandle = await styleField.elementHandle().catch(() => null);
  const count = Math.min(await all.count().catch(() => 0), 10);
  for (let i = 0; i < count; i += 1) {
    const item = all.nth(i);
    if (!(await item.isVisible().catch(() => false))) continue;
    if (styleHandle) {
      const handle = await item.elementHandle().catch(() => null);
      if (handle === styleHandle) continue;
    }
    return item;
  }
  return null;
}

async function controlsPresent(page: Page): Promise<boolean> {
  if (page.url().includes("accounts.google.com")) return false;
  if (await firstVisible(generateCandidates(page))) return true;
  if (await firstVisible(transcriptCandidates(page))) return true;
  // Signed-in landing page: no editor controls until "Create new dialog"
  // is clicked, but its presence means the login gate is already passed.
  if (await firstVisible(createDialogCandidates(page))) return true;
  return false;
}

/**
 * Open the speech-block editor if it is not already open (live flow:
 * "Create new dialog" on the landing page). Reuses the open dialog/block
 * when present so cues can be generated back-to-back in one editor.
 */
async function ensureEditor(page: Page): Promise<void> {
  if (await firstVisible(transcriptCandidates(page))) return;
  const create = await firstVisible(createDialogCandidates(page));
  if (!create) return;
  await create.click({ timeout: 10_000 });
  await Bun.sleep(2_000);
}

/**
 * Apply a cue's style in the live editor's "Style" menu. The menu lists
 * the prebuilt presets as menuitems ("<Label> <instruction>", matching
 * VOICE_STYLES) plus a "Describe the voice style" textbox for custom
 * instructions. Returns true when a style control was applied (the
 * transcript then carries the cue text alone); false when the UI has
 * no style button (caller folds the direction into the transcript).
 */
async function applyStyle(page: Page, cue: Cue): Promise<boolean> {
  const instruction = styleInstruction(cue.style) || cue.style;
  const styleButton = await firstVisible([
    page.getByRole("button", { name: /^style$/i }),
    page.getByRole("button", { name: /style/i }).first(),
  ]);
  if (!styleButton) return false;
  await styleButton.click({ timeout: 5_000 });
  await Bun.sleep(800);
  const preset = VOICE_STYLES.find((style) => style.id === cue.style.trim().toLowerCase());
  if (preset) {
    const item = await firstVisible([
      page.getByRole("menuitem", { name: new RegExp(`^${preset.label}\\b`, "i") }),
      page.getByRole("menuitem", { name: new RegExp(preset.instruction.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }),
    ]);
    if (item) {
      await item.click({ timeout: 5_000 });
      await Bun.sleep(600);
      // The chip's visible text becomes the preset label (its accessible
      // name stays "Style"); warn on mismatch, never fail the cue on it.
      const chip = (await styleButton.innerText({ timeout: 3_000 }).catch(() => "")).replace(/\s+/g, " ").trim();
      if (chip && !chip.toLowerCase().includes(preset.label.toLowerCase())) {
        warn(`${cue.id} style chip reads "${chip}" after selecting ${preset.label} (continuing)`);
      }
      return true;
    }
    warn(`${cue.id} style preset "${preset.label}" not found in the Style menu; falling back to the description box`);
  }
  const describe = await firstVisible(styleFieldCandidates(page));
  if (!describe) {
    // Close the menu again so it cannot shadow the transcript field.
    await styleButton.click({ timeout: 5_000 }).catch(() => undefined);
    return false;
  }
  await fillField(describe, instruction);
  await describe.press("Enter").catch(() => undefined);
  await Bun.sleep(600);
  await styleButton.click({ timeout: 5_000 }).catch(() => undefined);
  await Bun.sleep(400);
  return true;
}

/**
 * Text of a visible generation-failure toast ("Failed to generate
 * content: …"), or null. Lets a refused generation (e.g. permission
 * denied on an account without a linked paid API key) fail the cue
 * immediately with the UI's own message instead of timing out.
 */
async function generationFailureText(page: Page): Promise<string | null> {
  const toast = await firstVisible([page.getByText(/failed to generate/i)]);
  if (!toast) return null;
  const text = (await toast.innerText({ timeout: 3_000 }).catch(() => "")).replace(/\s+/g, " ").trim();
  return text.slice(0, 200) || null;
}

/** Dismiss a leftover failure toast so its text cannot mask the next cue's own failure. */
async function dismissFailureToast(page: Page): Promise<void> {
  if (!(await generationFailureText(page))) return;
  const dismiss = await firstVisible([page.getByRole("button", { name: /^dismiss$/i })]);
  if (dismiss) await dismiss.click({ timeout: 5_000 }).catch(() => undefined);
  await Bun.sleep(300);
}

function waitForEnter(): Promise<void> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin });
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      try {
        rl.close();
      } catch {
        // stdin already closed
      }
      resolve();
    };
    rl.once("line", finish);
    rl.once("close", finish);
  });
}

/**
 * Select `voice` in the voice picker if one exists. Returns the readable
 * selected-voice text re-read after the attempt, or null when no voice
 * selector was found / its text is unreadable (the caller then refuses to
 * generate with an unverified voice). Throws when a found control cannot
 * be operated (click / selectOption failure, or the voice option never
 * appears) — a failed click must never be reported as a successful
 * selection.
 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function selectVoice(page: Page, voice: string): Promise<string | null> {
  // Live editor (verified by snapshot): the speaker chip button
  // ("Speaker 1 - <voice>") opens a voice panel with a "Search voices"
  // textbox; the chosen voice is an exact-name button in the results
  // (neighbouring buttons are "Favorite <voice>" / "Remix <voice>" /
  // "Play voice sample", so exact matching matters). The panel closes
  // via "Close panel". Readback is the chip's text after selection.
  const speakerChip = await firstVisible(speakerChipCandidates(page));
  if (speakerChip) {
    const readChip = async (): Promise<string | null> => {
      const fresh = await firstVisible(speakerChipCandidates(page));
      if (!fresh) return null;
      const text = (await fresh.innerText({ timeout: 3_000 }).catch(() => null)) ?? "";
      const cleaned = text.replace(/\s+/g, " ").trim();
      return cleaned || null;
    };
    const current = await readChip();
    if (current && current.toLowerCase().includes(voice.toLowerCase())) return current;
    await speakerChip.click({ timeout: 5_000 });
    await Bun.sleep(800);
    const search = await firstVisible([
      page.getByRole("textbox", { name: /search voices/i }),
      page.getByLabel(/search voices/i),
      page.getByPlaceholder(/search voices/i),
    ]);
    if (search) {
      await fillField(search, voice);
      await Bun.sleep(800);
    }
    const choice = await firstVisible([
      page.getByRole("button", { name: voice, exact: true }),
      page.getByRole("button", { name: new RegExp(`^${escapeRegExp(voice)}(\\s|\\()`, "i") }),
    ]);
    if (!choice) {
      throw new Error(`voice option "${voice}" not found after opening the voice picker${search ? ` (searched "${voice}")` : ""}`);
    }
    await choice.click({ timeout: 5_000 });
    await Bun.sleep(600);
    const closePanel = await firstVisible([page.getByRole("button", { name: /close panel/i })]);
    if (closePanel) await closePanel.click({ timeout: 5_000 }).catch(() => undefined);
    await Bun.sleep(400);
    return readChip();
  }

  // Native <select> voice picker.
  const select = await firstVisible([
    page.locator('select[aria-label*="voice" i]'),
    page.locator('select[name*="voice" i]'),
  ]);
  if (select) {
    let selected = false;
    for (const option of [{ label: voice }, { label: voice.toLowerCase() }]) {
      try {
        await select.selectOption(option, { timeout: 5_000 });
        selected = true;
        break;
      } catch {
        // Try the next spelling.
      }
    }
    if (!selected) throw new Error(`voice selection failed: could not select "${voice}" in the voice picker`);
    const text = await select
      .evaluate("el => el.options && el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : el.value")
      .catch(() => null);
    return typeof text === "string" && text.trim() ? text.trim() : null;
  }

  // Combobox / button opening a voice menu or list.
  const opener = await firstVisible([
    page.getByRole("combobox", { name: /voice/i }),
    page.getByLabel(/voice/i),
    page.locator('button[aria-label*="voice" i]'),
    page.locator("button").filter({ hasText: /voice/i }),
  ]);
  if (opener) {
    await opener.click({ timeout: 5_000 });
    await Bun.sleep(600);
    const choice = await firstVisible([
      page.getByRole("option", { name: new RegExp(voice, "i") }),
      page.getByRole("button", { name: new RegExp(voice, "i") }),
      page.getByText(voice, { exact: false }),
    ]);
    if (!choice) throw new Error(`voice option "${voice}" not found after opening the voice picker`);
    await choice.click({ timeout: 5_000 });
    await Bun.sleep(400);
    const text = await opener.innerText({ timeout: 3_000 }).catch(() => null);
    if (typeof text === "string" && text.trim()) return text.trim().replace(/\s+/g, " ");
    return null;
  }

  // Voice rendered directly as a button/card list.
  const direct = await firstVisible([
    page.getByRole("button", { name: new RegExp(voice, "i") }),
    page.getByText(voice, { exact: false }),
  ]);
  if (direct) {
    await direct.click({ timeout: 5_000 });
    await Bun.sleep(300);
    const after = await direct.innerText({ timeout: 2_000 }).catch(() => null);
    return typeof after === "string" && after.trim() ? after.trim().replace(/\s+/g, " ") : null;
  }

  return null;
}

/**
 * Snapshot the download/audio surface: each visible download control's
 * href/download-name/text/enabled state plus every <audio> element's src.
 * Used as the pre-Generate baseline so a previous cue's result (already
 * enabled before this click) can never satisfy this cue's wait.
 */
async function generationSignature(page: Page): Promise<string> {
  const parts: string[] = [];
  for (const candidate of downloadCandidates(page)) {
    const count = await candidate.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 5); i += 1) {
      const item = candidate.nth(i);
      if (!(await item.isVisible().catch(() => false))) continue;
      const href = await item.getAttribute("href").catch(() => null);
      const downloadName = await item.getAttribute("download").catch(() => null);
      const text = (await item.innerText({ timeout: 1_000 }).catch(() => "")).trim().replace(/\s+/g, " ");
      const enabled = await item.isEnabled().catch(() => false);
      parts.push(`dl:${href ?? ""}|${downloadName ?? ""}|${text}|${enabled ? "enabled" : "disabled"}`);
    }
  }
  const audios = page.locator("audio");
  const audioCount = await audios.count().catch(() => 0);
  for (let i = 0; i < Math.min(audioCount, 5); i += 1) {
    const src = await audios
      .nth(i)
      .evaluate("el => el.currentSrc || el.src || ''")
      .catch(() => null);
    parts.push(`audio:${typeof src === "string" ? src : ""}`);
  }
  return parts.join("\n");
}

/**
 * Wait (up to 120s) for generation to finish: download affordance or an
 * <audio> player. Requires the download/audio signature to CHANGE from
 * `baseline` (snapshot before clicking Generate) — or a disable->enable
 * transition observed while waiting — so an already-enabled previous
 * cue's download control does not satisfy the wait and capture stale audio.
 */
async function waitForGeneration(page: Page, baseline: string, baselineFailure: string | null = null): Promise<Locator> {
  const deadline = Date.now() + GENERATE_TIMEOUT_MS;
  let sawChange = false;
  while (Date.now() < deadline) {
    if (page.isClosed()) throw new Error("browser page closed during generation");
    // A new failure toast (e.g. "permission denied") ends the wait at
    // once; a toast already present before this cue's click is ignored.
    const failure = await generationFailureText(page);
    if (failure && failure !== baselineFailure) {
      throw new Error(`generation failed in AI Studio UI: ${failure}`);
    }
    const signature = await generationSignature(page);
    if (signature && signature !== baseline) sawChange = true;
    const download = await firstVisible(downloadCandidates(page));
    if (download && (await download.isEnabled().catch(() => false))) {
      if (sawChange) return download;
      // Enabled download carried over from a previous cue; keep waiting
      // for this cue's result to actually change the surface.
    }
    const audioCount = await page.locator("audio").count().catch(() => 0);
    if (audioCount > 0 && sawChange) {
      const anchor = await firstVisible([page.locator("a[download]")]);
      if (anchor) return anchor;
      // Player changed but no download anchor yet; keep waiting for the button.
    }
    await Bun.sleep(1000);
  }
  throw new Error(`generation did not finish within ${GENERATE_TIMEOUT_MS / 1000}s (no enabled download control)`);
}

interface CapturedAudio {
  bytes: Uint8Array;
  /** Filename suggested by the browser download (or blob anchor), if any. */
  suggestedFilename: string | null;
  /** Temp copy under the debug dir (download path only); caller deletes it after a successful write. */
  tempPath: string | null;
}

/** Capture the generated audio: download event first, blob-fetch fallback second. */
async function captureAudio(page: Page, downloadButton: Locator, cueId: string): Promise<CapturedAudio> {
  try {
    const downloadPromise = page.waitForEvent("download", { timeout: 20_000 });
    // Attach a handler up front: if the click itself fails and we fall
    // through to the blob fallback, this promise's later rejection (e.g.
    // its timeout) must not surface as an unhandled rejection.
    downloadPromise.catch(() => undefined);
    await downloadButton.click({ timeout: 10_000 });
    const download = await downloadPromise;
    const suggestedFilename = download.suggestedFilename() || null;
    await ensureDir(DEBUG_DIR);
    const tempPath = joinPath(DEBUG_DIR, `${cueId}-${suggestedFilename || "download"}`);
    await download.saveAs(tempPath);
    return { bytes: new Uint8Array(await Bun.file(tempPath).arrayBuffer()), suggestedFilename, tempPath };
  } catch (downloadError) {
    // Fallback: many studio UIs expose a blob: anchor / audio src instead of
    // a native download. Fetch it in page context and return the bytes.
    const result = (await page
      .evaluate(
        "async () => {" +
          "  const a = document.querySelector('a[download]');" +
          "  const audio = document.querySelector('audio');" +
          "  const href = (a && a.href) || (audio && audio.src) || '';" +
          "  if (!href) return null;" +
          "  const res = await fetch(href);" +
          "  const buf = new Uint8Array(await res.arrayBuffer());" +
          "  let bin = '';" +
          "  for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));" +
          "  const rawName = (a && a.getAttribute('download')) || (href.split('/').pop() || '').split('?')[0].split('#')[0];" +
          "  let name = rawName;" +
          "  try { name = decodeURIComponent(rawName); } catch { /* keep raw name */ }" +
          "  return { data: btoa(bin), name };" +
          "}",
      )
      .catch(() => null)) as { data?: unknown; name?: unknown } | null;
    if (result && typeof result.data === "string" && result.data) {
      return {
        bytes: Uint8Array.fromBase64(result.data),
        suggestedFilename: typeof result.name === "string" && result.name ? result.name : null,
        tempPath: null,
      };
    }
    throw downloadError instanceof Error ? downloadError : new Error(String(downloadError));
  }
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

const PROBE_SCAN_SCRIPT =
  "(() => {" +
  "  const buttons = [...document.querySelectorAll('button, a')]" +
  "    .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && getComputedStyle(el).visibility !== 'hidden'; })" +
  "    .slice(0, 40)" +
  "    .map(el => ({ tag: el.tagName, text: (el.innerText || '').trim().slice(0, 60), aria: el.getAttribute('aria-label') || '' }));" +
  "  const fields = [...document.querySelectorAll('textarea, [contenteditable=\"true\"], select, input')]" +
  "    .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && getComputedStyle(el).visibility !== 'hidden'; })" +
  "    .slice(0, 20)" +
  "    .map(el => ({ tag: el.tagName, aria: el.getAttribute('aria-label') || '', placeholder: el.getAttribute('placeholder') || '', name: el.getAttribute('name') || '' }));" +
  "  return { buttons, fields, bodyText: (document.body ? document.body.innerText : '').slice(0, 2000) };" +
  "})()";

interface LaunchOptions {
  profile: string;
  headless: boolean;
  browser: ResolvedBrowser;
}

async function launchContext(options: LaunchOptions) {
  log(`browser ${options.browser.label}  profile=${options.profile}  headless=${options.headless}`);
  try {
    return await chromium.launchPersistentContext(options.profile, {
      headless: options.headless,
      executablePath: options.browser.executablePath,
      acceptDownloads: true,
      viewport: { width: 1400, height: 900 },
      args: options.browser.executablePath ? ["--no-first-run", "--no-default-browser-check"] : undefined,
    });
  } catch (error) {
    die(
      `could not launch ${options.browser.label}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

async function cmdProbe(options: LaunchOptions): Promise<void> {
  const context = await launchContext(options);
  let navFailed = false;
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    let navigated = true;
    try {
      await page.goto(STUDIO_URL, { waitUntil: "domcontentloaded", timeout: 60_000 });
    } catch (error) {
      navigated = false;
      warn(`navigation error: ${error instanceof Error ? error.message : String(error)}`);
    }
    await Bun.sleep(4_000);
    // The landing page exposes no editor controls; open the dialog so
    // the probe dumps the speech-block editor selectors, not the cards.
    let editorOpened = false;
    if (!(await firstVisible(transcriptCandidates(page)))) {
      const create = await firstVisible(createDialogCandidates(page));
      if (create) {
        await create.click({ timeout: 10_000 }).catch(() => undefined);
        await Bun.sleep(2_000);
        editorOpened = Boolean(await firstVisible(transcriptCandidates(page)));
      }
    } else {
      editorOpened = true;
    }
    const shot = await screenshot(page, "probe.png");
    const scan = (await page.evaluate(PROBE_SCAN_SCRIPT).catch(() => null)) as {
      buttons?: Array<{ tag: string; text: string; aria: string }>;
      fields?: Array<{ tag: string; aria: string; placeholder: string; name: string }>;
      bodyText?: string;
    } | null;
    log(`probe   url=${page.url()}`);
    log(`probe   title=${await page.title().catch(() => "(unreadable)")}`);
    log(`probe   screenshot=${shot}`);
    log(`probe   controls_present=${await controlsPresent(page)}`);
    log(`probe   editor_opened=${editorOpened}`);
    for (const button of scan?.buttons ?? []) {
      log(`probe   button ${button.tag} text="${button.text}" aria="${button.aria}"`);
    }
    for (const field of scan?.fields ?? []) {
      log(`probe   field ${field.tag} aria="${field.aria}" placeholder="${field.placeholder}" name="${field.name}"`);
    }
    log(`probe   body=${(scan?.bodyText ?? "").replace(/\s+/g, " ").slice(0, 500)}`);
    // Defer exit until after the finally below closes the context —
    // process.exit() here would bypass that close.
    if (!navigated) navFailed = true;
  } finally {
    await context.close().catch(() => undefined);
  }
  if (navFailed) process.exit(1);
}

async function main(): Promise<void> {
  const { positional, flags } = parseArgs(process.argv.slice(2));

  // Validate --limit before anything can launch a browser.
  let limit = Number.POSITIVE_INFINITY;
  if (flags.limit !== undefined) {
    const rawLimit = flags.limit;
    if (typeof rawLimit !== "string" || !/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || !Number.isInteger(Number(rawLimit))) {
      die(
        "usage: bun run tts:browser -- <episode-id> <cut> [--voice Name] [--browser brave|chromium] [--profile <dir>] [--headless] [--only s001,s002] [--limit N] [--force] [--dry-run]  |  bun run tts:browser -- --probe  (--limit must be a positive integer)",
      );
    }
    limit = Number(rawLimit);
  }

  // Standalone diagnostic: launch, screenshot, dump controls, close.
  // No episode/cut needed; never waits for login. --dry-run beats --probe:
  // with both flags, print the plan and launch nothing.
  if (flags.probe) {
    const profile = flags.profile ? String(flags.profile) : DEFAULT_PROFILE;
    if (flags["dry-run"]) {
      log(`dry-run probe: would launch profile=${profile} headless=${Boolean(flags.headless)} url=${STUDIO_URL}`);
      log("dry-run probe plan only — no launch, no browser started");
      return;
    }
    const browser = await resolveBrowser(flags.browser ? String(flags.browser) : undefined);
    await cmdProbe({ profile, headless: Boolean(flags.headless), browser });
    return;
  }

  const episode = positional[0];
  const cut = positional[1];
  if (!episode || !cut) {
    die(
      "usage: bun run tts:browser -- <episode-id> <cut> [--voice Name] [--browser brave|chromium] [--profile <dir>] [--headless] [--only s001,s002] [--limit N] [--force] [--dry-run]  |  bun run tts:browser -- --probe",
    );
  }

  const voice = String(flags.voice || CHOSEN_VOICE);
  const dryRun = Boolean(flags["dry-run"]);
  const force = Boolean(flags.force);
  const headless = Boolean(flags.headless);
  const only = flags.only ? String(flags.only).split(",").map((id) => id.trim()).filter(Boolean) : null;
  const profile = flags.profile ? String(flags.profile) : DEFAULT_PROFILE;
  const browser = await resolveBrowser(flags.browser ? String(flags.browser) : undefined);

  const epDir = await episodeDir(episode);
  const cutDir = joinPath(epDir, "cuts", cut);
  const cuesPath = joinPath(cutDir, "tts", "cues.md");
  if (!(await exists(cuesPath))) die(`missing tts/cues.md for ${episode}/${cut} (run bun run tts -- init first)`);

  const cues = parseCues(await readText(cuesPath));
  if (!cues.length) die(`no cues in ${cuesPath}`);

  const selected = cues
    .filter((cue) => !only || only.includes(cue.id))
    .slice(0, Number.isFinite(limit) ? limit : undefined);
  if (!selected.length) die("no cues selected (--only/--limit matched nothing)");

  const voDir = joinPath(cutDir, "project", "assets", "vo");
  const existingFor = (cue: Cue): string | null => {
    const names = listDir(voDir);
    return names.find((name) => name.startsWith(`${cue.id}_`)) ?? null;
  };

  if (dryRun) {
    log(`studio  ${STUDIO_URL}`);
    log(`browser ${browser.label}  profile=${profile}  headless=${headless}`);
    await ensureDir(voDir).catch(() => undefined);
    for (const cue of selected) {
      const existing = existingFor(cue);
      const state = existing && !force ? `exists (${existing}), will skip` : "will generate";
      const instruction = styleInstruction(cue.style) || cue.style;
      log(`${cue.id}  ${cue.audio}  style=${cue.style}  instruction="${instruction}"  ${state}`);
    }
    log(`dry-run ${selected.length} cue(s)  voice=${voice}`);
    return;
  }

  if (!(await exists(voDir))) await ensureDir(voDir);
  await ensureDir(profile);
  await ensureDir(DEBUG_DIR);

  // Word timings: regenerated browser audio invalidates prior Speechify
  // marks for that cue. Entries are deleted (and the file rewritten) on
  // each successful generation; untouched otherwise.
  const timingsPath = joinPath(cutDir, "tts", "word-timings.json");
  let timings = await readJson<WordTimingsFile | null>(timingsPath, null);
  let invalidated = 0;
  async function invalidateTiming(cueId: string): Promise<void> {
    if (!timings || !timings.cues.some((entry) => entry.id === cueId)) return;
    timings = { ...timings, generatedAt: nowIso(), cues: timings.cues.filter((entry) => entry.id !== cueId) };
    invalidated += 1;
    await writeJson(timingsPath, timings);
    log(`${cueId}  word-timings entry invalidated (captions fall back to plain text for this cue)`);
  }

  const context = await launchContext({ profile, headless, browser });
  const renames: Array<{ from: string; to: string }> = [];
  let generated = 0;
  let skipped = 0;
  let failed = 0;
  const failedCues: string[] = [];
  const started = Bun.nanoseconds();
  // Fatal errors (login gate, navigation) are captured here and reported
  // via die() only after the finally below has closed the context —
  // dying inside the try would bypass that close.
  let fatal: string | null = null;

  try {
    const page = context.pages()[0] ?? (await context.newPage());

    // Login gate: never automate credentials. If we land on accounts or
    // the generate controls are absent, the operator signs in by hand.
    await page.goto(STUDIO_URL, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await Bun.sleep(2_500);
    let attempts = 0;
    while (!(await controlsPresent(page)) && attempts < 3) {
      attempts += 1;
      log("Browser opened — sign in to Google AI Studio, then press Enter here");
      await waitForEnter();
      await page.goto(STUDIO_URL, { waitUntil: "domcontentloaded", timeout: 60_000 }).catch(() => undefined);
      await Bun.sleep(2_500);
    }
    if (!(await controlsPresent(page))) {
      const shot = await screenshot(page, "login-gate.png");
      throw new Error(`generate controls not found after ${attempts} login attempt(s); see ${shot} (selectors may have changed)`);
    }

    // The live editor opens via "Create new dialog" and is reused for
    // every cue (text replaced per cue). The style is applied through
    // the editor's Style menu when available; otherwise the style
    // direction is folded into the transcript (see applyStyle).
    await ensureEditor(page);

    for (const cue of selected) {
      const existing = existingFor(cue);
      if (existing && !force) {
        skipped += 1;
        if (existing !== cue.audio) renames.push({ from: cue.audio, to: existing });
        continue;
      }

      try {
        await ensureEditor(page);
        const styled = await applyStyle(page, cue);

        const transcriptField = await findTranscriptField(page, null);
        if (!transcriptField) throw new Error("transcript field not found (selectors may have changed)");

        // Voice: select the chosen voice and verify it by re-reading the
        // selected-voice text. A readable mismatch — or an unverifiable
        // selection — fails the cue rather than silently generating with
        // the wrong or an unverified voice.
        const selectedVoice = await selectVoice(page, voice);
        if (selectedVoice === null) {
          throw new Error(`voice selection unverifiable: could not confirm "${voice}" is selected — refusing to generate with an unverified voice`);
        } else if (!selectedVoice.toLowerCase().includes(voice.toLowerCase())) {
          throw new Error(`voice mismatch: selected "${selectedVoice}", expected "${voice}" — refusing to generate with the wrong voice`);
        }

        await fillField(transcriptField, styled ? cue.text : cuePrompt(cue));

        const generateButton = await firstVisible(generateCandidates(page));
        if (!generateButton) throw new Error("generate/run button not found (selectors may have changed)");
        // Baseline before clicking Generate: a previous cue's already-
        // enabled download must not satisfy this cue's wait (stale result).
        const baselineSignature = await generationSignature(page);
        await dismissFailureToast(page);
        const baselineFailure = await generationFailureText(page);
        await generateButton.click({ timeout: 10_000 });

        const downloadButton = await waitForGeneration(page, baselineSignature, baselineFailure);
        const captured = await captureAudio(page, downloadButton, cue.id);
        const bytes = captured.bytes;
        if (!bytes.length) throw new Error("downloaded audio is empty");

        const extension =
          sniffAudioExtension(bytes) ??
          (captured.suggestedFilename ? extensionFromName(captured.suggestedFilename) : null);
        if (!extension) {
          throw new Error(
            `downloaded audio for ${cue.id} is not a recognised audio format ` +
              `(magic bytes and suggested filename "${captured.suggestedFilename ?? ""}" neither identify mp3/wav/ogg) — refusing to write it`,
          );
        }
        const filename = realizeFilename(cue, extension);
        await Bun.write(joinPath(voDir, filename), bytes);
        if (captured.tempPath) await removePath(captured.tempPath).catch(() => undefined);
        for (const stale of listDir(voDir).filter((name) => name.startsWith(`${cue.id}_`) && name !== filename)) {
          await removePath(joinPath(voDir, stale));
          log(`${cue.id}  removed stale ${stale}`);
        }
        if (filename !== cue.audio) renames.push({ from: cue.audio, to: filename });
        await invalidateTiming(cue.id);
        generated += 1;
        log(`${cue.id}  ${filename}  ${humanBytes(bytes.length)}  voice=${selectedVoice}`);
      } catch (error) {
        failed += 1;
        failedCues.push(cue.id);
        // A screenshot failure here must not abort the run: the summary
        // and exit-1 path below are preserved either way.
        let shot = "(screenshot unavailable)";
        try {
          shot = await screenshot(page, `${cue.id}.png`);
        } catch {
          // screenshot() already warns; keep going regardless.
        }
        warn(`${cue.id} failed: ${error instanceof Error ? error.message : String(error)} (screenshot ${shot})`);
      }
    }
  } catch (error) {
    fatal = error instanceof Error ? error.message : String(error);
  } finally {
    await context.close().catch(() => undefined);
  }
  if (fatal !== null) die(fatal);

  await renameInCueSheet(cuesPath, renames);
  const seconds = (Bun.nanoseconds() - started) / 1e9;
  log(
    `done    generated=${generated} skipped=${skipped} failed=${failed}` +
      ` word-timings invalidated=${invalidated} elapsed=${seconds.toFixed(1)}s`,
  );
  log(`voice   ${voice}  browser ${browser.label}`);
  if (failed > 0) {
    log(`failed  ${failedCues.join(", ")} (screenshots in ${DEBUG_DIR})`);
    log("next    re-run the same command to retry only the failed/missing cues");
    process.exit(1);
  }
  log("next    listen to samples, verify (ASR), then set status: ready in tts/cues.md");
  log(`        bun run tts -- check ${episode} ${cut} --release`);
}

if (import.meta.main) {
  await main();
}

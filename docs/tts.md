# TTS

Narration is authored as text, then converted to audio by the operator. The agent never calls a
TTS engine. It writes a cue sheet that is unambiguous enough to paste, one segment at a time.

The same contract covers Bengali and English. The language changes the voice and the
pronunciation notes, not the structure.

A Bengali cue sheet is still written in English. Headings, `status`, section names, the style
line, and every note stay English; only the fenced cue text is Bengali. The same rule applies to
on-screen text and captions. Nothing in the repository is translated for the reader — the
translation only exists in the video.

## Voice styles

| Style | Instruction to give the TTS system |
|---|---|
| Whisper | whisper quietly |
| Friendly | Warm and neutral delivery with micro-pauses |
| Narration | commanding, rich vocal modulation, dramatic pauses |
| Promote | High energy, elongated vowels |
| Podcast | Calm, measured delivery |
| Custom | `custom: <tone, mood, pace>` — the text after the colon is passed through verbatim |

Rules:

- One style per cue. A cut may mix styles, but the switch must be deliberate.
- `narration` is the default for documentary voiceover.
- `custom:` needs at least eight characters of instruction.
- The style is written in the cue sheet, not inside the spoken text.

## Expression tags

Tags are inline, lowercase, and wrapped in angle brackets. They are paced by the TTS system and
never spoken as words.

```
argh
breath
cackle
cheer
chuckle
chuckles
cough
cry
exhales
gasp
giggle
groan
growl
grr
grunt
heavy breath
hiss
laugh
laughter
long pause
moan
pant
pff
phew
scream
short pause
shout
shriek
sigh
sighs
sneeze
snicker
snort
sob
throat-clearing
tsk
whimper
whispering
whispers
yawn
```

Rules:

- Two tags per cue at most. Three or more turns a sentence into a sound effect.
- `<short pause>` and `<long pause>` stand alone between clauses, not inside a word.
- Do not stack tags: `<sighs><short pause>` is invalid.
- Every tag has a closing `>`.
- The `expression` field names the dominant tag, or `none`. Inline tags may still appear in the
  text.
- Tags are for performance, not for facts. Never use `<scream>` to make a claim feel bigger than
  the research supports.

## Segmentation

A cue is one breath group.

- 8–25 words is the target; 30 is the hard ceiling.
- One sentence per cue where possible. Split a long sentence at a comma, not mid-clause.
- A cue never crosses a chapter or scene change.
- Numbers are written as spoken before segmentation.
- Keep names and places exactly as they appear in `research.md`.

## Cue sheet

The agent writes `cuts/<cut>/tts/cues.md` and one text file per cue under
`cuts/<cut>/tts/segments/`.

````markdown
---
episode: "2026-12-12-plassey-1757"
cut: "longform-16x9"
language: bn
status: draft
---

# TTS cues — 2026-12-12-plassey-1757 / longform-16x9

## s001 — Cold open

- audio: s001_bn.mp3
- style: narration
- expression: <short pause>
- words: 16

```text
১৭৫৭ সালের জুন মাসে <short pause> একটি ছোট বাংলা গ্রামে <sighs> সাম্রাজ্যের ভাগ্য বদলে যায়।
```
````

`segments/s001.txt` contains exactly the same text, without the header.

Status values:

| Status | Meaning |
|---|---|
| `draft` | cues exist; audio not converted yet |
| `ready` | every cue has audio at `project/assets/vo/<audio>` |
| `silent` | the cut has no narration by design |

## Commands

```bash
bun run tts -- init <episode-id> <cut>            # write cues + segment files from **VO:** blocks
bun run tts -- init <episode-id> <cut> --force    # regenerate after a script rewrite
bun run tts -- check <episode-id> <cut>           # validate tags, styles, files, word counts
bun run tts -- check <episode-id> <cut> --release # also require status: ready and audio files
bun run tts -- html <episode-id> <cut>            # write a copy-paste page for manual conversion
bun run tts -- html <episode-id> all --open       # write one page per cut with a cue sheet, then open it
```

`init` reads the cut's script (`scripts/longform.md`, or the matching `scripts/short-NN.md`),
finds every `**VO:**` block, splits it into sentences, and writes one cue per sentence. A
sentence longer than 26 words is split at commas, then at word boundaries if it still runs long.
A block whose text starts with `none`, `n/a`, `silent`, or `no narration` is skipped. If no
blocks survive, the cue sheet is written with `status: silent`. Each cue's `expression` field is
derived from the first inline tag in its text (`<tag>`), falling back to `--expression` or `none`.

Use `--style` and `--expression` to set the default for every cue in that run:

```bash
bun run tts -- init 2026-12-12-plassey-1757 longform-16x9 --style podcast --expression "short pause"
```

## Manual conversion

1. Open `cues.md` and pick a cue.
2. Paste the fenced text, including the `<tags>`, into the TTS system.
3. Select the style named on the `style` line. For `custom: ...`, paste the instruction.
4. Save the result as the `audio` filename under `project/assets/vo/`.
5. Repeat for every cue.
6. Set `status: ready` in `cues.md`.
7. Run `bun run tts -- check <episode> <cut> --release`.

Or generate a copy-paste page instead of working from `cues.md` by hand:

```bash
bun run tts -- html <episode-id> <cut>
bun run tts -- html <episode-id> all --open
```

The default output is `episodes/<episode-id>/cuts/<cut>/tts/copy.html`; `--output <path>`
overrides it and resolves relative paths from the repo root. The page lists every cue with its
style, expression, and audio filename, plus copy buttons for the dialogue and for the tone
(the prebuilt label as-is, or the custom instruction). It is a local temp artifact: it is gitignored and never committed. A cut with
`status: silent` produces no page. Burned-in captions for renders are generated
separately: `bun run captions -- <episode> <cut>` (see `docs/captions.md`).

The copy page is rendered from a reusable dark-mode template at `templates/tts-copy.html`.
`bun run tts -- html …` injects one JSON object into that template; the page script builds
everything else from the JSON — the title block, conversion steps, style key, expression
chips, search, `done x/y` counter, and cue cards — so later episodes reuse the same template
by running the same command. The page is self-contained (inline CSS/JS, no fonts or CDN) and
keeps state in memory only.

The top of the page is a studio panel embedding Google AI Studio TTS in an iframe, with a
`↻ reload` button that force-reloads the frame. Note that `aistudio.google.com` sends
`X-Frame-Options: DENY`, so browsers refuse to embed it and the panel may be blank. In that
case use the `Open AI Studio ↗` link next to the reload button, which opens the same studio
page in a new tab; the panel is a convenience, not a requirement.

The operator owns the audio files. They are committed as source assets under
`project/assets/vo/` — CI renders from a clean checkout, so gitignored audio would
404 (`audio_src_not_found`). Only the cue sheet and segment text are needed to rebuild
them (`bun run tts:speechify`) if they are ever regenerated.

## API generation (Speechify)

`scripts/tts-speechify.ts` converts a cue sheet through the Speechify API
(`@speechify/api`, model `simba-3.5`). The chosen voice is the separate
`CHOSEN_VOICE_ID` variable at the top of that file (`geffen_32`); override per run
with `--voice <id>`. Output is MP3.

```bash
bun run tts:speechify -- <episode-id> <cut>                 # all missing cues
bun run tts:speechify -- <episode-id> <cut> --only s001     # one cue
bun run tts:speechify -- <episode-id> <cut> --dry-run       # print the plan, call nothing
bun run tts:speechify -- <episode-id> <cut> --force         # regenerate existing files
```

- The key comes from `SPEECHIFY_API_KEY`; Bun loads `.env` automatically, so put it in
  the repo-root `.env` (gitignored). The key is never printed.
- Cues are sent as SSML (`simba-3.5` applies `<break>` and `<prosody>`):
  `<short pause>` / `<long pause>` become `<break time="400ms" />` /
  `<break time="1000ms" />`; other expression tags (`<sighs>`, `<chuckle>`, …) are
  stripped because simba does not synthesize non-speech sounds. Prebuilt tones map to
  whole-cue prosody (Whisper soft/low, Narration slow, Promote fast/high, Podcast
  soft, Friendly plain); custom tones are sent plain.
- Audio is written to `project/assets/vo/` with the cue's filename. Existing files are
  skipped unless `--force` — re-running resumes, and a cue whose audio exists under a
  different extension keeps that filename in `cues.md` (mixed MP3/WAV folders are fine).
  The tool stops on quota/rate-limit errors instead of hammering the API.
- Generation does **not** set `status: ready`. Listen to samples and run the ASR
  round-trip per `docs/voices.md` first, then set `status: ready` and run
  `bun run tts -- check <episode> <cut> --release`.

## Browser generation (Gemini web UI)

`scripts/tts-browser.ts` drives the Google AI Studio web UI
(`https://aistudio.google.com/generate-speech?model=gemini-3.8-flash-tts`)
with Playwright — no Gemini API key, the operator's signed-in browser
session is the credential. The chosen voice is the separate
`CHOSEN_VOICE` variable at the top of that file (`Alnilam`); override per
run with `--voice`.

```bash
bun run tts:browser -- <episode-id> <cut>                  # all missing cues (headed)
bun run tts:browser -- <episode-id> <cut> --dry-run        # print the plan, launch nothing
bun run tts:browser -- <episode-id> <cut> --only s001      # one cue
bun run tts:browser -- <episode-id> <cut> --limit 5        # first five selected cues
bun run tts:browser -- <episode-id> <cut> --force          # regenerate existing files
bun run tts:browser -- --probe                             # launch, open editor, screenshot, dump controls, close
```

One-time setup and quirks:

- **Browser binary: Brave yes, main Brave profile no.** By default the
  tool launches the operator's Brave binary
  (`Brave-Browser\Application\brave.exe` under `Program Files`, then
  `Program Files (x86)`) via Playwright's `executablePath`, falling back
  to Playwright's bundled Chromium with a warning when Brave is absent
  (`--browser brave|chromium` overrides; the bundled fallback needs
  `bunx playwright install chromium`). It always runs against a
  **separate persistent automation profile**
  (`C:/Users/User/AppData/Local/Temp/opencode/gta-tts-browser-profile`,
  override with `--profile`) — never the operator's main Brave
  user-data dir, which the singleton lock of a running Brave would block
  and concurrent automation could corrupt. Sign in once inside the
  automation window on the first headed run; the session persists in
  that profile.
- **Login is manual.** Headed is the default because sign-in/CAPTCHA may
  need the operator. On the login gate the tool logs "Browser opened —
  sign in to Google AI Studio, then press Enter here" and waits; it never
  automates credential entry. `--headless` exists but a logged-out
  headless profile cannot sign in by itself.
- **Live editor flow (verified by snapshot, 2026-12-15).** The landing
  page has no transcript/voice controls — the tool clicks **Create new
  dialog** (by accessible name) to open the speech-block editor, then
  reuses that one dialog for every cue (transcript text replaced per
  cue). Inside the editor: the speaker chip button
  (`Speaker 1 - <voice>`) opens a voice panel with a **Search voices**
  textbox — the chosen voice is selected by exact button name and read
  back from the chip; `Alnilam` is present in the live picker via that
  search. The **Style** button opens a menu whose prebuilt menuitems
  match the voice-style table above (selected by label); `custom:`
  instructions go into its **Describe the voice style** textbox. The
  transcript is the **Speech block text** textbox and carries the cue
  text alone when a style was applied. Generation is the **Run Ctrl**
  button (enabled once text is present).
- **Prompt format.** If the UI exposes no separate style field, each
  cue is sent as
  `## Style direction:\n<resolved instruction>\n\n## Transcript:\n<cue text>`
  — the same format the deleted Gemini API generator used. Inline
  `<expression>` tags stay in the transcript. A readable voice
  mismatch — or a selection whose voice text cannot be read back and
  verified as the chosen voice — fails the cue instead of silently
  generating with the wrong or an unverified voice.
- **Output.** Audio lands in `project/assets/vo/` under the cue filename
  with the extension realized from the download (magic-byte sniffed:
  mp3/wav/ogg, else the download's suggested filename); bytes that
  neither sniff nor the suggested filename identify as mp3/wav/ogg are
  rejected — the cue fails, no file is written, and word-timings are
  left untouched. `cues.md` audio names are updated when the extension
  differs. Existing files are skipped unless `--force`. Generation does
  **not** set `status: ready`: listen to samples, verify, then set it and
  run `bun run tts -- check <episode> <cut> --release`.
- **Word timings are invalidated on browser regeneration.** Deleting a
  cue's entry from `tts/word-timings.json` marks it stale: karaoke falls
  back to plain captions for that cue until speech marks are recaptured
  via Speechify (`bun run tts:speechify`).
- **Failures screenshot themselves** to
  `C:/Users/User/AppData/Local/Temp/opencode/gta-tts-browser-debug/<cue>.png`
  and the run continues; the exit code is 1 when any cue failed.
- **Caveats, operator-owned:** the AI Studio UI is brittle — selectors
  break when Google redesigns the page (re-run `--probe` after UI
  changes and expect to patch `scripts/tts-browser.ts`). On the account
  used for the 2026-12-15 live check, generation was refused in the UI
  itself ("Failed to generate content: permission denied"; the API-key
  panel likewise failed to list keys and offered to link a **paid** API
  key with billing set up). Browser generation therefore needs an API
  key with billing linked in AI Studio before it can succeed — that
  step is the operator's, never automated here. The tool surfaces such
  a refusal toast as the cue's failure (screenshot saved) instead of
  timing out. Because no generation has succeeded on that account yet,
  the post-generation download shape is **not yet verified live**; the
  generic download/audio capture (with the stale-result signature
  guard) is retained until a successful run confirms it. Use is subject
  to Google's Terms of Service and AI Studio rate limits; staying within
  them, and judging whether web-UI automation is acceptable for the
  account in use, is the operator's responsibility. As a manual
  alternative (not implemented in v1), launch Brave yourself with
  `--remote-debugging-port` and attach Playwright via `connectOverCDP`.

## Quality gate

`bun run tts -- check` fails when:

- the cue sheet or a segment file is missing,
- an id or audio filename is duplicated,
- the style or an expression tag is unknown,
- a segment is empty, shorter than three words, or longer than forty words,
- the segment text and the cue text disagree,
- a tag is unbalanced.

Warnings cover orphan segment files. `--release` additionally requires `status: ready` and the
audio file for every cue. `bun run ci -- verify-files <episode>` runs the same check for every cut.

## Example: two cues

````markdown
## s014 — Chapter 2

- audio: s014_bn.mp3
- style: narration
- expression: <sighs>
- words: 19

```text
কোম্পানির হিসাবরক্ষক <short pause> লাল কালিতে একটি সংখ্যা লিখেছিলেন <sighs> সেই সংখ্যাই ইতিহাস বদলে দেয়।
```

## s015 — Chapter 2

- audio: s015_bn.mp3
- style: podcast
- expression: none
- words: 12

```text
কিন্তু সংখ্যাটি কোথা থেকে এল <short pause> সেটাই আসল প্রশ্ন।
```
````

The first cue uses a pause and a sigh because the line is a reveal. The second drops to a calmer
style for the question that opens the next beat. Neither tag changes a fact.

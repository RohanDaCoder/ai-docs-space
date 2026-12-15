# Shot list — Bun AOT: Compile Once, Launch Instantly

Stage 4 output (`docs/pipeline.md`): one row per scene. Durations are estimated from word
count at 2.4 words/second, with short/long pause time (`<short pause>` = 0.4 s,
`<long pause>` = 1.0 s) and silent holds added in parentheses. One visual idea per
sentence; the per-sentence mapping lives in each script's **Visual** line. All assets are
original SVG/CSS diagrams or type, built in stage 6 — no external images in-video.
Re-hook questions close Ch.1/Ch.2/Ch.3 at 27.4% / 44.5% / 72.1% of long-form VO words
(25/50/75 targets; actuals logged for the retro retention experiment).

## Long-form — longform-16x9 (`scripts/longform.md`, 1034 words)

| ID | VO line (opening; full VO in script) | Words · Est. duration | Visual | Motion | On-screen text | Asset | Pattern change |
|---|---|---|---|---|---|---|---|
| s01 | "Every launch of a big JavaScript tool repeats the same tax." — Cold open | 80 w · 33 s speech (35 s with pauses) | Stopwatch + launch counter; parse/bytecode/JIT bars refill per launch; `0.34 s → 0.16 s` numeral (TNS test, labelled) | Counter tick, bars refill, slow push-in | EVERY LAUNCH PAYS AGAIN; 0.34 s → 0.16 s — CLAUDE CODE (TNS LINUX TEST) | Original SVG/CSS | Counter + number reveal |
| s02 | "Every fresh session pays it again: scripts, terminals, coding agents." — Stakes | 98 w · 41 s speech (42 s) | Session cards stack; CPU-split donut (≈½, talk claim labelled); Dec 2026 preview stamp; canary badge | Cards stack, donut sweep | ≈½ CPU COMPILING ON DEMAND — SUMNER TALK CLAIM; EXPERIMENTAL — NOT STABLE | Original SVG/CSS | New evidence visual (donut) |
| s03 | "Run a TypeScript file directly, and Bun transpiles it on import." — Ch.1, re-hook: "But stand-alone executables still pay it. Why?" | 105 w · 44 s speech (45 s) | Pipeline `.ts → transpile → .pile → parse → LLInt → Baseline → DFG → FTL`; hash card; 4 KB gauge | Left-to-right draw, tier chips light in order | CACHE SAVES TRANSPILING ONLY; STILL PAID EVERY LAUNCH | Original SVG | Diagram draw |
| s04 | "First, Bun stapled the runtime on and called it compiled." — Ch.2, re-hook: "Bytecode promises to remove the parse. What remains?" | 177 w · 74 s speech (76 s) | Sandwich: runtime slab + code slab → executable; `--target` chips; exec-argv callout; launch arrow | Slabs close, chips light, arrow march | MAY 2023 — v0.6.0; --target X64+ARM64; STILL TEXT INSIDE THE BINARY | Original SVG | Diagram build |
| s05 | "Bytecode caching attacks the next step: parse once at bundle time." — Ch.3, re-hook: "What if there were no JIT to tune at all?" | 285 w · 119 s speech (122 s) | `.js + .jsc` fold-in; size bars 1× vs 2–8×; reorder animation `1.01 s → 0.53 s`; JIT-policy dial | Bars grow, blocks snap to front, dial flips | TSC 2× — BUN CLAIM; 1.01 s → 0.53 s; −17% FIRST PROMPT | Original SVG/CSS | Bar chart + reorder snap |
| s06 | "AOT takes that dial to its limit: no JIT for compiled code." — Turn | 213 w · 89 s speech (94 s) | Three-sandwich hero; Link web (proofs green, generic amber); frozen-built-in cards; speculation triptych; Claude memory/binary bars (vendor −47% memory macOS / −50% start Linux, and TNS 167→104 MB idle, 428→295 MB binary, each source-tagged); trim size card (third-party canary hello-world plain 140.4 MB → AOT 68.2 MB → AOT+trim 25.6 MB, source-tagged) | Web edges light, cards flip red/green, bars grow | NO JIT; Array.prototype.push → TypeError; −47% / −50% VENDOR; 167→104 MB TNS | Original SVG/CSS | Hero diagram + silence (long pause) |
| s07 | "The promise holds, conditionally: compile once, launch instantly." — Payoff | 76 w · 32 s speech (33 s) | Decision flowchart (typed? closed? cross? eval-hot?) → `--explain` checklist terminal card | Flowchart resolves top-to-bottom | TYPED · CLOSED · LAUNCHED OFTEN → bun compile; --explain FIRST | Original SVG/CSS | Flowchart resolve |
| s08 | — silence — Quiet beat | 0 w · hold 4 s | Payoff frame held; score thins to one low tone | None (hold) | (payoff text held) | Original CSS | Silence hold |
| s09 | — end card — | 0 w · hold 8 s | Title, year, credits note | Fade in, hold | BUN AOT: COMPILE ONCE, LAUNCH INSTANTLY · 2026 · AI DOCS SPACE | Original CSS type | Title card |

## Short — short-01-9x16 (`scripts/short-01.md`, 182 words)

| ID | VO line (opening; full VO in script) | Words · Est. duration | Visual | Motion | On-screen text | Asset | Pattern change |
|---|---|---|---|---|---|---|---|
| h01 | "Anthropic almost rewrote Claude Code in Rust for speed." — Hook | 22 w · 9 s speech (10 s) | Dark terminal card + hexagonal chip waveform, top zone | Prompt blink, waveform decay | REWRITE THE APP — OR THE COMPILER? | Original SVG/CSS | Hook frame |
| h02 | "Every launch used to re-pay the tax: parse the code, interpret it, compile the hot parts." — Context | 44 w · 18 s speech (18 s) | Tax bars fill (parse/interpret/compile), build-time stamp clears them | Bars fill then clear | EVERY LAUNCH: PARSE · INTERPRET · COMPILE; AOT: NO JIT | Original SVG/CSS | Counter |
| h03 | "Types now only suggest: the compiler must prove each check away." — Turn, types | 30 w · 13 s speech (13 s) | Three-row stack: Proven / Expected / Unknown | Rows light top-to-bottom, last dims amber | TYPES SUGGEST · PROOFS REMOVE CHECKS | Original SVG/CSS | Stack reveal |
| h04 | "Built-ins freeze with it: reassigning array push throws a TypeError." — The catch | 22 w · 9 s speech (9 s) | Red TypeError terminal card + grey interpreter card | Cards stamp in | Array.prototype.push = f → TypeError; eval → INTERPRETED | Original CSS cards | Card stamp |
| h05 | "No cross-compilation either: build where you ship, or stay on the JIT." — The limits | 21 w · 9 s speech (9 s) | Single platform chip pinned; neighbours grey; canary badge | Pin drops, hold | NO CROSS-COMPILE; EXPERIMENTAL — CANARY / PREVIEW | Original SVG/CSS | Pin drop |
| h06 | "The measured delta is real, in independent Linux testing." — Payoff | 27 w · 11 s speech (12 s) | Enormous `0.34 s → 0.16 s` in top zone; terminal card in lower third | Numeral swap on the line | 0.34 s → 0.16 s — WELCOME SCREEN (TNS LINUX TEST) | Original CSS type | Number reveal |
| h07 | "Compile once at build time, launch faster wherever there is code to load, with no warm-up left to pay." — Loop | 16 w · 7 s speech (7 s) | Hook frame returns; waveform flat at zero | Match-cut to h01, waveform flattens | COMPILE ONCE · LAUNCH INSTANTLY | Original SVG/CSS | Loop match-cut |

---
id: "2026-12-15-bun-aot-compilation"
title: "Bun AOT: Compile Once, Launch Instantly"
date: "2026-12-15"
issue: 0
status: draft
language: en
cuts:
  longform: 1
  shorts: 1
preset: botanical-archive
---

# Bun AOT: Compile Once, Launch Instantly

## Promise

Bun's new AOT compiler moves JavaScript compilation from every launch to build time, shipping native machine code with no JIT.

## Audience

JavaScript and TypeScript developers, plus the AI-tooling audience that follows coding agents such as Claude Code. They have felt a large CLI crawl on a cold launch and heard that Bun is fast, but they do not know where the launch milliseconds go or what ahead-of-time compilation changes. They should leave able to say when AOT helps, when it makes code slower, and why types suddenly matter at build time.

## Angle

A hype explainer with honest caveats, built as a short documentary. The cold open contrasts the repeated launch tax with a compiler that pays it once; the chapters then move each piece of work earlier in time — transpilation, embedding, bytecode, and profiled layout — before the turn reveals native code generation with no JIT. The payoff is a decision rule, not a benchmark demo: typed, closed, frequently launched programs gain; dynamic, untyped, or cross-compiled ones stay with the JIT. Every vendor figure is labelled on screen, and the experimental status is stated plainly.

## Must-cite facts

- `bun compile` is short for `bun build --compile --aot`; it compiles the whole program — TypeScript, JavaScript, and npm packages included — to native machine code at build time, and the executable runs without a JIT (Bun docs, Compiler and Ahead-of-time compilation).
- The runtime inside an AOT executable is still JavaScriptCore — same value model, GC, and interpreter; the JITs are not in the binary (Bun, "How Bun's ahead-of-time compiler works", Nov 2026).
- Standalone executables shipped in Bun v0.6.0 (2023-05-16): a runtime copy plus bundled code, cross-compilable with `--target`, with `--compile-exec-argv` for embedded default arguments (Bun v0.6.0 blog; docs, Single-file executable).
- `--bytecode` (v1.1.30, 2024-10-08) pre-generates JSC bytecode so startup skips parsing: Bun claims `tsc` starts twice as fast, while `.jsc` bytecode runs two to eight times the source size and is not portable across Bun versions (Bun v1.1.30 blog; docs, Bytecode Caching).
- `--bytecode-order` (v1.4.3, 2026-10-10) lays bytecode out from a recorded run: one large CLI cold-started in 1.01 s down to 0.53 s, with resident bytecode memory 59.5 MB down to 20.5 MB (official benchmark, unnamed app).
- `--compile-jit-policy` plus `Bun.unsafe.setJITPolicy(1)` keeps run-once startup code interpreted longer, then restores normal JIT thresholds once interactive (v1.4.3 blog; docs).
- The runtime transpiler cache stores files larger than 4 KB as `.pile` entries in a global content-addressed cache; `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` disables it (Bun docs, Environment Variables).
- JavaScriptCore tiers hot code LLInt to Baseline to DFG to FTL by profiling, with OSR exit and watchpoints on failed speculation; bytecode stays resident (WebKit docs and blog).
- Declared types are speculations, never trusted blindly: checks disappear only when proven, and a proven access is a single load, like a struct field (Bun, "How Bun's ahead-of-time compiler works").
- Untyped hot code can run slower than under the JIT; `bun compile --explain` lists slow-path lines worst first with a fix for each (Bun docs, Ahead-of-time compilation).
- Built-in objects are frozen: assigning `Array.prototype.push` throws `TypeError` in an AOT executable, while adding new methods stays allowed (Bun docs, Compatibility).
- `eval`, `new Function`, and runtime-generated Wasm run interpreted with no JIT behind them; imported `.wasm` modules are compiled ahead of time (Bun docs).
- Claude Code 2.1.339 (December 2026 preview) shipped ahead-of-time binaries on every platform: Anthropic reports 47% less memory on macOS and a 50% faster start on Linux via Jarred Sumner to The New Stack (vendor claim via press), while The New Stack's own Linux test measured the welcome screen at 0.34 s down to 0.16 s, idle memory 167 MB down to 104 MB, and the binary 428 MB down to 295 MB (third-party test).
- Jarred Sumner frames the motivation as roughly half of CPU time spent compiling code on demand, and Anthropic rewriting the compiler instead of rewriting Claude Code in Rust (AI Engineer talk transcript, Nov 2026 — talk claim, hedge on air).
- AOT is experimental: absent from stable 1.4.4 and 1.4.5, present in canary builds in December 2026; the stable release date is unverified (Bun docs warnings; dossier verification, 2026-12-15).

## Constraints

- Long-form: 1920x1080, 24 fps, 16:9, 6-8 minutes target. Short: 1080x1920, 30 fps, 9:16, 60-90 seconds.
- Viewer language: English for narration, on-screen text, captions, titles, and thumbnail alt text. All repository prose stays English.
- This cycle stops at script: scaffold compositions stay untouched, and no TTS cues or audio are generated. The English voice is selected and verified in a later stage.
- Compositions (later stage) use original diagrams and type only — SVG pipelines, sandwich diagrams, terminal cards, bar charts. No external images appear in-video. Thumbnails are operator-generated later from `cuts/<cut>/thumbnail.md`; they never appear in-video.
- Wording is mandatory and narrow: experimental, canary, and preview builds as of December 2026. Never claim stable GA, and never state a stable release date — it is unverified.
- Every quantitative claim traces to `research.md` with its reliability label. Vendor, talk, and third-party figures keep their attribution on screen.
- Keep text out of the lower third on long-form and outside the top/bottom platform safe areas on the short. No held text overlap.
- Music, when added, is original and synthesized locally; no third-party samples.

## Cut list

| Cut | Type | Length | Status |
|---|---|---|---|
| longform-16x9 | long-form | 6-8 min | in progress |
| short-01-9x16 | short | 60-90 s | in progress |

## Acceptance

- [x] Research has a source for every claim.
- [x] Script fits the duration at 2.4 words/second (long-form 360-540 s, short 60-90 s).
- [ ] `bun run tts -- check` passes; every cue has a style and only valid tags.
- [ ] VO verified with ASR before bulk conversion.
- [ ] Every asset passed license, watermark, and factual-match gates.
- [x] `thumbnail.md` names the ratio and a story-specific prompt; the image is generated by the operator later.
- [ ] `check` reports 0 errors.
- [ ] Snapshots reviewed and recorded in `qa/vlm-review.md`.
- [ ] Draft render reviewed by a human.
- [ ] Retro written and metrics recorded.
- [ ] GenAI-disclosure decision recorded per cut in `social/metadata.md` before publish (pending: no realistic AI imagery or narration is planned; confirm the basis at publish).

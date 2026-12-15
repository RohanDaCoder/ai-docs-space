---
episode: "2026-12-15-bun-aot-compilation"
cut: longform-16x9
language: en
voice: ""
target_duration: 458
target_words: 1034
status: draft
---

# Long-form script — Bun AOT: Compile Once, Launch Instantly

Pacing: 2.3–2.5 words per second. Leave silence between chapters. Mark every visual beat.

Every `**VO:**` block becomes a TTS cue. Write one breath group per sentence, keep it under 26
words, and allow inline `<expression>` tags. Do not put stage directions inside the quote; put
them in the visual line instead.

## Cold open (0:00–0:35)

**VO:**
> Every launch of a big JavaScript tool repeats the same tax.
> The runtime re-reads thousands of modules, re-parses them, and re-compiles the hot parts.
> Then the process exits, and the work is thrown away.
> Bun's new AOT compiler does that work once, <short pause> at build time.
> It ships native machine code instead, <long pause> with no JIT warm-up at all.
> Claude Code now reaches its welcome screen faster, <short pause> zero point three four seconds down to zero point one six, in independent Linux testing.

**Visual:** A full-bleed stopwatch over a launch counter. Three stacked bars — parse, bytecode, JIT tier-up — fill on each launch tick, then reset and refill. The `0.34 s → 0.16 s` numeral lands with the final line, labelled "Claude Code welcome screen — The New Stack Linux test". No logo. One visual idea per sentence: tax, repetition, discard, build-time payment, native code, measured delta.

**On-screen text:**
- EVERY LAUNCH PAYS AGAIN
- PARSE → BYTECODE → JIT TIER-UP — EVERY TIME
- COMPILED ONCE — AT BUILD TIME
- 0.34 s → 0.16 s — CLAUDE CODE WELCOME SCREEN (THE NEW STACK, LINUX TEST)

## Stakes (0:35–1:17)

**VO:**
> Every fresh session pays it again: scripts, terminals, coding agents.
> In a conference talk, Bun lead Jarred Sumner says roughly half of CPU time goes to compiling code on demand.
> That is a talk claim about his workload, <short pause> not a universal law.
> Anthropic just shipped the test case: Claude Code's December preview moved every platform to ahead-of-time binaries.
> The compiler is still experimental, <short pause> in canary and preview builds, not in a stable release.
> How Bun stopped JIT-compiling your app on every launch, <short pause> by compiling it once, ahead of time.
> The question is when paying for it pays off.

**Visual:** Typographic session cards stack one per sentence — each new terminal is a fresh tax. A CPU-split donut appears for the talk claim, labelled "Sumner talk claim — his workload". The Claude Code preview line earns a small "Dec 2026 preview" stamp; the experimental line gets a canary badge. No vendor logos.

**On-screen text:**
- EVERY SESSION PAYS THE TAX AGAIN
- ≈½ CPU COMPILING ON DEMAND — SUMNER TALK CLAIM
- DEC 2026 — CLAUDE CODE PREVIEW, AOT ON EVERY PLATFORM
- EXPERIMENTAL — CANARY / PREVIEW, NOT STABLE

## Chapter 1 — The old tax (1:17–2:02)

**VO:**
> Run a TypeScript file directly, and Bun transpiles it on import.
> Files over four kilobytes cache on disk, so later launches skip transpiling.
> The cache is global and content addressed: <short pause> identical bytes reuse one entry.
> Then JavaScriptCore parses the code into bytecode and runs it in its interpreter.
> The interpreter tier, LLInt, costs nothing to start.
> Hot functions graduate: Baseline first, then the optimizing DFG and FTL tiers.
> Profiling drives every promotion, <short pause> and failed guesses bail back out.
> Notice what the cache bought: <short pause> it skipped transpiling, nothing more.
> Parsing, interpreting, profiling, and tiering still happen on every launch.
> But stand-alone executables still pay it. Why?

**Visual:** Pipeline SVG, left to right: `.ts file → transpile → .pile cache (hit/miss fork) → JSC parse → bytecode → LLInt → Baseline → DFG → FTL`. A content-hash key card ("same bytes in = same entry out") and a 4 KB threshold gauge animate with their sentences. Tier chips light in order. The final question holds on the full pipeline with the cheap steps struck through and the launch steps lit.

**On-screen text:**
- .ts → TRANSPILE → .pile CACHE → PARSE → LLInt → BASELINE → DFG → FTL
- CACHE: >4 KB FILES — GLOBAL, CONTENT-ADDRESSED
- CACHE SAVES TRANSPILING ONLY
- STILL PAID EVERY LAUNCH: PARSE · INTERPRET · PROFILE · TIER

## Chapter 2 — Staple the runtime on (2:02–3:18)

**VO:**
> First, Bun stapled the runtime on and called it compiled.
> In May twenty twenty-three, Bun learned to staple the runtime to your program.
> Version zero point six point zero shipped standalone executables: <short pause> one copy of Bun, your bundled code inside.
> Cross-compile targets cover Linux, Windows, and macOS, on both x sixty-four and ARM chips.
> Eight targets ship from one build system, including the musl variants for Alpine.
> You can even bake in default arguments, so the executable launches already configured.
> Bun's example bakes in a memory cap and a user-agent, before your code even runs.
> Minify shrinks the bundle; <short pause> a compressed sourcemap keeps stack traces pointing home.
> The map itself compresses with zstd, so traces stay cheap to ship.
> Define inlines build-time constants, <short pause> and dead branches vanish before shipping.
> It feels finished, but at launch the runtime starts from the top.
> The bundled JavaScript is still text inside the binary.
> JavaScriptCore still parses it, <short pause> still bytecodes it, <short pause> still tiers it up.
> Transpile moved earlier.
> Compilation on launch did not.
> Bytecode promises to remove the parse. What remains?

**Visual:** Sandwich SVG: runtime slab plus code slab closing into one executable. Cross-compile target chips (`bun-linux-x64`, `bun-linux-arm64`, `bun-windows-x64`, `bun-darwin-arm64`, musl variants) light as pills. A callout card shows `--compile-exec-argv="--smol --user-agent=<name>"`. Launch arrow beneath: `embedded JS → parse → bytecode → LLInt → JIT tiers`, with the JS layer labelled "readable text inside the binary".

**On-screen text:**
- MAY 2023 — v0.6.0: RUNTIME + BUNDLED SOURCE
- --target: LINUX · WINDOWS · MACOS — X64 + ARM64 (+ MUSL)
- --compile-exec-argv="--smol" — BAKED-IN DEFAULT ARGS
- --compile --minify --sourcemap — THE PRODUCTION RECIPE
- STILL TEXT INSIDE THE BINARY — PARSED EVERY LAUNCH

## Chapter 3 — Bytecode, profiled (3:18–5:19)

**VO:**
> Bytecode caching attacks the next step: parse once at bundle time.
> In October twenty twenty-four, version one point one point thirty embedded pre-made bytecode.
> Launch now decodes and links that bytecode, instead of parsing source first.
> Bun's example: <short pause> the TypeScript compiler starts twice as fast.
> Bytecode is still not machine code, and the JIT still tiers on launch.
> It also bloats: <short pause> two to eight times the source size.
> And it is version locked: <short pause> a mismatched stamp quietly falls back to parsing.
> Bytecode travels across architectures, just never across Bun versions.
> Module builds also embed the import graph, so the engine skips parsing entirely.
> A depth dial compiles only the top levels ahead, leaving deeper functions to parse on first call.
> Bun says a two thousand three hundred module CLI reached its first prompt seventeen percent sooner.
> Build-time bytecode optimizations run too, unless you switch them off.
> Version one point four point three profiles the launch itself: <short pause> record one real run, then lay the used bytecode at the front.
> Functions match by syntax hash, so profiles survive small code changes.
> One large CLI cold-started in one point zero one seconds.
> Reordered by profile, <short pause> it starts in zero point five three.
> Resident bytecode memory falls from fifty-nine point five megabytes to twenty point five.
> Same trick, new admission: <short pause> startup was dominated by touching cold code.
> A dial appears for the JIT itself: startup code stays interpreted longer.
> Once the first screen is interactive, one call flips thresholds back to normal.
> Why slow the JIT down?
> Compiling run-once startup code often never pays back.
> Decode work falls, <short pause> six point three percent of instructions on a two thousand module tool, Bun reports.
> What if there were no JIT to tune at all?

**Visual:** `.js + .jsc` split-file diagram folding into a single binary. Size bars: source 1× vs bytecode 2–8× (exact range labelled; "vendor figure" tag). The `tsc` line carries a "Bun claim" tag. Bytecode-order reorder animation: shuffled blocks snap to front-of-file order beside `1.01 s → 0.53 s` and `59.5 MB → 20.5 MB`. A JIT-policy dial graphic shows thresholds scaled, flipping back to `Bun.unsafe.setJITPolicy(1)` after the first screen.

**On-screen text:**
- OCT 2024 — v1.1.30: --bytecode (TSC 2× — BUN CLAIM)
- .jsc: 2–8× SOURCE SIZE · VERSION-LOCKED
- --bytecode-order: 1.01 s → 0.53 s · 59.5 MB → 20.5 MB
- ~2,300-MODULE CLI: FIRST PROMPT −17%
- --compile-jit-policy + setJITPolicy(1)

## Turn — No JIT at all (5:19–6:53)

**VO:**
> AOT takes that dial to its limit: <short pause> no JIT for compiled code.
> Anthropic faced a fork: rewrite Claude Code in Rust, <short pause> or rewrite the compiler.
> AOT follows imports, type-checks TypeScript, <short pause> and stops the build on any error.
> Link proves reachable functions and layouts whole-program, then emits native code.
> JavaScriptCore still underpins values, garbage collection, and the interpreter.
> Types only suggest; <short pause> proofs remove checks.
> Proven access is one load at a fixed offset, <short pause> like a struct field in Go or Rust.
> Built-ins freeze, so reassigning a core method like array push <short pause> throws a TypeError.
> Adding your own methods still works.
> Eval and new Function run interpreted only, <short pause> with no JIT behind them.
> Hot code generated from strings pays full interpreter price.
> Downloaded WebAssembly meets the same fate; <short pause> imported modules compile ahead of time.
> <long pause> Anthropic reports forty-seven percent less memory on macOS and a fifty percent faster Linux start.
> The New Stack measured idle memory falling from one hundred sixty-seven to one hundred four megabytes.
> The binary shrank from four hundred twenty-eight to two hundred ninety-five megabytes.
> Untyped hot code can run slower than the JIT it replaced.
> There is no cross-compilation: <short pause> build on the platform you ship to.
> Tiny programs gain nothing measurable in testing.
> Still experimental: <short pause> canary and preview builds only, never stable.

**Visual:** Hero three-sandwich comparison (source / bytecode / machine code) with launch arrows — machine code maps straight to execution, runtime strings branch to LLInt. Whole-program "web" SVG: functions as nodes, Link edges lighting proofs green, generic arms amber. Frozen-built-in cards: `Array.prototype.push = f` → red TypeError vs `Array.prototype.last = f` → green check. Type-speculation triptych: Proven (single load) / Expected (check + fast path) / Unknown (stub call). Claude bars with per-bar source tags: vendor figures vs TNS test; own-test sizes (160.7 MB source vs 73.0 MB AOT) on a side strip.

**On-screen text:**
- bun compile = bun build --compile --aot — NO JIT
- TYPES SUGGEST · LINK PROVES · PROVEN = ONE LOAD
- Array.prototype.push = f → TypeError (FROZEN)
- eval / new Function → LLInt — NO JIT BEHIND IT
- ANTHROPIC REPORTS: −47% MEMORY (MACOS) · −50% START (LINUX)
- TNS LINUX TEST: 167 MB → 104 MB IDLE · 428 MB → 295 MB BINARY
- EXPERIMENTAL — CANARY / PREVIEW ONLY

## Payoff (6:53–7:26)

**VO:**
> The promise holds, conditionally: <short pause> compile once, launch instantly.
> Bytecode removed the parse. AOT removes the warm-up.
> Choose AOT when the program is typed, closed, and launched often.
> Run the explain report first, <short pause> and let it name every slow path.
> Stay with the JIT for untyped hot libraries, runtime code generation, cross-compilation, or breakpoints.
> The compilation did not disappear; <short pause> it moved to build time and is paid exactly once.
> When stable ships, <short pause> treat gains as preview results.

**Visual:** Decision flowchart — typed? closed? cross-compiled? eval-hot? — routing to AOT vs JIT. It resolves to a terminal checklist card: `bun compile --explain` first, worst slow path on top. No baked-lettering dependency; typographic treatment only.

**On-screen text:**
- TYPED · CLOSED · LAUNCHED OFTEN → bun compile
- bun compile --explain — SLOW PATHS, WORST FIRST
- UNTYPED / EVAL-HOT / CROSS-COMPILED → STAY ON THE JIT

## Quiet beat (7:26–7:30)

Two to four seconds of silence before the end card. The score thins to a single low tone. Hold the payoff frame.

## End card (7:30–7:38)

Title, year, credits note. No "subscribe" inside the story.

**On-screen text:**
- BUN AOT: COMPILE ONCE, LAUNCH INSTANTLY
- 2026
- AI DOCS SPACE — DOCUMENTARY

## Word budget

| Section | Words | Speech at 2.4 w/s | With pauses |
|---|---|---|---|
| Cold open | 80 | 33 s | 35 s |
| Stakes | 98 | 41 s | 42 s |
| Chapter 1 | 105 | 44 s | 45 s |
| Chapter 2 | 177 | 74 s | 76 s |
| Chapter 3 | 285 | 119 s | 122 s |
| Turn | 213 | 89 s | 94 s |
| Payoff | 76 | 32 s | 33 s |
| Quiet beat | 0 | 0 s | 4 s |
| End card | 0 | 0 s | 8 s |
| **Total** | **1034** | **431 s** | **458 s** |

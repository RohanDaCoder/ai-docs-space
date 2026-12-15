---
episode: "2026-12-15-bun-aot-compilation"
status: draft
last_verified: "2026-12-15"
---

# Research — Bun AOT: Compile Once, Launch Instantly

## The claim

Bun's AOT compiler moves JavaScript compilation from every launch to build time, emitting native machine code with no JIT — a win only where types can be proven and the program stays closed.

## Timeline

| Date | Event | Source |
|---|---|---|
| 2023-05-16 | Bun v0.6.0 ships standalone executables: a runtime copy plus bundled code (`bun build --compile`). | [Bun v0.6.0 blog](https://bun.com/blog/bun-v0.6.0) |
| 2024-10-08 | Bun v1.1.30 adds `--bytecode`: pre-generated JSC bytecode embedded so startup skips parsing. | [Bun v1.1.30 blog](https://bun.com/blog/bun-v1.1.30) |
| 2026-10-10 | Bun v1.4.3 adds `--bytecode-order` (profile-guided layout) and `--compile-jit-policy`; a roughly 2,300-module CLI first prompt drops 698 ms to 579 ms. | [Bun v1.4.3 blog](https://bun.com/blog/bun-v1.4.3) |
| 2026-10-25 | WebKit AOT back end merges (oven-sh/WebKit PR #757; snippet-level source). | [oven-sh/WebKit PR #757](https://github.com/oven-sh/WebKit/pull/757) |
| 2026-10-31 | Independent Linux canary test publishes AOT size and startup measurements (see Claims #27). | [Satyajit Ghana](https://ai.satyajit.si/articles/bun-aot) |
| 2026-11-07 | Bun AOT front end merges (oven-sh/bun PR #47942; snippet-level source). | [oven-sh/bun PR #47942](https://github.com/oven-sh/bun/pull/47942) |
| 2026-11-12 | Jarred Sumner tells AI Engineer CODE 2026 that roughly half of CPU time is spent compiling code on demand. | [Talk transcript](https://ai.engineer/api/code/reading-download/transcripts/jarred-sumner.md) |
| 2026-11-19 | Bun v1.4.5, the latest stable blog post at research time, is a security release with no AOT. | [Bun v1.4.5 blog](https://bun.com/blog/bun-v1.4.5) |
| 2026-12-07–08 | Claude Code 2.1.339 preview ships ahead-of-time binaries on every platform (changelog via The New Stack). | [The New Stack](https://thenewstack.io/claude-code-bun-aot/) |
| 2026-12-10 | The New Stack publishes Sumner interview figures and its own Linux test of Claude Code 2.1.339 vs 2.1.337. | [The New Stack](https://thenewstack.io/claude-code-bun-aot/) |
| 2026-12-15 | Hands-on check on global `1.5.0-canary.1+bb127875f` (Windows x64): source-embed, bytecode, and AOT builds all run; see Claims #26. | Session verification (dossier Sources #29) |

## Claims

| # | Claim | Source | Confidence | Used in |
|---|---|---|---|---|
| 1 | `bun compile` is short for `bun build --compile --aot`: the whole program — TypeScript, JavaScript, npm packages included — is compiled to machine code at build time and runs without a JIT. | [Bun docs, Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [Compiler overview](https://bun.com/docs/compiler) | high | longform Turn, Payoff; short Hook, Turn |
| 2 | The runtime inside an AOT executable is still JavaScriptCore — same JSValue encoding, Structures, GC, arrays, strings, and interpreter. The JITs are absent from the binary. | [How Bun's ahead-of-time compiler works](https://bun.com/bun-aot-how) | high | longform Turn |
| 3 | Without AOT, a launch still pays parse to bytecode to LLInt interpretation to JIT tier-up for every bundled module; `--compile` has already moved transpile to build time, but parsing and tiering repeat at every launch. | [Bun docs, Single-file executable](https://bun.com/docs/compiler/executables); [Bytecode Caching](https://bun.com/docs/compiler/bytecode) | high | longform Cold open, Ch.1, Ch.2; short Context |
| 4 | At `bun run`, files larger than 4 KB get transpiled output plus sourcemap cached on disk (`.pile`) in a global, content-addressed cache directory; setting `BUN_RUNTIME_TRANSPILER_CACHE_PATH` to `0` disables it. Repeat launches reuse the entry and skip re-transpiling. | [Bun docs, Environment Variables](https://bun.com/docs/runtime/environment-variables) | high | longform Ch.1 |
| 5 | JavaScriptCore promotes hot code LLInt to Baseline to DFG to FTL by profiling and on-stack replacement, and bails out via OSR exit plus watchpoints when speculations fail; bytecode stays resident for the function's lifetime. LLInt is the zero-startup-cost tier. | [WebKit JSC deep dive](https://docs.webkit.org/Deep%20Dive/JSC/JavaScriptCore.html); [Speculation in JavaScriptCore](https://webkit.org/blog/10308/speculation-in-javascriptcore/) | high | longform Ch.1 |
| 6 | Standalone executables shipped in Bun v0.6.0 (2023-05-16) as a runtime copy plus bundled transpiled source, cross-compilable with `--target` to Linux, Windows, and macOS on x64 and ARM64 (including musl variants). | [Bun v0.6.0 blog](https://bun.com/blog/bun-v0.6.0); [Single-file executable](https://bun.com/docs/compiler/executables) | high | longform Ch.2 |
| 7 | `--compile-exec-argv` prepends arguments to the executable's `process.execArgv`; `--minify` shrinks transpiled output and `--sourcemap` embeds a compressed map so stack traces point at original sources. The recommended production combo is `--compile --minify --sourcemap`. Bun's example bakes `--smol` and a custom user-agent; the sourcemap compresses with zstd; `--define` inlines build-time constants so dead branches disappear. | [Single-file executable](https://bun.com/docs/compiler/executables) | high | longform Ch.2 (visual cards; VO paraphrases exec-argv) |
| 8 | `--bytecode` (v1.1.30, 2024-10-08) pre-generates JSC bytecode at bundle time so startup skips parsing; Bun claims the TypeScript compiler (`tsc`) starts twice as fast with it. | [Bun v1.1.30 blog](https://bun.com/blog/bun-v1.1.30); [Bytecode Caching](https://bun.com/docs/compiler/bytecode) | medium — vendor claim (one workload) | longform Ch.3 |
| 9 | Embedded `.jsc` bytecode is two to eight times the source size, is not portable across Bun versions (a version-hash mismatch silently falls back to parsing source), and standalone bytecode builds still require the source. Module (ESM) builds also embed the import graph so JSC skips parsing entirely; `--bytecode-depth` compiles only the top levels ahead of time; bytecode is architecture-independent; build-time bytecode optimization passes run unless disabled. | [Bytecode Caching](https://bun.com/docs/compiler/bytecode); [Bun v1.1.30 blog](https://bun.com/blog/bun-v1.1.30) | medium — vendor claim (directionally uncontested) | longform Ch.3 |
| 10 | `--bytecode-order` lays bytecode out from a recorded run (`BUN_BYTECODE_ORDER_OUT`): one unnamed large CLI cold-started in 1.01 s down to 0.53 s, with resident bytecode memory 59.5 MB down to 20.5 MB. Functions match by syntax hash, so profiles survive small code changes. | [Single-file executable](https://bun.com/docs/compiler/executables); [Bun v1.4.3 blog](https://bun.com/blog/bun-v1.4.3) | high — official benchmark (unnamed app) | longform Ch.3 |
| 11 | Bun v1.4.3 startup work: a roughly 2,300-module CLI first prompt improved 698 ms to 579 ms (−17%), and bytecode decode changes alone cut instructions 6.3% on a roughly 2,000-module CLI. | [Bun v1.4.3 blog](https://bun.com/blog/bun-v1.4.3) | high — official benchmark (unnamed apps) | longform Cold open ("thousands of modules"), Ch.3 visual |
| 12 | `--compile-jit-policy <n>` scales JSC tier-up thresholds so run-once startup code stays interpreted longer; `Bun.unsafe.setJITPolicy(1)` restores normal policy once interactive. | [Bun v1.4.3 blog](https://bun.com/blog/bun-v1.4.3); [Single-file executable](https://bun.com/docs/compiler/executables) | high | longform Ch.3 |
| 13 | The AOT pipeline follows imports, type-checks TypeScript (errors stop the build with exit 1 and no executable), runs whole-program Link to prove reachable functions and object layouts, then emits x64 and ARM64 machine code. JavaScript does not go through JSC's B3/Air back ends, and nothing is cached between builds. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [How Bun's ahead-of-time compiler works](https://bun.com/bun-aot-how); [WebKit AOT README](https://github.com/oven-sh/WebKit/blob/main/Source/JavaScriptCore/aot/README.md) | high | longform Turn |
| 14 | Declared types are speculations, never trusted blindly: a check is removed only when proven by definition, dominating check, Link, or proven caller arguments. Accesses resolve as Proven (single load, no check), Expected (fast-path check), or Unknown (site-cache stub call). | [How Bun's ahead-of-time compiler works](https://bun.com/bun-aot-how); [Ahead-of-time compilation](https://bun.com/docs/compiler/aot) | high | longform Turn; short Turn |
| 15 | Existing members of built-in prototypes and constructors are frozen in AOT executables: assigning `Array.prototype.push` throws `TypeError`. Adding methods, subclassing, and replacing commonly mocked members stay allowed when the build can see the write. | [Bun docs, Compatibility](https://bun.com/docs/compiler/compatibility) | high | longform Turn; short Turn |
| 16 | Runtime-generated code — `eval`, `new Function`, `node:vm` — works but runs in the LLInt interpreter with no JIT behind it, so libraries that generate hot code from strings (zod 4, ajv, fast-json-stringify, Elysia are cited in the docs) run slower. If the build can evaluate the string from constants, it compiles the function ahead of time instead. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [Compatibility](https://bun.com/docs/compiler/compatibility) | high | longform Turn; short Turn |
| 17 | Imported `.wasm` modules are compiled ahead of time (OMG, with BBQ fallback); Wasm downloaded, generated, or loaded by dynamic path at runtime is interpreted and much slower than under `bun run`. | [How Bun's ahead-of-time compiler works](https://bun.com/bun-aot-how); [Compatibility](https://bun.com/docs/compiler/compatibility) | high | longform Turn |
| 18 | Untyped hot code can run slower than under the JIT. `bun compile --explain` lists slow-path lines worst first with a fix for each. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot) | high | longform Turn, Payoff; short Turn |
| 19 | AOT has no cross-compilation (`--target` ignored; the build platform must match, or use `--no-aot` to cross-compile), builds are slower with nothing cached between builds, and cold code is compiled too, so large programs can grow. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [Compatibility](https://bun.com/docs/compiler/compatibility) | high | longform Turn, Payoff |
| 20 | AOT is experimental: absent from stable 1.4.4 (2026-10-22) and 1.4.5 (2026-11-19), present in canary builds in December 2026 including the verified `1.5.0-canary.1+bb127875f` build. The stable GA date is unverified and must not be stated on air. | [Bun v1.4.5 blog](https://bun.com/blog/bun-v1.4.5); session verification 2026-12-15 (dossier Sources #29); [Ahead-of-time compilation](https://bun.com/docs/compiler/aot) (experimental warning) | medium — multiple sources, date boundary unverified | longform Stakes, Turn, Payoff; short Payoff (visual note) |
| 21 | Claude Code 2.1.339 (December 2026 preview) "changed the binaries for every platform to be compiled ahead of time" (release notes via The New Stack). | [The New Stack](https://thenewstack.io/claude-code-bun-aot/) | medium-high — press quoting release notes | longform Stakes, Turn |
| 22 | Anthropic reports, via Jarred Sumner to The New Stack: 47% less memory on macOS and a 50% faster start on Linux for the AOT Claude Code build. | [The New Stack](https://thenewstack.io/claude-code-bun-aot/) | medium — vendor claim via press (X figures not fetched first-hand) | longform Turn (labelled on screen) |
| 23 | The New Stack's own Linux test, Claude Code 2.1.339 vs 2.1.337: welcome screen 0.34 s down to 0.16 s, CPU 0.35 s down to 0.12 s, idle memory 167 MB down to 104 MB, `--help` 0.12 s down to 0.04 s, binary 428 MB down to 295 MB. | [The New Stack](https://thenewstack.io/claude-code-bun-aot/) | medium-high — third-party test (journalist-run, single setup) | longform Cold open (welcome), Turn (idle, binary); short Payoff (welcome) |
| 24 | Jarred Sumner (AI Engineer CODE 2026 talk, 2026-11-12): "roughly half of the CPU time is just spent compiling code on demand" for a typical JavaScript app — the speaker's workload, machine transcript. | [AI Engineer talk transcript](https://ai.engineer/api/code/reading-download/transcripts/jarred-sumner.md) | low — talk transcript; hedge and label on air | longform Stakes (labelled talk claim) |
| 25 | Anthropic's framing, via Sumner: instead of rewriting Claude Code in Rust, the team rewrote JavaScript's compiler to emit native code ahead of time; frozen built-ins also harden against prototype pollution. | [The New Stack](https://thenewstack.io/claude-code-bun-aot/); [AI Engineer talk transcript](https://ai.engineer/api/code/reading-download/transcripts/jarred-sumner.md) | medium — vendor framing via press and talk | longform Turn; short Hook |
| 26 | Session verification (global `1.5.0-canary.1+bb127875f`, Windows x64, 2026-12-15): `--compile` 160.7 MB, `--compile --bytecode` 160.7 MB (+512 B), `--compile --aot` 73.0 MB, all run correctly; 20-run launch medians 39.3 ms, 39.2 ms, and 40.5 ms — no hello-world difference, as the docs predict for tiny programs. | Session verification (dossier Canary section; artifacts in the session temp dir) | high — own test (single machine, spawn-inclusive timing) | longform Turn (tiny-program caveat; sizes on screen) |
| 27 | Third-party Linux canary test (2026-10-31, stated method): hello-world plain 140.4 MB to AOT 68.2 MB to AOT plus `--trim` 25.6 MB; a Hono app median startup 36.4 ms plain to 14.4 ms AOT over 40 runs, with hello-world unchanged. | [Satyajit Ghana](https://ai.satyajit.si/articles/bun-aot) | medium — third-party measured (single Linux box, canary) | longform Turn (visual bars only, source-tagged) |
| 28 | With AOT, `--trim` removes unused Bun/Node APIs using whole-program visibility; code reachable only dynamically (`eval`, computed imports) blocks proof, and trimmed APIs then throw `ERR_FEATURE_REMOVED` at call time rather than failing the build. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [Satyajit Ghana](https://ai.satyajit.si/articles/bun-aot) (failure mode) | high (docs) / medium (failure mode) | longform Turn (visual card) |
| 29 | Stay with the JIT when: hot code is untyped npm JavaScript; you cross-compile; libraries generate hot code with `new Function`; dependencies patch built-ins; runtime Wasm dominates; or you need breakpoints in the executable. | [Ahead-of-time compilation](https://bun.com/docs/compiler/aot); [Compatibility](https://bun.com/docs/compiler/compatibility) | high | longform Payoff (decision rule) |

Rules:

- Every claim needs a link or a citation. No orphan facts.
- Confidence `low` is allowed, but the script must hedge or omit it.
- Quotes are verbatim and attributed; no paraphrase presented as a quote.
- Unknowns are recorded as unknowns. They are not gaps to fill with invention.

## Names and places

| Name | Script spelling | Pronunciation note |
|---|---|---|
| Bun | Bun | bun, rhymes with "fun" |
| AOT | AOT | ay-oh-tee |
| JIT | JIT | jit |
| JavaScriptCore | JavaScriptCore | java-script-core |
| LLInt | LLInt | el-el-int |
| DFG | DFG | dee-ef-gee |
| FTL | FTL | ef-tee-el |
| Claude Code | Claude Code | clawd code |
| Anthropic | Anthropic | an-THROP-ik |
| Jarred Sumner | Jarred Sumner | JA-red SUM-ner |
| The New Stack | The New Stack | the new stack |
| TypeScript compiler | TypeScript compiler | type-script com-PY-ler |
| zstd | zstd | zee-standard |
| musl | musl | mussel, rhymes with "hustle" |
| TypeError | TypeError | type-ERROR |

## Visual evidence

| Asset idea | Source | License | Gate |
|---|---|---|---|
| Cold-open stopwatch with parse, bytecode, and JIT bars refilling per launch; `0.34 s → 0.16 s` numeral (TNS Linux test, labelled) | Original CSS/SVG diagram | original | n/a |
| CPU-split donut: "roughly half compiling on demand" (Sumner talk, labelled) | Original SVG diagram | original | n/a |
| Ch.1 pipeline: `.ts → transpile → .pile cache fork → parse → bytecode → LLInt → Baseline → DFG`, with 4 KB gauge and content-hash card | Original SVG diagram | original | n/a |
| Ch.2 sandwich: runtime slab plus code slab to one executable; cross-compile target chips; `--compile-exec-argv` callout card | Original SVG diagram | original | n/a |
| Ch.3 `.jsc` size bars (1× vs 2–8×), bytecode-order reorder animation (`1.01 s → 0.53 s`, `59.5 MB → 20.5 MB`), JIT-policy dial | Original SVG/CSS diagram | original | n/a |
| Turn hero: three-sandwich comparison (source / bytecode / machine code) with launch arrows; Link web (proven green, generic amber); frozen-built-in cards; Proven / Expected / Unknown triptych | Original SVG diagram | original | n/a |
| Turn bars: Claude Code vendor figures (labelled) beside the TNS test bars; own-test and third-party sizes, each source-tagged | Original CSS bars | original | n/a |
| Payoff decision flowchart (typed? closed? cross-compile? eval-hot?) and `--explain` checklist terminal card | Original SVG/CSS diagram | original | n/a |
| Score | Original synthesized audio; no third-party samples (later stage) | original | n/a |

Compositions use original SVG/CSS diagrams, terminal cards, and type only — no external images in-video. Every diagram is labelled a schematic where it could be mistaken for a real capture, and every figure keeps its source tag on screen. Thumbnails (never shown in-video) are operator-generated later from `cuts/<cut>/thumbnail.md`.

## Open questions

- [ ] Exact stable GA boundary is unverified: AOT is absent from stable 1.4.4/1.4.5, present in canary and in the December 2026 Claude Code preview, and no official Bun 1.5.0 blog post was found at research time. Do not state a firm stable date on air.
- [ ] Repo pin skew: this repository pins Bun 1.4.5 (`.bun-version`, `packageManager`), which predates `--aot`; the operator's global `1.5.0-canary.1+bb127875f` exposes the flags. Production use must deliberately upgrade and re-verify; research alone changes no pins.
- [ ] Generalisability of the Claude Code and unnamed-CLI speedup and memory figures beyond those workloads is unverified; no independent cross-platform benchmark suite was found.
- [ ] Sumner's X-post figures are cited via The New Stack's reporting, not fetched first-hand from X in this session.
- [ ] Per-package behaviour for FFI and native addons (sharp/libvips class) needs `--asset` handling per docs but was not hands-on tested here.
- [ ] WebKit PR #757 (2026-10-25) and Bun PR #47942 (2026-11-07) merge dates are snippet-level sources; the script avoids exact PR numbers and dates on air.
- [ ] Whether `--bytecode-order` and `--compile-jit-policy` behave identically under the pinned 1.4.5 toolchain must be verified against the target binary before any production claim.

## Source log

| Date | URL | What it supports |
|---|---|---|
| 2026-12-15 | https://bun.com/docs/compiler/aot | AOT flags and costs, `--explain`, `--trim`, `--aot-order`, limitations, experimental warning |
| 2026-12-15 | https://bun.com/docs/compiler | `bun compile` as `--compile --aot`; two ways to compile |
| 2026-12-15 | https://bun.com/docs/compiler/executables | `--target` table, `--compile-exec-argv`, bytecode section, `--bytecode-order` numbers, `--compile-jit-policy` |
| 2026-12-15 | https://bun.com/docs/compiler/bytecode | `.jsc` format and depth, 1.5–2× / 2–4× startup table, 2–8× size, version rules |
| 2026-12-15 | https://bun.com/docs/compiler/compatibility | Frozen built-ins, Wasm rules, code-from-strings, limitations table |
| 2026-11 | https://bun.com/bun-aot-how | Pipeline stages, Link fixpoint, escape analysis, layouts, type-speculation rules, tradeoffs |
| 2026-12-15 | https://bun.com/docs/runtime/environment-variables | Transpiler cache path, 4 KB threshold, `.pile`, disable switch |
| 2023-05-16 | https://bun.com/blog/bun-v0.6.0 | Standalone executables debut (PR #2879) |
| 2024-10-08 | https://bun.com/blog/bun-v1.1.30 | `--bytecode` debut; `tsc` twice-as-fast claim; 8× size note |
| 2026-10-10 | https://bun.com/blog/bun-v1.4.3 | `--bytecode-order` 1.01 s to 0.53 s; −17% first prompt; decode cut; JIT policy |
| 2026-11-19 | https://bun.com/blog/bun-v1.4.5 | Latest stable blog at research time; security release, no AOT |
| 2026-12-15 | https://github.com/oven-sh/WebKit/blob/main/Source/JavaScriptCore/aot/README.md | Back-end pipeline (Scan/Link/Plan/Walk/Emit/Image); no B3/Air for JS; no inter-build cache |
| 2026-12-15 | https://github.com/oven-sh/bun/tree/main/src/aot | Front-end layout (`load/lower/link/emit/standalone`) |
| 2026-10-25 | https://github.com/oven-sh/WebKit/pull/757 | WebKit AOT merge date (snippet-level) |
| 2026-11-07 | https://github.com/oven-sh/bun/pull/47942 | Bun AOT front-end merge date (snippet-level) |
| 2026-12-10 | https://thenewstack.io/claude-code-bun-aot/ | Claude Code 2.1.339 changelog quote; Sumner interview figures; TNS Linux test table; preview caveats |
| 2026-10-31 | https://ai.satyajit.si/articles/bun-aot | Canary size/startup tables; `--trim` failure mode; stated method and limits |
| 2026-11-12 | https://ai.engineer/api/code/reading-download/transcripts/jarred-sumner.md | "Half of CPU time compiling" talk claim; Rust-rewrite framing (machine transcript, low reliability) |
| 2026-12-15 | https://docs.webkit.org/Deep%20Dive/JSC/JavaScriptCore.html | JSC tiers, OSR entry/exit, watchpoints, ic repatching |
| 2026-12-15 | https://webkit.org/blog/10308/speculation-in-javascriptcore/ | DFG speculation and deoptimization model |
| 2026-12-15 | https://nodejs.org/api/single-executable-applications.html | Background only (not narrated): Node SEA blob injection |
| 2026-12-15 | https://docs.deno.com/runtime/reference/cli/compile/ | Background only (not narrated): Deno `compile` embedding |
| 2026-12-15 | https://github.com/vercel/pkg/ | Background only (not narrated): deprecated `pkg` snapshot approach |
| 2026-12-15 | Session verification, global `1.5.0-canary.1+bb127875f` (artifacts in session temp dir) | Handshake test: three build variants, sizes, medians, `--aot`/`--bytecode` conflict error |

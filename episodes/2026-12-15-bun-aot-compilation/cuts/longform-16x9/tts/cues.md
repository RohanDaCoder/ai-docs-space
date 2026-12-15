---
episode: "2026-12-15-bun-aot-compilation"
cut: "longform-16x9"
language: en
status: draft
---

# TTS cues — 2026-12-15-bun-aot-compilation / longform-16x9

Convert each cue manually. Save the audio at `project/assets/vo/<audio>` with the exact
filename. Keep the text and its inline expression tags unchanged.

## Style key

| Style | Instruction |
|---|---|
| whisper | whisper quietly |
| friendly | Warm and neutral delivery with micro-pauses |
| narration | commanding, rich vocal modulation, dramatic pauses |
| promote | High energy, elongated vowels |
| podcast | Calm, measured delivery |
| custom | `custom: <tone, mood, pace>` |

Tags are listed in `docs/tts.md`. One style per cue; at most two tags.

## s001 — Cold open (0:00–0:35)

- audio: s001_en.mp3
- style: narration
- expression: none
- words: 11

```text
Every launch of a big JavaScript tool repeats the same tax.
```

## s002 — Cold open (0:00–0:35)

- audio: s002_en.mp3
- style: narration
- expression: none
- words: 13

```text
The runtime re-reads thousands of modules, re-parses them, and re-compiles the hot parts.
```

## s003 — Cold open (0:00–0:35)

- audio: s003_en.mp3
- style: narration
- expression: none
- words: 10

```text
Then the process exits, and the work is thrown away.
```

## s004 — Cold open (0:00–0:35)

- audio: s004_en.mp3
- style: narration
- expression: <short pause>
- words: 11

```text
Bun's new AOT compiler does that work once, <short pause> at build time.
```

## s005 — Cold open (0:00–0:35)

- audio: s005_en.mp3
- style: narration
- expression: <long pause>
- words: 12

```text
It ships native machine code instead, <long pause> with no JIT warm-up at all.
```

## s006 — Cold open (0:00–0:35)

- audio: s006_en.mp3
- style: narration
- expression: <short pause>
- words: 23

```text
Claude Code now reaches its welcome screen faster, <short pause> zero point three four seconds down to zero point one six, in independent Linux testing.
```

## s007 — Stakes (0:35–1:17)

- audio: s007_en.mp3
- style: narration
- expression: none
- words: 10

```text
Every fresh session pays it again: scripts, terminals, coding agents.
```

## s008 — Stakes (0:35–1:17)

- audio: s008_en.mp3
- style: narration
- expression: none
- words: 20

```text
In a conference talk, Bun lead Jarred Sumner says roughly half of CPU time goes to compiling code on demand.
```

## s009 — Stakes (0:35–1:17)

- audio: s009_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
That is a talk claim about his workload, <short pause> not a universal law.
```

## s010 — Stakes (0:35–1:17)

- audio: s010_en.mp3
- style: narration
- expression: none
- words: 16

```text
Anthropic just shipped the test case: Claude Code's December preview moved every platform to ahead-of-time binaries.
```

## s011 — Stakes (0:35–1:17)

- audio: s011_en.mp3
- style: narration
- expression: <short pause>
- words: 15

```text
The compiler is still experimental, <short pause> in canary and preview builds, not in a stable release.
```

## s012 — Stakes (0:35–1:17)

- audio: s012_en.mp3
- style: narration
- expression: <short pause>
- words: 16

```text
How Bun stopped JIT-compiling your app on every launch, <short pause> by compiling it once, ahead of time.
```

## s013 — Stakes (0:35–1:17)

- audio: s013_en.mp3
- style: narration
- expression: none
- words: 9

```text
The question is when paying for it pays off.
```

## s014 — Chapter 1 — The old tax (1:17–2:02)

- audio: s014_en.mp3
- style: narration
- expression: none
- words: 11

```text
Run a TypeScript file directly, and Bun transpiles it on import.
```

## s015 — Chapter 1 — The old tax (1:17–2:02)

- audio: s015_en.mp3
- style: narration
- expression: none
- words: 12

```text
Files over four kilobytes cache on disk, so later launches skip transpiling.
```

## s016 — Chapter 1 — The old tax (1:17–2:02)

- audio: s016_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
The cache is global and content addressed: <short pause> identical bytes reuse one entry.
```

## s017 — Chapter 1 — The old tax (1:17–2:02)

- audio: s017_en.mp3
- style: narration
- expression: none
- words: 13

```text
Then JavaScriptCore parses the code into bytecode and runs it in its interpreter.
```

## s018 — Chapter 1 — The old tax (1:17–2:02)

- audio: s018_en.mp3
- style: narration
- expression: none
- words: 8

```text
The interpreter tier, LLInt, costs nothing to start.
```

## s019 — Chapter 1 — The old tax (1:17–2:02)

- audio: s019_en.mp3
- style: narration
- expression: none
- words: 12

```text
Hot functions graduate: Baseline first, then the optimizing DFG and FTL tiers.
```

## s020 — Chapter 1 — The old tax (1:17–2:02)

- audio: s020_en.mp3
- style: narration
- expression: <short pause>
- words: 10

```text
Profiling drives every promotion, <short pause> and failed guesses bail back out.
```

## s021 — Chapter 1 — The old tax (1:17–2:02)

- audio: s021_en.mp3
- style: narration
- expression: <short pause>
- words: 10

```text
Notice what the cache bought: <short pause> it skipped transpiling, nothing more.
```

## s022 — Chapter 1 — The old tax (1:17–2:02)

- audio: s022_en.mp3
- style: narration
- expression: none
- words: 10

```text
Parsing, interpreting, profiling, and tiering still happen on every launch.
```

## s023 — Chapter 1 — The old tax (1:17–2:02)

- audio: s023_en.mp3
- style: narration
- expression: none
- words: 7

```text
But stand-alone executables still pay it, why?
```

## s024 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s024_en.mp3
- style: narration
- expression: none
- words: 10

```text
First, Bun stapled the runtime on and called it compiled.
```

## s025 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s025_en.mp3
- style: narration
- expression: none
- words: 13

```text
In May twenty twenty-three, Bun learned to staple the runtime to your program.
```

## s026 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s026_en.mp3
- style: narration
- expression: <short pause>
- words: 17

```text
Version zero point six point zero shipped standalone executables: <short pause> one copy of Bun, your bundled code inside.
```

## s027 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s027_en.mp3
- style: narration
- expression: none
- words: 14

```text
Cross-compile targets cover Linux, Windows, and macOS, on both x sixty-four and ARM chips.
```

## s028 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s028_en.mp3
- style: narration
- expression: none
- words: 13

```text
Eight targets ship from one build system, including the musl variants for Alpine.
```

## s029 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s029_en.mp3
- style: narration
- expression: none
- words: 13

```text
You can even bake in default arguments, so the executable launches already configured.
```

## s030 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s030_en.mp3
- style: narration
- expression: none
- words: 15

```text
Bun's example bakes in a memory cap and a user-agent, before your code even runs.
```

## s031 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s031_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
Minify shrinks the bundle; <short pause> a compressed sourcemap keeps stack traces pointing home.
```

## s032 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s032_en.mp3
- style: narration
- expression: none
- words: 12

```text
The map itself compresses with zstd, so traces stay cheap to ship.
```

## s033 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s033_en.mp3
- style: narration
- expression: <short pause>
- words: 10

```text
Define inlines build-time constants, <short pause> and dead branches vanish before shipping.
```

## s034 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s034_en.mp3
- style: narration
- expression: none
- words: 12

```text
It feels finished, but at launch the runtime starts from the top.
```

## s035 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s035_en.mp3
- style: narration
- expression: none
- words: 9

```text
The bundled JavaScript is still text inside the binary.
```

## s036 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s036_en.mp3
- style: narration
- expression: <short pause>
- words: 11

```text
JavaScriptCore still parses it, <short pause> still bytecodes it, <short pause> still tiers it up.
```

## s037 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s037_en.mp3
- style: narration
- expression: none
- words: 3

```text
Transpile moved earlier.
```

## s038 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s038_en.mp3
- style: narration
- expression: none
- words: 5

```text
Compilation on launch did not.
```

## s039 — Chapter 2 — Staple the runtime on (2:02–3:18)

- audio: s039_en.mp3
- style: narration
- expression: none
- words: 8

```text
Bytecode promises to remove the parse, what remains?
```

## s040 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s040_en.mp3
- style: narration
- expression: none
- words: 11

```text
Bytecode caching attacks the next step: parse once at bundle time.
```

## s041 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s041_en.mp3
- style: narration
- expression: none
- words: 13

```text
In October twenty twenty-four, version one point one point thirty embedded pre-made bytecode.
```

## s042 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s042_en.mp3
- style: narration
- expression: none
- words: 12

```text
Launch now decodes and links that bytecode, instead of parsing source first.
```

## s043 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s043_en.mp3
- style: narration
- expression: <short pause>
- words: 9

```text
Bun's example: <short pause> the TypeScript compiler starts twice as fast.
```

## s044 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s044_en.mp3
- style: narration
- expression: none
- words: 13

```text
Bytecode is still not machine code, and the JIT still tiers on launch.
```

## s045 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s045_en.mp3
- style: narration
- expression: <short pause>
- words: 10

```text
It also bloats: <short pause> two to eight times the source size.
```

## s046 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s046_en.mp3
- style: narration
- expression: <short pause>
- words: 13

```text
And it is version locked: <short pause> a mismatched stamp quietly falls back to parsing.
```

## s047 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s047_en.mp3
- style: narration
- expression: none
- words: 9

```text
Bytecode travels across architectures, just never across Bun versions.
```

## s048 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s048_en.mp3
- style: narration
- expression: none
- words: 13

```text
Module builds also embed the import graph, so the engine skips parsing entirely.
```

## s049 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s049_en.mp3
- style: narration
- expression: none
- words: 17

```text
A depth dial compiles only the top levels ahead, leaving deeper functions to parse on first call.
```

## s050 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s050_en.mp3
- style: narration
- expression: none
- words: 16

```text
Bun says a two thousand three hundred module CLI reached its first prompt seventeen percent sooner.
```

## s051 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s051_en.mp3
- style: narration
- expression: none
- words: 10

```text
Build-time bytecode optimizations run too, unless you switch them off.
```

## s052 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s052_en.mp3
- style: narration
- expression: <short pause>
- words: 22

```text
Version one point four point three profiles the launch itself: <short pause> record one real run, then lay the used bytecode at the front.
```

## s053 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s053_en.mp3
- style: narration
- expression: none
- words: 11

```text
Functions match by syntax hash, so profiles survive small code changes.
```

## s054 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s054_en.mp3
- style: narration
- expression: none
- words: 10

```text
One large CLI cold-started in one point zero one seconds.
```

## s055 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s055_en.mp3
- style: narration
- expression: <short pause>
- words: 10

```text
Reordered by profile, <short pause> it starts in zero point five three.
```

## s056 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s056_en.mp3
- style: narration
- expression: none
- words: 13

```text
Resident bytecode memory falls from fifty-nine point five megabytes to twenty point five.
```

## s057 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s057_en.mp3
- style: narration
- expression: <short pause>
- words: 11

```text
Same trick, new admission: <short pause> startup was dominated by touching cold code.
```

## s058 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s058_en.mp3
- style: narration
- expression: none
- words: 12

```text
A dial appears for the JIT itself: startup code stays interpreted longer.
```

## s059 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s059_en.mp3
- style: narration
- expression: none
- words: 13

```text
Once the first screen is interactive, one call flips thresholds back to normal.
```

## s060 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s060_en.mp3
- style: narration
- expression: none
- words: 5

```text
Why slow the JIT down?
```

## s061 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s061_en.mp3
- style: narration
- expression: none
- words: 8

```text
Compiling run-once startup code often never pays back.
```

## s062 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s062_en.mp3
- style: narration
- expression: <short pause>
- words: 17

```text
Decode work falls, <short pause> six point three percent of instructions on a two thousand module tool, Bun reports.
```

## s063 — Chapter 3 — Bytecode, profiled (3:18–5:19)

- audio: s063_en.mp3
- style: narration
- expression: none
- words: 10

```text
What if there were no JIT to tune at all?
```

## s064 — Turn — No JIT at all (5:19–6:53)

- audio: s064_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
AOT takes that dial to its limit: <short pause> no JIT for compiled code.
```

## s065 — Turn — No JIT at all (5:19–6:53)

- audio: s065_en.mp3
- style: narration
- expression: <short pause>
- words: 13

```text
Anthropic faced a fork: rewrite Claude Code in Rust, <short pause> or rewrite the compiler.
```

## s066 — Turn — No JIT at all (5:19–6:53)

- audio: s066_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
AOT follows imports, type-checks TypeScript, <short pause> and stops the build on any error.
```

## s067 — Turn — No JIT at all (5:19–6:53)

- audio: s067_en.mp3
- style: narration
- expression: none
- words: 11

```text
Link proves reachable functions and layouts whole-program, then emits native code.
```

## s068 — Turn — No JIT at all (5:19–6:53)

- audio: s068_en.mp3
- style: narration
- expression: none
- words: 9

```text
JavaScriptCore still underpins values, garbage collection, and the interpreter.
```

## s069 — Turn — No JIT at all (5:19–6:53)

- audio: s069_en.mp3
- style: narration
- expression: <short pause>
- words: 6

```text
Types only suggest; <short pause> proofs remove checks.
```

## s070 — Turn — No JIT at all (5:19–6:53)

- audio: s070_en.mp3
- style: narration
- expression: <short pause>
- words: 17

```text
Proven access is one load at a fixed offset, <short pause> like a struct field in Go or Rust.
```

## s071 — Turn — No JIT at all (5:19–6:53)

- audio: s071_en.mp3
- style: narration
- expression: <short pause>
- words: 13

```text
Built-ins freeze, so reassigning a core method like array push <short pause> throws a TypeError.
```

## s072 — Turn — No JIT at all (5:19–6:53)

- audio: s072_en.mp3
- style: narration
- expression: none
- words: 6

```text
Adding your own methods still works.
```

## s073 — Turn — No JIT at all (5:19–6:53)

- audio: s073_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
Eval and new Function run interpreted only, <short pause> with no JIT behind them.
```

## s074 — Turn — No JIT at all (5:19–6:53)

- audio: s074_en.mp3
- style: narration
- expression: none
- words: 9

```text
Hot code generated from strings pays full interpreter price.
```

## s075 — Turn — No JIT at all (5:19–6:53)

- audio: s075_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
Downloaded WebAssembly meets the same fate; <short pause> imported modules compile ahead of time.
```

## s076 — Turn — No JIT at all (5:19–6:53)

- audio: s076_en.mp3
- style: narration
- expression: <long pause>
- words: 15

```text
<long pause> Anthropic reports forty-seven percent less memory on macOS and a fifty percent faster Linux start.
```

## s077 — Turn — No JIT at all (5:19–6:53)

- audio: s077_en.mp3
- style: narration
- expression: none
- words: 16

```text
The New Stack measured idle memory falling from one hundred sixty-seven to one hundred four megabytes.
```

## s078 — Turn — No JIT at all (5:19–6:53)

- audio: s078_en.mp3
- style: narration
- expression: none
- words: 12

```text
The binary shrank from four hundred twenty-eight to two hundred ninety-five megabytes.
```

## s079 — Turn — No JIT at all (5:19–6:53)

- audio: s079_en.mp3
- style: narration
- expression: none
- words: 11

```text
Untyped hot code can run slower than the JIT it replaced.
```

## s080 — Turn — No JIT at all (5:19–6:53)

- audio: s080_en.mp3
- style: narration
- expression: <short pause>
- words: 11

```text
There is no cross-compilation: <short pause> build on the platform you ship to.
```

## s081 — Turn — No JIT at all (5:19–6:53)

- audio: s081_en.mp3
- style: narration
- expression: none
- words: 7

```text
Tiny programs gain nothing measurable in testing.
```

## s082 — Turn — No JIT at all (5:19–6:53)

- audio: s082_en.mp3
- style: narration
- expression: <short pause>
- words: 9

```text
Still experimental: <short pause> canary and preview builds only, never stable.
```

## s083 — Payoff (6:53–7:26)

- audio: s083_en.mp3
- style: narration
- expression: <short pause>
- words: 8

```text
The promise holds, conditionally: <short pause> compile once, launch instantly.
```

## s084 — Payoff (6:53–7:26)

- audio: s084_en.mp3
- style: narration
- expression: none
- words: 4

```text
Bytecode removed the parse.
```

## s085 — Payoff (6:53–7:26)

- audio: s085_en.mp3
- style: narration
- expression: none
- words: 4

```text
AOT removes the warm-up.
```

## s086 — Payoff (6:53–7:26)

- audio: s086_en.mp3
- style: narration
- expression: none
- words: 11

```text
Choose AOT when the program is typed, closed, and launched often.
```

## s087 — Payoff (6:53–7:26)

- audio: s087_en.mp3
- style: narration
- expression: <short pause>
- words: 12

```text
Run the explain report first, <short pause> and let it name every slow path.
```

## s088 — Payoff (6:53–7:26)

- audio: s088_en.mp3
- style: narration
- expression: none
- words: 14

```text
Stay with the JIT for untyped hot libraries, runtime code generation, cross-compilation, or breakpoints.
```

## s089 — Payoff (6:53–7:26)

- audio: s089_en.mp3
- style: narration
- expression: <short pause>
- words: 15

```text
The compilation did not disappear; <short pause> it moved to build time and is paid exactly once.
```

## s090 — Payoff (6:53–7:26)

- audio: s090_en.mp3
- style: narration
- expression: <short pause>
- words: 8

```text
When stable ships, <short pause> treat gains as preview results.
```


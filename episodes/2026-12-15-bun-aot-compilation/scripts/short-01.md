---
episode: "2026-12-15-bun-aot-compilation"
cut: short-01-9x16
language: en
voice: ""
target_duration: 77
target_words: 182
status: draft
---

# Short script — Bun AOT: Compile Once, Launch Instantly

Pacing: 2.3–2.5 words per second. One idea, one turn, one payoff.

Every `**VO:**` block becomes a TTS cue. Keep each sentence under 26 words.

## Hook (0:00–0:10)

**VO:**
> JavaScript apps were about to be rewritten in Rust for speed.
> Instead, Anthropic rewrote the compiler, <short pause> and Claude Code now boots compiled.

**Visual:** Top text zone: a dark terminal card with a blinking prompt. Below it, a hexagonal chip outline with a fading waveform. No logo, no channel name.

**On-screen text:**
- REWRITE THE APP — OR THE COMPILER?
- CLAUDE CODE NOW BOOTS COMPILED

## Context (0:10–0:28)

**VO:**
> Every launch used to re-pay the tax: parse the code, interpret it, compile the hot parts.
> Bytecode skipped the parse, but the JIT still warmed up on every run.
> Bun AOT moves that work to build time, shipping native machine code with no JIT.

**Visual:** Three stacked tax bars fill in sequence — parse, interpret, compile — then a build-time stamp clears them. The final line swaps in a single machine-code slab.

**On-screen text:**
- EVERY LAUNCH: PARSE · INTERPRET · COMPILE
- BYTECODE SKIPS PARSE ONLY
- AOT: COMPILED ONCE — NO JIT

## Turn — types (0:28–0:40)

**VO:**
> Types now only suggest: the compiler must prove each check away.
> Proven access is one load, like a struct field.
> Unproven code takes guards, and untyped code can run slower.

**Visual:** Three-row speculation stack: Proven (one load), Expected (guarded fast path), Unknown (stub call). The third row dims amber as the slower line lands.

**On-screen text:**
- TYPES SUGGEST · PROOFS REMOVE CHECKS
- PROVEN = ONE LOAD
- UNTYPED CAN RUN SLOWER

## The catch (0:40–0:50)

**VO:**
> Built-ins freeze with it: reassigning array push throws instead of winning.
> Runtime-invented code, like eval, stays interpreted with no JIT behind it.

**Visual:** Two terminal cards: a red TypeError card for the frozen built-in, a grey interpreter card for runtime code. Both stay inside the safe zone.

**On-screen text:**
- Array.prototype.push = f → TypeError
- eval → INTERPRETED — NO JIT

## The limits (0:50–0:58)

**VO:**
> No cross-compilation either: build where you ship, or stay on the JIT.
> And it remains experimental, canary and preview builds only.

**Visual:** A target pin drops on one platform chip only; neighbouring chips stay grey. A small canary badge sits under the line.

**On-screen text:**
- NO CROSS-COMPILE — BUILD WHERE YOU SHIP
- EXPERIMENTAL — CANARY / PREVIEW ONLY

## Payoff (0:58–1:10)

**VO:**
> The measured delta is real, <short pause> in independent Linux testing.
> Claude Code reached its welcome screen in zero point one six seconds, down from zero point three four.

**Visual:** Enormous numerals fill the top zone: `0.34 s` struck down to `0.16 s`, with the source tag "The New Stack — Linux test" beneath. Terminal card shrinks to the lower third.

**On-screen text:**
- 0.34 s → 0.16 s — WELCOME SCREEN
- INDEPENDENT LINUX TEST (THE NEW STACK)

## Loop (1:10–1:17)

**VO:**
> Compile once at build time, launch instantly ever after, with no warm-up left to pay again.

**Visual:** Return to the hook frame — terminal card and hexagonal chip, waveform now flat at zero. The first frame makes sense again.

**On-screen text:**
- COMPILE ONCE · LAUNCH INSTANTLY
- NO WARM-UP LEFT TO PAY

## Word budget

| Section | Words | Speech at 2.4 w/s | With pauses |
|---|---|---|---|
| Hook | 22 | 9 s | 10 s |
| Context | 44 | 18 s | 18 s |
| Turn — types | 30 | 13 s | 13 s |
| The catch | 22 | 9 s | 9 s |
| The limits | 21 | 9 s | 9 s |
| Payoff | 27 | 11 s | 12 s |
| Loop | 16 | 7 s | 7 s |
| **Total** | **182** | **76 s** | **77 s** |

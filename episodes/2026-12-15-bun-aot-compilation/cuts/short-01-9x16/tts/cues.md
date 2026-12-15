---
episode: "2026-12-15-bun-aot-compilation"
cut: "short-01-9x16"
language: en
status: draft
---

# TTS cues — 2026-12-15-bun-aot-compilation / short-01-9x16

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

## s001 — Hook (0:00–0:10)

- audio: s001_en.mp3
- style: narration
- expression: none
- words: 9

```text
Anthropic almost rewrote Claude Code in Rust for speed.
```

## s002 — Hook (0:00–0:10)

- audio: s002_en.mp3
- style: narration
- expression: <short pause>
- words: 11

```text
Instead, Anthropic rewrote the compiler, <short pause> and Claude Code now boots compiled.
```

## s003 — Context (0:10–0:28)

- audio: s003_en.mp3
- style: narration
- expression: none
- words: 16

```text
Every launch used to re-pay the tax: parse the code, interpret it, compile the hot parts.
```

## s004 — Context (0:10–0:28)

- audio: s004_en.mp3
- style: narration
- expression: none
- words: 13

```text
Bytecode skipped the parse, but the JIT still warmed up on every run.
```

## s005 — Context (0:10–0:28)

- audio: s005_en.mp3
- style: narration
- expression: none
- words: 15

```text
Bun AOT moves that work to build time, shipping native machine code with no JIT.
```

## s006 — Turn — types (0:28–0:40)

- audio: s006_en.mp3
- style: narration
- expression: none
- words: 11

```text
Types now only suggest: the compiler must prove each check away.
```

## s007 — Turn — types (0:28–0:40)

- audio: s007_en.mp3
- style: narration
- expression: none
- words: 9

```text
Proven access is one load, like a struct field.
```

## s008 — Turn — types (0:28–0:40)

- audio: s008_en.mp3
- style: narration
- expression: none
- words: 10

```text
Unproven code takes guards, and untyped code can run slower.
```

## s009 — The catch (0:40–0:50)

- audio: s009_en.mp3
- style: narration
- expression: none
- words: 10

```text
Built-ins freeze with it: reassigning array push throws a TypeError.
```

## s010 — The catch (0:40–0:50)

- audio: s010_en.mp3
- style: narration
- expression: none
- words: 11

```text
Runtime-invented code, like eval, stays interpreted with no JIT behind it.
```

## s011 — The limits (0:50–0:58)

- audio: s011_en.mp3
- style: narration
- expression: none
- words: 12

```text
No cross-compilation either: build where you ship, or stay on the JIT.
```

## s012 — The limits (0:50–0:58)

- audio: s012_en.mp3
- style: narration
- expression: none
- words: 9

```text
And it remains experimental, canary and preview builds only.
```

## s013 — Payoff (0:58–1:10)

- audio: s013_en.mp3
- style: narration
- expression: <short pause>
- words: 9

```text
The measured delta is real, <short pause> in independent Linux testing.
```

## s014 — Payoff (0:58–1:10)

- audio: s014_en.mp3
- style: narration
- expression: none
- words: 18

```text
Claude Code reached its welcome screen in zero point one six seconds, down from zero point three four.
```

## s015 — Loop (1:10–1:17)

- audio: s015_en.mp3
- style: narration
- expression: none
- words: 19

```text
Compile once at build time, launch faster wherever there is code to load, with no warm-up left to pay.
```


# Lesson — thumbnail baked-text exception

Date: 2026-12-15
Version: 0.5

## Observation

1. **The default rule forbids baked thumbnail lettering.** `PLAYBOOK.md`
   section 4, rule 8 (version 0.4) states that thumbnail images contain no
   baked lettering: title space is reserved and the 3–5 word title is added
   in the edit with the brand fonts.
2. **The operator directs a text-capable generator for some covers,
   including supplied reference images.** The GTA 6 covers are the
   precedent: both cut prompts instruct the generator to render the exact
   hook text ("$3.79 BILLION" over "30 FPS?") and to use the attached GTA VI
   reference images (logo and protagonists) alongside the prompt, with no
   other text allowed. The Bun AOT covers follow the same directed pattern
   with their own exact hook strings. As written, those prompts sit outside
   rule 8 with no recorded exception, so a reviewer cannot tell a directed,
   proofread exception from a rule breach.
3. **Generated lettering is only safe behind a proofread gate.** A
   text-capable generator can mangle spelling, punctuation, or spacing.
   Baked hook text is therefore acceptable only when the exact strings are
   specified in the prompt and the generated output is proofread in the
   paste/review step before the thumbnail is marked ready; model-mangled
   text must be rejected and regenerated, never shipped.

## Change

- `PLAYBOOK.md` 0.5: append a section 4 exception rule. Baked hook text is
  allowed ONLY when the operator directs a text-capable generator for that
  thumbnail, the exact strings are specified in the prompt, and the output
  is proofread before `status: ready`. The default no-baked-lettering rule
  otherwise stands unchanged.
- Bun AOT episode: the long-form thumbnail front-matter title is aligned
  with its rendered hook text, and the episode retro records the exception
  in its rule-change table.

## Evidence

- GTA precedent (operator-directed, exact hook text, supplied references,
  covers at `status: ready`):
  `episodes/2026-12-12-gta-6-30fps-city/cuts/longform-16x9/thumbnail.md`
  and `episodes/2026-12-12-gta-6-30fps-city/cuts/short-01-9x16/thumbnail.md`
  ("Render the hook text exactly, spelled correctly").
- Bun AOT directed prompts with exact hook strings and supplied
  references: `episodes/2026-12-15-bun-aot-compilation/cuts/longform-16x9/thumbnail.md`
  ("COMPILED ONCE." / "NO JIT WARM-UP.") and
  `episodes/2026-12-15-bun-aot-compilation/cuts/short-01-9x16/thumbnail.md`
  ("NO JIT." / "NO WARM-UP.").
- Default rule before this change: `PLAYBOOK.md` section 4, rule 8
  (version 0.4).

## Rules affected

- `PLAYBOOK.md` section 4: new exception rule appended after rule 9,
  carving out operator-directed, prompt-specified, proofread baked hook
  text from rule 8. Rule 8 remains the default for every thumbnail.

## Open question

If proofread keeps rejecting mangled lettering, the exception should be
revisited: repeated failures would argue for returning to in-edit lettering
with the brand fonts (the rule 8 default) instead of regenerating. Record
proofread outcomes per thumbnail in the episode retro; no change to the
default rule until that evidence exists.

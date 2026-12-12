---
name: Botanical Archive
version: 0.1
use_for: long-form documentary, 16:9
colors:
  ground: "#152c2b"
  ground_raised: "#1d3a38"
  paper: "#eeeae2"
  paper_muted: "#c9d3c6"
  accent: "#d2f87a"
  accent_secondary: "#e0a33e"
  evidence: "#c8553d"
typography:
  display: "Source Serif 4"
  body: "Inter"
  mono: "JetBrains Mono"
  bengali: "Noto Serif Bengali"
  display_weight: "400"
  body_weight: "400"
  label_weight: "500"
spacing:
  base: 8
  margin_16x9: 96
  margin_9x16: 64
  rule: 2
components:
  plate: "full-bleed image, inner wrapper, slow push-in"
  scrim: "linear gradient, 0.72 to 0.18 over the lower half"
  chapter_card: "paper ground, mono chapter number, serif title"
  caption: "paper text, optional 1px accent underline"
  label: "mono, uppercase, 0.16em tracking, accent"
  rule: "2px accent line, 120–240px"
motion:
  push_in: "scale 1.02 → 1.06 over 6–8s, linear"
  entrance: "0.5–0.7s, power3.out"
  exit: "0.3–0.4s, power2.in"
  cut: "on sentence boundary"
  captions: "word reveal, 80–120ms stagger"
---

# Botanical Archive

A restrained archival look for long-form documentary. Deep botanical green is the room; warm paper is the voice; lime is the one thing the eye is allowed to chase. It reads as a museum catalogue, not a news graphic.

## The frame

- Ground: `#152c2b` everywhere. Never pure black.
- Text: warm paper `#eeeae2`; secondary copy `#c9d3c6`.
- Accent: lime `#d2f87a` for labels, rules, and one highlighted phrase per scene. Never a large fill.
- Evidence red `#c8553d` only for dates, corrections, and "this is the claim" marks.
- Margins: 96 px at 1920×1080; 64 px at 1080×1920.
- Corners: square. No rounded cards, no soft shadows.

## Typography

- Display: **Source Serif 4**, weight 400, tight tracking (−0.02em). Titles and quotes.
- Body: **Inter**, weight 400. On-screen paragraphs and captions.
- Labels: **JetBrains Mono**, weight 500, uppercase, 0.16em tracking.
- Bengali: **Noto Serif Bengali** for narration text and captions; **Noto Sans Bengali** for dense UI text.
- Never set Bengali in a Latin face. Never animate Bengali by letter.

## Composition

- A full-bleed plate with a scrim is the default scene.
- One typographic element per scene: a year line, a quote, a number, a place.
- Chapter cards use paper ground with deep-green type; they are the only inverted frames.
- Keep the lower third clear for captions; never stack a label, a caption, and a source line in the same band.
- Use a 2 px rule as the only border. No boxes around text.

## Motion

- Camera: one slow push-in per plate, 6–8 seconds, linear. No zoom-out reveals.
- Entrances: 0.5–0.7 s, `power3.out`; exits shorter.
- Cuts on sentence boundaries. A music beat is not a reason to cut.
- Captions reveal by word with an 80–120 ms stagger; never by letter.
- No bounce, no elastic, no spin.

## Do

- Let a single number sit alone on the ground.
- Use the archive plate as evidence, then let type carry the argument.
- Leave a quiet beat before the payoff.
- Verify contrast on every text-over-image frame.

## Don't

- Put lime on paper; it disappears.
- Use more than one accent per scene.
- Add shadows to text instead of a scrim.
- Animate the `.clip` element itself.
- Use a watermark, a stock preview, or an unlicensed image.

import { describe, expect, test } from "bun:test";
import {
  captionBlock,
  captionStyle,
  injectCaptions,
  parseAudioClips,
  stripExpressionTags,
  type AudioClipTiming,
} from "../scripts/captions.ts";
import type { Cue } from "../scripts/tts.ts";

const cue = (id: string, audio: string, text: string): Cue => ({
  id,
  audio,
  style: "narration",
  expression: "none",
  section: "Test",
  text,
});

describe("parseAudioClips", () => {
  test("extracts VO clips regardless of attribute order, ignores score", () => {
    const html = [
      `<audio data-track-index="2" src="assets/vo/s001_en.wav" data-duration="9.99" data-start="13"></audio>`,
      `<audio src="assets/audio/score-longform.mp3" data-duration="422"></audio>`,
      `<audio data-start="22.99" src="assets/vo/s002_en.mp3" data-duration="5"></audio>`,
    ].join("\n");
    expect(parseAudioClips(html)).toEqual([
      { src: "assets/vo/s001_en.wav", start: 13, duration: 9.99 },
      { src: "assets/vo/s002_en.mp3", start: 22.99, duration: 5 },
    ]);
  });
});

describe("stripExpressionTags", () => {
  test("removes tags and collapses whitespace", () => {
    expect(stripExpressionTags("hello <short pause>  world <sighs> again")).toBe("hello world again");
  });
});

describe("captionBlock", () => {
  const clips: AudioClipTiming[] = [
    { src: "assets/vo/s001_en.mp3", start: 0, duration: 4 },
    { src: "assets/vo/s002_en.mp3", start: 4, duration: 6 },
  ];

  test("emits one clip per cue with stripped, escaped text on track 3", () => {
    const block = captionBlock(
      [cue("s001", "s001_en.mp3", "Hello <short pause> & welcome"), cue("s002", "s002_en.mp3", "Second line")],
      clips,
      false,
    );
    expect(block).toContain('data-start="0" data-duration="4" data-track-index="3"');
    expect(block).toContain('id="caption-s001"');
    expect(block).toContain('data-start="4" data-duration="6"');
    expect(block).toContain("Hello &amp; welcome");
    expect(block).not.toContain("<short pause>");
  });

  test("throws and lists unmatched names in both directions", () => {
    expect(() =>
      captionBlock([cue("s001", "s001_en.mp3", "Hi")], [...clips, { src: "assets/vo/s003_en.mp3", start: 10, duration: 2 }], false),
    ).toThrow(/s003_en\.mp3/);
    expect(() => captionBlock([cue("s009", "s009_en.mp3", "Hi")], clips, false)).toThrow(/s009_en\.mp3/);
  });
});

describe("captionStyle", () => {
  test("portrait uses tuned bottom, 46px and 76% max-width", () => {
    const style = captionStyle(true);
    expect(style).toContain("bottom:400px");
    expect(style).toContain("font-size:46px");
    expect(style).toContain("max-width:76%");
  });

  test("landscape uses tuned 36px bottom, 30px and 68% max-width", () => {
    const style = captionStyle(false);
    expect(style).toContain("bottom:36px");
    expect(style).toContain("font-size:30px");
    expect(style).toContain("max-width:68%");
  });

  test("declares @font-face for the Bengali fallback families", () => {
    const style = captionStyle(false);
    expect(style).toContain(`@font-face{font-family:"Noto Sans Bengali"`);
    expect(style).toContain(`@font-face{font-family:"Noto Serif Bengali"`);
  });
});

describe("injectCaptions", () => {
  const html = `<html><head><title>x</title></head><body><div id="scene"><audio src="assets/vo/s001_en.mp3" data-start="0" data-duration="4"></audio></div></body></html>`;

  test("inserts style before </head> and block after last VO audio; idempotent", () => {
    const once = injectCaptions(html, captionStyle(false), captionBlock([cue("s001", "s001_en.mp3", "Hi")], [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }], false));
    const twice = injectCaptions(once, captionStyle(false), captionBlock([cue("s001", "s001_en.mp3", "Hi")], [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }], false));
    expect(twice).toBe(once);
    expect(once).toContain(`id="captions-style"`);
    expect(once).toContain(`class="clip caption"`);
    expect(once.indexOf(`id="captions-style"`)).toBeLessThan(once.indexOf("</head>"));
  });
});

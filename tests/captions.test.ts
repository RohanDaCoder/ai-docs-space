import { describe, expect, test } from "bun:test";
import {
  captionBlock,
  captionStyle,
  captionWordScript,
  injectCaptions,
  parseAudioClips,
  stripExpressionTags,
  wordIndexFromTimings,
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

  test("declares the word-pill .w styling for both aspects", () => {
    const rule = ".caption-pill .w{display:inline-block;border-radius:999px;padding:0 .18em}";
    expect(captionStyle(false)).toContain(rule);
    expect(captionStyle(true)).toContain(rule);
  });
});

describe("wordIndexFromTimings", () => {
  test("indexes by cue id; drops missing/empty/malformed entries", () => {
    const index = wordIndexFromTimings({
      cues: [
        { id: "s001", words: [{ text: "Hi", start: 0, end: 0.5 }] },
        { id: "s002", words: [] },
        { id: "s003" },
        { words: [{ text: "orphan", start: 0, end: 1 }] },
        {
          id: "s004",
          words: [
            { text: " ", start: 0, end: 1 },
            { text: "ok", start: 1, end: 2 },
          ],
        },
      ],
    });
    expect(index.get("s001")).toEqual([{ text: "Hi", start: 0, end: 0.5 }]);
    expect(index.has("s002")).toBe(false);
    expect(index.has("s003")).toBe(false);
    expect(index.get("s004")).toEqual([{ text: "ok", start: 1, end: 2 }]);
    expect(wordIndexFromTimings(null).size).toBe(0);
    expect(wordIndexFromTimings({}).size).toBe(0);
    expect(wordIndexFromTimings(undefined).size).toBe(0);
  });
});

describe("captionBlock word spans", () => {
  const single: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }];

  test("emits escaped word spans joined with single spaces when timings present", () => {
    const index = wordIndexFromTimings({
      cues: [
        {
          id: "s001",
          words: [
            { text: "Hello", start: 0, end: 0.5 },
            { text: "wor<ld", start: 0.5, end: 1 },
            { text: "&", start: 1, end: 1.4 },
          ],
        },
      ],
    });
    const block = captionBlock([cue("s001", "s001_en.mp3", "Hello world & all")], single, false, index);
    expect(block).toContain('<span class="w" id="w-s001-0">Hello</span>');
    expect(block).toContain('<span class="w" id="w-s001-1">wor&lt;ld</span>');
    expect(block).toContain('<span class="w" id="w-s001-2">&amp;</span>');
    expect(block).toContain('</span> <span class="w" id="w-s001-1">');
    expect(block).toContain('id="caption-s001"');
  });

  test("falls back to plain text when entry missing, words empty, or no timings", () => {
    const cues = [cue("s001", "s001_en.mp3", "Hello <short pause> & welcome")];
    const missing = wordIndexFromTimings({
      cues: [{ id: "s999", words: [{ text: "x", start: 0, end: 1 }] }],
    });
    const emptied = wordIndexFromTimings({ cues: [{ id: "s001", words: [] }] });
    for (const block of [
      captionBlock(cues, single, false, missing),
      captionBlock(cues, single, false, emptied),
      captionBlock(cues, single, false),
    ]) {
      expect(block).toContain("Hello &amp; welcome");
      expect(block).not.toContain('class="w"');
      expect(block).not.toContain("caption-s001-w");
    }
  });
});

describe("captionWordScript", () => {
  const timedCues = [cue("s001", "s001_en.mp3", "One two three")];
  const timedClips: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 13, duration: 4 }];
  const index = wordIndexFromTimings({
    cues: [
      {
        id: "s001",
        words: [
          { text: "One", start: 0.5, end: 1.2 },
          { text: "two", start: 1.2, end: 1.9 },
          { text: "three", start: 2, end: 2.8 },
        ],
      },
    ],
  });

  test("absolute times are clip start + cue-relative word time; reverts at next word / clip end", () => {
    const script = captionWordScript(timedCues, timedClips, false, index);
    expect(script).toContain(
      'tl.to("#w-s001-0", { backgroundColor: "#d2f87a", color: "#11150c", duration: 0.06, ease: "none" }, 13.5);',
    );
    expect(script).toContain(
      'tl.to("#w-s001-1", { backgroundColor: "#d2f87a", color: "#11150c", duration: 0.06, ease: "none" }, 14.2);',
    );
    expect(script).toContain(
      'tl.to("#w-s001-2", { backgroundColor: "#d2f87a", color: "#11150c", duration: 0.06, ease: "none" }, 15);',
    );
    expect(script).toContain(
      'tl.to("#w-s001-0", { backgroundColor: "rgba(0,0,0,0)", color: "#fff", duration: 0.06, ease: "none" }, 14.2);',
    );
    expect(script).toContain(
      'tl.to("#w-s001-1", { backgroundColor: "rgba(0,0,0,0)", color: "#fff", duration: 0.06, ease: "none" }, 15);',
    );
    // last word reverts at clip end: 13 + 4 = 17
    expect(script).toContain(
      'tl.to("#w-s001-2", { backgroundColor: "rgba(0,0,0,0)", color: "#fff", duration: 0.06, ease: "none" }, 17);',
    );
    expect(script).toContain('window.__timelines["main"]');
    expect(script).not.toContain("tl.call");
  });

  test("accent follows the portrait flag", () => {
    expect(captionWordScript(timedCues, timedClips, true, index)).toContain(
      'backgroundColor: "#ff4d3d", color: "#ffffff"',
    );
    expect(captionWordScript(timedCues, timedClips, false, index)).toContain(
      'backgroundColor: "#d2f87a", color: "#11150c"',
    );
  });

  test("cues without timings get no tweens", () => {
    const script = captionWordScript(timedCues, timedClips, false, wordIndexFromTimings({ cues: [] }));
    expect(script).toContain("captions-script:start");
    expect(script).not.toContain('tl.to("#w-s001-0"');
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

describe("injectCaptions word script", () => {
  const timedCues = [cue("s001", "s001_en.mp3", "One two")];
  const timedClips: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }];
  const index = wordIndexFromTimings({
    cues: [
      {
        id: "s001",
        words: [
          { text: "One", start: 0, end: 0.5 },
          { text: "two", start: 0.5, end: 1 },
        ],
      },
    ],
  });
  const parts = () =>
    [
      captionStyle(false),
      captionBlock(timedCues, timedClips, false, index),
      captionWordScript(timedCues, timedClips, false, index),
    ] as const;

  test("script region sits immediately after the main timeline script; injecting twice equals once", () => {
    const html = `<html><head><title>x</title></head><body><div id="scene"><audio src="assets/vo/s001_en.mp3" data-start="0" data-duration="4"></audio></div><script>const tl = gsap.timeline({ paused: true }); window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl;</script></body></html>`;
    const [style, block, script] = parts();
    const once = injectCaptions(html, style, block, script);
    const twice = injectCaptions(once, style, block, script);
    expect(twice).toBe(once);
    expect(once).toContain('id="w-s001-0"');
    const mainIdx = once.indexOf('window.__timelines["main"] = tl;');
    const closeIdx = once.indexOf("</script>", mainIdx);
    const regionIdx = once.indexOf("<!-- captions-script:start -->");
    expect(regionIdx).toBeGreaterThan(mainIdx);
    expect(once.slice(closeIdx + "</script>".length, regionIdx)).toBe("\n");
  });

  test("without a main timeline script, region goes before </body> and the script creates one; idempotent", () => {
    const html = `<html><head><title>x</title></head><body><div id="scene"><audio src="assets/vo/s001_en.mp3" data-start="0" data-duration="4"></audio></div></body></html>`;
    const [style, block, script] = parts();
    const once = injectCaptions(html, style, block, script);
    const twice = injectCaptions(once, style, block, script);
    expect(twice).toBe(once);
    expect(once.indexOf("<!-- captions-script:start -->")).toBeLessThan(once.indexOf("</body>"));
    expect(once).toContain('window.__timelines["main"] = gsap.timeline({ paused: true })');
  });

  test("omitting the script leaves no script region (cue-level behavior)", () => {
    const html = `<html><head><title>x</title></head><body><div id="scene"><audio src="assets/vo/s001_en.mp3" data-start="0" data-duration="4"></audio></div></body></html>`;
    const out = injectCaptions(html, captionStyle(false), captionBlock(timedCues, timedClips, false));
    expect(out).not.toContain("captions-script:start");
    expect(out).toContain("One two");
  });
});

import { describe, expect, test } from "bun:test";
import {
  captionBlock,
  captionStyle,
  captionWordScript,
  displayWords,
  injectCaptions,
  numeralsInText,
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
  const timedCues = [cue("s001", "s001_en.mp3", "Alpha bravo charlie")];
  const timedClips: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 13, duration: 4 }];
  const index = wordIndexFromTimings({
    cues: [
      {
        id: "s001",
        words: [
          { text: "Alpha", start: 0.5, end: 1.2 },
          { text: "bravo", start: 1.2, end: 1.9 },
          { text: "charlie", start: 2, end: 2.8 },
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

describe("numeralsInText", () => {
  test("converts the spec phrases to digit form", () => {
    expect(numeralsInText("sold thirty-two point five million copies")).toBe("sold 32.5 million copies");
    expect(numeralsInText("three point seven nine billion dollars")).toBe("3.79 billion dollars");
    expect(numeralsInText("thirty frames per second")).toBe("30 frames per second");
    expect(numeralsInText("At sixty, every frame")).toBe("At 60, every frame");
    expect(numeralsInText("more than six hundred thousand animations")).toBe("more than 600,000 animations");
    expect(numeralsInText("three hundred thousand")).toBe("300,000");
    expect(numeralsInText("one day, one horizon")).toBe("1 day, 1 horizon");
    expect(numeralsInText("a ninety-nine on Metacritic.")).toBe("a 99 on Metacritic.");
    expect(numeralsInText("thirty-three point three milliseconds")).toBe("33.3 milliseconds");
  });

  test("spoken years and resolutions concatenate group digits", () => {
    expect(numeralsInText("in twenty twenty-six, Rockstar")).toBe("in 2026, Rockstar");
    expect(numeralsInText("render at fourteen forty")).toBe("render at 1440");
    expect(numeralsInText("from seven twenty to ten eighty")).toBe("from 720 to 1080");
  });

  test("thousand-scale years (1000-2099) drop the comma; larger magnitudes keep it", () => {
    expect(numeralsInText("in two thousand twenty-six, Rockstar")).toBe("in 2026, Rockstar");
    expect(numeralsInText("one thousand nine hundred ninety-nine")).toBe("1999");
    expect(numeralsInText("a two thousand module tool")).toBe("a 2000 module tool");
    expect(numeralsInText("a two thousand three hundred module CLI")).toBe("a 2,300 module CLI");
    expect(numeralsInText("three thousand")).toBe("3,000");
    expect(numeralsInText("more than six hundred thousand animations")).toBe("more than 600,000 animations");
  });

  test("chained-point versions join integer segments with dots and no commas or padding", () => {
    expect(numeralsInText("Version one point four point three profiles")).toBe("Version 1.4.3 profiles");
    expect(numeralsInText("Version zero point six point zero shipped")).toBe("Version 0.6.0 shipped");
    expect(numeralsInText("version one point one point thirty embedded")).toBe("version 1.1.30 embedded");
    expect(numeralsInText("version one point four point twenty-one")).toBe("version 1.4.21");
    expect(numeralsInText("build one point three four point five")).toBe("build 1.34.5");
    expect(numeralsInText("version one point two point three point four")).toBe("version 1.2.3.4");
  });

  test("single-point decimals keep digit-concatenation semantics", () => {
    expect(numeralsInText("zero point three four seconds")).toBe("0.34 seconds");
    expect(numeralsInText("one point zero one seconds")).toBe("1.01 seconds");
    expect(numeralsInText("fifty-nine point five megabytes")).toBe("59.5 megabytes");
  });

  test("a chained run with an unparseable segment stays fully spelled", () => {
    expect(numeralsInText("version one point point three")).toBe("version one point point three");
    expect(numeralsInText("version one point four point million three")).toBe(
      "version one point four point million three",
    );
  });

  test("leaves non-number text, ordinals, and mixed hyphen tokens unchanged", () => {
    expect(numeralsInText("Hello world, no numbers here!")).toBe("Hello world, no numbers here!");
    expect(numeralsInText("On November nineteenth,")).toBe("On November nineteenth,");
    expect(numeralsInText("May twenty-sixth, in the mid-twenties.")).toBe("May twenty-sixth, in the mid-twenties.");
    expect(numeralsInText("the point is bigger")).toBe("the point is bigger");
    expect(numeralsInText("")).toBe("");
  });

  test("punctuation hugs the merged numeral", () => {
    expect(numeralsInText('He said "sixty," quietly.')).toBe('He said "60," quietly.');
  });
});

describe("displayWords numerals", () => {
  const words = [
    { text: "sold", start: 0, end: 0.4 },
    { text: "thirty-two", start: 0.4, end: 0.9 },
    { text: "point", start: 0.9, end: 1.1 },
    { text: "five", start: 1.1, end: 1.4 },
    { text: "million", start: 1.4, end: 2.0 },
    { text: "copies", start: 2.0, end: 2.5 },
  ];

  test("merges a numeral run into one entry spanning first.start to last.end", () => {
    expect(displayWords(words)).toEqual([
      { text: "sold", start: 0, end: 0.4 },
      { text: "32.5 million", start: 0.4, end: 2.0 },
      { text: "copies", start: 2.0, end: 2.5 },
    ]);
  });

  test("merges a version run into one entry spanning first.start to last.end", () => {
    expect(
      displayWords([
        { text: "Version", start: 0, end: 0.4 },
        { text: "one", start: 0.4, end: 0.7 },
        { text: "point", start: 0.7, end: 0.9 },
        { text: "four", start: 0.9, end: 1.2 },
        { text: "point", start: 1.2, end: 1.4 },
        { text: "three", start: 1.4, end: 1.8 },
        { text: "profiles", start: 1.8, end: 2.2 },
      ]),
    ).toEqual([
      { text: "Version", start: 0, end: 0.4 },
      { text: "1.4.3", start: 0.4, end: 1.8 },
      { text: "profiles", start: 1.8, end: 2.2 },
    ]);
  });

  test("keeps trailing punctuation from the last constituent word", () => {
    expect(displayWords([{ text: "at", start: 0, end: 0.2 }, { text: "sixty,", start: 0.2, end: 0.6 }])).toEqual([
      { text: "at", start: 0, end: 0.2 },
      { text: "60,", start: 0.2, end: 0.6 },
    ]);
  });

  test("words without numbers pass through untouched", () => {
    expect(displayWords([{ text: "Hello", start: 0, end: 0.5 }])).toEqual([{ text: "Hello", start: 0, end: 0.5 }]);
  });
});

describe("captionBlock numeral spans", () => {
  const single: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }];

  test("merged numeral is one span carrying the first word's id", () => {
    const index = wordIndexFromTimings({
      cues: [
        {
          id: "s001",
          words: [
            { text: "sold", start: 0, end: 0.4 },
            { text: "thirty-two", start: 0.4, end: 0.9 },
            { text: "point", start: 0.9, end: 1.1 },
            { text: "five", start: 1.1, end: 1.4 },
            { text: "million", start: 1.4, end: 2.0 },
            { text: "copies.", start: 2.0, end: 2.5 },
          ],
        },
      ],
    });
    const block = captionBlock([cue("s001", "s001_en.mp3", "sold thirty-two point five million copies.")], single, false, index);
    expect(block).toContain('<span class="w" id="w-s001-1">32.5 million</span>');
    expect(block).toContain('<span class="w" id="w-s001-2">copies.</span>');
    expect(block).not.toContain("thirty-two");
    expect(block).not.toContain('id="w-s001-3"');
  });

  test("plain-text fallback converts numerals too", () => {
    const block = captionBlock([cue("s001", "s001_en.mp3", "It runs at thirty frames per second.")], single, false);
    expect(block).toContain("It runs at 30 frames per second.");
    expect(block).not.toContain('class="w"');
  });

  test("version run is one merged span carrying the first constituent word's id", () => {
    const index = wordIndexFromTimings({
      cues: [
        {
          id: "s001",
          words: [
            { text: "Version", start: 0, end: 0.4 },
            { text: "zero", start: 0.4, end: 0.7 },
            { text: "point", start: 0.7, end: 0.9 },
            { text: "six", start: 0.9, end: 1.2 },
            { text: "point", start: 1.2, end: 1.4 },
            { text: "zero", start: 1.4, end: 1.8 },
            { text: "shipped", start: 1.8, end: 2.2 },
          ],
        },
      ],
    });
    const block = captionBlock(
      [cue("s001", "s001_en.mp3", "Version zero point six point zero shipped")],
      single,
      false,
      index,
    );
    expect(block).toContain('<span class="w" id="w-s001-1">0.6.0</span>');
    expect(block).toContain('<span class="w" id="w-s001-2">shipped</span>');
    expect(block).not.toContain("point six");
    expect(block).not.toContain('id="w-s001-3"');
  });

  test("plain-text fallback converts versions identically", () => {
    const block = captionBlock(
      [cue("s001", "s001_en.mp3", "Version one point four point three profiles the launch.")],
      single,
      false,
    );
    expect(block).toContain("Version 1.4.3 profiles the launch.");
    expect(block).not.toContain('class="w"');
  });
});

describe("captionWordScript numeral spans", () => {
  test("merged numeral highlights at its first word and reverts at the next span", () => {
    const cues = [cue("s001", "s001_en.mp3", "sold thirty-two point five million copies")];
    const clips: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 10, duration: 4 }];
    const index = wordIndexFromTimings({
      cues: [
        {
          id: "s001",
          words: [
            { text: "sold", start: 0, end: 0.4 },
            { text: "thirty-two", start: 0.4, end: 0.9 },
            { text: "point", start: 0.9, end: 1.1 },
            { text: "five", start: 1.1, end: 1.4 },
            { text: "million", start: 1.4, end: 2.0 },
            { text: "copies", start: 2.0, end: 2.5 },
          ],
        },
      ],
    });
    const script = captionWordScript(cues, clips, false, index);
    expect(script).toContain(
      'tl.to("#w-s001-1", { backgroundColor: "#d2f87a", color: "#11150c", duration: 0.06, ease: "none" }, 10.4);',
    );
    expect(script).toContain(
      'tl.to("#w-s001-1", { backgroundColor: "rgba(0,0,0,0)", color: "#fff", duration: 0.06, ease: "none" }, 12);',
    );
    expect(script).not.toContain('tl.to("#w-s001-3"');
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
  const timedCues = [cue("s001", "s001_en.mp3", "Alpha beta")];
  const timedClips: AudioClipTiming[] = [{ src: "assets/vo/s001_en.mp3", start: 0, duration: 4 }];
  const index = wordIndexFromTimings({
    cues: [
      {
        id: "s001",
        words: [
          { text: "Alpha", start: 0, end: 0.5 },
          { text: "beta", start: 0.5, end: 1 },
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
    expect(out).toContain("Alpha beta");
  });
});

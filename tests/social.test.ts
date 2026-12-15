import { describe, expect, test } from "bun:test";
import {
  buildAuthUrl,
  buildVideoBody,
  findThumbnailFile,
  injectSlidesJson,
  parseMetadata,
  parseSlides,
  sniffImageMime,
  sniffThumbnailMimeType,
  upsertEnvValue,
} from "../scripts/social.ts";

describe("parseMetadata", () => {
  const md = [
    "## YouTube long-form",
    "Title: GTA 6: The 30fps City",
    "Description:",
    "Line one.",
    "Line two.",
    "",
    "## YouTube Short",
    "Title: Why GTA 6 is locked at 30fps",
    "Description:",
    "One minute. One budget.",
    "",
    "## Tags",
    "gta 6, fps, optimization",
    "",
    "## Instagram caption",
    "The city is a budget. #gta6",
    "",
    "## Community post",
    "Which matters more: fidelity or fps?",
  ].join("\n");

  test("parses titles, descriptions, tags, captions", () => {
    const meta = parseMetadata(md);
    expect(meta.longformTitle).toBe("GTA 6: The 30fps City");
    expect(meta.longformDescription).toBe("Line one.\nLine two.");
    expect(meta.shortTitle).toBe("Why GTA 6 is locked at 30fps");
    expect(meta.tags).toEqual(["gta 6", "fps", "optimization"]);
    expect(meta.instagramCaption).toContain("#gta6");
    expect(meta.communityPost).toContain("fidelity or fps");
  });

  test("throws listing missing fields", () => {
    expect(() => parseMetadata("## Tags\nfps\n")).toThrow(/longformTitle/);
  });

  test("throws when Description: header is missing", () => {
    const noHeader = md.replace("Description:\nLine one.\nLine two.", "Line one.\nLine two.");
    expect(() => parseMetadata(noHeader)).toThrow(/longformDescription/);
  });

  test("inline Description: text on same line counts", () => {
    const inline = md.replace("Description:\nLine one.\nLine two.", "Description: foo");
    expect(parseMetadata(inline).longformDescription).toBe("foo");
  });
});

describe("parseSlides", () => {
  test("parses 4 slides with fields", () => {
    const md = [1, 2, 3, 4]
      .map((n) => `## Slide ${n}\nHeadline: Head ${n}\nBody: Body ${n}\nVisual: note ${n}\n`)
      .join("\n");
    const slides = parseSlides(md);
    expect(slides).toHaveLength(4);
    expect(slides[1]).toEqual({ headline: "Head 2", body: "Body 2", visual: "note 2" });
  });

  test("rejects out-of-range counts and missing headlines", () => {
    expect(() => parseSlides("## Slide 1\nHeadline: Only\n")).toThrow(/4-8/);
    const bad = [1, 2, 3, 4].map((n) => `## Slide ${n}\nBody: no headline\n`).join("\n");
    expect(() => parseSlides(bad)).toThrow(/Headline/);
  });
});

describe("injectSlidesJson", () => {
  test("treats $ patterns in slide JSON literally", () => {
    const slides = [{ headline: "cost $& and $$ today", body: "a $& b", visual: "note" }];
    const json = JSON.stringify(slides);
    const out = injectSlidesJson("const slides = __SLIDES_JSON__;", json);
    expect(out).toBe(`const slides = ${json};`);
    expect(out).toContain("$&");
    expect(out).not.toContain("__SLIDES_JSON__");
  });
});

describe("upsertEnvValue", () => {
  test("replaces existing and appends missing, preserving other keys", () => {
    expect(upsertEnvValue("A=1\nB=2\n", "B", "9")).toBe("A=1\nB=9\n");
    expect(upsertEnvValue("A=1\n", "C", "3")).toBe("A=1\nC=3\n");
    expect(upsertEnvValue("", "C", "3")).toBe("C=3\n");
  });

  test("treats $ patterns in replacement value literally", () => {
    expect(upsertEnvValue("A=1\nB=2\n", "B", "x$&y")).toBe("A=1\nB=x$&y\n");
    expect(upsertEnvValue("A=1\nB=2\n", "B", "$'$$")).toBe("A=1\nB=$'$$\n");
  });

  test("escapes key for RegExp", () => {
    expect(upsertEnvValue("A.B=1\nAXB=2\n", "A.B", "9")).toBe("A.B=9\nAXB=2\n");
  });
});

describe("buildAuthUrl", () => {
  test("requests offline youtube.upload scope", () => {
    const url = buildAuthUrl("cid123");
    expect(url).toContain("accounts.google.com/o/oauth2/v2/auth");
    expect(url).toContain("client_id=cid123");
    expect(url).toContain(encodeURIComponent("https://www.googleapis.com/auth/youtube.upload"));
    expect(url).toContain("access_type=offline");
    expect(url).toContain("prompt=consent");
  });
});

describe("buildVideoBody", () => {
  test("builds snippet+status with category 28", () => {
    const body = buildVideoBody({ title: "T", description: "D", tags: ["a", "b"] }, "unlisted") as {
      snippet: { title: string; categoryId: string; defaultLanguage: string };
      status: { privacyStatus: string; madeForKids: boolean };
    };
    expect(body.snippet.title).toBe("T");
    expect(body.snippet.categoryId).toBe("28");
    expect(body.snippet.defaultLanguage).toBe("en");
    expect(body.status.privacyStatus).toBe("unlisted");
    expect(body.status.madeForKids).toBe(false);
  });
});

describe("thumbnail helpers", () => {
  test("finds a thumbnail by prefix regardless of extension", () => {
    expect(findThumbnailFile(["thumbnail-longform.png", "youtube-longform.mp4"], "thumbnail-longform")).toBe(
      "thumbnail-longform.png",
    );
    expect(findThumbnailFile(["thumbnail-short.jpg"], "thumbnail-longform")).toBeNull();
    expect(findThumbnailFile([], "thumbnail-longform")).toBeNull();
  });

  test("sniffs JPEG and PNG magic bytes", () => {
    expect(sniffThumbnailMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffThumbnailMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe("image/png");
    expect(sniffThumbnailMimeType(new Uint8Array([0x00, 0x01]))).toBe("application/octet-stream");
  });

  test("sniffImageMime returns jpeg/png mime or null for unknown bytes", () => {
    expect(sniffImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe("image/png");
    expect(sniffImageMime(new Uint8Array([0x00, 0x01, 0x02]))).toBeNull();
    expect(sniffImageMime(new Uint8Array([]))).toBeNull();
  });

  test("findThumbnailFile picks the newest by mtime when given a dir", async () => {
    const { mkdtempSync, rmSync, utimesSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(`${tmpdir()}/social-thumb-`);
    try {
      await Bun.write(`${dir}/thumbnail-longform.jpg`, new Uint8Array([0xff, 0xd8, 0xff]));
      await Bun.write(`${dir}/thumbnail-longform.png`, new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
      utimesSync(`${dir}/thumbnail-longform.jpg`, new Date("2020-01-01T00:00:00Z"), new Date("2020-01-01T00:00:00Z"));
      utimesSync(`${dir}/thumbnail-longform.png`, new Date("2024-01-01T00:00:00Z"), new Date("2024-01-01T00:00:00Z"));
      expect(findThumbnailFile(["thumbnail-longform.jpg", "thumbnail-longform.png"], "thumbnail-longform", dir)).toBe(
        "thumbnail-longform.png",
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

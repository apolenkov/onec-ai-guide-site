// Tests of analysis.ts: link classification, anchors, resources and CSS references.
import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzePage,
  classifyHref,
  parseCssReferences,
  parseProbe,
  type ProbeData,
  type ProbeLink,
  type SiteFacts,
} from "./analysis.ts";

const root = "/site";

function link(href: string, index: number): ProbeLink {
  return { href, raw: href, target: "", download: false, index };
}

function pageProbe(overrides: Partial<ProbeData> = {}): ProbeData {
  return {
    url: "file:///site/index.html",
    title: "Home",
    readyState: "complete",
    ids: ["main"],
    links: [],
    resources: [],
    styles: [],
    styleBlocks: [],
    brokenImages: [],
    ...overrides,
  };
}

function facts(overrides: Partial<SiteFacts> = {}): SiteFacts {
  return {
    root,
    files: new Set(["index.html", "page.html", "style.css", "image.svg"]),
    directories: new Set(["en"]),
    cssTexts: new Map([["style.css", ""]]),
    redirects: new Map(),
    ids: new Map([
      ["index.html", new Set(["main"])],
      ["page.html", new Set(["section"])],
    ]),
    ...overrides,
  };
}

test("classifyHref separates external links from local files and directories", () => {
  assert.equal(classifyHref("https://example.invalid/page", root).kind, "external");
  assert.equal(classifyHref("mailto:user@example.invalid", root).kind, "external");
  const local = classifyHref("file:///site/page.html#section", root);
  assert.deepEqual([local.kind, local.path, local.hash], ["internal", "page.html", "#section"]);
  const directory = classifyHref("file:///site/en/", root);
  assert.equal(directory.kind, "invalid");
  assert.match(directory.reason ?? "", /directory link/u);
  assert.equal(classifyHref("file:///other/page.html", root).kind, "invalid");
});

test("parseCssReferences finds url() and @import references", () => {
  const css = `@import "./base.css";
    @font-face { src: url("font.woff2") format("woff2"); }
    .x { background: url(../image.svg); }`;
  assert.deepEqual(parseCssReferences(css).toSorted(), [
    "../image.svg",
    "./base.css",
    "font.woff2",
  ]);
});

test("parseProbe types the browser probe result", () => {
  const probe = parseProbe({
    url: "file:///site/index.html",
    title: "Home",
    readyState: "complete",
    ids: ["main"],
    links: [
      { href: "file:///site/page.html", raw: "page.html", target: "", download: false, index: 0 },
    ],
    resources: [{ url: "file:///site/style.css", kind: "style" }],
    styles: [{ href: "file:///site/style.css", hasSheet: true }],
    styleBlocks: [],
    brokenImages: [],
  });
  assert.equal(probe.links.length, 1);
  assert.equal(probe.resources[0]?.kind, "style");
});

test("analyzePage reports broken links, anchors, images and directory links", () => {
  const probe = pageProbe({
    links: [
      link("file:///site/missing.html", 0),
      link("file:///site/page.html#missing", 1),
      link("file:///site/en/", 2),
    ],
    resources: [{ url: "file:///site/missing.png", kind: "image" }],
    styles: [{ href: "file:///site/missing.css", hasSheet: false }],
    brokenImages: ["file:///site/missing.png"],
  });
  const result = analyzePage({ page: "index.html", probe, diagnostics: [] }, facts());
  const text = result.errors.join("\n");
  assert.match(text, /broken link: file:\/\/\/site\/missing\.html/u);
  assert.match(text, /missing anchor: file:\/\/\/site\/page\.html#missing/u);
  assert.match(text, /directory link/u);
  assert.match(text, /image missing: file:\/\/\/site\/missing\.png/u);
  assert.match(text, /style not loaded/u);
});

test("analyzePage accepts a valid page and lists external links", () => {
  const good = pageProbe({
    links: [link("file:///site/page.html#section", 0), link("https://example.invalid/", 1)],
    resources: [
      { url: "file:///site/style.css", kind: "style" },
      { url: "file:///site/image.svg", kind: "image" },
    ],
    styles: [{ href: "file:///site/style.css", hasSheet: true }],
  });
  const ok = analyzePage({ page: "index.html", probe: good, diagnostics: [] }, facts());
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.externalLinks, ["https://example.invalid/"]);
});

test("analyzePage checks CSS url references", () => {
  const good = pageProbe({
    resources: [{ url: "file:///site/style.css", kind: "style" }],
    styles: [{ href: "file:///site/style.css", hasSheet: true }],
  });
  const withCss = analyzePage(
    { page: "index.html", probe: good, diagnostics: [] },
    facts({
      cssTexts: new Map([["style.css", "@font-face { src: url(missing.woff2); }"]]),
    }),
  );
  assert.match(withCss.errors.join("\n"), /font missing: file:\/\/\/site\/missing\.woff2/u);
});

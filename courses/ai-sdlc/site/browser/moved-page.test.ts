// A former address of a chapter part moves a reader of the site on, with the section and the reading context.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { runBrowser } from "./fixtures.ts";

function open(address: string) {
  const location = new URL(address);
  const replace = mock.fn<(url: string) => void>();
  const link = { href: new URL("decision.html#first", location).href };
  runBrowser("moved-page.browser.ts", {
    URL,
    location: {
      search: location.search,
      hash: location.hash,
      protocol: location.protocol,
      replace,
    },
    document: { querySelector: () => link },
  });
  return { link, moved: replace.mock.calls.map((call) => call.arguments[0]) };
}

const SITE = "https://example.test/site/docs/decision-02.html";
const CHAPTER = "https://example.test/site/docs/decision.html";

test("on the site the section and the context of the address are kept", () => {
  assert.deepEqual(open(`${SITE}?from=choice#other`).moved, [`${CHAPTER}?from=choice#other`]);
  assert.deepEqual(open(SITE).moved, [`${CHAPTER}#first`]);
});

test("from a disk the reader stays and the link names the section", () => {
  const { link, moved } = open("file:///course/docs/decision-02.html#other");
  assert.deepEqual(moved, []);
  assert.equal(link.href, "file:///course/docs/decision.html#other");
});

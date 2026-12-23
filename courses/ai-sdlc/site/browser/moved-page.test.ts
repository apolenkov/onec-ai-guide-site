// A former address moves a reader of the site on, to the page of the saved place or to the main one.
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { runBrowser } from "./fixtures.ts";

const SITE = "https://example.test/site/";

const RELEASE = "допуск-выпуск-и-откат";

/** The addresses the script opens for a former page with two places of their own. */
function open(address: string): string[] {
  const { hash, protocol } = new URL(address);
  const replace = mock.fn<(url: string) => void>();
  runBrowser("moved-page.browser.ts", {
    location: { hash, protocol, replace },
    document: {
      querySelector: () => ({ href: `${SITE}index.html` }),
      querySelectorAll: () => [
        { href: `${SITE}process/code.html`, parentElement: { id: "code" } },
        { href: `${SITE}process/delivery.html`, parentElement: { id: RELEASE } },
      ],
    },
  });
  return replace.mock.calls.map((call) => call.arguments[0]);
}

test("a saved place with a page of its own opens this page", () => {
  assert.deepEqual(open(`${SITE}journey.html#code`), [`${SITE}process/code.html`]);
});

test("a saved place with a Russian name opens its page: the address has it encoded", () => {
  const address = `${SITE}docs/operating-model.html#${RELEASE}`;
  assert.match(new URL(address).hash, /^#%D0/u);
  assert.deepEqual(open(address), [`${SITE}process/delivery.html`]);
});

test("a place with a broken encoding opens the main page", () => {
  for (const place of ["%", "%D0", "%D0%B4%", "code%E0%A4%A"])
    assert.deepEqual(open(`${SITE}journey.html#${place}`), [`${SITE}index.html`], place);
});

test("any other saved address opens the main page", () => {
  for (const address of ["journey.html", "journey.html#stages", "journey.html?stage=code"])
    assert.deepEqual(open(SITE + address), [`${SITE}index.html`]);
});

test("from a disk the reader stays and follows the link", () => {
  assert.deepEqual(open("file:///course/journey.html#code"), []);
});

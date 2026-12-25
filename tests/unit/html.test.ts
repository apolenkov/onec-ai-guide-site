// Tests reading the text of HTML with parse5: textOfHtml and textParts.
import assert from "node:assert/strict";
import { test } from "node:test";

import { textOfHtml, textParts } from "../../scripts/lib/html.ts";

test("textOfHtml decodes entities and drops tags and comments", () => {
  assert.equal(textOfHtml("<p>a &amp; b&nbsp;&lt;c&gt;</p><!--gone--><i>d</i>"), "a & b\u00A0<c>d");
});

test("textOfHtml takes the text out of a template too", () => {
  assert.equal(textOfHtml("<div>shown</div><template><p>hidden</p></template>"), "shownhidden");
});

test("textOfHtml leaves out scripts and styles", () => {
  assert.equal(textOfHtml("<style>p{}</style><p>a</p><script>b()</script>c"), "ac");
});

test("textOfHtml gives plain text, not safe HTML", () => {
  assert.equal(textOfHtml("&lt;b&gt; <i>c</i>"), "<b> c");
});

test("textParts gives the text nodes in their order", () => {
  assert.deepEqual(textParts("<p>a<b>b</b>c</p><!--gone-->d"), ["a", "b", "c", "d"]);
});

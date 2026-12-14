// Tests of the pure parts of check-links.ts: PDF links, arguments and the report line.
import assert from "node:assert/strict";
import test from "node:test";

import {
  isPrivateOrLocal,
  pageAddress,
  parseArgs,
  passed,
  pdfUris,
  summary,
} from "./check-links.ts";

const pdf = (text: string): Uint8Array => Buffer.from(text, "utf8");

test("ссылки PDF: каждая /URI один раз, по порядку, кириллица из UTF-8", () => {
  const body = [
    "<< /A << /S /URI /URI (https://b.example/page#x) >> >>",
    "<< /URI(https://a.example/) >> << /URI (https://b.example/page#x) >>",
    "/URI (https://c.example/путь)",
    "/URI (broken",
    ") not a link",
  ].join("\n");
  assert.deepEqual(pdfUris(pdf(body)), [
    "https://a.example/",
    "https://b.example/page#x",
    "https://c.example/путь",
  ]);
  assert.deepEqual(pdfUris(pdf("no links")), []);
});

test("закрытые репозитории и локальные файлы отмечены", () => {
  assert.ok(isPrivateOrLocal("https://github.com/apolenkov/private-notes/issues/1"));
  assert.ok(isPrivateOrLocal("https://github.com/Apolenkov/ai-sdlc"));
  assert.ok(isPrivateOrLocal("file:///Users/x/deck.html"));
  assert.ok(!isPrivateOrLocal("https://apolenkov.github.io/onec-ai-guide/"));
});

test("аргументы, адрес страницы и итог", () => {
  assert.deepEqual(parseArgs(["--http", "deck.pdf"]), {
    checkHttp: true,
    pdf: "deck.pdf",
  });
  assert.deepEqual(parseArgs(["deck.pdf"]), {
    checkHttp: false,
    pdf: "deck.pdf",
  });
  assert.equal(parseArgs(["--http"]), undefined);
  assert.equal(pageAddress("https://a.example/p#part"), "https://a.example/p");
  assert.equal(
    summary(["a", "b"], 0, undefined),
    "URI: 2, private repositories and local files: 0, availability not checked, pass --http",
  );
  assert.equal(
    summary(["a"], 1, 2),
    "URI: 1, private repositories and local files: 1, unavailable: 2",
  );
  assert.ok(passed(["a"], 0, undefined));
  assert.ok(!passed([], 0, undefined));
  assert.ok(!passed(["a"], 1, 0));
  assert.ok(!passed(["a"], 0, 1));
});

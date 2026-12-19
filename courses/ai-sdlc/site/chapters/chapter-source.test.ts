// Guards of courses/ai-sdlc/site/chapters/chapter-source.ts: run by `npm run test:unit`.
// Each case joins a small split chapter from text; the first test joins every chapter of docs/.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { joinChapter, readChapter } from "./chapter-source.ts";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");
const fence = "```";

// allow-cyrillic: quotes the heading the code searches. first: body of docs/c.md before "Продолжение главы"; copies: lines after the section links;
// part: sections of docs/c-dalshe.md.
function chapter({
  first,
  copies = "",
  part = "",
}: {
  first: string;
  copies?: string;
  part?: string;
}): () => string {
  const text = `# Глава\n\n${first}\n## Продолжение главы\n\n- [Дальше](c-dalshe.md#дальше)\n${copies && `\n${copies}`}`;
  const partText = `[Начало главы](c.md)\n\n# Глава: продолжение\n\n## Дальше\n\nТекст.\n${part}`;
  return () => joinChapter("docs/c.md", text, [{ path: "docs/c-dalshe.md", text: partText }]);
}

const stops = /renders differently alone than in the joined chapter/u;
const ua = "[ua]: https://example.org/ua";

test("every split chapter of docs/ joins", async () => {
  const names = await fs.readdir(path.join(projectRoot, "docs"), { recursive: true });
  const files = await Promise.all(
    names
      .filter((name) => name.endsWith(".md"))
      .map(async (name) => ({
        name,
        text: await fs.readFile(path.join(projectRoot, "docs", name), "utf8"),
      })),
  );
  const chapters = files
    .filter(({ text }) => !text.startsWith("[Начало главы]("))
    .map(({ name }) => name);
  const joined = await Promise.all(
    chapters.map((name) => readChapter(projectRoot, path.posix.join("docs", name))),
  );
  assert.equal(joined.length, chapters.length);
});

test("continuation files are named by topic, not by a part number", async () => {
  const names = await fs.readdir(path.join(projectRoot, "docs"), { recursive: true });
  assert.deepEqual(
    names.filter((name) => /-part-\d+\.md$/u.test(name)),
    [],
  );
});

test("a continuation is found by the link of the chapter, not by its file name", async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), "chapter-source-"));
  try {
    await fs.mkdir(path.join(root, "docs"));
    const first = "# Глава\n\nТекст.\n\n## Продолжение главы\n\n- [Дальше](c-dalshe.md#дальше)\n";
    const part = "[Начало главы](c.md)\n\n# Глава: продолжение\n\n## Дальше\n\nТекст.\n";
    await fs.writeFile(path.join(root, "docs", "c.md"), first);
    await fs.writeFile(path.join(root, "docs", "c-dalshe.md"), part);
    assert.equal(
      await readChapter(root, "docs/c.md"),
      "# Глава\n\nТекст.\n\n## Дальше\n\nТекст.\n",
    );
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("a chapter without continuation files is returned as it is", () => {
  assert.equal(joinChapter("docs/c.md", "# Глава\n", []), "# Глава\n");
});

test("the joined text drops the continuation section and the header of the part", () => {
  const joined = chapter({ first: "Текст.\n" })();
  assert.equal(joined, "# Глава\n\nТекст.\n\n## Дальше\n\nТекст.\n");
});

test("a part may start with a section of a deeper level", () => {
  const joined = joinChapter("docs/c.md", "# Глава\n\n## Продолжение главы\n", [
    {
      path: "docs/c-dalshe.md",
      text: "[Начало главы](c.md)\n\n# Глава: продолжение\n\n### Дальше\n\nТекст.\n",
    },
  ]);
  assert.equal(joined, "# Глава\n\n### Дальше\n\nТекст.\n");
});

test("a part without a 'Начало главы' header stops", () => {
  assert.throws(
    () =>
      joinChapter("docs/c.md", "# Глава\n\n## Продолжение главы\n", [
        { path: "docs/c-dalshe.md", text: "# Глава\n\n## Дальше\n" },
      ]),
    /docs\/c-dalshe\.md must start with/u,
  );
});

test("a continuation section holds only links and copied definitions", () => {
  assert.throws(
    chapter({ first: "Текст.\n", copies: "Лишняя строка.\n" }),
    /may hold only links to its continuation/u,
  );
});

test("continuation files without a continuation section stop", () => {
  assert.throws(
    () =>
      joinChapter("docs/c.md", "# Глава\n", [
        { path: "docs/c-dalshe.md", text: "[Начало главы](c.md)\n" },
      ]),
    /no "Продолжение главы" section/u,
  );
});

test("reference-like text inside code passes", () => {
  assert.doesNotThrow(
    chapter({
      first: `${fence}text\n[x][]\n${fence}\n\nПример \`[x][y]\` в коде.\n`,
    }),
  );
});

test("a defined reference link passes", () => {
  assert.doesNotThrow(
    chapter({
      first: "Текст [a][ua].\n",
      copies: `${ua}\n`,
      part: `\n${ua}\n`,
    }),
  );
});

test("a removed copy of a definition stops", () => {
  assert.throws(chapter({ first: "Текст [a][ua].\n", part: `\n${ua}\n` }), stops);
});

test("a copy moved into a code block of the first file stops", () => {
  assert.throws(
    chapter({
      first: `Текст [a][ua].\n\n${fence}text\n${ua}\n${fence}\n`,
      part: `\n${ua}\n`,
    }),
    stops,
  );
});

test("nested brackets with the definition only in the continuation stop", () => {
  assert.throws(
    chapter({
      first: "Текст [x [z]][y].\n",
      part: "\n[y]: https://example.org/y\n",
    }),
    stops,
  );
});

test("a shortcut reference with the definition only in the continuation stops", () => {
  assert.throws(
    chapter({
      first: "Текст [x] [y].\n",
      part: "\n[y]: https://example.org/y\n",
    }),
    stops,
  );
});

test("an indented definition in the first file passes", () => {
  assert.doesNotThrow(
    chapter({
      first: "Текст [x][].\n\n  [x]: https://example.org/\n",
    }),
  );
});

test("a label with double spaces passes", () => {
  assert.doesNotThrow(
    chapter({
      first: "Текст [x][two  words].\n\n[two words]: https://example.org/\n",
    }),
  );
});

test("a copy that matches only a line in a code block of the continuation stops", () => {
  const q = "[q]: https://example.org/q";
  assert.throws(
    chapter({
      first: "Текст [a][q].\n",
      copies: `${q}\n`,
      part: `\n${fence}text\n${q}\n${fence}\n`,
    }),
    stops,
  );
});

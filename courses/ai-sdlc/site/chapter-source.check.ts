// Guards of courses/ai-sdlc/site/chapter-source.ts. Run: npm test --prefix courses/ai-sdlc/site (after npm ci --prefix courses/ai-sdlc/site).
// Each case builds a small split chapter in a temporary project and reads it back.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { readChapter } from "./chapter-source.ts";

const projectRoot = path.resolve(import.meta.dirname, "..");
const fence = "```";
const roots: string[] = [];
after(() =>
  Promise.all(
    roots.map((root) => fs.rm(root, { recursive: true, force: true })),
  ),
);

// first: body of docs/c.md before "Продолжение главы"; copies: lines after the section links;
// part: sections of docs/c-part-2.md.
async function chapter({
  first,
  copies = "",
  part = "",
}: {
  first: string;
  copies?: string;
  part?: string;
}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "chapter-source-"));
  roots.push(root);
  await fs.mkdir(path.join(root, "docs"));
  await fs.writeFile(
    path.join(root, "docs/c.md"),
    `# Глава\n\n${first}\n## Продолжение главы\n\n- [Дальше](c-part-2.md#дальше)\n${copies && `\n${copies}`}`,
  );
  await fs.writeFile(
    path.join(root, "docs/c-part-2.md"),
    `[Начало главы](c.md)\n\n# Глава: продолжение\n\n## Дальше\n\nТекст.\n${part}`,
  );
  return () => readChapter(root, "docs/c.md");
}

const stops = /renders differently alone than in the joined chapter/u;
const ua = "[ua]: https://example.org/ua";

test("every split chapter of docs/ joins", async () => {
  for (const name of await fs.readdir(path.join(projectRoot, "docs"))) {
    if (/-part-\d+\.md$/u.test(name) || !name.endsWith(".md")) continue;
    await readChapter(projectRoot, `docs/${name}`);
  }
});

test("reference-like text inside code passes", async () => {
  const read = await chapter({
    first: `${fence}text\n[x][]\n${fence}\n\nПример \`[x][y]\` в коде.\n`,
  });
  await read();
});

test("a defined reference link passes", async () => {
  const read = await chapter({
    first: "Текст [a][ua].\n",
    copies: `${ua}\n`,
    part: `\n${ua}\n`,
  });
  await read();
});

test("a removed copy of a definition stops", async () => {
  const read = await chapter({ first: "Текст [a][ua].\n", part: `\n${ua}\n` });
  await assert.rejects(read, stops);
});

test("a copy moved into a code block of the first file stops", async () => {
  const read = await chapter({
    first: `Текст [a][ua].\n\n${fence}text\n${ua}\n${fence}\n`,
    part: `\n${ua}\n`,
  });
  await assert.rejects(read, stops);
});

test("nested brackets with the definition only in the continuation stop", async () => {
  const read = await chapter({
    first: "Текст [x [z]][y].\n",
    part: "\n[y]: https://example.org/y\n",
  });
  await assert.rejects(read, stops);
});

test("a shortcut reference with the definition only in the continuation stops", async () => {
  const read = await chapter({
    first: "Текст [x] [y].\n",
    part: "\n[y]: https://example.org/y\n",
  });
  await assert.rejects(read, stops);
});

test("an indented definition in the first file passes", async () => {
  const read = await chapter({
    first: "Текст [x][].\n\n  [x]: https://example.org/\n",
  });
  await read();
});

test("a label with double spaces passes", async () => {
  const read = await chapter({
    first: "Текст [x][two  words].\n\n[two words]: https://example.org/\n",
  });
  await read();
});

test("a copy that matches only a line in a code block of the continuation stops", async () => {
  const q = "[q]: https://example.org/q";
  const read = await chapter({
    first: "Текст [a][q].\n",
    copies: `${q}\n`,
    part: `\n${fence}text\n${q}\n${fence}\n`,
  });
  await assert.rejects(read, stops);
});

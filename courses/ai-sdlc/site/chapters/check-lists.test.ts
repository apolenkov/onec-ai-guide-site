// Guards of check-lists.ts: the raw "[ ]" of a list item becomes a class, other text stays.

import assert from "node:assert/strict";
import { test } from "node:test";

import MarkdownIt from "markdown-it";

import { markCheckLists } from "./check-lists.ts";

const md = new MarkdownIt({ html: false, linkify: true });
const render = (text: string) =>
  md.renderer.render(markCheckLists(md.parse(text, {})), md.options, {});

test("a check item loses its brackets and gets a class; a plain item stays", () => {
  assert.equal(
    render("- [ ] **Данные.** Текст\n- [ ] Сроки\n- Без отметки\n"),
    '<ul>\n<li class="check-item"><strong>Данные.</strong> Текст</li>\n<li class="check-item">Сроки</li>\n<li>Без отметки</li>\n</ul>\n',
  );
});

test("items separated by blank lines are check items too", () => {
  assert.equal(
    render("- [ ] Один\n\n- [ ] Два\n"),
    '<ul>\n<li class="check-item">\n<p>Один</p>\n</li>\n<li class="check-item">\n<p>Два</p>\n</li>\n</ul>\n',
  );
});

test("brackets outside the start of an item stay as they are", () => {
  assert.equal(render("[ ] Абзац\n"), "<p>[ ] Абзац</p>\n");
  assert.equal(render("- Пишите `[ ]`\n"), "<ul>\n<li>Пишите <code>[ ]</code></li>\n</ul>\n");
});

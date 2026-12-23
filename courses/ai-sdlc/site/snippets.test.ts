// Tests of snippets.ts: the code and the prompts on the pages follow their sources.
import assert from "node:assert/strict";
import { test } from "node:test";

import { fillSnippets, snippetsOf, type SnippetSources } from "./snippets.ts";

const sources: SnippetSources = {
  commonModule:
    "// О модуле\r\nФункция НужноПредупреждение(Адрес) Экспорт\r\n\tВозврат Истина;\r\nКонецФункции\r\n",
  formModule: "// Форма\n&НаКлиенте\nПроцедура ПередЗаписью(Отказ)\n\tВозврат;\nКонецПроцедуры\n",
  team: [1, 2, 3, 4]
    .map(
      (task) =>
        `**${String(task)}. Задача.** Просит «так». Дайте задание «Поручение ${String(task)}».`,
    )
    .join("\n\n"),
};

test("the function and the call are cut from the modules, a change of a module changes the page", () => {
  const html = snippetsOf(sources).get("bsl") ?? "";
  assert.match(html, /НужноПредупреждение\(Адрес\)[\s\S]*ПередЗаписью\(Отказ\)/u);
  assert.doesNotMatch(html, /О модуле|\/\/ Форма|\r/u);
  assert.match(html, /OneScript[\s\S]*BSL Language Server[\s\S]*не запускали/u);
  const changed = { ...sources, commonModule: sources.commonModule.replace("Истина", "Ложь") };
  assert.match(snippetsOf(changed).get("bsl") ?? "", />Ложь</u);
});

test("each prompt is the quoted task of its paragraph", () => {
  const snippets = snippetsOf(sources);
  assert.match(
    snippets.get("prompt:requirements") ?? "",
    /<blockquote>Поручение 1\.<\/blockquote>/u,
  );
  assert.match(snippets.get("prompt:code") ?? "", /<blockquote>Поручение 2\./u);
  // The request the chapter quotes stands in the caption, so a task about another subject is not a surprise.
  assert.match(snippets.get("prompt:code") ?? "", /Пример для заявки «так»<\/figcaption>/u);
  assert.match(snippets.get("prompt:tests") ?? "", /<blockquote>Поручение 3\./u);
  assert.match(snippets.get("prompt:review") ?? "", /<blockquote>Поручение 4\./u);
});

test("a source without its block, a prompt or a mark without a snippet stop the build", () => {
  assert.throws(() => snippetsOf({ ...sources, commonModule: "" }), /No block/u);
  assert.throws(() => snippetsOf({ ...sources, team: "" }), /no prompt number 1/u);
  assert.throws(() => fillSnippets("<!-- snippet:none -->", new Map()), /No snippet/u);
  assert.equal(fillSnippets("a <!-- snippet:x --> b", new Map([["x", "$&"]])), "a $& b");
});

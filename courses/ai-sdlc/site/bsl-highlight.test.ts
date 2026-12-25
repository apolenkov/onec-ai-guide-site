// Tests of bsl-highlight.ts and of the colors of the highlighted code.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { textOfHtml } from "../../../scripts/lib/html.ts";
import { highlightBsl } from "./bsl-highlight.ts";

test("keywords, strings and comments get their classes, the rest is escaped text", () => {
  const html = highlightBsl('&НаКлиенте\nЕсли А < "если ""то""" Тогда // и <b>\nКонецЕсли;');
  assert.equal(
    html,
    '&amp;НаКлиенте\n<span class="k">Если</span> <wbr>А &lt; <span class="s">&quot;если &quot;&quot;то&quot;&quot;&quot;</span> ' +
      '<span class="k">Тогда</span> <wbr><span class="c">// и &lt;b&gt;</span>\n<span class="k">КонецЕсли</span>;',
  );
});

test("a long line may end after a sign or a keyword, never inside a name or a string", () => {
  assert.equal(highlightBsl("А = Б.В(Г, Д());").replaceAll("<wbr>", "|"), "А = |Б.|В(|Г, |Д());");
  const shown = highlightBsl("Если Не А(Б) Тогда Возврат В; КонецЕсли;");
  assert.equal(
    textOfHtml(shown.replaceAll("<wbr>", "|")),
    "Если |Не |А(|Б) |Тогда |Возврат |В; |КонецЕсли;",
  );
  assert.equal(highlightBsl('"ул. Б, 1"'), '<span class="s">&quot;ул. Б, 1&quot;</span>');
});

const HEX = 16;

function channel(hex: string): number {
  const value = Number.parseInt(hex, HEX) / 255;
  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(color: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => channel(color.slice(at, at + 2)));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

test("every color of the code has a contrast of at least 4.5 to 1 with its background", async () => {
  const styles = path.join(import.meta.dirname, "guide", "styles", "tokens.css");
  const values = new Map(
    [...(await fs.readFile(styles, "utf8")).matchAll(/(--code[\w-]*):\s*(#[\da-f]{6});/gu)].map(
      ([, name = "", value = ""]) => [name, value],
    ),
  );
  const colorOf = (name: string): number => {
    const value = values.get(name);
    assert.ok(value, name);
    return luminance(value);
  };
  for (const background of ["--code", "--code-added", "--code-removed"])
    for (const color of ["--code-word", "--code-text", "--code-comment"]) {
      const ratio = (colorOf(background) + 0.05) / (colorOf(color) + 0.05);
      assert.ok(ratio >= 4.5, `${color} on ${background}: ${ratio.toFixed(2)}`);
    }
});

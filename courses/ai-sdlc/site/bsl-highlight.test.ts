// Tests of bsl-highlight.ts and of the colors of the highlighted code.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { highlightBsl } from "./bsl-highlight.ts";

test("keywords, strings and comments get their classes, the rest is escaped text", () => {
  const html = highlightBsl('&НаКлиенте\nЕсли А < "если ""то""" Тогда // и <b>\nКонецЕсли;');
  assert.equal(
    html,
    '&amp;НаКлиенте\n<span class="k">Если</span> А &lt; <span class="s">&quot;если &quot;&quot;то&quot;&quot;&quot;</span> ' +
      '<span class="k">Тогда</span> <span class="c">// и &lt;b&gt;</span>\n<span class="k">КонецЕсли</span>;',
  );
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
  const styles = path.join(import.meta.dirname, "styles", "course-look.css");
  const variables = path.join(import.meta.dirname, "../../../tools/course/course-variables.css");
  const [look, shared] = await Promise.all(
    [styles, variables].map((file) => fs.readFile(file, "utf8")),
  );
  assert.ok(look && shared);
  const values = new Map(
    [...`${shared}\n${look}`.matchAll(/(--course-[\w-]+):\s*([^;]+);/gu)].map(
      ([, name = "", value = ""]) => [name, value.trim()],
    ),
  );
  const resolve = (value: string): string => {
    const name = /^var\((--[\w-]+)\)$/u.exec(value)?.[1];
    return name === undefined ? value : resolve(values.get(name) ?? "");
  };
  const background = luminance(resolve("var(--course-surface-subtle)"));
  for (const kind of ["k", "s", "c"]) {
    const rule = new RegExp(`\\.bsl \\.${kind} \\{\\s*color: (var\\([\\w-]+\\));`, "u");
    const color = luminance(resolve(rule.exec(look)?.[1] ?? ""));
    const ratio = (background + 0.05) / (color + 0.05);
    assert.ok(ratio >= 4.5, `${kind}: ${ratio.toFixed(2)}`);
  }
});

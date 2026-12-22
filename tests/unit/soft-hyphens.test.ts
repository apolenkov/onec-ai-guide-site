// The places where long Russian words may be divided on a phone.
import assert from "node:assert/strict";
import { test } from "node:test";

import { divided, withSoftHyphens } from "../../scripts/lib/soft-hyphens.ts";

const visible = (text: string): string => text.replaceAll("\u00ad", "-");

test("a long word is divided before its syllables", () => {
  const words = [
    "сопровождения",
    "договорилась",
    "предупреждение",
    "первоисточникам",
    "разработке",
  ];
  assert.deepEqual(
    words.map((word) => visible(divided(word))),
    [
      "сопро-вож-де-ния",
      "дого-во-ри-лась",
      "пре-ду-преж-де-ние",
      "пер-воис-точ-ни-кам",
      "раз-ра-ботке",
    ],
  );
});

test("a word after the prefix of a product name is divided sooner", () => {
  assert.equal(visible(withSoftHyphens("1С:Напарник, Напарник")), "1С:Напар-ник, Напарник");
});

test("a word without a second syllable stays whole", () => {
  assert.equal(divided("взгляд"), "взгляд");
});

test("only long words of the text are divided, shorter ones in headings too", () => {
  const page =
    '<head><title>Сопровождение</title></head><h1 title="Сопровождение">Сопровождение разработка</h1>' +
    "<p>Сопровождение разработка <code>Сопровождение</code></p><!-- Сопровождение -->";
  assert.equal(
    visible(withSoftHyphens(page)),
    '<head><title>Сопровождение</title></head><h1 title="Сопровождение">Сопро-вож-де-ние раз-ра-ботка</h1>' +
      "<p>Сопро-вож-де-ние разработка <code>Сопровождение</code></p><!-- Сопровождение -->",
  );
});

test("a tag with an angle bracket inside a quoted attribute stays as it is", () => {
  const tag = `<a title="A > Сопровождение" data-note='B > Сопровождение'>`;
  assert.equal(visible(withSoftHyphens(`${tag}Сопровождение</a>`)), `${tag}Сопро-вож-де-ние</a>`);
});

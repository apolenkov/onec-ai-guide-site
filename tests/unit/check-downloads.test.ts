import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { checkDownloads, containsFact, contentBlocks, printedText } from "../../scripts/check-downloads.ts";
import { ROOT } from "../../scripts/lib/site.ts";

test("a fact matches only as a whole", () => {
  assert.equal(containsFact("Редакция от 4 декабря 2026 года.", "4 декабря 2026"), true);
  assert.equal(containsFact("Стоимость (2 000 ₽) в месяц", "2 000 ₽"), true);
  assert.equal(containsFact("Редакция от 14 декабря 2026", "4 декабря 2026"), false);
  assert.equal(containsFact("Стоимость 12 000 ₽", "2 000 ₽"), false);
  assert.equal(containsFact("Стоимость 2 0000 ₽", "2 000"), false);
});

test("chapter navigation is not part of the printed text", () => {
  const html = `<main>
    <div class="chapter-context"><p>Тема</p></div>
    <p class="chapter-start"><a href="a.html">К началу главы</a></p>
    <h1>Глава <span>· продолжение</span></h1>
    <p>Абзац главы.</p>
    <!-- <p>Закомментированный абзац.</p> -->
    <p hidden>Скрытый абзац.</p>
    <table><tr><th>Цена</th><td>2&nbsp;000&nbsp;₽</td></tr></table>
  </main>`;
  assert.deepEqual(contentBlocks(html).map((block) => block.text), ["Абзац главы.", "Цена", "2 000 ₽"]);
  assert.doesNotMatch(printedText(html), /Тема|К началу главы|Скрытый/);
  assert.match(printedText(html), /Глава/);
});

// The real HTML and downloads, copied so that each test can change one file.
const manifest = JSON.parse(await readFile(path.join(ROOT, "scripts/download-facts.json"), "utf8"));
const published = [
  "scripts/download-facts.json",
  ...manifest.archived.files,
  ...manifest.editions.flatMap((edition) => [...edition.html, ...edition.downloads]),
];
const roots = [];
after(() => Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))));

async function publishedCopy(change = async () => {}) {
  const root = await mkdtemp(path.join(tmpdir(), "check-downloads-"));
  roots.push(root);
  for (const file of published) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await copyFile(path.join(ROOT, file), path.join(root, file));
  }
  await change(root);
  return (await checkDownloads(root)).errors;
}

// The dated values the tests change are read from the facts list, so a routine update of a date or a price
// needs no change here. The subscription terms stay literal: in the HTML they are running text split by markup.
const editionFacts = (html) => manifest.editions.find((edition) => edition.html.includes(html)).facts;
const escapePattern = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const briefingDate = editionFacts("training/briefing.html").find((fact) => /^\d{1,2} [а-я]+ \d{4}$/.test(fact));
const [tariff, monthlyPrice] = editionFacts("docs/decision.html")
  .map((fact) => [fact, /^\S+ ([\d ]+ ₽) [\d ]+ ₽$/.exec(fact)?.[1]])
  .find(([, price]) => price);
const nbsp = (text) => text.replaceAll(" ", "&nbsp;");

async function rewrite(root, file, pattern, replacement) {
  const source = await readFile(path.join(root, file), "utf8");
  assert.match(source, pattern, `${file} no longer has the text this test changes`);
  await writeFile(path.join(root, file), source.replace(pattern, replacement));
}

test("the published downloads agree with the HTML", async () => {
  assert.deepEqual(await publishedCopy(), []);
});

test("a new edition date only in the HTML fails", async () => {
  assert.ok(briefingDate, "training/briefing.html lists no date fact");
  const errors = await publishedCopy((root) => rewrite(root, "training/briefing.html", new RegExp(`(?<!\\d)${escapePattern(briefingDate)}`), `1${briefingDate}`));
  assert.ok(errors.some((error) => error.startsWith("training/briefing.pdf: text differs from the HTML")), errors.join("\n"));
  assert.ok(errors.some((error) => error.includes(`no longer contains "${briefingDate}"`)), errors.join("\n"));
});

test("a new price only in the HTML fails", async () => {
  assert.ok(tariff, "docs/decision.html lists no tariff price fact");
  const errors = await publishedCopy((root) => rewrite(root, "docs/decision.html", new RegExp(`(?<![\\d;])${escapePattern(nbsp(monthlyPrice))}`), `1${nbsp(monthlyPrice)}`));
  assert.ok(errors.some((error) => error.startsWith("docs/decision.pdf: text differs from the HTML")), errors.join("\n"));
  assert.ok(errors.some((error) => error.includes(`no longer contains "${tariff}"`)), errors.join("\n"));
});

test("a new subscription term or limit only in the HTML fails", async () => {
  for (const [pattern, replacement, fact] of [
    [/оформляют на 1, 6 или 12 месяцев/, "оформляют на 3, 6 или 12 месяцев", "тариф API оформляют на 1, 6 или 12 месяцев"],
    [/от 1 до 100 пользователей/, "от 1 до 200 пользователей", "от 1 до 100 пользователей"],
    [/5-часовой и недельный лимиты зависят/, "5-часовой и суточный лимиты зависят", "5-часовой и недельный лимиты зависят от тарифа"],
  ]) {
    const errors = await publishedCopy((root) => rewrite(root, "docs/decision.html", pattern, replacement));
    assert.ok(errors.some((error) => error.includes(`no longer contains "${fact}"`)), errors.join("\n"));
  }
});

test("a sentence added only to the HTML of a printed edition fails", async () => {
  const errors = await publishedCopy(async (root) => {
    const file = "docs/operating-model.html";
    const source = await readFile(path.join(root, file), "utf8");
    const { line } = contentBlocks(source).find((block) => block.text.length > 60);
    const lines = source.split("\n");
    lines[line - 1] = lines[line - 1].replace("<p>", "<p>Новое предложение без печатной копии. ");
    await writeFile(path.join(root, file), lines.join("\n"));
  });
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the PDF: .*Новое предложение без печатной копии/);
});

test("a paragraph deleted only from the HTML of a printed edition fails", async () => {
  const errors = await publishedCopy(async (root) => {
    const file = "docs/operating-model.html";
    const source = await readFile(path.join(root, file), "utf8");
    const lines = source.split("\n");
    const { line } = contentBlocks(source).find((block) => block.text.length > 60 && /^\s*<p>.*<\/p>\s*$/.test(lines[block.line - 1]));
    lines.splice(line - 1, 1);
    await writeFile(path.join(root, file), lines.join("\n"));
  });
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the HTML: /);
});

test("a tariff deleted only from the HTML and the fact list fails", async () => {
  const errors = await publishedCopy(async (root) => {
    await rewrite(root, "docs/decision.html", /<tr>(?:(?!<\/tr>)[\s\S])*?>Корп<[\s\S]*?<\/tr>\s*/, "");
    const manifestFile = path.join(root, "scripts/download-facts.json");
    const list = JSON.parse(await readFile(manifestFile, "utf8"));
    for (const edition of list.editions) edition.facts = edition.facts.filter((fact) => !fact.startsWith("Корп "));
    await writeFile(manifestFile, JSON.stringify(list));
  });
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], /^docs\/decision\.pdf: text differs from the HTML.*\n {2}not in the HTML: .*Корп/);
});

test("a subheading deleted only from the HTML fails even if the chapter navigation names it", async () => {
  const errors = await publishedCopy((root) => rewrite(root, "docs/operating-model.html", /<h2[^>]*>Что изучить перед выбором<\/h2>\s*/, ""));
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the HTML: "Что изучить перед выбором"/);
});

test("a number removed from a table heading fails; list numbers drawn by CSS do not", async () => {
  const errors = await publishedCopy((root) => rewrite(root, "training/briefing.html", />1\. Требования</, ">Требования<"));
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], /^training\/briefing\.pdf: text differs from the HTML.*\n {2}not in the HTML: "1\. Требования/);
});

test("a download missing from the list fails", async () => {
  const errors = await publishedCopy((root) => copyFile(path.join(root, "docs/decision.pdf"), path.join(root, "docs/extra.pdf")));
  assert.deepEqual(errors, ["docs/extra.pdf: not listed in scripts/download-facts.json"]);
});

// Tests the download checks: the text of the PDF and PPTX editions, their headings and manifest coverage.
import assert from "node:assert/strict";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import JSZip from "jszip";

import {
  checkDownloads,
  containsFact,
  contentBlocks,
  type DownloadManifest,
  firstText,
  parseManifest,
  printedText,
} from "../../scripts/check-downloads.ts";
import { ROOT } from "../../scripts/lib/site.ts";
import { smallPdf } from "../helpers/small-pdf.ts";
import { temporaryFolder } from "../helpers/temporary-folder.ts";

interface PriceFact {
  readonly tariff: string;
  readonly monthlyPrice: string | null;
}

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
  assert.deepEqual(
    contentBlocks(html).map((block) => block.text),
    ["Абзац главы.", "Цена", "2 000 ₽"],
  );
  assert.doesNotMatch(printedText(html), /Тема|К началу главы|Скрытый/);
  assert.match(printedText(html), /Глава/);
});

// The real HTML and downloads, copied so that each test can change one file.
const manifest = parseManifest(
  await readFile(path.join(ROOT, "scripts/download-facts.json"), "utf8"),
);
const published = [
  "scripts/download-facts.json",
  ...manifest.archived.files,
  ...manifest.editions.flatMap((edition) => [...edition.html, ...edition.downloads]),
];
const DECK = "training/briefing.pptx";

type Change = (root: string) => Promise<void>;
const NO_CHANGE: Change = () => Promise.resolve();

async function publishedCopy(change: Change = NO_CHANGE): Promise<string[]> {
  const root = await temporaryFolder("check-downloads");
  for (const file of published) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await copyFile(path.join(ROOT, file), path.join(root, file));
  }
  await change(root);
  return (await checkDownloads(root)).errors;
}

// The dated values the tests change are read from the facts list, so a routine update of a date or a price
// needs no change here. The subscription terms stay literal: in the HTML they are running text split by markup.
function editionFacts(html: string): readonly string[] {
  const edition = manifest.editions.find((item) => item.html.includes(html));
  if (edition === undefined) throw new Error(`no edition for ${html}`);
  return edition.facts;
}

const escapePattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const briefingDate = editionFacts("training/briefing.html").find((fact) =>
  /^\d{1,2} [а-я]+ \d{4}$/.test(fact),
);
const decisionFacts = editionFacts("docs/decision.html");
const PRICE_PATTERN = /^\S+ ([\d ]+ ₽) [\d ]+ ₽$/;
const priceFact: PriceFact | undefined = decisionFacts
  .map((fact): PriceFact => ({
    tariff: fact,
    monthlyPrice: PRICE_PATTERN.exec(fact)?.[1] ?? null,
  }))
  .find((item) => item.monthlyPrice !== null);
const tariff = priceFact?.tariff;
const monthlyPrice = priceFact?.monthlyPrice ?? undefined;
// The pages write a price with ordinary spaces, as the chapter text does.
const inHtml = (text: string): string => text;

interface RewriteRequest {
  readonly file: string;
  readonly pattern: RegExp;
  readonly replacement: string;
}

async function rewrite(root: string, request: RewriteRequest): Promise<void> {
  const source = await readFile(path.join(root, request.file), "utf8");
  assert.match(source, request.pattern, `${request.file} no longer has the text this test changes`);
  await writeFile(
    path.join(root, request.file),
    source.replace(request.pattern, request.replacement),
  );
}

function rewriteChange(request: RewriteRequest): (root: string) => Promise<void> {
  return (root) => rewrite(root, request);
}

test("the published downloads agree with the HTML", async () => {
  assert.deepEqual(await publishedCopy(), []);
});

test("a new edition date only in the HTML fails", async () => {
  assert.ok(briefingDate, "training/briefing.html lists no date fact");
  const errors = await publishedCopy(
    rewriteChange({
      file: "training/briefing.html",
      pattern: new RegExp(`(?<!\\d)${escapePattern(briefingDate)}`),
      replacement: `1${briefingDate}`,
    }),
  );
  assert.ok(
    errors.some((error) => error.startsWith("training/briefing.pdf: text differs from the HTML")),
    errors.join("\n"),
  );
  assert.ok(
    errors.some((error) => error.includes(`no longer contains "${briefingDate}"`)),
    errors.join("\n"),
  );
});

test("a new price only in the HTML fails", async () => {
  assert.ok(tariff, "docs/decision.html edition lists no tariff price fact");
  assert.ok(monthlyPrice, "docs/decision.html edition lists no monthly price");
  const errors = await publishedCopy(
    rewriteChange({
      file: "docs/decision-02.html",
      pattern: new RegExp(`(?<![\\d;])${escapePattern(inHtml(monthlyPrice))}`),
      replacement: `1${inHtml(monthlyPrice)}`,
    }),
  );
  assert.ok(
    errors.some((error) => error.startsWith("docs/decision.pdf: text differs from the HTML")),
    errors.join("\n"),
  );
  assert.ok(
    errors.some((error) => error.includes(`no longer contains "${tariff}"`)),
    errors.join("\n"),
  );
});

// The build may put a soft hyphen or a word joiner after any letter.
const flexibleWord = (word: string): string =>
  Array.from(word, escapePattern).join("[\\u00ad\\u2060]?");
const flexiblePhrase = (text: string): RegExp =>
  new RegExp(text.split(" ").map(flexibleWord).join("\\s+"), "u");

const SUBSCRIPTION_CASES = [
  [
    flexiblePhrase("оформляют на 1, 6 или 12 месяцев"),
    "оформляют на 3, 6 или 12 месяцев",
    "оформляют на 1, 6 или 12 месяцев",
  ],
  [
    flexiblePhrase("от 1 до 100 пользователей"),
    "от 1 до 200 пользователей",
    "от 1 до 100 пользователей",
  ],
  [
    flexiblePhrase("5-часовые и недельные лимиты зависят"),
    "5-часовые и суточные лимиты зависят",
    "5-часовые и недельные лимиты зависят от тарифа",
  ],
] as const;

test("a new subscription term or limit only in the HTML fails", async () => {
  for (const [pattern, replacement, fact] of SUBSCRIPTION_CASES) {
    const errors = await publishedCopy(
      rewriteChange({ file: "docs/decision-02.html", pattern, replacement }),
    );
    assert.ok(
      errors.some((error) => error.includes(`no longer contains "${fact}"`)),
      errors.join("\n"),
    );
  }
});

async function addSentence(root: string): Promise<void> {
  const file = "docs/operating-model.html";
  const source = await readFile(path.join(root, file), "utf8");
  const block = contentBlocks(source).find((item) => item.text.length > 60);
  assert.ok(block);
  const lines = source.split("\n");
  lines[block.line - 1] = (lines[block.line - 1] ?? "").replace(
    "<p>",
    "<p>Новое предложение без печатной копии. ",
  );
  await writeFile(path.join(root, file), lines.join("\n"));
}

test("a sentence added only to the HTML of a printed edition fails", async () => {
  const errors = await publishedCopy(addSentence);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(
    errors[0] ?? "",
    /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the download: .*Новое предложение без печатной копии/,
  );
});

async function deleteParagraph(root: string): Promise<void> {
  const file = "docs/operating-model.html";
  const source = await readFile(path.join(root, file), "utf8");
  const lines = source.split("\n");
  const block = contentBlocks(source).find(
    (item) => item.text.length > 60 && (lines[item.line - 1] ?? "").includes("<p"),
  );
  assert.ok(block);
  const startLineOffset = lines
    .slice(0, block.line - 1)
    .reduce((total, line) => total + line.length + 1, 0);
  const open = source.indexOf("<p", startLineOffset);
  const close = source.indexOf("</p>", open);
  assert.ok(open >= 0 && close > open);
  const updated = `${source.slice(0, open)}${source.slice(close + "</p>".length)}`;
  await writeFile(path.join(root, file), updated);
}

test("a paragraph deleted only from the HTML of a printed edition fails", async () => {
  const errors = await publishedCopy(deleteParagraph);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(
    errors[0] ?? "",
    /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the HTML: /,
  );
});

async function deleteTariff(root: string): Promise<void> {
  await rewrite(root, {
    file: "docs/decision-02.html",
    pattern: /<tr>(?:(?!<\/tr>)[\s\S])*?>Корп<[\s\S]*?<\/tr>\s*/,
    replacement: "",
  });
  const manifestFile = path.join(root, "scripts/download-facts.json");
  const list: DownloadManifest = parseManifest(await readFile(manifestFile, "utf8"));
  const updated: DownloadManifest = {
    editions: list.editions.map((edition) => ({
      ...edition,
      facts: edition.facts.filter((fact) => !fact.startsWith("Корп ")),
    })),
    archived: list.archived,
  };
  await writeFile(manifestFile, JSON.stringify(updated));
}

test("a tariff deleted only from the HTML and the fact list fails", async () => {
  const errors = await publishedCopy(deleteTariff);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(
    errors[0] ?? "",
    /^docs\/decision\.pdf: text differs from the HTML.*\n {2}not in the HTML: .*Корп/,
  );
});

test("a subheading deleted only from the HTML fails even if the chapter navigation names it", async () => {
  const errors = await publishedCopy(
    rewriteChange({
      file: "docs/operating-model.html",
      pattern: /<h2[^>]*>Что изучить перед выбором<\/h2>\s*/,
      replacement: "",
    }),
  );
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(
    errors[0] ?? "",
    /^docs\/operating-model\.pdf: text differs from the HTML.*\n {2}not in the HTML: "Что изучить перед выбором"/,
  );
});

test("a number removed from a table heading fails; list numbers drawn by CSS do not", async () => {
  const errors = await publishedCopy(
    rewriteChange({
      file: "training/briefing.html",
      pattern: />1\. Требования</,
      replacement: ">Требования<",
    }),
  );
  assert.equal(errors.length, 2, errors.join("\n"));
  for (const [index, download] of ["training/briefing.pdf", DECK].entries()) {
    assert.ok(errors[index]?.startsWith(`${download}: text differs from the HTML`));
    assert.match(errors[index] ?? "", /\n {2}not in the HTML: "1\. Требования/);
  }
});

async function copyExtraDownload(root: string): Promise<void> {
  await copyFile(path.join(root, "docs/decision.pdf"), path.join(root, "docs/extra.pdf"));
}

test("a download missing from the list fails", async () => {
  const errors = await publishedCopy(copyExtraDownload);
  assert.deepEqual(errors, ["docs/extra.pdf: not listed in scripts/download-facts.json"]);
});

async function addWordFile(root: string): Promise<void> {
  const word = new JSZip().file("word/document.xml", "<w:document/>");
  await writeFile(
    path.join(root, "docs/extra.docx"),
    await word.generateAsync({ type: "uint8array" }),
  );
}

test("a Word file that got into the tree fails", async () => {
  const errors = await publishedCopy(addWordFile);
  assert.deepEqual(errors, ["docs/extra.docx: the guide has no Word edition"]);
});

async function listWordFile(root: string): Promise<void> {
  await addWordFile(root);
  const file = path.join(root, "scripts/download-facts.json");
  const listed = {
    ...manifest,
    archived: { files: [...manifest.archived.files, "docs/extra.docx"] },
  };
  await writeFile(file, JSON.stringify(listed));
}

test("a Word file fails even when the list of downloads has it", async () => {
  const errors = await publishedCopy(listWordFile);
  assert.deepEqual(errors, ["docs/extra.docx: the guide has no Word edition"]);
});

const HEADING = "How the team works";
const PARAGRAPH = "People approve every release.";
const CHAPTER = `<title>Team · Guide</title><main>
  <header class="chapter-hero"><h1>How the <em>team</em>
    works</h1><nav><a href="b.html">Next part</a></nav></header>
  <article class="main-article"><p>${PARAGRAPH}</p></article></main>`;

/** The errors of a one-chapter edition whose PDF has this title and these lines. */
async function chapterErrors(title: string, lines: readonly string[]): Promise<string[]> {
  const root = await temporaryFolder("check-downloads");
  await mkdir(path.join(root, "scripts"));
  const editions = [{ html: ["a.html"], downloads: ["a.pdf"], facts: [] }];
  const facts = JSON.stringify({ editions, archived: { files: [] } });
  await writeFile(path.join(root, "scripts/download-facts.json"), facts);
  await writeFile(path.join(root, "a.html"), CHAPTER);
  await writeFile(path.join(root, "a.pdf"), smallPdf({ title, lines }));
  return (await checkDownloads(root)).errors;
}

test("a PDF that starts with the chapter heading and carries it as its title passes", async () => {
  assert.deepEqual(await chapterErrors(HEADING, [HEADING, PARAGRAPH]), []);
});

test("a PDF without the chapter heading fails", async () => {
  assert.deepEqual(await chapterErrors(HEADING, [PARAGRAPH]), [
    `a.pdf: text differs from the HTML; reprint or rebuild it\n  does not start with "${HEADING}"`,
  ]);
});

test("a PDF with the chapter heading after the text fails", async () => {
  const errors = await chapterErrors(HEADING, [PARAGRAPH, HEADING]);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0] ?? "", /does not start with "How the team works"/);
});

test("a PDF with an empty or foreign Title field fails", async () => {
  for (const title of ["", "Untitled"]) {
    const errors = await chapterErrors(title, [HEADING, PARAGRAPH]);
    assert.equal(errors.length, 1, errors.join("\n"));
    assert.match(errors[0] ?? "", new RegExp(`^a\\.pdf: the Title field is "${title}"`));
  }
});

/** Changes the text of the first slide that has the pattern, as an edit in PowerPoint would. */
function deckChange(pattern: RegExp, replacement: string): Change {
  return async (root) => {
    const deck = await JSZip.loadAsync(await readFile(path.join(root, DECK)));
    for (const slide of deck.file(/^ppt\/slides\/slide\d+\.xml$/)) {
      const xml = await slide.async("string");
      if (pattern.test(xml)) {
        deck.file(slide.name, xml.replace(pattern, replacement));
        await writeFile(path.join(root, DECK), await deck.generateAsync({ type: "nodebuffer" }));
        return;
      }
    }
    assert.fail(`no slide has ${String(pattern)}`);
  };
}

const briefingHtml = await readFile(path.join(ROOT, "training/briefing.html"), "utf8");
const DECK_CHANGES = [
  { name: "a number", pattern: /(?<=[ >])\d+(?= ч[ .<])/, replacement: "999" },
  {
    name: "a date",
    pattern: new RegExp(escapePattern(briefingDate ?? "")),
    replacement: "1 мая 2020",
  },
  {
    name: "the heading of the deck",
    pattern: new RegExp(escapePattern(firstText(briefingHtml, "h1"))),
    replacement: "Другой заголовок",
  },
  {
    name: "the heading of a slide",
    pattern: new RegExp(escapePattern(firstText(briefingHtml, "h2"))),
    replacement: "Другой заголовок",
  },
] as const;

for (const { name, pattern, replacement } of DECK_CHANGES) {
  test(`${name} changed only in the PowerPoint copy fails`, async () => {
    const errors = await publishedCopy(deckChange(pattern, replacement));
    const difference = errors.find((error) => error.startsWith(`${DECK}: text differs`)) ?? "";
    assert.ok(difference.includes("not in the HTML: "), errors.join("\n"));
    assert.ok(difference.includes(replacement), errors.join("\n"));
    const startsDifferently = difference.includes("does not start with ");
    assert.equal(startsDifferently, name === "the heading of the deck", errors.join("\n"));
    assert.ok(errors.every((error) => error.startsWith(DECK)));
  });
}

test("a damaged or missing PowerPoint copy fails and is named", async () => {
  const cut: Change = async (root) => {
    const bytes = await readFile(path.join(root, DECK));
    await writeFile(path.join(root, DECK), bytes.subarray(0, bytes.length / 2));
  };
  for (const change of [cut, (root: string) => rm(path.join(root, DECK))]) {
    const errors = await publishedCopy(change);
    assert.equal(errors.length, 1, errors.join("\n"));
    assert.match(errors[0] ?? "", /^training\/briefing\.pptx: cannot be read: /);
  }
});

// Content guards of the two stages: five parts, closed self-check answers, templates and filled samples.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { buildPages } from "./build.ts";
import { chapterOf, copiedFiles, templatePages } from "./build-config.ts";
import type { Page } from "./chapters/chapter-pages.ts";
import { readChapter } from "./chapters/chapter-source.ts";
import { sectionOf, tableRows } from "./stages/stage-text.ts";

const projectRoot = path.resolve(import.meta.dirname, "..");

interface StageContent {
  source: string;
  resultFile: string;
  templateFile: string;
  exampleFile: string;
  taskWords: readonly string[];
  exampleLink: string;
  distinct?: {
    taskCase: string;
    sampleCase: string;
  };
}

const stages: readonly StageContent[] = [
  {
    source: "docs/sdlc-research/sdlc-research.md",
    resultFile: "stage-map.md",
    templateFile: "stage-map.md",
    exampleFile: "stage-map-example.md",
    taskWords: ["свою заявку", "учебный заказ без адреса", "30-45 минут"],
    exampleLink: "../pilot/pilot.md#учебный-пример",
  },
  {
    source: "docs/decision/decision.md",
    resultFile: "choice-sheet.md",
    templateFile: "choice-sheet.md",
    exampleFile: "choice-sheet-example.md",
    taskWords: ["свою заявку", "учебный заказ без адреса", "30-45 минут"],
    exampleLink: "../pilot/pilot.md#учебный-пример",
  },
  {
    source: "docs/evidence/evidence.md",
    resultFile: "case-card.md",
    templateFile: "case-card.md",
    exampleFile: "case-card-example.md",
    taskWords: ["свой", "сторонний прогон PRISM", "30–45 минут", "годится ли нам и почему"],
    exampleLink: "#разработка-с-агентами-dns",
    distinct: { taskCase: "сторонний прогон PRISM", sampleCase: "12 задач" },
  },
  {
    source: "docs/learning/learning.md",
    resultFile: "training-plan.md",
    templateFile: "training-plan.md",
    exampleFile: "training-plan-example.md",
    taskWords: ["свою небольшую", "возьмите другую задачу", "30–45 минут", "T1–T5"],
    exampleLink: "../pilot/pilot.md#учебный-пример",
  },
];

const fiveParts = ["Цель", "Пример", "Задание", "Проверьте себя", "Результат ученика"];

function markdownLinkExists(text: string, relative: string): boolean {
  return text.includes(`](${relative})`);
}

function assertFiveParts(stage: StageContent, text: string): void {
  const parts = new Map(fiveParts.map((part) => [part, sectionOf(text, part)]));
  fiveParts.forEach((part) => {
    assert.ok(parts.get(part)?.trim(), `${stage.source}: пустой раздел "${part}"`);
  });
  const goal = parts.get("Цель") ?? "";
  const sentences = goal
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .split(/[.!?]+(?:\s|$)/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  assert.ok(sentences.length >= 1 && sentences.length <= 2, `${stage.source}: цель не 1-2 фразы`);
  assert.ok(
    markdownLinkExists(parts.get("Пример") ?? "", stage.exampleLink),
    `${stage.source}: пример не ссылается на источник`,
  );
  const task = parts.get("Задание") ?? "";
  stage.taskWords.forEach((word) => {
    assert.ok(task.includes(word), `${stage.source}: в задании нет "${word}"`);
  });
  const firstParagraph = task.split(/\n\s*\n/u)[0] ?? "";
  assert.ok(
    markdownLinkExists(firstParagraph, `../templates/${stage.templateFile}`),
    `${stage.source}: в первом абзаце задания нет ссылки на шаблон`,
  );
  assert.ok(
    markdownLinkExists(firstParagraph, `../templates/${stage.exampleFile}`),
    `${stage.source}: в первом абзаце задания нет ссылки на образец`,
  );
}

function assertClosedCheck(stage: StageContent, text: string): void {
  const check = sectionOf(text, "Проверьте себя");
  const answers = [
    ...check.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gu),
  ];
  assert.ok(
    answers.length >= 5 && answers.length <= 7,
    `${stage.source}: вопросов ${String(answers.length)}`,
  );
  answers.forEach((match) => {
    assert.ok((match[1] ?? "").trim(), `${stage.source}: пустой вопрос`);
    assert.ok((match[2] ?? "").trim(), `${stage.source}: пустой ответ`);
  });
  assert.ok(
    check.includes(`Критерии проверки файла \`${stage.resultFile}\``),
    "нет критериев файла",
  );
  assert.ok(
    check.split("\n").filter((line) => line.startsWith("- ")).length >= 3,
    "мало критериев",
  );
}

async function assertTemplatePage(file: string, pages: Page[]): Promise<void> {
  const source = `docs/templates/${file}`;
  await fs.access(path.join(projectRoot, source));
  const outputFile = `templates/${file.replace(/\.md$/u, ".html")}`;
  const page = pages.find(({ output: name }) => name === outputFile);
  assert.ok(page, `нет страницы ${outputFile}`);
  assert.match(page.html, /<main class="reader course-shell main-article" id="main">/u, outputFile);
  assert.match(page.html, /<table>/u, `${outputFile}: таблица не собрана`);
  assert.doesNotMatch(page.html, /\|\s*-{3,}/u, `${outputFile}: сырой Markdown`);
}

function chapterHtmlOf(source: string, pages: Page[]): string {
  const [, output] = chapterOf(source);
  const base = output.replace(/\.html$/u, "");
  return pages
    .filter((page) => page.output === output || page.output.startsWith(`${base}-`))
    .map((page) => page.html)
    .join("\n");
}

function assertBuiltLinks(stage: StageContent, pages: Page[]): void {
  const templatePage = pages.find(
    ({ output: name }) => name === `templates/${stage.templateFile.replace(/\.md$/u, ".html")}`,
  );
  assert.ok(
    templatePage?.html.includes(`href="${stage.templateFile}" download`),
    "нет ссылки на .md",
  );
  const chapterHtml = chapterHtmlOf(stage.source, pages);
  const builtTemplate = `../templates/${stage.templateFile.replace(/\.md$/u, ".html")}`;
  const builtExample = `../templates/${stage.exampleFile.replace(/\.md$/u, ".html")}`;
  assert.ok(chapterHtml.includes(`href="${builtTemplate}"`), "ссылка на шаблон не собрана");
  assert.ok(chapterHtml.includes(`href="${builtExample}"`), "ссылка на образец не собрана");
  assert.ok((chapterHtml.match(/<details>/gu) ?? []).length >= 5, "ответы не раскрываются details");
  assert.ok(!chapterHtml.includes("&lt;details"), "details экранированы");
}

async function assertResultLinks(stage: StageContent, text: string): Promise<void> {
  const result = sectionOf(text, "Результат ученика");
  assert.ok(result.includes(stage.resultFile), "нет имени файла результата");
  assert.ok(
    markdownLinkExists(result, `../templates/${stage.templateFile}`),
    "нет ссылки на шаблон",
  );
  assert.ok(
    markdownLinkExists(result, `../templates/${stage.exampleFile}`),
    "нет ссылки на образец",
  );
  assert.ok(
    copiedFiles.some(
      ([from, to]) =>
        from === `docs/templates/${stage.templateFile}` && to === `templates/${stage.templateFile}`,
    ),
    "шаблон не скачивается файлом .md",
  );
  const pages = await buildPages(projectRoot);
  await assertTemplatePage(stage.templateFile, pages);
  await assertTemplatePage(stage.exampleFile, pages);
  assertBuiltLinks(stage, pages);
}

for (const stage of stages) {
  test(`стадия ${stage.source}: пять частей, закрытая проверка себя и рабочий шаблон`, async () => {
    const text = await readChapter(projectRoot, stage.source);
    assertFiveParts(stage, text);
    assertClosedCheck(stage, text);
    await assertResultLinks(stage, text);
  });
}

function checkMapTemplate(template: string, example: string): void {
  const stageNames = [
    "Требования",
    "Проектирование",
    "Код",
    "Ревью",
    "Тесты",
    "Выпуск",
    "Сопровождение",
  ];
  const mapHeader = ["Этап", "Что готовит ИИ", "Кто решает", "Какой артефакт"];
  for (const text of [template, example]) {
    assert.deepEqual(tableRows(text)[0], mapHeader);
  }
  for (const name of stageNames) {
    const blank = tableRows(template).find((row) => row[0] === name);
    assert.ok(blank, `в шаблоне нет этапа ${name}`);
    assert.deepEqual(blank.slice(1), ["", "", ""], `в шаблоне заполнена строка ${name}`);
    const filled = tableRows(example).find((row) => row[0] === name);
    assert.ok(filled, `в образце нет этапа ${name}`);
    assert.equal(filled.length, 4);
    assert.ok(filled.slice(1).every(Boolean), `образец ${name}`);
  }
}

function checkChoiceFields(template: string, example: string): void {
  const requiredFields = [
    "Допустимые варианты",
    "Возможный выигрыш",
    "Выбранный вариант",
    "Чем проверить",
    "кто проверит результат",
    "Кто принял",
  ];
  for (const field of requiredFields) {
    assert.ok(template.includes(field), `в шаблоне нет поля ${field}`);
    assert.ok(example.includes(field), `в образце нет поля ${field}`);
  }
  assert.ok(template.includes("«не проверено»"), "в шаблоне нет пометки «не проверено»");
  assert.ok(example.includes("«не проверено»"), "в образце нет пометки «не проверено»");
}

function checkChoiceTemplate(template: string, example: string): void {
  checkChoiceFields(template, example);
  for (const number of ["1", "2", "3", "4"]) {
    const blank = tableRows(template).find((row) => row[0] === number);
    assert.ok(blank);
    assert.ok(blank[1]);
    assert.ok(
      blank.slice(2).every((cell) => cell === ""),
      `вопрос ${number}`,
    );
    const filled = tableRows(example).find((row) => row[0] === number);
    assert.ok(filled);
    assert.ok(filled.length >= 4 && filled.slice(1).every(Boolean), `ответ ${number}`);
  }
  for (const label of ["Возможный выигрыш", "Выбранный вариант", "Чем проверить", "Кто принял"]) {
    const line = example.split("\n").find((item) => item.startsWith(`- ${label}`)) ?? "";
    assert.ok(line, `в образце нет строки ${label}`);
    assert.ok(line.split(":").slice(1).join(":").trim().length > 0, `в образце пусто: ${label}`);
  }
}

test("шаблоны и образцы открываются как страницы курса с возвратом к своему разделу", async () => {
  const pages = await buildPages(projectRoot);
  for (const page of templatePages) {
    const built = pages.find(({ output }) => output === page.output);
    assert.ok(built, `нет страницы ${page.output}`);
    const chapterOutput = chapterOf(page.chapter)[1];
    const chapterPages = pages.filter(
      ({ output }) =>
        output === chapterOutput || output.startsWith(chapterOutput.replace(/\.html$/u, "-")),
    );
    assert.ok(
      chapterPages.some(({ html }) => html.includes(`id="${page.section}"`)),
      `${chapterOutput}: нет раздела #${page.section}`,
    );
    const backHref = `${path.posix.relative(path.posix.dirname(page.output), chapterOutput)}#${page.section}`;
    assert.ok(built.html.includes(`href="${backHref}"`), `${page.output}: нет возврата к разделу`);
    const home = /href="([^"]+)" data-course-map/u.exec(built.html)?.[1] ?? "";
    assert.match(home, /^\.\.\/index\.html#chapter-/u, `${page.output}: нет ссылки на оглавление`);
  }
});

test("шаблон и образец карты семи этапов соответствуют заданию", async () => {
  const template = await fs.readFile(path.join(projectRoot, "docs/templates/stage-map.md"), "utf8");
  const example = await fs.readFile(
    path.join(projectRoot, "docs/templates/stage-map-example.md"),
    "utf8",
  );
  checkMapTemplate(template, example);
});

test("шаблон и образец листа выбора соответствуют заданию", async () => {
  const template = await fs.readFile(
    path.join(projectRoot, "docs/templates/choice-sheet.md"),
    "utf8",
  );
  const example = await fs.readFile(
    path.join(projectRoot, "docs/templates/choice-sheet-example.md"),
    "utf8",
  );
  checkChoiceTemplate(template, example);
});

// Content guards of the two stages: five parts, closed self-check answers, templates and filled samples.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { buildPages } from "./build.ts";
import { chapterOf, copiedFiles } from "./build-config.ts";

const projectRoot = path.resolve(import.meta.dirname, "..");

interface StageContent {
  source: string;
  resultFile: string;
  templateFile: string;
  exampleFile: string;
  taskWords: readonly string[];
}

const stages: readonly StageContent[] = [
  {
    source: "docs/sdlc-research/sdlc-research.md",
    resultFile: "stage-map.md",
    templateFile: "stage-map.md",
    exampleFile: "stage-map-example.md",
    taskWords: ["свою заявку", "учебный заказ без адреса", "30-45 минут"],
  },
  {
    source: "docs/decision/decision.md",
    resultFile: "choice-sheet.md",
    templateFile: "choice-sheet.md",
    exampleFile: "choice-sheet-example.md",
    taskWords: ["свою заявку", "учебный заказ без адреса", "30-45 минут"],
  },
];

const fiveParts = ["Цель", "Пример", "Задание", "Проверьте себя", "Результат ученика"];

function sectionOf(text: string, prefix: string): string {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`## ${prefix}`));
  assert.ok(start >= 0, `нет раздела "${prefix}"`);
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join("\n")
    .trim();
}

function markdownLinkExists(text: string, relative: string): boolean {
  return text.includes(`](${relative})`);
}

function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

function tableRows(text: string): string[][] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("|") && !/^\|[\s:-]+\|/u.test(line))
    .map(tableCells);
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
    markdownLinkExists(parts.get("Пример") ?? "", "../pilot/pilot.md#учебный-пример"),
    `${stage.source}: пример не ссылается на канон`,
  );
  const task = parts.get("Задание") ?? "";
  stage.taskWords.forEach((word) => {
    assert.ok(task.includes(word), `${stage.source}: в задании нет "${word}"`);
  });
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

async function assertResultLinks(stage: StageContent, text: string): Promise<void> {
  const result = sectionOf(text, "Результат ученика");
  assert.ok(result.includes(stage.resultFile), "нет имени файла результата");
  const templateLink = `../templates/${stage.templateFile}`;
  const exampleLink = `../templates/${stage.exampleFile}`;
  assert.ok(markdownLinkExists(result, templateLink), "нет ссылки на шаблон");
  assert.ok(markdownLinkExists(result, exampleLink), "нет ссылки на образец");
  for (const file of [stage.templateFile, stage.exampleFile]) {
    const source = `docs/templates/${file}`;
    assert.ok(copiedFiles.some(([from, to]) => from === source && to === `templates/${file}`));
    await fs.access(path.join(projectRoot, source));
  }
  const [, output] = chapterOf(stage.source);
  const base = output.replace(/\.html$/u, "");
  const chapterHtml = (await buildPages(projectRoot))
    .filter((page) => page.output === output || page.output.startsWith(`${base}-`))
    .map((page) => page.html)
    .join("\n");
  assert.ok(chapterHtml.includes(`href="${templateLink}"`), "ссылка на шаблон не собрана");
  assert.ok(chapterHtml.includes(`href="${exampleLink}"`), "ссылка на образец не собрана");
  assert.ok((chapterHtml.match(/<details>/gu) ?? []).length >= 5, "ответы не раскрываются details");
  assert.ok(!chapterHtml.includes("&lt;details"), "details экранированы");
}

for (const stage of stages) {
  test(`стадия ${stage.source}: пять частей, закрытая проверка себя и рабочий шаблон`, async () => {
    const text = await fs.readFile(path.join(projectRoot, stage.source), "utf8");
    assertFiveParts(stage, text);
    assertClosedCheck(stage, text);
    await assertResultLinks(stage, text);
  });
}

function checkMapTemplate(template: string, example: string): void {
  const stageNames = [
    "Требования",
    "Проектирование",
    "Реализация",
    "Ревью",
    "Тесты",
    "Поставка",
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

function checkChoiceTemplate(template: string, example: string): void {
  const requiredFields = [
    "Допустимые варианты",
    "Выбранный вариант",
    "Чем проверить",
    "Кто принял",
  ];
  for (const field of requiredFields) {
    assert.ok(template.includes(field), `в шаблоне нет поля ${field}`);
    assert.ok(example.includes(field), `в образце нет поля ${field}`);
  }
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
  for (const label of ["Выбранный вариант", "Чем проверить", "Кто принял"]) {
    const line = example.split("\n").find((item) => item.startsWith(`- ${label}`)) ?? "";
    assert.ok(line, `в образце нет строки ${label}`);
    assert.ok(line.split(":").slice(1).join(":").trim().length > 0, `в образце пусто: ${label}`);
  }
}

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

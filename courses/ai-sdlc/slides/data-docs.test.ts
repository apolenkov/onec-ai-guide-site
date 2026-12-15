// The chapters are read on GitHub as they are, so their numbers are text, not marks: this test keeps them equal to data/cases.yaml.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { fillData } from "./data-tokens.ts";

const DOCS = join(import.meta.dirname, "..", "docs");
const EVIDENCE = join(DOCS, "evidence", "evidence.md");
const EVIDENCE_MORE = join(DOCS, "evidence", "evidence-mcp-and-enterprise-cases.md");

test("evidence.md: числа интегратора совпадают с data/cases.yaml", () => {
  const expected = fillData(
    [
      "по {{cases.integrator.tasks}} задачам",
      "{{cases.integrator.tasks}} задач заняли {{cases.integrator.hoursWithAi}} ч с ИИ",
      "оценили в {{cases.integrator.hoursManual}} ч",
      "в {{cases.integrator.budgetCutPercent}}%, а сокращение срока {{cases.integrator.termCut}}",
      "отбор по организации за {{cases.integrator.filterHoursWithAi}} часа при ручной оценке в {{cases.integrator.filterHoursManual}} часа",
      "Прототип калькулятора занял {{cases.integrator.prototypeHoursWithAi}} часа при оценке в {{cases.integrator.prototypeHoursManual}} часа",
    ].join("\n"),
  ).split("\n");
  const chapter = readFileSync(EVIDENCE, "utf8");
  expected.forEach((phrase) => {
    assert.ok(chapter.includes(phrase), phrase);
  });
});

  // In the frame text ranges use a hyphen, in the data an en dash.
  const expected = fillData(
    [
      "длительность пилота ({{pilot.weeks}} недель)",
      "по {{pilot.taskClasses}} классам задач",
      "Дефекты за {{pilot.observationDays}} дней",
      "с полными {{pilot.observationDays}} днями",
    ].join("\n"),
  )
    .replaceAll("–", "-")
    .split("\n");
  expected.forEach((phrase) => {
    assert.ok(frame.includes(phrase), phrase);
  });
});

/** Text with non-breaking spaces and runs of spaces folded, so Markdown tables match by words. */
const plain = (text: string): string => text.replace(/\u00a0/gu, " ").replace(/[ \t]+/gu, " ");

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

/** allow-cyrillic: shows the Russian date the function returns. "18.09.2026" -> "18 сентября 2026": the long Russian date the chapters write. */
function russianDate(dayMonthYear: string): string {
  const [day = "", month = "", year = ""] = dayMonthYear.split(".");
  const name = MONTHS[Number(month) - 1];
  if (!day || !name || !year) throw new Error("bad date " + dayMonthYear);
  return `${String(Number(day))} ${name} ${year}`;
}

test("evidence.md: примеры интегратора совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(EVIDENCE, "utf8"));
  const phrase = fillData(
    "Например, специалисты добавили отбор по организации за {{cases.integrator.filterHoursWithAi}} часа при ручной оценке в {{cases.integrator.filterHoursManual}} часа. Прототип калькулятора занял {{cases.integrator.prototypeHoursWithAi}} часа при оценке в {{cases.integrator.prototypeHoursManual}} часа.",
  );
  assert.ok(chapter.includes(plain(phrase)), phrase);
});

test("evidence.md: числа PRISM и прогона через API совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(EVIDENCE, "utf8"));
  const phrases = fillData(
    [
      "Срез витрины v1.10.0 содержит {{cases.prism.tasks}} задач и {{cases.prism.testCases}} тест-кейса.",
      "В витрине указаны {{cases.prism.models}} моделей и {{cases.prism.generations}} генераций.",
      "В наборе были {{cases.prism.algorithmicTasks}} алгоритмических и {{cases.prism.platformTasks}} платформенных задач.",
      "Использовался {{cases.prism.hiddenTests}} скрытый тест.",
      "| 1С:Напарник, агент EDT | {{cases.prism.napernikSolved}}/{{cases.prism.tasks}} | {{cases.prism.napernikAlgorithmic}}/{{cases.prism.algorithmicTasks}} | {{cases.prism.napernikPlatform}}/{{cases.prism.platformTasks}} |",
      "| GigaChat 3.5 Ultra | {{cases.prism.gigachatSolved}}/{{cases.prism.tasks}} | {{cases.prism.gigachatAlgorithmic}}/{{cases.prism.algorithmicTasks}} | {{cases.prism.gigachatPlatform}}/{{cases.prism.platformTasks}} |",
      "| Alice AI LLM Flash | {{cases.prism.aliceSolved}}/{{cases.prism.tasks}} | {{cases.prism.aliceAlgorithmic}}/{{cases.prism.algorithmicTasks}} | {{cases.prism.alicePlatform}}/{{cases.prism.platformTasks}} |",
      "| GigaChat 3 Pro | {{cases.prism.gigachatProSolved}}/{{cases.prism.tasks}} | {{cases.prism.gigachatProAlgorithmic}}/{{cases.prism.algorithmicTasks}} | {{cases.prism.gigachatProPlatform}}/{{cases.prism.platformTasks}} |",
      "| YandexGPT 5.1 Pro | {{cases.prism.yandexGptSolved}}/{{cases.prism.tasks}} | {{cases.prism.yandexGptAlgorithmic}}/{{cases.prism.algorithmicTasks}} | {{cases.prism.yandexGptPlatform}}/{{cases.prism.platformTasks}} |",
      "Напарник через платный API решил {{cases.prism.infostartApiSolved}} из {{cases.prism.tasks}} задач и получил итоговый балл {{cases.prism.infostartApiScore}}.",
    ].join("\n"),
  ).split("\n");
  phrases.forEach((phrase) => {
    assert.ok(chapter.includes(plain(phrase)), phrase);
  });
});

test("evidence.md: числа и дата стороннего прогона PRISM совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(EVIDENCE, "utf8"));
  assert.ok(
    chapter.includes(`Замер выполнен ${russianDate(fillData("{{cases.prism.date}}"))} года`),
  );
  const expectedSum =
    Number(fillData("{{cases.prism.algorithmicTasks}}")) +
    Number(fillData("{{cases.prism.platformTasks}}"));
  assert.equal(expectedSum, Number(fillData("{{cases.prism.tasks}}")));
});

test("evidence.md: числа DNS совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(EVIDENCE, "utf8"));
  const phrase = fillData(
    "Объем составил около {{cases.dns.lines}} строк кода. Ручную разработку Свойкин оценил минимум в два дня.",
  );
  assert.ok(chapter.includes(phrase), phrase);
  const tasks = fillData(
    "Из {{cases.dns.agentTasks}} задач агенты выполнили {{cases.dns.agentTasksDone}}.",
  );
  assert.ok(chapter.includes(tasks), tasks);
});

test("evidence-mcp-and-enterprise-cases.md: пилот Магнита совпадает с data/cases.yaml", () => {
  const chapter = plain(readFileSync(EVIDENCE_MORE, "utf8"));
  const phrase = fillData(
    "«Магнит» начал с {{cases.magnit.startPeople}} человек. " +
      "В фокусе пилота было {{cases.magnit.focusPeople}} человека из {{cases.magnit.focusTeams}} команд, " +
      "в первую волну масштабирования подключили еще {{cases.magnit.firstWavePeople}} (слайд 2). " +
      "На слайде 8 указаны {{cases.magnit.slideEightPeople}} участников из {{cases.magnit.slideEightTeams}} команд. " +
      "По гистограмме слайда 16 в опросе участвовали {{cases.magnit.surveyed}} человека. " +
      "В среднем ответившие оценили экономию примерно в {{cases.magnit.hoursPerWeek}} часа в неделю. " +
      "Из них {{cases.magnit.zeroSavings}} указали нулевую экономию.",
  );
  assert.ok(chapter.includes(phrase), phrase);
  const later = fillData("сообщил о {{cases.magnit.connectedLater}} подключенных сотрудниках");
  assert.ok(chapter.includes(later), later);
  const date = fillData("замер {{cases.prism.date}}");
  assert.ok(chapter.includes(date), "дата замера PRISM");
});

test("decision.md: срок и цена публичного API совпадают с data/cases.yaml", () => {
  const chapter = plain(readFileSync(join(DOCS, "decision", "decision.md"), "utf8"));
  const until = russianDate(fillData("{{cases.api.pluginFreeUntil}}"));
  assert.ok(chapter.includes(`до ${until} года`), until);
  assert.ok(chapter.includes(`| Базовый | ${fillData("{{cases.api.priceFromRub}}")} ₽`));
});

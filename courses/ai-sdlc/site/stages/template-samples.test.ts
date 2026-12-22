// Guards of the case-card and training-plan templates and their filled samples.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { sectionOf } from "./stage-text.ts";
import { checkCaseCardTemplate, checkTrainingPlanTemplate } from "./template-checks.ts";

const projectRoot = path.resolve(import.meta.dirname, "..", "..");

test("шаблон и образец карточки кейса соответствуют заданию и разбирают разные кейсы", async () => {
  const template = await fs.readFile(path.join(projectRoot, "docs/templates/case-card.md"), "utf8");
  const example = await fs.readFile(
    path.join(projectRoot, "docs/templates/case-card-example.md"),
    "utf8",
  );
  checkCaseCardTemplate(template, example);
  const source = await fs.readFile(path.join(projectRoot, "docs/evidence/evidence.md"), "utf8");
  const task = sectionOf(source, "Задание");
  assert.ok(task.includes("сторонний прогон PRISM"), "задание не называет свой кейс");
  assert.ok(example.includes("12 задач"), "образец не называет свой кейс");
  assert.ok(!example.includes("PRISM"), "образец и задание про один и тот же кейс");
});

test("шаблон и образец плана первого прохода соответствуют заданию", async () => {
  const template = await fs.readFile(
    path.join(projectRoot, "docs/templates/training-plan.md"),
    "utf8",
  );
  const example = await fs.readFile(
    path.join(projectRoot, "docs/templates/training-plan-example.md"),
    "utf8",
  );
  checkTrainingPlanTemplate(template, example);
});

test("задание о телефоне ожидает запись контрагента, а не проведение заказа", async () => {
  const chapter = await fs.readFile(path.join(projectRoot, "docs/learning/learning.md"), "utf8");
  const template = await fs.readFile(
    path.join(projectRoot, "docs/templates/training-plan.md"),
    "utf8",
  );
  const task = sectionOf(chapter, "Задание");
  assert.ok(task.includes("T2: телефон пуст, появляется предупреждение, контрагент записан"));
  assert.doesNotMatch(task, /заказ проводится/u);
  assert.ok(template.includes("это запись контрагента, а не проведение документа"));
});

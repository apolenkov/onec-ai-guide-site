import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

test("the built guide keeps published anchors and carries context across chapters", async (t) => {
  const output = await fs.mkdtemp(path.join(os.tmpdir(), "onec-publication-"));
  t.after(() => fs.rm(output, { recursive: true, force: true }));
  await promisify(execFile)(process.execPath, [
    path.join(import.meta.dirname, "build.ts"),
    output,
  ]);
  const page = (name: string) =>
    fs.readFile(path.join(output, "docs", name + ".html"), "utf8");

  const [
    decision,
    decisionMore,
    decisionLast,
    evidenceMore,
    pilotMore,
    operatingMore,
    measurementMore,
    practice,
  ] = await Promise.all([
    page("decision"),
    page("decision-02"),
    page("decision-03"),
    page("evidence-02"),
    page("pilot-02"),
    page("operating-model-02"),
    page("measurement-02"),
    fs.readFile(path.join(output, "practice.html"), "utf8"),
  ]);
  assert.match(
    decisionMore,
    /На один тариф можно подключить от 1 до 100 пользователей/u,
  );
  assert.match(decisionMore, /href="#доступ-и-цены"/u);
  assert.match(
    decisionMore,
    /role="region" aria-labelledby="доступ-и-цены" tabindex="0"/u,
  );
  const tariffTable = decisionMore.match(
    /aria-labelledby="доступ-и-цены"[^>]*><table>([\s\S]*?)<\/table>/u,
  )![1];
  assert.deepEqual(
    [...tariffTable.matchAll(/<th scope="col">([^<]+)<\/th>/gu)].map(
      (match) => match[1],
    ),
    ["Тариф", "1 ключ", "10 ключей"],
  );
  assert.deepEqual(
    [...tariffTable.matchAll(/<th scope="row">([^<]+)<\/th>/gu)].map(
      (match) => match[1],
    ),
    ["Базовый", "Проф", "Корп"],
  );
  assert.match(
    practice,
    /<div class="order-demo" role="region" aria-labelledby="order-demo-title">/u,
  );
  assert.match(
    decisionLast,
    /href="pilot-02\.html#учебный-пример" data-stage-link/u,
  );
  assert.match(
    decisionLast,
    /href="evidence-02\.html#magnit" data-stage-link/u,
  );
  assert.match(evidenceMore, /id="magnit"/u);
  assert.match(pilotMore, /id="учебный-пример"/u);
  assert.match(
    pilotMore,
    /href="operating-model-02\.html#допуск-выпуск-и-откат" data-stage-link/u,
  );
  assert.match(operatingMore, /id="допуск-выпуск-и-откат"/u);
  assert.match(
    measurementMore,
    /href="measurement\.html" data-stage-link[^>]*>Как начать вести учет/u,
  );
});

// The site made from the real texts of the subject: published anchors survive and context carries across chapters.
// Runs in-process on the texts in docs/ and site/, without the exports from the release.

import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { buildPages } from "./build.ts";

test("the built guide keeps published anchors and carries context across chapters", async () => {
  const pages = new Map(
    (await buildPages(path.resolve(import.meta.dirname, ".."))).map(
      ({ output, html }) => [output, html],
    ),
  );
  const page = (output: string): string => {
    const html = pages.get(output);
    assert.ok(html, `no page ${output}`);
    return html;
  };
  const decisionMore = page("docs/decision-02.html");
  const decisionLast = page("docs/decision-03.html");
  const evidenceMore = page("docs/evidence-02.html");
  const pilotMore = page("docs/pilot-02.html");
  const operatingMore = page("docs/operating-model-02.html");
  const measurementMore = page("docs/measurement-02.html");
  const practice = page("practice.html");

  assert.match(
    decisionMore,
    /На один тариф можно подключить от 1 до 100 пользователей/u,
  );
  assert.match(decisionMore, /href="#доступ-и-цены"/u);
  assert.match(
    decisionMore,
    /role="region" aria-labelledby="доступ-и-цены" tabindex="0"/u,
  );
  const tariffTable =
    /aria-labelledby="доступ-и-цены"[^>]*><table>([\s\S]*?)<\/table>/u.exec(
      decisionMore,
    )?.[1];
  assert.ok(
    tariffTable,
    "the tariff table is on the second page of the decision",
  );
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

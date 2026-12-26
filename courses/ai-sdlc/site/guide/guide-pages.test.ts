// Tests the published pages of the guide: the menu, the stages, the amount and the width of words.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { linksIn, targetOf, textOf } from "../built-pages.ts";
import { at } from "../checked.ts";
import { PROCESS_TITLES, processTitleStyles } from "./components/diagrams/process.ts";
import { guidePages } from "./guide-pages.ts";
import { REFERENCE } from "./reference.ts";
import { stageAt, stages } from "./stages.ts";
import { exampleTools } from "./tools.ts";

const pages = new Map(guidePages().map(({ output, html }) => [output, html]));

function pageOf(output: string): string {
  const html = pages.get(output);
  assert.ok(html !== undefined, output);
  return html;
}

/** The part of a page between two tags; pages of the guide have each of them once. */
function inside(html: string, tag: "main" | "header"): string {
  return at(html.split(new RegExp(`</?${tag}[^>]*>`, "u")), 1);
}

/** A block that can be closed and holds no other such block. */
const BLOCK =
  /<details(?<attributes>[^>]*)>(?<summary><summary>(?:(?!<\/summary>)[\s\S])*<\/summary>)(?<body>(?:(?!<\/?details)[\s\S])*)<\/details>/u;

/** A page as the reader sees it: of a closed block only its name is on the screen. */
function seen(html: string): string {
  const found = BLOCK.exec(html);
  if (found === null) return html;
  const { attributes = "", summary = "", body = "" } = found.groups ?? {};
  const shown = attributes.includes(" open") ? summary + body : summary;
  return seen(html.replace(found[0], () => `<div>${shown}</div>`));
}

/** The installation stands on three pages. */
const isStart = (output: string): boolean => /^start(?:-\w+)?\.html$/u.test(output);

/** Texts of the blocks of <main> a reader sees: no lines of stages, no code, no names of a terminal or rows. */
function blocksOf(html: string): string[] {
  return inside(html, "main")
    .replace(/<nav[\s\S]*?<\/nav>/gu, "")
    .replace(/<p class="drawing-note">[\s\S]*?<\/p>/gu, "")
    .replace(/(<div class="commands[^"]*"[^>]*>)<p>[^<]*<\/p>/gu, "$1")
    .replace(/<(\w+) class="hidden-text">[^<]*<\/\1>/gu, "")
    .replace(/<pre[\s\S]*?<\/pre>/gu, "")
    .replace(/(<div class="terminal-window">)<p>[^<]*<\/p>/gu, "$1")
    .replace(/<div class="(?:flow-)?rows"[\s\S]*?<\/div>/gu, "")
    .replace(/<dt class="row-name">[^<]*<\/dt>/gu, "")
    .split(/<\/?(?:h1|h2|h3|h4|p|li|dt|dd|div|small|span|b|br|a|tr|th|td|summary)\b[^>]*>/u)
    .map(textOf)
    .filter((text) => text !== "");
}

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+(?:[.,:-][\p{L}\p{N}]+)*/gu) ?? [];
}

const PICTURES = ["index.html", "ai.html"] as const;

test("the guide has the standard, the process, the questions, three pages of installation, the infrastructure, prices and sources", () => {
  assert.deepEqual(
    [...pages.keys()],
    [
      "index.html",
      "ai.html",
      "faq.html",
      "start-windows.html",
      "start.html",
      "start-debian.html",
      "infra.html",
      "price.html",
      "sources.html",
    ],
  );
});

/** The page the menu marks: the page itself or the one it is a part of. */
function markedFor(output: string): string {
  if (isStart(output)) return "start.html";
  return output;
}

/** The seven names of the menu, then the two that the more button repeats. */
const MENU_ITEMS = [
  "Стандарт",
  "Процесс с ИИ",
  "Вопросы",
  "Цены",
  "Инфраструктура",
  "Источники",
  "Новичку",
];
const MENU_EXTRA = ["Источники", "Новичку"];

test("the menu has seven items and marks the one a page belongs to", () => {
  for (const [output, html] of pages) {
    const nav = at(
      at(inside(html, "header").split('aria-label="Основное меню"'), 1).split("</nav>"),
      0,
    );
    // The line holds seven names; the more button repeats the last two.
    const line = linksIn(at(nav.split('class="menu-list"'), 1).split("</details>")[0] ?? "");
    assert.deepEqual(
      line.map(({ text }) => text),
      MENU_ITEMS,
      output,
    );
    const extra = linksIn(at(nav.split('class="menu-extra"'), 1).split("</ul>")[0] ?? "");
    assert.deepEqual(
      extra.map(({ text }) => text),
      MENU_EXTRA,
      output,
    );
    const current = line.filter(({ tag }) => tag.includes("aria-current"));
    assert.deepEqual(
      current.map(({ href }) => targetOf(output, href)?.output),
      [markedFor(output)],
      output,
    );
  }
});

/** The stages under a picture: each from its place to the next one. */
function walkOf(output: string): Map<string, string> {
  const list = at(pageOf(output).split(/<ol class="walk(?: walk-ai)?">/u), 1);
  const starts = stages.map(({ id }) => list.indexOf(`<li id="${id}">`));
  assert.ok(
    starts.every((start, index) => start > (starts[index - 1] ?? -1)),
    `${output}: the places of the stages in their order`,
  );
  return new Map(stages.map(({ id }, index) => [id, list.slice(starts[index], starts[index + 1])]));
}

test("each of the seven stages has its place, its picture and its result on the standard", () => {
  for (const [id, html] of walkOf("index.html")) {
    assert.match(
      html,
      /<div class="walk-work"><p class="walk-does">[\s\S]*?<\/p><(?:ul|ol|div|pre|p)\b/u,
      id,
    );
    assert.match(html, /<div class="walk-out"><h4>[^<]+<\/h4><ul><li>/u, id);
  }
});

test("each of the seven stages has its place, its picture and its decision with the AI", () => {
  for (const [id, html] of walkOf("ai.html")) {
    assert.match(html, /<p class="walk-does who-ai">[\s\S]*?<\/p><(?:ul|ol|div|p)\b/u, id);
    assert.match(html, /<p class="walk-does who-person">[\s\S]*?<\/p><(?:p|div|ul)\b/u, id);
    assert.match(html, /<p class="decided">/u, id);
    if (id === "tests") {
      assert.match(html, /OneScript: запуск кода 1С без 1С/u);
    }
  }
});

test("a stage leads to the same stage of the other picture", () => {
  const twins = [
    ["index.html", "ai.html", "Как с ИИ →"],
    ["ai.html", "index.html", "Как без ИИ →"],
  ] as const;
  for (const [output, other, name] of twins)
    for (const [id, html] of walkOf(output)) {
      const found = linksIn(html).filter(({ tag }) => tag.includes('class="twin"'));
      assert.deepEqual(
        found.map(({ href, text }) => [href, text]),
        [[`${other}#${id}`, name]],
        `${output}#${id}`,
      );
    }
});

test("the standard leads from the support back to the requirements on the same page", () => {
  const back = linksIn(walkOf("index.html").get("support") ?? "").filter(({ tag }) =>
    tag.includes('class="back"'),
  );
  assert.deepEqual(
    back.map(({ href }) => href),
    ["#requirements"],
  );
});

/** The proof links of the stages; those without a proof hold an empty list. */
function proofsOf(output: string): Map<string, string[]> {
  return new Map(
    [...walkOf(output)].map(([id, html]) => [
      id,
      [...html.matchAll(/<p class="proof"><a href="([^"]+)"[^>]*>/gu)].map(([, href = ""]) => href),
    ]),
  );
}

test("each stage of the standard has its proof link, the AI only where it did the work", () => {
  const standard = proofsOf("index.html");
  assert.deepEqual(
    stages.map(({ id }) => [id, (standard.get(id) ?? []).length]),
    stages.map(({ id }) => [id, 1]),
  );
  const withAi = proofsOf("ai.html");
  assert.deepEqual(
    stages.map(({ id }) => [id, (withAi.get(id) ?? []).length]),
    [
      ["requirements", 1],
      ["design", 0],
      ["code", 1],
      ["review", 1],
      ["tests", 1],
      ["delivery", 0],
      ["support", 0],
    ],
  );
  const hrefs = [...[...standard.values(), ...withAi.values()].flat()];
  assert.ok(hrefs.length > 0);
  for (const href of hrefs) assert.ok(href.startsWith(`${REFERENCE}/`), href);
});

test("the tools of a team stand on both pictures, and a link under the picture leads to them", () => {
  for (const output of PICTURES) {
    const html = pageOf(output);
    assert.equal(html.split(' id="tools"').length, 2, output);
    assert.match(
      html,
      /<p class="to-tools"><a class="back" href="#tools">Инструменты для вашей команды<svg[^>]*><path d="M12 4V19"\/><path d="m6 13 6 6 6-6"\/><\/svg>/u,
    );
  }
});

test("only the title and the switch stand before the picture on the home page", () => {
  const hero = at(pageOf("index.html").split('<div class="hero">'), 1).split('<div class="flow">');
  assert.doesNotMatch(at(hero, 0), /<p[ >]/u);
});

test("the home page shows the three ways back, each as long as the number of stages it passes", () => {
  const shown = [
    ...pageOf("index.html").matchAll(
      /<li id="stage-(\w+)">(?:(?!<\/li>)[\s\S])*<p class="stage-back back-(\d)">([\s\S]*?)<\/p>/gu,
    ),
  ].map(([, id, far, text = ""]) => [id, Number(far), textOf(text)]);
  assert.deepEqual(shown, [
    ["review", 1, "Правка: снова код"],
    ["tests", 2, "Правка: снова код"],
    ["support", 6, "Заявка: снова требования"],
  ]);
  for (const { id, back } of stages.filter((stage) => stage.back !== undefined))
    assert.ok(back && stages.indexOf(stageAt(back.to)) < stages.indexOf(stageAt(id)), id);
});

test("every way back has its arrow in the styles", () => {
  const css = readFileSync(new URL("styles/process.css", import.meta.url), "utf8");
  for (const [, far = ""] of pageOf("index.html").matchAll(/class="stage-back back-(\d)"/gu))
    assert.match(css, new RegExp(`\\.back-${far} \\{\\s*--far: ${far};`, "u"));
});

test("the delivery says what to do when a version fails and where the copy is described", () => {
  const html = walkOf("index.html").get("delivery") ?? "";
  const decision = textOf(html);
  assert.match(decision, /заказов после копии нет: верните копию/u);
  assert.match(decision, /Есть: копию не загружайте, выпустите исправление/u);
  assert.match(html, /<a href="sources\.html#backup">Копия перед обновлением<\/a>/u);
  assert.match(
    textOf(walkOf("index.html").get("code") ?? ""),
    /модуль в хранилище или берет ветку Git/u,
  );
});

test("the estimate of the speed says that it is one company, and how many of its tasks were code", () => {
  assert.match(
    textOf(pageOf("sources.html")),
    /23\u00A0ч с ИИ, 156\u00A0ч вручную\s*23\u00A0ч замер, 156\u00A0ч оценка одной компании, .*12 задач, с кодом, по нашему подсчету, две/u,
  );
});

test("the review shows only the lines around the mistake", () => {
  const expected: readonly (readonly [output: string, code: string])[] = [
    [
      "index.html",
      "Функция НужноПредупреждениеБезТелефона(Телефон, Проведение) Экспорт Функция НужноПредупреждениеОТелефоне(Телефон, Проведение) Экспорт",
    ],
    [
      "ai.html",
      `// … СообщениеОТелефоне.Текст = НСтр("ru = 'Нет телефона'"); СообщениеОТелефоне.Сообщить(); Отказ = Истина;: строка с ошибкой`,
    ],
  ];
  for (const [output, want] of expected) {
    const [code, ...others] = [
      ...(walkOf(output).get("review") ?? "").matchAll(/<pre class="bsl"[\s\S]*?<\/pre>/gu),
    ].map(([html]) => textOf(html));
    assert.deepEqual(others, [], output);
    assert.equal(code, want, output);
  }
});

/** The stages in their order: the link of each heading. */
function stagesOf(output: string): string[] {
  const picture = at(pageOf(output).split('<ol class="flow-stages">'), 1);
  return [...picture.matchAll(/<h2><a href="([^"]+)">/gu)].map(([, href = ""]) => href);
}

test("both pictures have the same seven stages in the same order, and a circle leads to its stage", () => {
  for (const output of PICTURES)
    assert.deepEqual(
      stagesOf(output),
      stages.map(({ id }) => `#${id}`),
      output,
    );
});

test("the standard leads on to the process with the AI, and the process to the infrastructure", () => {
  const buttons = PICTURES.map((output) =>
    linksIn(pageOf(output))
      .filter(({ tag }) => tag.includes('class="button"'))
      .map(({ href, text }) => [href, text]),
  );
  assert.deepEqual(buttons, [[["ai.html", "Процесс с ИИ"]], [["infra.html", "Инфраструктура"]]]);
});

test("the standard has no AI in its picture and its words", () => {
  // The switch, the button and the twin links only lead to the other page.
  const own = inside(pageOf("index.html"), "main")
    .replace(/<nav[\s\S]*?<\/nav>/u, "")
    .replace(/<p class="next">[\s\S]*?<\/p>/u, "")
    .replace(/<a class="twin"[^>]*>Как с ИИ →<\/a>/gu, "");
  assert.doesNotMatch(own, /cell-mated|class="mate"|who-ai|chip-ai|ИИ|Напарник|GigaChat/u);
});

test("the process title counterparts are stylesheet values, not page text", () => {
  const css = processTitleStyles();
  assert.ok(
    css.includes(
      `[data-section="standard"] .process-title { --process-counterpart: ${JSON.stringify(PROCESS_TITLES.ai)}; }`,
    ),
  );
  assert.ok(
    css.includes(
      `[data-section="ai"] .process-title { --process-counterpart: ${JSON.stringify(PROCESS_TITLES.standard)}; }`,
    ),
  );
  for (const output of PICTURES) assert.doesNotMatch(pageOf(output), /data-counterpart=/u);
});

test("the chart fills as many figures as its text says", () => {
  const html = pageOf("ai.html");
  const figures = at(html.split('class="people"'), 1).split("</div>")[0] ?? "";
  const all = figures.split("<span").length - 1;
  const filled = figures.split('<span class="saved">').length - 1;
  assert.match(
    figures,
    new RegExp(`aria-label="Закрашен ${String(filled)} человек из ${String(all)}"`, "u"),
  );
  const text = textOf(html).replaceAll("\u00A0", " ");
  assert.match(
    text,
    new RegExp(`${String(all)} разработчиков сэкономят около ${String(all * 2)} часов`, "u"),
  );
  // Two hours of each: so many weeks of 40 hours.
  assert.equal(filled, (all * 2) / 40);
});

interface Opened {
  link: string;
  output: string;
  id: string;
}

/** The links of all pages that stay on the site. */
function ownLinks(): Opened[] {
  return [...pages].flatMap(([output, html]) =>
    linksIn(html).flatMap(({ href }) => {
      const target = targetOf(output, href);
      return target === undefined ? [] : [{ link: `${output}: ${href}`, ...target }];
    }),
  );
}

test("a link inside the guide opens a page and a place that exist", () => {
  const links = ownLinks();
  assert.ok(links.length > 0);
  for (const { link, output, id } of links)
    assert.ok(id === "" || pageOf(output).includes(` id="${id}"`), link);
});

test("a page keeps to its number of words", () => {
  // What each page had when the limit was set; a new line raises it by hand.
  const limits = new Map([
    ["index.html", 820],
    ["ai.html", 687],
    ["faq.html", 712],
    ["infra.html", 672],
    ["price.html", 777],
    ["sources.html", 673],
  ]);
  // What a reader of the installation sees: no commands, no closed blocks.
  const START_LIMIT = 193;
  const count = (html: string): number => wordsOf(blocksOf(html).join(" ")).length;
  for (const [output, html] of pages) {
    const words = isStart(output) ? count(seen(html)) : count(html);
    const limit = isStart(output) ? START_LIMIT : (limits.get(output) ?? 0);
    assert.ok(words <= limit, `${output}: ${String(words)} words of ${String(limit)}`);
  }
});

test("a word fits its box in the pictures and on a phone with large text", () => {
  // A cell of a picture is about 128 px wide from 75rem on; a phone bubble of 160 % text holds 15 letters.
  const LONGEST = 15;
  for (const [output, html] of pages) {
    // A long name of the configuration may end where the page allows it.
    const long = blocksOf(html.replaceAll("<wbr>", " "))
      .flatMap((text) => text.split(/[\s/-]+/u))
      .filter((word) => word.length > LONGEST);
    assert.deepEqual(long, [], output);
  }
});

const PHRASE = 4;
const toolCaptions = new Map(
  Object.values(exampleTools).map(({ href, name, status }) => [
    href,
    new Set<string>([status, `${name}: ${status}`]),
  ]),
);

/** Every run of four words inside one block of a page. */
function phrasesOf(html: string): Set<string> {
  // Only tool captions deliberately repeat. Other links to the same files still count.
  const withoutTools = html.replace(
    /<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gu,
    (link: string, href: string, body: string) =>
      toolCaptions.get(href)?.has(textOf(body)) === true ? "" : link,
  );
  const runs = blocksOf(withoutTools)
    .map(wordsOf)
    .flatMap((words) => words.map((_word, start) => words.slice(start, start + PHRASE)));
  return new Set(runs.filter((run) => run.length === PHRASE).map((run) => run.join(" ")));
}

test("a phrase stands on one page only", () => {
  // The two pictures are one page seen twice.
  const standard = phrasesOf(pageOf("index.html"));
  const found = [...pages].flatMap(([output, html]) =>
    [...phrasesOf(html)]
      .filter((phrase) => output !== "ai.html" || !standard.has(phrase))
      .map((phrase) => ({ output: isStart(output) ? "start.html" : output, phrase })),
  );
  // The three systems are one installation: a phrase of theirs counts once.
  const once = new Map(found.map((place) => [`${place.output} ${place.phrase}`, place]));
  const repeated = [...Map.groupBy(once.values(), ({ phrase }) => phrase)]
    .filter(([, places]) => places.length > 1)
    .map(([phrase, places]) => `${phrase}: ${places.map(({ output }) => output).join(", ")}`);
  assert.deepEqual(repeated, []);
});

test("a drawn window of 1C is called a drawing once on its page", () => {
  for (const [output, html] of pages) {
    const notes = html.split('class="drawing-note"').length - 1;
    assert.equal(notes, html.includes('class="onec"') ? 1 : 0, output);
  }
});

/** The rows of the tools of a team. */
function waysOf(output: string): string[] {
  return [...pageOf(output).matchAll(/<section class="way">[\s\S]*?<\/section>/gu)].map(
    ([row]) => row,
  );
}

test("a team finds its way of work, what to add to it and what stays, without the AI and with it", () => {
  for (const output of PICTURES) {
    const rows = waysOf(output);
    assert.equal(rows.length, 3, output);
    for (const row of rows) {
      assert.match(textOf(row), /Новое: .+Остается: /u);
      assert.match(row, /<h3 class="way-now">/u);
    }
  }
  assert.match(textOf(waysOf("index.html").join("")), /копия хранилища в Git/u);
  assert.match(textOf(waysOf("ai.html").join("")), /ИИ пишет черновик в отдельной ветке/u);
  const standard = textOf(pageOf("index.html")).replaceAll("\u00A0", " ");
  assert.match(standard, /Инструменты: дополнить, не ломая работу[\s\S]*Как внедрить/u);
});

test("the process with the AI warns about the code in the cloud and says how to begin", () => {
  const html = pageOf("ai.html");
  const text = textOf(html).replaceAll("\u00A0", " ");
  assert.match(
    text,
    /Инструменты: подключить ИИ, не ломая работу[\s\S]*Облачный ИИ получает код[\s\S]*Как начать[\s\S]*Готовые навыки/u,
  );
  assert.match(html, /<a href="https:\/\/code\.1c\.ai\/user_agreement\/">Соглашение<\/a>/u);
  assert.match(html, /t000219\.html">Переход к EDT по частям<\/a>/u);
  assert.match(html, /<a href="price\.html">Все цены<\/a>/u);
  assert.doesNotMatch(text, /Напарник экономит|Сколько это стоит/u);
});

test("the prices lead back to the tools of the process", () => {
  const back = linksIn(pageOf("price.html")).filter(({ tag }) =>
    /class="(?:back|button)"/u.test(tag),
  );
  assert.ok(back.length >= 2);
  for (const { href } of back) assert.equal(href, "ai.html#tools");
});

test("the infrastructure leads to its sources, and the prices to what to buy there", () => {
  assert.match(
    pageOf("infra.html"),
    /<p class="next"><a class="button" href="sources\.html#team-and-infra">Источники/u,
  );
  assert.match(pageOf("price.html"), /<a href="infra\.html#buy">Состав контура<\/a>/u);
});

test("the sources of a team and of the infrastructure stand in one group, each with its links", () => {
  const group = at(pageOf("sources.html").split('<section class="source" id="team-and-infra">'), 1);
  const items = [...group.matchAll(/<div id="([\w-]+)"><h3>[\s\S]*?<\/div>/gu)];
  assert.deepEqual(
    items.map(([, id]) => id),
    [
      "adp",
      "adp-needs",
      "gitflic",
      "termidesk",
      "onec-needs",
      "infra-count",
      "gigacode",
      "gigachat-own",
      "qwen",
      "gitsync",
    ],
  );
  for (const [item, id] of items) assert.ok(linksIn(item).length > 0, id);
});

test("the training repository was used by two authors, EDT was not tried", () => {
  const code = textOf(walkOf("index.html").get("code") ?? "");
  assert.match(
    code,
    /26\.12\.2026 создали хранилище на учебной 1С 8\.5\.4.*в нем шесть версий двух авторов/u,
  );
  assert.match(code, /Не проверили:\s*EDT/u);
});

test("review distinguishes the test failure from shifted line numbers", () => {
  const review = textOf(walkOf("index.html").get("review") ?? "");
  assert.match(review, /BSL LS чужое имя функции пропустил/u);
  assert.match(review, /его поймал тест.*в задании имя не назвали/u);
  assert.match(review, /номерам строк.*4.*тексту и числу 3.*Верно второе/u);
  assert.match(review, /Замечание исправлено/u);
  assert.match(review, /другая модель/u);
  assert.match(review, /Проба 26\.12\.2026/u);
});

test("the release rehearsal and the author's work are explicit", () => {
  assert.match(
    textOf(walkOf("index.html").get("delivery") ?? ""),
    /учебной базе, рабочей у нас нет/u,
  );
  assert.match(textOf(pageOf("ai.html")), /предлагает текст коммита/u);
  assert.match(textOf(pageOf("ai.html")), /готовит описание выпуска и письмо/u);
});

test("the comparison names its limits and links to the five practices", () => {
  const html = pageOf("ai.html");
  assert.match(textOf(html), /40\s+часов в\s+неделю.*это неделя одного человека/u);
  assert.match(textOf(html), /добавили телефон двумя путями.*Код писали модели/u);
  assert.match(textOf(html), /форму из ответа ИИ/u);
  assert.match(html, /href="faq\.html#one-module">Пять проверенных приемов/u);
  const first = pageOf("faq.html").split('id="one-module"')[1]?.split("</section>")[0] ?? "";
  assert.match(textOf(first), /Захватите модуль.*Еще три приема в следующих трех ответах/u);
});

test("code, review and delivery stay within 110 words per stage", () => {
  for (const output of PICTURES) {
    for (const id of ["code", "review", "delivery"]) {
      const stage = walkOf(output).get(id);
      assert.ok(stage);
      const count = wordsOf(blocksOf(`<main>${stage}</main>`).join(" ")).length;
      assert.ok(count <= 110, `${output}#${id}: ${String(count)} words`);
    }
  }
});

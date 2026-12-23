// Tests the pages of the guide as they are published: the menu, one scene on a stage, the amount and the width of words.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { linksIn, targetOf, textOf } from "../built-pages.ts";
import { at } from "../checked.ts";
import { guidePages } from "./guide-pages.ts";
import { stageAt, stageOutput, stages } from "./stages.ts";

const pages = new Map(guidePages().map(({ output, html }) => [output, html]));
const stageOutputs = stages.map(({ id }) => stageOutput(id));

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

/** A page as a reader gets it: of a closed block only its name is on the screen. */
function seen(html: string): string {
  const found = BLOCK.exec(html);
  if (found === null) return html;
  const { attributes = "", summary = "", body = "" } = found.groups ?? {};
  const shown = attributes.includes(" open") ? summary + body : summary;
  return seen(html.replace(found[0], () => `<div>${shown}</div>`));
}

/** The installation stands on three pages, one for each system. */
const isStart = (output: string): boolean => /^start(?:-\w+)?\.html$/u.test(output);

/** Texts of the blocks of <main> a reader sees: no line of stages, names of rows, note of a drawing, code or
 * name of a terminal. */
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
    .split(/<\/?(?:h1|h2|h3|p|li|dt|dd|div|small|span|b|br|a|tr|th|td|summary)\b[^>]*>/u)
    .map(textOf)
    .filter((text) => text !== "");
}

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+(?:[.,:-][\p{L}\p{N}]+)*/gu) ?? [];
}

test("the guide has the standard, the process, seven stages, three pages for readers and the sources", () => {
  assert.deepEqual(
    [...pages.keys()],
    [
      "index.html",
      "ai.html",
      ...stageOutputs,
      "start-windows.html",
      "start.html",
      "start-debian.html",
      "team.html",
      "infra.html",
      "adp.html",
      "price.html",
      "sources.html",
    ],
  );
});

/** The page the menu marks: the page itself or the one it is a part of. */
function markedFor(output: string): string {
  if (isStart(output)) return "start.html";
  if (output === "adp.html") return "infra.html";
  return output.startsWith("process/") || output === "price.html" ? "ai.html" : output;
}

test("the menu has six items and marks the one a page belongs to", () => {
  for (const [output, html] of pages) {
    const items = linksIn(at(inside(html, "header").split("<nav"), 1));
    assert.deepEqual(
      items.map(({ text }) => text),
      ["Стандарт", "Процесс с ИИ", "Команде", "Инфраструктура", "Источники", "Новичку"],
      output,
    );
    const current = items.filter(({ tag }) => tag.includes("aria-current"));
    assert.deepEqual(
      current.map(({ href }) => targetOf(output, href)?.output),
      [markedFor(output)],
      output,
    );
  }
});

test("a stage has one scene of three parts, one result and one way on", () => {
  const following = [...stageOutputs.slice(1), "start.html"];
  for (const [index, output] of stageOutputs.entries()) {
    const html = pageOf(output);
    assert.equal(html.split('<ol class="scene"').length, 2, output);
    assert.equal(html.split('<li class="arrow"').length, 3, output);
    assert.equal(html.split('<section class="result"').length, 2, output);
    const next = linksIn(html).filter(({ tag }) => tag.includes('class="button"'));
    assert.equal(next.length, 1, output);
    assert.match(at(next, 0).text, /^Дальше: /u);
    assert.equal(targetOf(output, at(next, 0).href)?.output, following[index]);
  }
});

test("a stage names the stages beside it for a phone", () => {
  for (const [index, output] of stageOutputs.entries()) {
    const line = at(pageOf(output).split('<p class="neighbors">'), 1).split("</p>");
    assert.deepEqual(
      linksIn(at(line, 0)).map(({ href, text }) => [targetOf(output, href)?.output, text]),
      [index - 1, index + 1]
        .filter((beside) => beside in stages)
        .map((beside) => [stageOutputs[beside], stages[beside]?.title]),
      output,
    );
  }
});

test("the home page says before the picture that the seven stages are ours", () => {
  const [before = "", after = ""] = pageOf("index.html").split('<ol class="flow-stages">');
  assert.match(
    before,
    /<p class="lead">Этапы собрали мы: <a href="sources\.html#std709">[^<]*не нашли<\/a>/u,
  );
  assert.doesNotMatch(after, /#std709|стандарт/u);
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

test("the delivery says where 1C keeps its changes: in the storage or in Git", () => {
  const text = textOf(pageOf(stageOutput("delivery")));
  assert.match(text, /Правка в Git.*хранилище \(Конфигуратор\) или в Git \(EDT\)/u);
});

test("the estimate of the speed says that it is one company, and how many of its tasks were code", () => {
  assert.match(
    textOf(pageOf("sources.html")),
    /23\u00A0ч с ИИ, 156\u00A0ч вручную\s*23\u00A0ч замер, 156\u00A0ч оценка одной компании, .*12 задач, с кодом, по нашему подсчету, две/u,
  );
});

test("the review shows only the lines around the mistake", () => {
  const codes = [...pageOf(stageOutput("review")).matchAll(/<pre class="bsl"[\s\S]*?<\/pre>/gu)];
  assert.deepEqual(
    codes.map(([html]) => textOf(html)),
    Array.from({ length: 2 }, (_value, index) =>
      [
        "// …",
        "Сообщение.Сообщить();",
        `Отказ = Истина;${index === 0 ? ": строка с ошибкой" : ""}`,
      ].join(" "),
    ),
  );
});

const PICTURES = ["index.html", "ai.html"] as const;

/** The stages of a picture in their order: the link of each heading. */
function stagesOf(output: string): string[] {
  const picture = at(pageOf(output).split('<ol class="flow-stages">'), 1);
  return [...picture.matchAll(/<h2><a href="([^"]+)">/gu)].map(([, href = ""]) => href);
}

test("both pictures have the same seven stages in the same order", () => {
  for (const output of PICTURES) assert.deepEqual(stagesOf(output), stageOutputs, output);
});

test("the standard leads on to the process with the AI, which starts with the first stage", () => {
  const buttons = PICTURES.map((output) =>
    linksIn(pageOf(output))
      .filter(({ tag }) => tag.includes('class="button"'))
      .map(({ href, text }) => [href, text]),
  );
  assert.deepEqual(buttons, [
    [["ai.html", "Добавить ИИ"]],
    [[stageOutputs[0], "Начать с требований"]],
  ]);
});

test("the standard has no AI in its picture and its words", () => {
  // The switch and the button only lead to the other page.
  const own = inside(pageOf("index.html"), "main")
    .replace(/<nav[\s\S]*?<\/nav>/u, "")
    .replace(/<p class="next">[\s\S]*?<\/p>/u, "")
    // The one line for a manager says what the other page gives and leads there.
    .replace(/<p class="verdict">[\s\S]*?<\/p>/u, "");
  assert.doesNotMatch(own, /cell-mated|class="mate"|ИИ|Напарник|GigaChat/u);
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
  // Two hours of each of them are so many weeks of 40 hours.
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
  const limits = new Map([
    ["index.html", 154],
    ["ai.html", 190],
    ["team.html", 260],
    ["infra.html", 185],
    ["adp.html", 575],
    ["price.html", 680],
    ["sources.html", 680],
  ]);
  const STAGE_LIMIT = 110;
  // What a reader of the installation sees at once: no commands and no closed blocks.
  const START_LIMIT = 185;
  const count = (html: string): number => wordsOf(blocksOf(html).join(" ")).length;
  for (const [output, html] of pages) {
    const words = isStart(output) ? count(seen(html)) : count(html);
    const limit = isStart(output) ? START_LIMIT : (limits.get(output) ?? STAGE_LIMIT);
    assert.ok(words <= limit, `${output}: ${String(words)} words of ${String(limit)}`);
  }
});

test("a word fits its box in the pictures and on a phone with large text", () => {
  // A cell of a picture is about 128 px wide from 75rem on, a bubble on a phone of 320 px with text of 160 % holds 15 letters.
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

/** Every run of four words inside one block of a page. */
function phrasesOf(html: string): Set<string> {
  const runs = blocksOf(html)
    .map(wordsOf)
    .flatMap((words) => words.map((_word, start) => words.slice(start, start + PHRASE)));
  return new Set(runs.filter((run) => run.length === PHRASE).map((run) => run.join(" ")));
}

test("a phrase stands on one page only", () => {
  // The standard and the process with the AI are one picture seen twice.
  const standard = phrasesOf(pageOf("index.html"));
  const found = [...pages].flatMap(([output, html]) =>
    [...phrasesOf(html)]
      .filter((phrase) => output !== "ai.html" || !standard.has(phrase))
      .map((phrase) => ({ output: isStart(output) ? "start.html" : output, phrase })),
  );
  // The three systems are one installation, so a phrase of theirs counts once.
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

test("a team finds its way of work, what to add to it and what stays", () => {
  const html = pageOf("team.html");
  const rows = [...html.matchAll(/<section class="way">[\s\S]*?<\/section>/gu)].map(([row]) => row);
  assert.equal(rows.length, 3);
  for (const row of rows) assert.match(textOf(row), /Новое: .+Остается: /u);
  const text = textOf(html).replaceAll("\u00A0", " ");
  assert.match(text, /копия хранилища в Git/u);
  assert.match(text, /ИИ пишет черновик в отдельной ветке/u);
  assert.match(html, /<a href="https:\/\/code\.1c\.ai\/user_agreement\/">Соглашение<\/a>/u);
  assert.match(html, /t000219\.html">Переход к EDT по частям<\/a>/u);
});

test("the infrastructure leads to the page of ADP and to its sources under the picture", () => {
  assert.match(
    pageOf("infra.html"),
    /<p class="next next-pair"><a class="button" href="adp\.html">ADP подробно: ресурсы и рабочий день[\s\S]*?href="sources\.html#team-and-infra">Источники<\/a><\/p>/u,
  );
});

test("the infrastructure advises a place beside ADP and says that nobody ran it", () => {
  const html = pageOf("infra.html");
  assert.doesNotMatch(/<ul class="options">[\s\S]*?<\/ul>/u.exec(html)?.[0] ?? "<h2>", /<h2>/u);
  const text = textOf(html).replaceAll("\u00A0", " ");
  assert.match(text, /Стола 1С в ней не нашли: ставьте его рядом/u);
  assert.match(text, /По документации на 23\.12\.2026, сами не запускали/u);
  assert.equal(html.split('<li class="chosen">').length, 2);
  assert.equal(html.split('<li class="todo">').length, 5);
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

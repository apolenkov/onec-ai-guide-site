// Сверяем запись запуска на Mac с примером и проверяем, что команды разных систем не смешались.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { textOfHtml } from "../../../../scripts/lib/html.ts";
import { ROOT } from "../../../../scripts/lib/site.ts";
import { type OrderCase, parseOrderCases } from "../../../../tests/helpers/order-cases.ts";
import { at } from "../checked.ts";
import type { TerminalLine } from "./components/screens/code.ts";
import { startPages } from "./pages/start.ts";
import {
  ARCHIVE,
  BREAK,
  DEMO,
  EDT_PROMPT,
  FORM_CHANGE,
  GIGACHAT_PROMPT,
  NOT_IN_1C,
  PICKUP_CASE,
  PICKUP_RECEIPT,
  promptOf,
  RULE_CHANGE,
  RUN_FILES,
  runs,
  TEST_CHANGE,
} from "./start-page-run.ts";
import { type Block, systems } from "./start-page-systems.ts";

const example = (file: string): Promise<string> =>
  readFile(path.join(ROOT, "examples/order-address", file), "utf8");

/** Текст в том виде, в каком его копирует читатель. */
const codeText = (html: string): string => textOfHtml(html);

const mainOf = (output: string): string => {
  const page = startPages.find((found) => found.output === output);
  assert.ok(page, output);
  return page.main;
};

const WINDOWS = "start-windows.html";
const WINDOWS_TEST = String.raw`..\onescript\bin\oscript.exe test.os`;
const MAC = "start.html";
const DEBIAN = "start-debian.html";
const PAGES = [WINDOWS, MAC, DEBIAN] as const;

const blocksOf = (output: string): string[] =>
  [...mainOf(output).matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/gu)].map(([, html = ""]) =>
    codeText(html),
  );

const commandsOf = (output: string): string[] =>
  [...mainOf(output).matchAll(/<span class="command">([\s\S]*?)<\/span>/gu)].map(([, html = ""]) =>
    codeText(html),
  );

const textsOf = (lines: readonly TerminalLine[]): string[] => lines.map(([, text]) => text);

const isCommand = ([kind]: TerminalLine): boolean => kind === "command";

const STEPS = ["step-1", "step-2", "step-3", "step-4", "step-5", "step-6", "remove"];

const partsOf = (output: string): { id: string; summary: string; open: boolean }[] =>
  [
    ...mainOf(output).matchAll(
      /<details class="part" name="step"( open)?><summary>((?:(?!<\/summary>)[\s\S])*)<\/summary><div id="([\w-]+)">/gu,
    ),
  ].map(([, open, summary = "", id = ""]) => ({ id, summary, open: open !== undefined }));

test("each system has a map of six steps, the removal and one open step", () => {
  for (const output of PAGES) {
    const parts = partsOf(output);
    assert.deepEqual(
      parts.map(({ id }) => id),
      STEPS,
      output,
    );
    assert.deepEqual(
      parts.filter(({ open }) => open).map(({ id }) => id),
      ["step-1"],
      output,
    );
    const stops = [...mainOf(output).matchAll(/<h2><a href="#(step-\d)"/gu)].map(([, id]) => id);
    assert.deepEqual(stops, STEPS.slice(0, 6), output);
  }
});

test("the choice of the system is three links, so it works without a script", () => {
  for (const output of PAGES) {
    const [, nav = ""] =
      /<nav class="os-switch"[^>]*>([\s\S]*?)<\/nav>/u.exec(mainOf(output)) ?? [];
    assert.deepEqual(
      [...nav.matchAll(/href="([^"]+)"/gu)].map(([, href]) => href),
      [WINDOWS, `${MAC}?os=mac`, DEBIAN],
      output,
    );
    assert.equal(nav.split('aria-current="page"').length, 2, output);
  }
});

/** По этим фрагментам можно определить систему. */
const ONLY_WINDOWS = [
  "winget",
  "Get-ChildItem",
  "Get-FileHash",
  "Expand-Archive",
  "Remove-Item",
  "Copy-Item",
  "oscript.exe",
  "win-x64",
  "irm ",
];
const ONLY_MAC = ["ditto ", "codesign", "shasum", "softwareupdate", "osx-arm64", "xcode-select"];
const ONLY_DEBIAN = ["sudo ", "apt ", "sha256sum", "linux-x64", "xdg-user-dir"];
const NOT_WINDOWS = ["../onescript", "~/", "chmod", "curl -"];

test("a page has no command of another system", () => {
  const foreign = new Map([
    [WINDOWS, [ONLY_MAC, ONLY_DEBIAN, NOT_WINDOWS]],
    [MAC, [ONLY_WINDOWS, ONLY_DEBIAN]],
    [DEBIAN, [ONLY_WINDOWS, ONLY_MAC]],
  ]);
  for (const [output, patterns] of foreign) {
    const commands = commandsOf(output);
    assert.ok(commands.length > 0, output);
    for (const pattern of patterns)
      assert.deepEqual(
        commands.filter((command) => pattern.some((part) => command.includes(part))),
        [],
        `${output}: ${pattern.join(", ")}`,
      );
  }
});

test("a command is written without the sign the page draws before it", () => {
  for (const output of PAGES)
    assert.deepEqual(
      commandsOf(output).filter((command) => /^(?:\$|>) /u.test(command)),
      [],
      output,
    );
  assert.match(mainOf(WINDOWS), /<div class="commands ps" data-copy><p>PowerShell<\/p>/u);
  assert.doesNotMatch(mainOf(MAC) + mainOf(DEBIAN), /commands ps|PowerShell</u);
});

test("the sums of the archives are the ones of the release of OneScript", async () => {
  // Сверили с GitHub 23.12.2026. Вариант для Linux проверяет и сам репозиторий.
  const workflow = await readFile(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");
  const line = workflow.split("\n").find((found) => found.includes("SCRIPT_SHA256: "));
  const linux = line?.split(": ")[1] ?? "";
  const sums = new Map([
    [WINDOWS, "b12f2c44445e19d5c627f63af5cefd3eb7ad4e36b939bbd49c073e0956928267"],
    [MAC, "c1869194b2fd1935b9ca190dc0604426f6b1f4a43729b287b38133a16dc3b744"],
    [DEBIAN, linux],
  ]);
  for (const [output, sum] of sums) {
    const found = commandsOf(output).flatMap((command) => command.match(/[0-9a-f]{64}/gu) ?? []);
    assert.deepEqual(found, [sum], output);
  }
});

test("every step nobody ran says so, on each system", () => {
  const notRun = (output: string): string[] =>
    partsOf(output)
      .filter(({ summary }) => summary.includes("не запускали"))
      .map(({ id }) => id);
  assert.deepEqual(notRun(WINDOWS), STEPS);
  assert.deepEqual(notRun(DEBIAN), ["step-4", "step-5", "step-6"]);
  assert.deepEqual(notRun(MAC), ["step-6"]);
  const secondRow = (output: string): string =>
    mainOf(output).split('href="#step-2"')[1]?.split("</li>")[0] ?? "";
  assert.match(secondRow(MAC), /Запускали<small>кроме VS\sCode/u);
  assert.match(secondRow(DEBIAN), /Запускали<small>без окна VS\sCode/u);
  for (const [output, unchecked] of [
    [WINDOWS, 6],
    [MAC, 1],
    [DEBIAN, 3],
  ] as const)
    assert.equal(mainOf(output).split('<li class="unchecked">').length - 1, unchecked, output);
});

test("only native runs appear in the verification notes, with visible system versions", () => {
  assert.ok(
    mainOf(MAC).includes(
      '<p class="footnote">Проверено: macOS 27, 27.12.2026. Шаги 1–5 и остановка контейнера. Без VS Code.</p>',
    ),
  );
  assert.ok(
    mainOf(DEBIAN).includes(
      '<p class="footnote">Проверено: Debian 12 x64, 27.12.2026. Шаги 1–3 и удаление.</p>',
    ),
  );
  assert.doesNotMatch(mainOf(WINDOWS), /<p class="footnote">Проверено:/u);
});

test("the Mac and Debian give their own answers, Windows says what should come", () => {
  const own = [
    [MAC, "Ответ нашего Mac"],
    [DEBIAN, "Ответ нашей Debian"],
    [WINDOWS, "Должно быть"],
  ] as const;
  for (const [output, words] of own)
    assert.deepEqual(
      own.map(([, other]) => other).filter((other) => mainOf(output).includes(other)),
      [words],
      output,
    );
});

test("the steps in 1C say where the Docker environment was run", () => {
  for (const id of ["step-4", "step-5"])
    for (const output of PAGES)
      assert.match(partOf(output, id), /Mac с процессором Apple/u, output);
  assert.match(partOf(WINDOWS, "step-4"), /На Windows не запускали/u);
});

/** Полный вывод хранится в записи. Для ошибочного правила показываем первый сбой и общее число ошибок. */
function shownOf(name: string, answer: readonly string[]): readonly string[] {
  if (name === "example") return answer;
  if (name !== "broken") return answer.filter((text) => text !== NOT_IN_1C[1]);
  const first = answer.find((text) => text.startsWith("FAIL "));
  return [first ?? "", "…", at(answer, answer.length - 1)];
}

test("the page of the Mac shows every block of the recorded run", () => {
  const blocks = new Set(blocksOf(MAC));
  for (const [name, lines] of Object.entries(runs)) {
    const displayed = systems.find(({ os }) => os === "mac")?.runs[name as Block] ?? [];
    assert.ok(blocks.has(textsOf(displayed.filter(isCommand)).join("\n")), `commands of ${name}`);
    const answer = shownOf(name, textsOf(lines.filter((line) => !isCommand(line)))).join("\n");
    const withReceipt = name === "commit" ? `${PICKUP_RECEIPT}\n${answer}` : answer;
    assert.ok(blocks.has(withReceipt), `answer of ${name}`);
  }
  for (const output of PAGES)
    assert.equal(mainOf(output).split(NOT_IN_1C[1]).length - 1, 1, output);
});

const partOf = (output: string, id: string): string =>
  at(at(mainOf(output).split(`<div id="${id}">`), 1).split("</div></details>"), 0);

const commandsIn = (html: string): string[] =>
  [...html.matchAll(/<span class="command">([\s\S]*?)<\/span>/gu)].map(([, found = ""]) =>
    codeText(found),
  );

test("Напарник gets the module of the clone, not the one the work has changed", () => {
  const clone = "onec-ai-guide-site/examples/order-address/common-module.bsl";
  for (const [output, command] of [
    [WINDOWS, `code $HOME\\onec-start\\${clone.replaceAll("/", "\\")}`],
    [MAC, `code ~/onec-start/${clone}`],
    [DEBIAN, `code ~/onec-start/${clone}`],
  ] as const) {
    const step = partOf(output, "step-6");
    assert.match(step, /вставьте исходный модуль/u, output);
    assert.match(step, /В этом проекте только модуль, формы нет: вызов менять не нужно/u, output);
    assert.deepEqual(
      commandsIn(step).filter((found) => found.startsWith("code ")),
      [command],
      output,
    );
  }
});

test("the removal takes the traces of the course, and the programs only apart from them", () => {
  const extension = "code --uninstall-extension 1c-syntax.language-1c-bsl";
  const claude = ["rm -f ~/.local/bin/claude", "rm -rf ~/.local/share/claude"];
  const down = [
    'docker compose -f "$HOME/onec-start/onec-ai-guide-site/examples/onec-docker/compose.yaml" down',
  ];
  const wanted = [
    [
      WINDOWS,
      [
        String.raw`docker compose -f "$HOME\onec-start\onec-ai-guide-site\examples\onec-docker\compose.yaml" down`,
      ],
      [
        extension,
        "winget uninstall --id Microsoft.VisualStudioCode -e",
        "winget uninstall --id Git.Git -e",
        String.raw`Remove-Item "$env:USERPROFILE\.local\bin\claude.exe" -Force`,
        String.raw`Remove-Item "$env:USERPROFILE\.local\share\claude" -Recurse -Force`,
      ],
    ],
    [MAC, down, [extension, ...claude]],
    [DEBIAN, down, [extension, "sudo apt-get remove code", "sudo apt-get remove git", ...claude]],
  ] as const;
  for (const [output, own, programs] of wanted) {
    const [before = "", after = ""] = partOf(output, "remove").split(
      "Только если ставили для курса:",
    );
    assert.deepEqual(commandsIn(before), own, output);
    assert.deepEqual(commandsIn(after), programs, output);
    assert.match(after, /этой программы уже нет, пропустите строку/u, output);
  }
});

test("the removal on each page tells what to do with the archive of 1C", () => {
  for (const output of PAGES)
    assert.match(partOf(output, "remove"), /архив 1С удалите сами/u, output);
});

test("the removal says to start Docker first and not to go on after its error", () => {
  for (const output of PAGES) {
    const part = partOf(output, "remove");
    assert.match(part, /Сначала запустите Docker/u, output);
    assert.match(part, /дальше не идите/u, output);
    assert.match(part, /Тома храните, пока нужна база/u, output);
    assert.match(part, /данные больше не нужны/u, output);
    assert.match(part, /onec-start/u, output);
    assert.match(part, /onec-ai-guide-site[\s\S]*examples[\s\S]*onec-docker/u, output);
    assert.match(part, /~\/edt/u, output);
    const commands = commandsIn(part.split("Только если ставили для курса:")[0] ?? "");
    assert.equal(commands.length, 1, output);
    assert.doesNotMatch(commands.join("\n"), /down -v|rm -rf|Remove-Item/u, output);
    assert.ok(
      part.indexOf("Сначала запустите Docker") < part.indexOf("<pre"),
      `${output}: the warning stands before the commands`,
    );
  }
});

test("the removal notes distinguish the commands run on each system", () => {
  assert.match(partOf(DEBIAN, "remove"), /Удалили расширение, VS Code и Git без Docker/u);
  assert.match(partOf(MAC, "remove"), /Остановили контейнер и удалили тома/u);
  for (const output of [WINDOWS, MAC])
    assert.doesNotMatch(partOf(output, "remove"), /Удалили расширение, VS Code и Git/u);
});

test("on Debian a downloaded file is taken from the folder of downloads", () => {
  const downloadFolder = `"$(dir=$(xdg-user-dir DOWNLOAD 2>/dev/null) && [ -n "$dir" ] && printf '%s' "$dir" || printf '%s' "$HOME/Downloads")"`;
  const downloads = `cd ${downloadFolder}`;
  const expected = [
    `${downloads} && sudo apt install ./code_*.deb`,
    `${downloads} && mkdir -p ~/edt && tar -xzf 1c_edt_distr_*.tar.gz -C ~/edt && cd ~/edt && sudo ./1ce-installer`,
    `cd ~/onec-start/onec-ai-guide-site/examples/onec-docker && mkdir -p distro && cp ${downloadFolder}/training_*_LinuxRun.tar.gz distro/`,
  ];
  const commands = commandsOf(DEBIAN);
  for (const command of expected) assert.ok(commands.includes(command), command);
  for (const standalone of [
    "sudo apt install ./code_*.deb",
    "sudo ./1ce-installer",
    `cp ${downloadFolder}/training_*_LinuxRun.tar.gz distro/`,
  ]) {
    assert.ok(!commands.includes(standalone), standalone);
  }
});

test("a step before the last leads on to the next one", () => {
  const onward = [...STEPS.slice(1, 6).map((id) => [id]), [], []];
  for (const output of PAGES) {
    const found = STEPS.map((id) =>
      [...partOf(output, id).matchAll(/<a class="button" href="#([\w-]+)">/gu)].map(
        ([, next]) => next,
      ),
    );
    assert.deepEqual(found, onward, output);
  }
});

test("each page gives the file, the case and the prompts in full", () => {
  for (const output of PAGES) {
    const test = output === WINDOWS ? WINDOWS_TEST : "../onescript/bin/oscript test.os";
    for (const text of [DEMO, PICKUP_CASE, promptOf(test), GIGACHAT_PROMPT, EDT_PROMPT])
      assert.ok(blocksOf(output).includes(text), `${output}: ${text}`);
  }
});

const pastedOf = (output: string): string[] =>
  [
    ...mainOf(output).matchAll(
      /<div data-copy><div class="code code-(?:ai|plain)"><p>[^<]*<\/p><pre><code>([\s\S]*?)<\/code>/gu,
    ),
  ].map(([, html = ""]) => codeText(html));

test("a text to paste writes paths as its system does", () => {
  for (const [output, foreign] of [
    [WINDOWS, ["../", "~/"]],
    [MAC, ["\\", ".exe"]],
    [DEBIAN, ["\\", ".exe"]],
  ] as const) {
    const texts = pastedOf(output);
    assert.ok(texts.length > 1, output);
    assert.deepEqual(
      texts.filter((text) => foreign.some((part) => text.includes(part))),
      [],
      output,
    );
  }
});

test("the example is the one the blocks were run with", async () => {
  for (const [file, digest] of Object.entries(RUN_FILES)) {
    const found = createHash("sha256")
      .update(await example(file))
      .digest("hex");
    assert.equal(found, digest, `run the steps again: ${file} has changed`);
  }
});

test("the page and the checks of the ROOT use one version of OneScript", async () => {
  const workflow = await readFile(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");
  const version = /SCRIPT_VERSION: (\S+)/u.exec(workflow)?.[1] ?? "";
  assert.equal(ARCHIVE, `OneScript-${version}-osx-arm64.zip`);
});

interface Case extends OrderCase {
  delivery?: string;
}

type Rule = (address: string, posting: boolean, pickup: boolean) => boolean;

const FILLED = "ул. Учебная, 1";
const EMPTY = ["", "   "];
const addresses = new Map([
  ["Заполнен", [FILLED]],
  ["Пустой", EMPTY],
  ["Любой", [FILLED, ...EMPTY]],
]);

const answer = (value: boolean): string => (value ? "True" : "False");

function lineOf({ address, action, delivery, warns }: Case, value: string, got: boolean): string {
  const means = delivery === undefined ? "" : `, ${delivery.toLowerCase()}`;
  const name = `${address}, ${action.toLowerCase()}${means} [адрес «${value}»]`;
  return got === warns
    ? `ok    ${name}`
    : `FAIL  ${name}: ожидалось ${answer(warns)}, получено ${answer(got)}`;
}

function printed(cases: readonly Case[], rule: Rule): string[] {
  return cases.flatMap((row) =>
    (addresses.get(row.address) ?? []).map((value) =>
      lineOf(row, value, rule(value, row.action === "Провести", row.delivery !== undefined)),
    ),
  );
}

const checksOf = (lines: readonly TerminalLine[]): string[] =>
  textsOf(lines).filter((text) => /^(?:ok|FAIL) /u.test(text));

test("the output on the page follows from the cases of the example", async () => {
  const { cases } = parseOrderCases(await example("cases.json"));
  const [pickup] = parseOrderCases(`{"policy": "", "cases": [${PICKUP_CASE}]}`).cases;
  assert.ok(pickup);
  const added = [{ ...pickup, delivery: "Самовывоз" }];
  const isEmpty = (address: string): boolean => address.trim() === "";
  const shipped: Rule = (address, posting) => posting && isEmpty(address);
  assert.deepEqual(checksOf(runs.example), printed(cases, shipped));
  assert.deepEqual(
    checksOf(runs.broken),
    printed(cases, (address, posting) => posting || isEmpty(address)),
  );
  assert.deepEqual(checksOf(runs.pickupMissing), printed(added, shipped));
  assert.deepEqual(
    checksOf(runs.pickupDone),
    printed(added, (address, posting, isPickup) => posting && !isPickup && isEmpty(address)),
  );
});

test("the lines a reader or the AI changes are in the example", async () => {
  const [rule, form, check] = [
    await example("common-module.bsl"),
    await example("form-module.bsl"),
    await example("test.os"),
  ];
  for (const line of [...BREAK.removed, ...RULE_CHANGE.removed]) assert.ok(rule.includes(line));
  for (const line of FORM_CHANGE.removed) assert.ok(form.includes(line));
  for (const line of TEST_CHANGE.removed) assert.ok(check.includes(line));
});

test("the closed steps name the files and the module of the example", () => {
  for (const output of PAGES) {
    const closed = codeText(at(mainOf(output).split('id="step-4"'), 1));
    for (const name of ["common-module.bsl", "form-module.bsl"])
      assert.ok(closed.includes(name), name);
    // В Конфигураторе и EDT имя модуля должно совпадать с именем в вызове из формы.
    assert.equal(closed.split("ЗаказыПокупателейКлиентСервер").length - 1, 2, output);
  }
});

test("step 5 checks the ready form and says that the pickup is not in it", () => {
  for (const output of PAGES) {
    const form = at(at(mainOf(output).split('id="step-5"'), 1).split('id="step-6"'), 0);
    for (const part of ["<span>Провести</span>", "code common-module.bsl form-module.bsl"])
      assert.ok(form.includes(part), `${output}: ${part}`);
    assert.match(form, /Самовывоза из шага 3 в готовой базе нет/u, output);
    const original =
      output === WINDOWS
        ? String.raw`$HOME\onec-start\onec-ai-guide-site\examples\order-address`
        : "~/onec-start/onec-ai-guide-site/examples/order-address";
    assert.deepEqual(
      commandsIn(form),
      [`cd ${original}`, "code common-module.bsl form-module.bsl"],
      output,
    );
  }
});

test("a failed installation is repeated by a restart of the container", () => {
  for (const output of PAGES) {
    assert.match(partOf(output, "step-4"), /docker compose restart/u, output);
  }
});

test("retrying the first exercise offers preservation, not deletion", () => {
  for (const output of PAGES) {
    const part = partOf(output, "step-1");
    assert.match(part, /перенесите существующие/u, output);
    assert.match(part, /работа сохранена/u, output);
    assert.doesNotMatch(part, /удалите там/u, output);
  }
});

test("the Mac archive is explicitly limited to Apple Silicon", () => {
  const mac = partOf(MAC, "step-1");
  assert.match(mac, /Apple Silicon/u);
  assert.match(mac, /uname -m/u);
  assert.match(mac, /Intel Mac не проверяли/u);
  for (const output of [MAC, DEBIAN])
    assert.doesNotMatch(
      mainOf(output),
      /Установку заново не запускали|новый порядок не запускали|После правок 26|кроме Docker, журнала/u,
    );
  for (const output of [WINDOWS, DEBIAN])
    assert.doesNotMatch(partOf(output, "step-1"), /uname -m/u, output);
});

for (const output of PAGES) {
  test(`${output} explains trust, manual changes and file recovery`, () => {
    const text = codeText(mainOf(output));
    assert.match(text, /Когда откроете файл из папки шага 1:[\s\S]*Trust Folder/u);
    const manual = /Вызовы поправили руками\. Ответ GigaChat на эту задачу не проверяли/u;
    if (output === WINDOWS) assert.doesNotMatch(text, /Вызовы поправили руками/u);
    else assert.match(text, manual);
    assert.match(text, /git diff[\s\S]*файлы целиком и сотрет ваши правки[\s\S]*git restore/u);
    assert.match(text, /Исходный модуль без правок из шага 3/u);
  });
}

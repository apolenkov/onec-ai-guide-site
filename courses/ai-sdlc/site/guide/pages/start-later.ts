// Steps 4 to 6 of the installation and the removal. Steps 4 and 5 lead through the Docker environment of
// examples/onec-docker; which system ran them stands in RUN_OF_DOCKER. Buttons to press stand as a line of pictures,
// not as a paragraph.

import { nameHtml } from "../../html-text.ts";
import { chain, type Step } from "../components/lists.ts";
import { bslCode, pasted } from "../components/screens/code.ts";
import { pair } from "../components/screens/pair.ts";
import { note } from "../components/speech.ts";
import { EDT_PROMPT, RULE_CHANGE } from "../start-page-run.ts";
import type { Os, System } from "../start-page-systems.ts";
import { help, list, typed } from "./start-steps.ts";

const MODULE = "ЗаказыПокупателейКлиентСервер";
const MODULE_NAME = `<code>${nameHtml(MODULE)}</code>`;
const ORIGINAL_FOLDER: Record<Os, string> = {
  windows: String.raw`$HOME\onec-start\onec-ai-guide-site\examples\order-address`,
  mac: "~/onec-start/onec-ai-guide-site/examples/order-address",
  debian: "~/onec-start/onec-ai-guide-site/examples/order-address",
};

/** Buttons and files that several steps name. */
const UNPACK = "Распаковать";
const INSTALL = "Установить";
const CYRILLIC = "Окно не появилось: уберите кириллицу из пути.";

const text = (html: string): string => `<p>${html}</p>`;
const link = (href: string, name: string): string => `<a href="${href}">${name}</a>`;
/** A long name of a file may end after a sign of it. */
const fileName = (name: string): string =>
  `<code>${name.replaceAll(/(?<=[._-])/gu, "<wbr>")}</code>`;

const CATALOG = "https://online.1c.ru/catalog/free/36179915/";

const COMPOSE = "https://docs.docker.com/compose/install/";

const DOCKER: Record<Os, string> = {
  windows: text(
    `${link("https://docs.docker.com/desktop/setup/install/windows-install/", "Docker Desktop")}: поставьте и запустите.`,
  ),
  mac: text(
    `${link("https://docs.docker.com/desktop/setup/install/mac-install/", "Docker Desktop")} или ${link("https://orbstack.dev", "OrbStack")}: поставьте и запустите.`,
  ),
  debian: text(
    `${link("https://docs.docker.com/engine/install/debian/", "Docker Engine")} с ${link(COMPOSE, "compose")}, затем ${link("https://docs.docker.com/engine/install/linux-postinstall/", "запуск без sudo")}.`,
  ),
};

/** Who has run the Docker environment: said at both steps of 1C. */
const RUN_OF_DOCKER: Record<Os, string> = {
  windows: "На Windows не запускали. Docker-среду проверяли только на Mac с процессором Apple.",
  mac: "Запускали на Mac с процессором Apple: Docker и архив 1С уже были.",
  debian: "На Debian Docker-среду не запускали: ее проверяли на Mac с процессором Apple.",
};

/** The page of the screen of the container; only this computer can open it. */
const SCREEN = "http://localhost:6081/vnc.html?autoconnect=1&resize=scale";

const archiveStep: Step = {
  icon: "mail",
  title: "Анкета, архив из письма за сутки",
  content:
    text(link(CATALOG, "Учебная 1С для Linux")) +
    note("Для Linux на любой системе: 1С работает внутри контейнера.") +
    text(fileName("training_8_5_4_2072_LinuxRun.tar.gz")),
};

function startStep(system: System): Step {
  return {
    icon: "terminal",
    title: "Прочитайте лицензию и запустите",
    content:
      note(
        `Установка не покажет соглашение: <code>ONEC_LICENSE_OK<wbr>=yes</code> значит, что вы согласны. Читать лицензию можно на ${link(CATALOG, "странице учебной версии")} на сайте фирмы «1С».`,
      ) +
      typed(system, system.typed.up) +
      note(
        "При ошибке запуска дальше не идите. Первый раз долго: ждите список заказов в браузере. Ctrl+C закрывает журнал, 1С продолжит работу.",
      ) +
      help(
        "1С не установилась, потому что архива нет, он не один или битый: исправьте и выполните <code>docker compose restart</code>.",
        "Журнал пишет про лицензию: повторите команду запуска, restart ее не меняет.",
        "<code>port is already allocated</code>: порт 6081 занят другой программой.",
      ),
  };
}

const screenStep: Step = {
  icon: "search",
  title: "Откройте 1С в браузере",
  content:
    note("На компьютере, где запущен Docker, вставьте адрес в браузер. С телефона он недоступен.") +
    pasted("Адрес", SCREEN) +
    note("Дождитесь списка «Заказ покупателя». Пароля нет, экран виден только с вашей машины.") +
    note("Образ и тома с 1С никому не передавайте: учебная версия выдана вам."),
};

/** What goes wrong with the archive: on Windows a masked Copy-Item stays silent, Safari on the Mac unpacks the .gz. */
const ARCHIVE_ONE = "Архив в папке нужен ровно один.";
const ARCHIVE_LOST = "Файл не найден: проверьте папку загрузок.";
const ARCHIVE_HELP: Record<Os, readonly string[]> = {
  windows: [
    ARCHIVE_ONE,
    "<code>Copy-Item</code> с маской молчит, если файла нет: в списке папки distro должен лежать архив.",
  ],
  mac: [
    ARCHIVE_ONE,
    ARCHIVE_LOST,
    "Safari распаковывает <code>.gz</code> сам: если лежит <code>.tar</code>, скачайте заново в другом браузере или не распаковывайте.",
  ],
  debian: [
    ARCHIVE_ONE,
    "Файл не найден: в cp замените путь до /training на путь к папке с архивом в кавычках.",
  ],
};

export function platformStep(system: System): string {
  const steps = list([
    {
      icon: "download",
      title: "Поставьте Docker",
      content:
        DOCKER[system.os] +
        typed(system, ["docker compose version"]) +
        note(
          "Нужно не меньше 4 ядер и 6\u00A0ГБ свободной памяти: столько дает контейнеру compose.yaml.",
        ) +
        help(
          "<code>Range of CPUs</code>: Docker не отдает 4 ядра — добавьте ядра и память в его настройках и повторите запуск.",
        ),
    },
    archiveStep,
    {
      icon: "box",
      title: "Положите архив в папку distro",
      content: typed(system, system.typed.distro) + help(...ARCHIVE_HELP[system.os]),
    },
    startStep(system),
    screenStep,
  ]);
  return note(RUN_OF_DOCKER[system.os]) + steps;
}

export function formStep(system: System): string {
  const check: Step = {
    icon: "checks",
    title: "Проверьте правило в готовой форме",
    content:
      chain(["Заказ покупателя", "Создать", "Адрес не заполняйте", "Провести"]) +
      note("Внизу появится сообщение о пустом адресе.") +
      help(
        "Вместо списка ошибка: выполните <code>docker compose logs</code> и прочитайте, что ответила 1С.",
      ),
  };
  const same: Step = {
    icon: "code",
    title: "Сверьте с файлами",
    content:
      text(
        `Это исходные файлы клона: form-module.bsl и общий модуль ${MODULE_NAME} из common-module.bsl.`,
      ) +
      typed(system, [`cd ${ORIGINAL_FOLDER[system.os]}`, "code common-module.bsl form-module.bsl"]),
  };
  return note(RUN_OF_DOCKER[system.os]) + list([check, same]);
}

interface Edt {
  install: (system: System) => string;
  lost: string;
}

const edtWays: Record<Os, Edt> = {
  windows: {
    install: () => chain([UNPACK, "1ce-installer.exe", "От администратора", INSTALL]),
    lost: CYRILLIC,
  },
  mac: {
    install: (system) =>
      typed(system, system.typed.edt) + chain([UNPACK, "1ce-installer.app", INSTALL]),
    lost: "Установщик не открывается: сначала Rosetta.",
  },
  debian: {
    install: (system) => typed(system, system.typed.edt),
    lost: "Архив не найден: в cd укажите в кавычках путь к папке с архивом и повторите.",
  },
};

function setUpStep(system: System): Step {
  const { install, lost } = edtWays[system.os];
  const download = link("https://edt.1c.ru/docs/new/download.php", "EDT 2026.2.2");
  return {
    icon: "download",
    title: "Поставьте EDT",
    content: text(`${download}, нужна учетная запись`) + install(system) + help(lost),
  };
}

const assistantStep: Step = {
  icon: "ai",
  title: "Включите Напарника",
  content:
    chain(["Файл", "Новый", "Проект конфигурации", "Готово"]) +
    chain(["Окно", "Параметры", "1С:Напарник", "Токен пользователя", "Проверить", "Применить"]) +
    note("Увидите зеленый индикатор.") +
    help(`Нет «1С:Напарник»: ${link("https://code.1c.ai/plugin/", "поставьте плагин")}.`),
};

/** The module of the clone: the copy in the folder of the work already holds the new rule. */
const ORIGINAL: Record<Os, string> = {
  windows: `${ORIGINAL_FOLDER.windows}\\common-module.bsl`,
  mac: `${ORIGINAL_FOLDER.mac}/common-module.bsl`,
  debian: `${ORIGINAL_FOLDER.debian}/common-module.bsl`,
};

export function edtStep(system: System): string {
  return list([
    setUpStep(system),
    assistantStep,
    {
      icon: "code",
      title: "Создайте общий модуль",
      content:
        text(`${MODULE_NAME}, вставьте исходный модуль`) +
        text("В этом проекте только модуль, формы нет: вызов менять не нужно") +
        typed(system, [`code ${ORIGINAL[system.os]}`]),
    },
    {
      icon: "talk",
      title: "Отдайте задание",
      content: pair(
        pasted("1С:Напарник", EDT_PROMPT, { ai: true }),
        bslCode({ title: "Должно получиться", ...RULE_CHANGE }),
      ),
    },
  ]);
}

/** Where Claude Code keeps its settings. */
const SETTINGS: Record<Os, string> = {
  windows: String.raw`$env:<wbr>USERPROFILE<wbr>\.claude`,
  mac: "~/.claude",
  debian: "~/.claude",
};

const GONE = "этой программы уже нет, пропустите строку.";

const NO_DOCKER = "<code>docker</code> не найден: шаг 4 не делали, пропустите строку.";

/** Stopping the named container leaves the work and volumes intact. */
const DOCKER_FIRST = note(
  "Сначала запустите Docker и дождитесь его готовности. При ошибке остановки дальше не идите. Команда не удаляет файлы курса и тома.",
);

/** What this system did not run of the removal; an empty line says the walk covered all of it. */
const RUN_OF_REMOVAL: Record<Os, string> = {
  windows: "",
  mac: "",
  debian: "На Debian прежнее удаление запускали без Docker; новый порядок не запускали.",
};

const REMOVAL_ERRORS: Record<Os, readonly string[]> = {
  windows: ["Файл занят: закройте VS\u00A0Code.", `Программа не найдена: ${GONE}`],
  mac: [`Команда не найдена: ${GONE}`],
  debian: [`Команда не найдена: ${GONE}`],
};

/** The traces of the course first; a program only goes when the reader installed it for the course. */
export function removal(system: System): string {
  const byHand = system.os === "mac" ? text("VS\u00A0Code из Applications в Корзину.") : "";
  const but = RUN_OF_REMOVAL[system.os];
  const folder = system.os === "windows" ? String.raw`$HOME\onec-start` : "~/onec-start";
  return (
    (but === "" ? "" : note(but)) +
    DOCKER_FIRST +
    typed(system, system.typed.remove) +
    note(
      `Тома храните, пока нужна база. Только если данные больше не нужны: вручную выполните <code>docker compose down -v --rmi local</code> из <code>${folder}/onec-ai-guide-site/examples/onec-docker</code>. Папку <code>${folder}</code> перенесите или удалите сами. <code>~/edt</code> на Debian не удаляйте, если там есть другая работа.`,
    ) +
    text("Только если ставили для курса:") +
    typed(system, system.typed.removePrograms) +
    byHand +
    text("Docker и скачанный архив 1С удалите сами, если они больше не нужны.") +
    note(
      `Настройки <code>${SETTINGS[system.os]}</code> остаются. EDT удалите через его «Установщик».`,
    ) +
    help(NO_DOCKER, ...REMOVAL_ERRORS[system.os])
  );
}

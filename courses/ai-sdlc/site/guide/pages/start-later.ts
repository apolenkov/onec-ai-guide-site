// Steps 4 to 6 of the installation and the removal. Steps 4, 5 and the removal were walked by hand on Debian on
// 24 December 2026 with the learning 1C 8.5.4.2072; nobody has run the rest. Buttons to press stand as a line of
// pictures, not as a paragraph.

import { nameHtml } from "../../html-text.ts";
import { chain, type Step } from "../components/lists.ts";
import { bslCode, pasted } from "../components/screens/code.ts";
import { pair } from "../components/screens/pair.ts";
import { note } from "../components/speech.ts";
import { EDT_PROMPT, RULE_CHANGE } from "../start-page-run.ts";
import type { Os, Part, System } from "../start-page-systems.ts";
import { help, list, typed } from "./start-steps.ts";

const MODULE = "ЗаказыПокупателейКлиентСервер";
const MODULE_NAME = `<code>${nameHtml(MODULE)}</code>`;

/** Buttons and files that several steps name. */
const UNPACK = "Распаковать";
const INSTALL = "Установить";
const NEXT = "Далее";
const ADD = "Добавить";
const CYRILLIC = "Окно не появилось: уберите кириллицу из пути.";

const text = (html: string): string => `<p>${html}</p>`;
const link = (href: string, name: string): string => `<a href="${href}">${name}</a>`;
/** A long name of a file may end after a sign of it. */
const fileName = (name: string): string =>
  `<code>${name.replaceAll(/(?<=[._-])/gu, "<wbr>")}</code>`;

/** Another system says where these buttons were pressed: windows of its own may differ. */
const pressedOn = ({ walk }: System, part: Part): string =>
  walk?.parts[part] === undefined
    ? note(
        `Здесь не запускали. Кнопки прошли на ${link(`start-debian.html#${part}`, "Debian")}, окна могут отличаться.`,
      )
    : "";

const CATALOG = "https://online.1c.ru/catalog/free/";

interface Platform {
  catalog: string;
  unpack: (system: System) => string;
  /** When the letter or its link fails, and when the installation does. */
  lost?: string;
  broken?: string;
}

const platforms: Record<Os, Platform> = {
  windows: {
    catalog: `${CATALOG}36179887/`,
    unpack: () => text(fileName("training_8_5_4_2072_Windows.zip")) + chain([UNPACK, "setup.exe"]),
    lost: "Ссылка из письма не открывается: прошли сутки, повторите анкету.",
  },
  mac: {
    catalog: `${CATALOG}36179925/`,
    unpack: () =>
      text(fileName("training_8_5_4_2072_macOS.tar.gz")) +
      chain([UNPACK, ".dmg", ".pkg", "Продолжить", INSTALL]),
    lost: "Письма нет: проверьте «Спам».",
  },
  debian: {
    catalog: `${CATALOG}36179915/`,
    unpack: (system) =>
      typed(system, [
        'cd "$(xdg-user-dir DOWNLOAD)"',
        "tar -xzf training_8_5_4_2072_LinuxRun.tar.gz",
        "chmod +x setup-training-8.5.4.2072-x86_64.run",
        "sudo ./setup-training-8.5.4.2072-x86_64.run",
      ]) +
      chain(["Принять", NEXT, "Зависимости", "Установить ярлыки", NEXT, NEXT, "Завершить"]) +
      note("Две галочки поставьте сами. Установка шла 9 минут, половину времени на 0 %."),
    broken:
      "1С нет в меню или не хватает библиотек: запустите установщик снова, поставьте обе галочки. Сами так не чинили.",
  },
};

const DATABASE = [
  "Меню: 1С:Предприятие",
  "Да",
  "Создание новой базы",
  NEXT,
  "Без конфигурации",
  NEXT,
  "Имя: Учеба",
  "На данном компьютере",
  NEXT,
  NEXT,
  "Готово",
];

export function platformStep(system: System): string {
  const { catalog, unpack, lost, broken } = platforms[system.os];
  const database =
    chain(DATABASE) +
    note(
      "Список баз не пуст: вместо «Да» нажмите «Добавить…». Запишите каталог базы: он нужен при удалении.",
    ) +
    chain(["Конфигуратор", "Конфигурация", "Открыть конфигурацию"]) +
    note("Увидите дерево: Общие, Справочники, Документы.");
  const steps = list([
    {
      icon: "mail",
      title: "Анкета, архив из письма за сутки",
      content: text(link(catalog, "Учебная 1С")) + (lost === undefined ? "" : help(lost)),
    },
    {
      icon: "box",
      title: "Поставьте",
      content: unpack(system) + (broken === undefined ? "" : help(broken)),
    },
    { icon: "tree", title: "Создайте базу Учеба", content: database },
  ]);
  return pressedOn(system, "step-4") + steps;
}

const moduleStep: Step = {
  icon: "code",
  title: "Общий модуль",
  content:
    chain(["Общие", "Общие модули", ADD]) +
    text(`Имя ${MODULE_NAME}, вставьте common-module.bsl`) +
    chain(["Свойства справа", "Клиент"]) +
    note("«Сервер» уже отмечен."),
};

const documentStep: Step = {
  icon: "tree",
  title: "Документ с формой",
  content:
    chain(["Документы", ADD, "Имя: ЗаказПокупателя", "Данные", "Реквизиты", ADD]) +
    text(
      `Два реквизита, свойства справа: ${nameHtml("АдресДоставки")}, тип Строка, длина 100; ${nameHtml("Самовывоз")}, тип Булево`,
    ) +
    chain(["Формы", ADD, "Форма документа", "Готово"]),
};

const eventStep: Step = {
  icon: "checks",
  title: "Модуль и событие формы",
  content:
    text("Внизу окна формы откройте «Модуль», вставьте form-module.bsl") +
    chain(["Вкладка «Форма»", "Дважды «Форма» в списке", "Поиск справа"]) +
    text(`Наберите ${nameHtml("ПередЗаписью")}, в первой строке:`) +
    chain(["Лупа", "Создать на клиенте", "OK"]) +
    note("Код выделится. Не печатайте, иначе сотрете."),
};

export function formStep(system: System): string {
  const [update, start] = system.os === "mac" ? ["Fn+F7", "Fn+F5"] : ["F7", "F5"];
  const check: Step = {
    icon: "terminal",
    title: "Запустите и проверьте",
    content:
      chain([update, "Принять", start]) +
      chain(["Заказ покупателя", "Создать", "Адрес не заполняйте", "Провести"]) +
      note("Заказ проведется, внизу появится сообщение о пустом адресе. С самовывозом его нет.") +
      help("«Переменная не определена»: проверьте имя модуля и флажок «Клиент»."),
  };
  const files: Step = {
    icon: "terminal",
    title: "Откройте два файла",
    content: typed(system, [`cd ${system.folder}`, "code common-module.bsl form-module.bsl"]),
  };
  return pressedOn(system, "step-5") + list([files, moduleStep, documentStep, eventStep, check]);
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
    lost: "Архив не найден: сохраните его в папку загрузок, повторите.",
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
  windows: String.raw`$HOME\onec-start\onec-ai-guide-site\examples\order-address\common-module.bsl`,
  mac: "~/onec-start/onec-ai-guide-site/examples/order-address/common-module.bsl",
  debian: "~/onec-start/onec-ai-guide-site/examples/order-address/common-module.bsl",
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

const KEPT: Record<Os, string> = {
  windows: "Учебную 1С: Параметры, Приложения. Папку базы удалите отдельно.",
  mac: "Удаление учебной 1С не нашли. Папку базы удалите сами, каталог записали в шаге 4.",
  debian:
    "Учебную 1С: в окне ответьте «Да». Папку базы удалите сами, каталог записали в шаге 4. Папки ~/.1C и ~/.1cv82 остаются: они общие с другими версиями 1С.",
};

/** Where Claude Code keeps its settings. */
const SETTINGS: Record<Os, string> = {
  windows: String.raw`$env:<wbr>USERPROFILE<wbr>\.claude`,
  mac: "~/.claude",
  debian: "~/.claude",
};

const GONE = "этой программы уже нет, пропустите строку.";

const REMOVAL_ERRORS: Record<Os, readonly string[]> = {
  windows: ["Файл занят: закройте VS\u00A0Code и 1С.", `Программа не найдена: ${GONE}`],
  mac: [`Команда не найдена: ${GONE}`],
  debian: [`Команда не найдена: ${GONE}`],
};

/** The traces of the course first; a program only goes when the reader installed it for the course. */
export function removal(system: System): string {
  const byHand = system.os === "mac" ? text("VS\u00A0Code из Applications в Корзину.") : "";
  return (
    typed(system, system.typed.remove) +
    text("Только если ставили для курса:") +
    typed(system, system.typed.removePrograms) +
    byHand +
    text(KEPT[system.os]) +
    (system.typed.removeOnec.length === 0 ? "" : typed(system, system.typed.removeOnec)) +
    note(
      `Настройки <code>${SETTINGS[system.os]}</code> остаются. EDT удалите через его «Установщик».`,
    ) +
    help(...REMOVAL_ERRORS[system.os])
  );
}

// The notes and the sources of the phone deck, which the pages do not carry in their HTML:
// inline they would push phone.html past the 20 000 bytes that every file of the deck keeps to.
// deck.js reads the same names as with notes.js: `sources` and `slideNotes`. The deck spans two
// pages, so the script picks the notes of the page it runs on by the address of that page.
const sources = {
  twelve: ["12 Factors: код в git", "https://12factor.net/codebase"],
  gitconverter: [
    "GitConverter: выгрузка в файлы",
    "https://github.com/1C-Company/GitConverter#readme",
  ],
  dump1cdn: [
    "1C:DN: выгрузка конфигурации в файлы",
    "https://1c-dn.com/1c_enterprise/dumping_and_restoring_configuration_files/",
  ],
  gitignore: ["Git: файл .gitignore", "https://git-scm.com/docs/gitignore"],
  githubFlow: ["GitHub flow", "https://docs.github.com/en/get-started/using-github/github-flow"],
  doraSmall: [
    "DORA: маленькие изменения",
    "https://dora.dev/capabilities/working-in-small-batches/",
  ],
  googleSmall: [
    "Google: маленькие изменения",
    "https://google.github.io/eng-practices/review/developer/small-cls.html",
  ],
  googleReview: [
    "Google: стандарт ревью",
    "https://google.github.io/eng-practices/review/reviewer/standard.html",
  ],
  doraCI: ["DORA: непрерывная интеграция", "https://dora.dev/capabilities/continuous-integration/"],
  npmScripts: ["npm: скрипты package.json", "https://docs.npmjs.com/cli/v11/using-npm/scripts"],
  std418: [
    "Стандарт 1С 418: сообщение пользователю",
    "https://its.1c.ru/db/v8std/content/418/hdoc",
  ],
  std761: ["Стандарт 1С 761: тексты через НСтр", "https://its.1c.ru/db/v8std/content/761/hdoc"],
  std629: [
    "Стандарт 1С 629: код на стороне клиента",
    "https://its.1c.ru/db/v8std/content/629/hdoc",
  ],
  std630: ["Стандарт 1С 630: экспортные процедуры", "https://its.1c.ru/db/v8std/content/630/hdoc"],
  bslDoc: [
    "BSL Language Server: документация",
    "https://github.com/1c-syntax/bsl-language-server/blob/develop/docs/index.md",
  ],
  bslDeprecated: [
    "BSL LS: правило DeprecatedMessage",
    "https://github.com/1c-syntax/bsl-language-server/blob/develop/docs/diagnostics/DeprecatedMessage.md",
  ],
  prettier: ["Prettier", "https://prettier.io/docs/"],
  edtFormat: ["1C:EDT: форматирование", "https://its.1c.ru/db/edtdoc/content/10516/hdoc"],
  eslintConsole: ["ESLint: правило no-console", "https://eslint.org/docs/latest/rules/no-console"],
  icu: ["ICU MessageFormat", "https://unicode-org.github.io/icu/userguide/format_parse/messages/"],
  yaxunit: ["YAxUnit: README", "https://github.com/bia-technologies/yaxunit"],
  oneunit: ["OneUnit: README", "https://github.com/oscript-library/OneUnit"],
  vitest: ["Vitest: документация", "https://vitest.dev/guide/"],
  naparnikPortal: ["Портал 1С: 1С:Напарник", "https://portal.1c.ru/applications/1C-Second-Pilot"],
  naparnikStart: ["code.1c.ai: как подключить", "https://code.1c.ai/easystart/"],
  naparnikPrice: ["1C: информационный выпуск 35186", "https://1c.ru/news/info.jsp?id=35186"],
  naparnikAgreement: [
    "code.1c.ai: пользовательское соглашение",
    "https://code.1c.ai/user_agreement/",
  ],
  copilot: ["GitHub Copilot: планы", "https://docs.github.com/en/copilot/get-started/plans"],
} satisfies Record<string, readonly [title: string, url: string]>;

/** One slide note: the keys of its sources and the text for the speaker. */
interface PhoneNote {
  refs: (keyof typeof sources)[];
  text: string;
}

const handsOnNotes: PhoneNote[] = [
  {
    text: "Колода проходит одну задачу дважды: сначала руками, затем с ассистентом. Ручной этап повторяет будничную практику разработки на 1С: файлы в git, короткая ветка, проверки, тесты. 25.12.2026 весь путь примера прогнан: формат, линтер и тест на Mac, проверки и тесты на учебной платформе 8.5.4.2072. Факты о практиках и о Напарнике взяты из открытых источников и сверены 25.12.2026.",
    refs: ["twelve", "doraSmall"],
  },
  {
    text: "Слайд раскладывает задачу на восемь шагов: задачу ставят, правку делают в базе, конфигурацию выгружают в файлы, файлы кладут в короткую ветку, прогоняют формат и линтер, проверяют автотестом, смотрит ревью, а готовая конфигурация загружается обратно в 1С. Дальше слайды идут в этом же порядке, и каждый шаг — одна небольшая правка, которую легко проверить.",
    refs: ["githubFlow", "twelve", "doraSmall"],
  },
  {
    text: "Телефон — строковый реквизит документа, он появляется в файле документа. Для читателя с TypeScript это поле phone: string у класса Order: имя живёт в одном месте и в описании, и в коде. Файл документа — XML, его можно хранить в git и смотреть в диффе.",
    refs: ["twelve", "gitconverter"],
  },
  {
    text: "Форма — тоже файл: в примере это Form.xml из выгрузки Конфигуратора. Элемент формы привязан к реквизиту документа; в веб-интерфейсе так же ведёт себя input, связанный с order.phone. Изменения формы видно в диффе двух XML-файлов.",
    refs: ["dump1cdn", "gitconverter"],
  },
  {
    text: "Стандарты 1С: в форме остаётся логика формы, общий код уносят в общие модули, экспортные процедуры в модулях формы не размещают. Правило — одна экспортная функция двух аргументов: её легко прочитать на ревью и проверить тестом. Пара в TypeScript — чистая функция в отдельном модуле.",
    refs: ["std629", "std630"],
  },
  {
    text: "Стандарт 1С № 418: применять Сообщить не следует, в управляемом приложении используют СообщениеПользователю. Сообщение видно пользователю и не мешает штатной записи. Пара в TypeScript: не отладочный console.log, а уведомление на экране. Текст сообщения написан через НСтр по стандарту 761: линтер этого не требует — про это слайд 9.",
    refs: ["std418", "std761", "eslintConsole"],
  },
  {
    text: "Конфигурация 1С живёт в базе: для git её выгружают командой Конфигуратора /DumpConfigToFiles и загружают обратно /LoadConfigFromFiles, так же делает инструмент GitConverter от «1С». Служебные файлы выгрузки в git не кладут, как node_modules. На одну задачу заводят короткую ветку с небольшой правкой.",
    refs: ["gitconverter", "dump1cdn", "gitignore", "doraSmall"],
  },
  {
    text: "У BSL Language Server есть команда format, она переставляет текст модулей, как prettier --write. В стабильной версии 1.0.7 команда format тоже есть, но на этом примере падает, поэтому check/core.ts закрепляет предрелиз 1.1.0-rc.11. 25.12.2026 формат и линтер прогнаны на этом примере: замечаний нет. На учебной платформе 8.5.4.2072 модули и конфигурацию тоже проверили без замечаний. 1C:EDT не форматирует модули сама при открытии и при сохранении — это отличие от formatOnSave в редакторе кода.",
    refs: ["bslDoc", "prettier", "edtFormat"],
  },
  {
    text: "Правило DeprecatedMessage повторяет стандарт 1С № 418: оно находит Сообщить и предлагает замену. Отсутствие НСтр из стандарта 761 остаётся вне правил линтера: в примере текст сообщения обернули НСтр руками, линтер этого не требует. С ESLint та же история: без отдельного правила i18n склейка строк не ошибка.",
    refs: ["bslDeprecated", "std418", "std761", "icu", "eslintConsole"],
  },
  {
    text: "Код конфигурации тестирует YAxUnit, скрипты OneScript — OneUnit. Ожидания лежат в cases.json: телефон и адрес, 16 наборов; 25.12.2026 тест прошёл все 16 случаев, а YAxUnit на учебной платформе дал 18 из 18. Автотест повторяет только проверку условия в общем модуле — Истина или Ложь; форму, текст сообщения и то, что проведение не блокируется, проверяет человек. Сломать правило — и тест сообщит о расхождении: самопроверка check.ts --self-test уронила формат, линтер и тест на испорченной копии, как красный тест Vitest.",
    refs: ["yaxunit", "oneunit", "vitest"],
  },
  {
    text: "Одна команда вида npm run check собирает формат, линтер и тесты; в примере это check.ts, и 25.12.2026 он прошёл без замечаний. Дальше смотрит человек: изменение одобряют, когда оно делает код лучше, а не когда оно идеально. Та же команда должна работать в CI, но проверку на GitHub здесь запускают вручную, и прогона CI на GitHub ещё не было. На учебной платформе 8.5.4.2072 уже проверено: загрузка и выгрузка, YAxUnit 18 из 18, сообщение «Нет телефона». В общую ветку вливаются не реже раза в день, а красную сборку чинят первой.",
    refs: ["npmScripts", "googleReview", "doraCI"],
  },
];

const withAiNotes: PhoneNote[] = [
  {
    text: "Ассистент получает то же задание дословно и состояние до правок — папку start/. Задание намеренно маленькое: чем меньше изменение, тем проще его проверить человеку. Про размер изменения стандарты «1С» в открытых текстах молчат; мировая практика советует небольшие правки. Текст задания на слайде не правят: исправленный вариант стоит рядом, на третьем слайде этой страницы.",
    refs: ["doraSmall", "googleSmall"],
  },
  {
    text: "25.12.2026 ассистент получил текст задания со слайда дословно и только выгрузку start/. Написал 4 файла, добавил 74 строки, убрал 5: реквизит «Телефон» (строка, 20), поле InputField на форму, функцию в общем модуле, вызов и сообщение в ПередЗаписью; проверку адреса переписал из раннего Возврат в два независимых Если. Проверка — node examples/order-phone/check.ts --dir <его выгрузка>: формат совпал, линтер без замечаний, тест упал — в задании имя функции не названо, ассистент придумал своё НужноПредупреждениеБезТелефона. Линтер о имени молчит: он не знает замысла задания; поймал тест.",
    refs: ["npmScripts", "yaxunit"],
  },
  {
    text: "Человек переименовал функцию в двух файлах — после этого тест прошёл все 16 случаев. На учебной платформе 8.5.4.2072: загрузка, CheckModules и CheckConfig без ошибок (и до переименования, и после), YAxUnit 18 из 18 — тот же набор: 9 тестов в клиенте и 9 на сервере; проведение заказа руками в форме на этом варианте не прогонялось. Слайд предлагает исправленный вариант задания: исходный текст оставлен как есть, рядом вариант с именем НужноПредупреждениеОТелефоне и условиями приёмки — предупреждать только при проведении и пустом телефоне, не мешая записи. Вывод: имя функции и условия приёмки пишите в задании.",
    refs: ["npmScripts", "yaxunit", "googleReview"],
  },
  {
    text: "Самовывоз в выгрузку добавлял другой прогон ИИ: в XML формы он написал CheckBox вместо CheckBoxField — пропущено одно слово, Field. Загрузка прошла молча: файл оставался корректным XML, а линтер смотрит модули, а не XML формы. Ошибку нашли, открыв форму в 1С: галочка самовывоза не появилась. Поэтому результат работы ИИ принимают ревью и тестами, а не самим фактом сохранённого файла.",
    refs: ["googleReview", "githubFlow"],
  },
  {
    text: "Человек прогоняет в форме три состояния: телефон — без сообщений; телефона нет — сообщение, которое не мешает проведению; черновик — без сообщений. 25.12.2026 на учебной платформе так и вышло: без телефона — сообщение «Нет телефона», с телефоном — без сообщения. Автотест повторяет только проверку условия в общем модуле — Истина или Ложь; форму, текст сообщения и то, что проведение не блокируется, проверяет человек. Так проверяли готовое решение config/; вариант ассистента в форме не проводили. Ни ручную проверку, ни автотест ИИ за человека не принимает.",
    refs: ["yaxunit"],
  },
  {
    text: "1С:Напарник — ассистент в среде 1C:EDT: создаёт и изменяет объекты конфигурации прямо в EDT; плагин входит в комплект 1C:EDT 2025.1 и новее, нужны Java 17, интернет, аккаунт 1С:ИТС и ключ (токен) с портала. До 01.02.2027 — без дополнительной оплаты для владельцев аккаунта 1С:ИТС; что будет дальше — не объявлено. Вне EDT остаётся публичный API: платно, от 2 000 ₽ в месяц за пользователя, бета с 01.12.2026. Содержание уходит на серверы 1С, соглашение даёт «1С-Софт» лицензию на переданные тексты и модули; считается ли бесплатная учебная платформа основной поставкой — не найдено. Напарника мы не устанавливали и не запускали; всё это тексты 1С, сверены 25.12.2026.",
    refs: ["naparnikPortal", "naparnikStart", "naparnikPrice", "naparnikAgreement", "copilot"],
  },
  {
    text: "Что проверено и что нет на 25.12.2026. На учебной платформе 8.5.4.2072: загрузка config/ и start/ из файлов, проверка модулей и конфигурации без замечаний, обратная выгрузка без разницы, YAxUnit 18 из 18; заказ без телефона проводится с сообщением «Нет телефона», с телефоном — без сообщения. Формат, линтер и тест OneScript прогнаны check.ts. Не запускали 1С:EDT, OneUnit, 1С:Напарника и сценарные тесты интерфейса; прогона CI на GitHub ещё не было. Запуск Напарника без 1С:ИТС не подтверждён, его тексты сверены 25.12.2026.",
    refs: ["gitconverter", "naparnikAgreement", "bslDoc"],
  },
];

/** The page name of the deck's second page, without the extension; the first page is phone.html. */
const AI_PAGE = "phone-ai";

/** Hosts may serve clean URLs without `.html`, so compare the page name without the extension. */
function pageName(pathname: string): string {
  return (pathname.split("/").pop() ?? "").replace(/\.html$/u, "");
}

const slideNotes: PhoneNote[] =
  pageName(location.pathname) === AI_PAGE ? withAiNotes : handsOnNotes;

// deck.js reads the same top-level bindings; check that the notes of this page point to known sources.
slideNotes.forEach((note) => {
  note.refs.forEach((key) => {
    if (!(key in sources)) throw new Error(`phone-notes.js: unknown source ${key}`);
  });
});

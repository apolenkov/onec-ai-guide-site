// The notes and the sources of the phone deck, which the pages do not carry in their HTML:
// inline they would push phone.html past the 20 000 bytes that every file of the deck keeps to.
// deck.js reads the same names as with notes.js: `sources` and `slideNotes`. The deck spans three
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
  edtFormat: ["1C:EDT: форматирование", "https://its.1c.ru/db/edtdoc/content/10516/hdoc"],
  yaxunit: ["YAxUnit: README", "https://github.com/bia-technologies/yaxunit"],
  oneunit: ["OneUnit: README", "https://github.com/oscript-library/OneUnit"],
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
    text: "Слайд показывает весь путь одной задачи в восемь шагов: от просьбы заказчика до выпуска. Шаги 5, 6 и 7 — ворота: без проверки машиной, проверки кода и проверки в 1С правку в общую не помещают. Сайт сам следит за шагом 5 и замечаниями, отметки шагов 6 и 7 сверяет выпускающий. Строка внизу говорит, куда задача возвращается, если шаг не прошёл.",
    refs: ["githubFlow", "twelve", "doraSmall"],
  },
  {
    text: "Двенадцать слов, которые встретятся дальше, переведены с языка сайта команды на язык 1С: там, где Git говорит «ветка», разработчик 1С понимает «своя копия конфигурации под одну задачу». Третья колонка честно говорит, где точной пары нет: это не синонимы, это разные инструменты.",
    refs: ["githubFlow", "twelve"],
  },
  {
    text: "Телефон — строковый реквизит документа, он появляется в файле документа. Имя живёт в одном месте: и форма, и код видят его как Объект.Телефон. Файл документа — XML, его можно хранить в git и смотреть в диффе.",
    refs: ["twelve", "gitconverter"],
  },
  {
    text: "Форма — тоже файл: в примере это Form.xml из выгрузки Конфигуратора. Элемент формы привязан к реквизиту документа. Изменения формы видно в сравнении двух XML-файлов.",
    refs: ["dump1cdn", "gitconverter"],
  },
  {
    text: "Стандарты 1С: в форме остаётся логика формы, общий код уносят в общие модули, экспортные процедуры в модулях формы не размещают. Правило — одна экспортная функция двух аргументов: её легко прочитать при проверке кода и проверить тестом.",
    refs: ["std629", "std630"],
  },
  {
    text: "Стандарт 1С № 418: применять Сообщить не следует, в управляемом приложении используют СообщениеПользователю. Сообщение видно пользователю и не мешает штатной записи. Текст сообщения написан через НСтр по стандарту 761: линтер (программа, которая ищет ошибки в тексте модулей) этого не требует — об этом второй слайд страницы проверок.",
    refs: ["std418", "std761"],
  },
  {
    text: "Конфигурация 1С живёт в базе: для git её выгружают командой Конфигуратора /DumpConfigToFiles и загружают обратно /LoadConfigFromFiles, так же делает инструмент GitConverter от «1С». Служебные файлы выгрузки в git не кладут. На одну задачу заводят короткую ветку с небольшой правкой.",
    refs: ["gitconverter", "dump1cdn", "gitignore", "doraSmall"],
  },
];

const checksNotes: PhoneNote[] = [
  {
    text: "У BSL Language Server есть команда format, она переставляет текст модулей. В стабильной версии 1.0.7 команда format тоже есть, но на этом примере падает, поэтому check/core.ts закрепляет предрелиз 1.1.0-rc.11. 25.12.2026 формат и линтер прогнаны на этом примере: замечаний нет. На учебной платформе 8.5.4.2072 модули и конфигурацию тоже проверили без замечаний. 1C:EDT не форматирует модули сама при открытии и при сохранении — это отличие от formatOnSave в редакторе кода.",
    refs: ["bslDoc", "edtFormat"],
  },
  {
    text: "Правило DeprecatedMessage повторяет стандарт 1С № 418: оно находит Сообщить и предлагает замену. Отсутствие НСтр из стандарта 761 остаётся вне правил линтера: в примере текст сообщения обернули НСтр руками, линтер этого не требует.",
    refs: ["bslDeprecated", "std418", "std761"],
  },
  {
    text: "Код конфигурации тестирует YAxUnit, скрипты OneScript — OneUnit. Ожидания лежат в cases.json: телефон и адрес, 16 наборов; 25.12.2026 тест прошёл все 16 случаев, а YAxUnit на учебной платформе дал 18 из 18. Автотест повторяет только проверку условия в общем модуле — Истина или Ложь; форму, текст сообщения и то, что проведение не блокируется, проверяет человек. Сломать правило — и тест сообщит о расхождении: самопроверка check.ts --self-test уронила формат, линтер и тест на испорченной копии.",
    refs: ["yaxunit", "oneunit"],
  },
];

const withAiNotes: PhoneNote[] = [
  {
    text: "Тот же путь из восьми шагов, только к каждому шагу добавлен ассистент: он делает черновики быстрее, читает чужой код первым и объясняет упавшую проверку. Строки «Кто» и «Что делает» повторяют слайд 2 ручной колоды. Быстрее не значит быстрее через ворота: без шагов 5, 6 и 7 правка всё равно не попадает в общую конфигурацию, и решает человек.",
    refs: ["googleReview", "githubFlow"],
  },
  {
    text: "Ассистент получает то же задание дословно и состояние до правок — папку start/. Задание намеренно маленькое: чем меньше изменение, тем проще его проверить человеку. Про размер изменения стандарты «1С» в открытых текстах молчат; мировая практика советует небольшие правки. Текст задания на слайде не правят: исправленный вариант стоит рядом, на четвёртом слайде этой страницы.",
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
    text: "Самовывоз в выгрузку добавлял другой прогон ИИ: в XML формы он написал CheckBox вместо CheckBoxField — пропущено одно слово, Field. Загрузка прошла молча: файл оставался корректным XML, а линтер смотрит модули, а не XML формы. Ошибку нашли, открыв форму в 1С: галочка самовывоза не появилась. Поэтому результат работы ИИ принимают проверкой кода и тестами, а не самим фактом сохранённого файла.",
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
    text: "Что проверено и что нет на 25.12.2026. На учебной платформе 8.5.4.2072: загрузка config/ и start/ из файлов, проверка модулей и конфигурации без замечаний, обратная выгрузка без разницы, YAxUnit 18 из 18; заказ без телефона проводится с сообщением «Нет телефона», с телефоном — без сообщения. Формат, линтер и тест OneScript прогнаны check.ts. Не запускали 1С:EDT, OneUnit, 1С:Напарника и сценарные тесты интерфейса. Проверки на GitHub идут сами в каждом запросе на слияние эталона onec-order-reference; файлы примера курса проверяют командой руками. Запуск Напарника без 1С:ИТС не подтверждён, его тексты сверены 25.12.2026.",
    refs: ["gitconverter", "naparnikAgreement", "bslDoc"],
  },
];

/** The page names of the deck's pages after the first; the first page is phone.html. */
const NOTES_BY_PAGE: Record<string, PhoneNote[]> = {
  "phone-checks": checksNotes,
  "phone-ai": withAiNotes,
};

/** Hosts may serve clean URLs without `.html`, so compare the page name without the extension. */
function pageName(pathname: string): string {
  return (pathname.split("/").pop() ?? "").replace(/\.html$/u, "");
}

const slideNotes: PhoneNote[] = NOTES_BY_PAGE[pageName(location.pathname)] ?? handsOnNotes;

// deck.js reads the same top-level bindings; check that the notes of this page point to known sources.
slideNotes.forEach((note) => {
  note.refs.forEach((key) => {
    if (!(key in sources)) throw new Error(`phone-notes.js: unknown source ${key}`);
  });
});

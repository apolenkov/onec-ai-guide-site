# ИИ в разработке 1С

_A public guide in Russian on AI in 1C:Enterprise development. Its links, downloads and examples are checked before every merge, and one of its business rules is written and tested in the 1C language. [English summary](#in-english)._

Открытое руководство для команд 1С: где ИИ помогает на пути задачи от заявки до сопровождения, как выбрать инструмент при ограничениях на данные и как проверить результат. Темы: 1С:Напарник, EDT и Конфигуратор, хранилище и Git, BSL Language Server, YAxUnit и Vanessa Automation, выпуск и восстановление базы, метрики.

**Сайт:** [https://apolenkov.github.io/onec-ai-guide-site/](https://apolenkov.github.io/onec-ai-guide-site/)

## Пример: заказ без адреса доставки

**Запрос.** Менеджер просит предупреждать о пустом адресе доставки при проведении заказа.

**Решение — предупреждение без подтверждения.** При проведении из формы заказа система показывает сообщение о пустом адресе и продолжает обычное проведение без дополнительного ответа пользователя. При заполненном адресе и при записи черновика сообщения нет. Остальные проверки записи, проведения и прав действуют как прежде.

Базовые сценарии относятся к заранее записанному непроведенному заказу, у которого выполнены остальные условия проведения. Пустая строка и строка из обычных пробелов считаются пустым адресом. Проверка почтовой корректности адреса в этот пример не входит.

**Ожидаемый результат.**

| Адрес    | Действие менеджера | Что делает 1С                                    |
| -------- | ------------------ | ------------------------------------------------ |
| Заполнен | Провести           | Проводит заказ без предупреждения                |
| Пустой   | Провести           | Предупреждает и проводит заказ без подтверждения |
| Любой    | Записать черновик  | Сохраняет черновик без предупреждения            |

Если ИИ предложит обязательное подтверждение или запрет только из-за пустого адреса, это нарушит строку «Пустой, провести». Строки таблицы и политика `warning-only` записаны в [`examples/order-address/cases.json`](examples/order-address/cases.json); модульный тест сверяет файл с README. С этими строками работают два теста:

- правило на языке 1С в [`examples/order-address/`](examples/order-address/): CI выполняет OneScript-тест всех трех строк (шесть наборов входных данных, без пропусков) и статический анализ трех файлов в BSL Language Server;
- учебный пример на [странице практики](https://apolenkov.github.io/onec-ai-guide-site/practice.html#experience): Playwright сверяет видимый результат и наличие предупреждения с таблицей, проверяет отсутствие кнопок подтверждения и ту же логику без JavaScript.

**Что этими проверками не доказано.** OneScript выполняет только функцию `НужноПредупреждение`, Playwright — браузерную модель. Форма, сообщение, запись, проведение и движения на платформе 1С здесь не выполняются. Для них нужен отдельный протокол на конкретной конфигурации. Имена метаданных в BSL иллюстративные; проведение из списка, программный вызов, обмен и команда «Провести и закрыть» требуют отдельной приёмки, если включены в задачу.

![Учебная карточка заказа: пустой адрес — предупреждение и проведение без подтверждения; заполненный адрес — проведение без предупреждения; черновик — запись без предупреждения](docs/media/demo.gif)

## С чего начать

- [Семь этапов: от заявки до сопровождения](https://apolenkov.github.io/onec-ai-guide-site/journey.html): что готовит ИИ и что решает человек на примере одного заказа.
- [Как выбрать вариант работы с ИИ](https://apolenkov.github.io/onec-ai-guide-site/docs/decision.html): какие сведения собрать и как сравнить варианты.
- [Задания для ИИ и глубина проверок](https://apolenkov.github.io/onec-ai-guide-site/docs/team-patterns.html): хранилище или Git, ревью, проверки.
- [Кейсы и бенчмарки](https://apolenkov.github.io/onec-ai-guide-site/docs/evidence.html): опубликованные замеры и чем они ограничены.

## Печатные материалы

[Как выбрать вариант работы с ИИ](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261223-2/decision.pdf) · [Кто за что отвечает](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261223-2/operating-model.pdf) · [Презентация для директора](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261223-2/briefing.pdf) · [Архивная схема](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261223-2/knowledge-map.pdf)

## In English

A public guide, in Russian, for teams that build on 1C:Enterprise. It maps where AI assistants help across the delivery lifecycle (requirements, design, code, review, tests, delivery, support), how to choose a tool when source code and data access are restricted, and how to measure the result. The site is static HTML published with GitHub Pages. Before a merge the maintainer runs script lint, HTML validation, unit tests of the checks, internal link and anchor checks, a comparison of the pages with their build from the course sources, a comparison of each PDF with the full text of its HTML and listed dated facts, and Playwright scenarios for the interactive order example and navigation. The order rule is also written in the 1C language in `examples/order-address/`: CI runs its test with OneScript and checks the code with BSL Language Server. The code and build files are MIT-licensed. The text, downloads and the JSON and YAML files with data of the guide are CC BY 4.0 (see `LICENSE` and `LICENSE-CONTENT`).

Apart from the initial commit, every change reaches `main` through a pull request that the maintainer merges. The maintainer runs the full set of checks on the last commit before a merge and starts CI by hand when it is needed, and [REVIEW.md](REVIEW.md) sets the review rules. See "Как сделан проект".

## Проверить локально

Нужны Node.js 26, для сверки скачиваемых файлов еще `pdftotext` (poppler), для проверок сборок колод и озвучки `ffmpeg`.

```sh
npm ci
npx playwright install chromium
npm run serve   # сайт на http://127.0.0.1:4173/
npm run build:site   # собрать страницы из courses/ai-sdlc в корень репозитория
npm run check       # линтер, сборка, ссылки, скачиваемые файлы, сценарии в браузере
```

Проверка BSL выполняется отдельно от `npm run check`: `oscript examples/order-address/test.os` (OneScript 2.2.0). В CI отдельный job также запускает BSL Language Server. Успешный `npm run check` не означает выполнения проверок на платформе 1С.

Ещё один job в CI ищет секреты через [gitleaks](https://github.com/gitleaks/gitleaks) с правилами из `.gitleaks.toml`. Локально то же самое: `gitleaks dir --config .gitleaks.toml --redact .`.

## Устройство репозитория

```text
index.html, journey.html, practice.html   оглавление, семь этапов, практика (собираются из courses/)
docs/<глава>.html                         главы, каждая одной страницей; <глава>-02.html — прежние адреса частей
training/                                   презентация для директора
templates/                                  карточка задачи и журнал измерений с синтетической строкой
*.js, *.css                                 сценарии и стили страниц; тоже собираются из courses/
examples/order-address/                     правило заказа на языке 1С и его тест
scripts/                                    сборка сайта, локальный сервер, проверка ссылок и скачиваемых файлов
courses/ai-sdlc/                            исходники сайта: главы, страницы, колоды, данные, видео (README внутри)
courses/onec-learning/                      учебный курс «1С от операции до аудита»
tools/                                      общие инструменты сборки курсов: колоды, озвучка, шрифты
tests/unit/, tests/e2e/                     тесты проверок и сценарии Playwright
openspec/                                   требования к изданию
```

Как вносить правки: [CONTRIBUTING.md](CONTRIBUTING.md). Сообщить об уязвимости: [SECURITY.md](SECURITY.md).

## Как сделан проект

Каждая правка попадает в `main` через pull request. Новое требование сначала описывают в `openspec/changes/`; когда правка готова, требование переходит в `openspec/specs/`, а план удаляют. Порядок: [CONTRIBUTING.md](CONTRIBUTING.md).

Тексты, проверки и тесты готовят в том числе ИИ-агенты. Правку, которую написала модель, до слияния проверяет модель другого семейства в свежем контексте: замечания пишет ревьюер, исправляет автор. Правила ревью: [REVIEW.md](REVIEW.md).

Полный набор проверок выполняют на компьютере перед слиянием: скрипты и HTML, ссылки и якоря, сверка PDF и PowerPoint с HTML, сценарии в браузере. CI и CodeQL запускают вручную: повторять локальный прогон на каждом pull request незачем. CI нужен для проверок, которых нет в `npm run check`: правило заказа в OneScript, BSL Language Server и поиск секретов.

Решения записаны в OpenSpec-спецификациях:

- [заказ с пустым адресом](openspec/specs/onec-order-rule/spec.md): 1С показывает предупреждение и проводит заказ без подтверждения, функция решения не принимает флаг подтверждения;
- [проверки публикации](openspec/specs/publication-checks/spec.md): битая внутренняя ссылка останавливает слияние, внешние проверяет `lychee` по ручному запуску `gh workflow run links.yml`, чтобы сбой чужого сайта не останавливал слияние;
- [правило заказа на языке 1С](openspec/specs/onec-order-rule/spec.md): тест идет на OneScript без платформы 1С, выпуск закреплен и проверяется по SHA-256;
- [страницы](openspec/specs/guide-pages/spec.md): вид, меню, маршруты, печать;
- [тексты и файлы](openspec/specs/guide-publication/spec.md): источники и даты, правило выбора, скачиваемые файлы, лицензии;
- [содержание глав](openspec/specs/research-library/spec.md): чему учат главы и стандарт разработки.

Границы проверок: OneScript и BSL Language Server проверяют функцию решения и код 1С, но не запускают форму документа и не доказывают проведение заказа на платформе 1С.

Как ведутся открытые репозитории вместе с кодирующими агентами, рассказано на странице [Как я веду open source](https://apolenkov.github.io/portfolio-site/open-source/).

## Лицензия

Код и сборка распространяются по лицензии MIT, текст гайда и его данные по лицензии CC BY 4.0. Что к чему относится и текст MIT: [LICENSE](LICENSE). Полный текст CC BY 4.0: [LICENSE-CONTENT](LICENSE-CONTENT).

- **MIT:** код и сборка, то есть все файлы, кроме двух текстов лицензий, шрифтов и названного в следующем пункте. Это правило заказа на языке 1С и его тест (`examples/`), сценарии страниц (`.js`), стили (`.css`), проверки (`scripts/`), тесты (`tests/`), workflows GitHub Actions, `package.json`, `package-lock.json` и файлы настроек инструментов.
- **CC BY 4.0:** страницы HTML, документы Markdown, скачиваемые PDF и PowerPoint, изображения, шаблоны CSV, тексты курсов в `courses/` и файлы с данными гайда: `scripts/download-facts.json`, `examples/order-address/cases.json` и `courses/ai-sdlc/data/*.yaml`.
- **SIL Open Font License 1.1:** шрифты (`.woff2`): [Montserrat и полный текст лицензии](tools/fonts/montserrat/ofl.txt), [Onest и Unbounded](courses/ai-sdlc/slides/ai-in-1c-development/fonts/license.md).

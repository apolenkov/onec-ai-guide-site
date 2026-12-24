# ИИ в разработке 1С

_A public guide in Russian on AI in 1C:Enterprise development. Its internal links are checked before every merge. Its business rule is written in the 1C language; its test runs apart from `npm run check`, when the example changes. [English summary](#in-english)._

Как делают доработку 1С и что на каждом этапе берет на себя ИИ: в картинках, на одном заказе покупателя. Инструменты: 1С:Напарник и GigaChat, для установки с нуля на Mac, Windows и Debian еще Claude Code.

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

Если ИИ предложит обязательное подтверждение или запрет только из-за пустого адреса, это нарушит строку «Пустой, провести». Строки таблицы и политика `warning-only` записаны в [`examples/order-address/cases.json`](examples/order-address/cases.json); модульный тест сверяет файл с README. С этими строками работают:

- правило на языке 1С в [`examples/order-address/`](examples/order-address/): CI выполняет OneScript-тест всех трех строк (шесть наборов входных данных, без пропусков) и статический анализ трех файлов в BSL Language Server;
- этап [«Код»](https://apolenkov.github.io/onec-ai-guide-site/process/code.html) и [установка с нуля](https://apolenkov.github.io/onec-ai-guide-site/start.html): модульные тесты сверяют код и ответы терминала на страницах с файлами примера.

**Что этими проверками не доказано.** OneScript выполняет только функцию `НужноПредупреждение`; окно 1С на сайте нарисовано. Форма, сообщение, запись, проведение и движения на платформе 1С здесь не выполняются. Для них нужен отдельный протокол на конкретной конфигурации. Имена метаданных в BSL иллюстративные; проведение из списка, программный вызов, обмен и команда «Провести и закрыть» требуют отдельной приемки, если включены в задачу.

## Что на сайте

- [Стандарт разработки 1С](https://apolenkov.github.io/onec-ai-guide-site/): семь этапов одной схемой. Инструменты, кто делает и результат.
- [Процесс с ИИ](https://apolenkov.github.io/onec-ai-guide-site/ai.html): та же схема. Что делает ИИ, что решает человек и сколько времени это экономит.
- Семь этапов, от [требований](https://apolenkov.github.io/onec-ai-guide-site/process/requirements.html) до [поддержки](https://apolenkov.github.io/onec-ai-guide-site/process/support.html): что было, что ответил ИИ, что решил человек.
- [Команде](https://apolenkov.github.io/onec-ai-guide-site/team.html): что подключить к хранилищу, Конфигуратору с Git или EDT с Git и с чего начать.
- [Инфраструктура](https://apolenkov.github.io/onec-ai-guide-site/infra.html): где работает разработчик 1С и что проверить пилотом.
- [Astra Dev Platform для 1С](https://apolenkov.github.io/onec-ai-guide-site/adp.html): что купить и поставить рядом, день разработчика и пилот.
- [Цены и окупаемость](https://apolenkov.github.io/onec-ai-guide-site/price.html): сколько стоит ИИ за первый год и сколько часов в неделю вернут деньги.
- [Источники](https://apolenkov.github.io/onec-ai-guide-site/sources.html): откуда цифры, какой ИИ доступен из России, сколько стоит и куда уходят данные.
- С нуля на [Mac](https://apolenkov.github.io/onec-ai-guide-site/start.html), [Windows](https://apolenkov.github.io/onec-ai-guide-site/start-windows.html) и [Debian](https://apolenkov.github.io/onec-ai-guide-site/start-debian.html): от первого запуска кода 1С до задачи для ИИ. Непройденные шаги помечены; команды Windows и Debian не запускали.

## In English

A public guide, in Russian, for teams that build on 1C:Enterprise. Two pictures show the seven stages of a change (requirements, design, code, review, tests, delivery, support): the team standard without AI, and the same stages with what AI does and what a person decides. Each stage has a page with one worked scene. One page is for a team that adds AI to its way of work, one for its infrastructure, one for what stands beside Astra Dev Platform, one lists the sources, and the last in the menu, the installation from nothing, has a page for each of Mac, Windows and Debian; the commands of Windows and Debian have not been run. The site is static HTML published with GitHub Pages. Before a merge the maintainer runs script lint, HTML validation, unit tests, internal link and anchor checks, a comparison of the pages with their build from the sources, and Playwright scenarios. The order rule is written in the 1C language in `examples/order-address/`: CI runs its test with OneScript and checks the code with BSL Language Server. The code and build files are MIT-licensed. The text and the data of the example are CC BY 4.0 (see `LICENSE` and `LICENSE-CONTENT`).

Apart from the initial commit, every change reaches `main` through a pull request that the maintainer merges. The maintainer runs the full set of checks on the last commit before a merge and starts CI by hand when it is needed, and [REVIEW.md](REVIEW.md) sets the review rules. See "Как сделан проект".

## Проверить локально

Нужны Node.js 26 и [gitleaks](https://github.com/gitleaks/gitleaks): его запускает хук перед коммитом.

```sh
npm ci
npx playwright install chromium
npm run serve   # сайт на http://127.0.0.1:4173/
npm run build:site   # собрать страницы из courses/ai-sdlc в корень репозитория
npm run check       # линтер, сборка, ссылки, тесты, сценарии в браузере
```

Проверка BSL выполняется отдельно от `npm run check`: `oscript examples/order-address/test.os` (OneScript 2.2.0). Она нужна при правке `examples/order-address/`. В CI отдельный job также запускает BSL Language Server. Успешный `npm run check` не означает выполнения проверок на платформе 1С.

Секреты ищут хук перед коммитом и отдельный job в CI, с правилами из `.gitleaks.toml`. Все файлы сразу: `gitleaks dir --config .gitleaks.toml --redact .`.

## Устройство репозитория

```text
index.html, ai.html, process/, start*.html, team.html, infra.html, adp.html, price.html, sources.html  страницы сайта, собираются из courses/ai-sdlc/site
styles/, *.js                                    стили и сценарии страниц, тоже из сборки
journey.html, practice.html, docs/, templates/,
training/                                        прежние адреса: каждый ведет на новую страницу
404.html                                         страница для неизвестного адреса, правится руками
examples/order-address/                          правило заказа на языке 1С и его тест
scripts/                                         команды этого сайта: сборка, локальный сервер, проверка ссылок, список адресов
courses/ai-sdlc/                                 исходники сайта (README внутри)
courses/onec-learning/                           учебный курс «1С от операции до аудита»
tools/                                           общий код не одного сайта: сборка скриптов для браузера, разбор Markdown, вид учебных курсов
tests/unit/, tests/e2e/                          тесты проверок и сценарии Playwright
openspec/                                        требования к сайту
```

Отдельный [учебный курс «1С от операции до аудита»](courses/onec-learning/README.md) — для тех, кто знакомится с 1С и хочет понять, как платформа считает остатки и проверяет отчет.

Как вносить правки: [CONTRIBUTING.md](CONTRIBUTING.md). Сообщить об уязвимости: [SECURITY.md](SECURITY.md).

## Как сделан проект

Каждая правка попадает в `main` через pull request. Новое требование сначала описывают в `openspec/changes/`; когда правка готова, требование переходит в `openspec/specs/`, а план удаляют. Порядок: [CONTRIBUTING.md](CONTRIBUTING.md).

Тексты, проверки и тесты готовят в том числе ИИ-агенты. Правку, которую написала модель, до слияния проверяет модель другого семейства в свежем контексте: замечания пишет ревьюер, исправляет автор. Правила ревью: [REVIEW.md](REVIEW.md).

Полный набор проверок выполняют на компьютере перед слиянием: скрипты и HTML, ссылки и якоря, сверка страниц со сборкой, сценарии в браузере. CI запускают вручную: повторять локальный прогон на каждом pull request незачем. Workflow CodeQL отключён на GitHub и запускается только после включения (`gh workflow enable codeql.yml`, затем `gh workflow run codeql.yml`). CI нужен для проверок, которых нет в `npm run check`: правило заказа в OneScript, BSL Language Server и поиск секретов.

Решения записаны в OpenSpec-спецификациях:

- [правило заказа](openspec/specs/onec-order-rule/spec.md): 1С предупреждает о пустом адресе и проводит заказ без подтверждения; тест идет на OneScript без платформы 1С;
- [страницы](openspec/specs/guide-pages/spec.md): процесс, этапы, установка, вид и доступность;
- [тексты и источники](openspec/specs/guide-publication/spec.md): что считать фактом, что помечать, лицензии;
- [проверки публикации](openspec/specs/publication-checks/spec.md): сборка, ссылки, прежние адреса. Внешние ссылки проверяет `lychee` по ручному запуску `gh workflow run links.yml`, чтобы сбой чужого сайта не останавливал слияние.

Границы проверок: OneScript и BSL Language Server проверяют функцию решения и код 1С, но не запускают форму документа и не доказывают проведение заказа на платформе 1С.

Как ведутся открытые репозитории вместе с кодирующими агентами, рассказано на странице [Как я веду open source](https://apolenkov.github.io/portfolio-site/open-source/).

## Лицензия

Код и сборка распространяются по лицензии MIT, тексты и данные примера по лицензии CC BY 4.0. Что к чему относится и текст MIT: [LICENSE](LICENSE). Полный текст CC BY 4.0: [LICENSE-CONTENT](LICENSE-CONTENT).

- **MIT:** код и сборка, то есть все файлы, кроме двух текстов лицензий и названного в следующем пункте. Это правило заказа на языке 1С и его тест (`examples/`), сценарии страниц (`.js`), стили (`.css`), проверки (`scripts/`), тесты (`tests/`), workflows GitHub Actions, `package.json`, `package-lock.json` и файлы настроек инструментов.
- **CC BY 4.0:** страницы HTML, документы Markdown, PDF и PowerPoint прежних выпусков, тексты страниц в `courses/` и строки примера `examples/order-address/cases.json`.

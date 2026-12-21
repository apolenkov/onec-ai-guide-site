# ИИ в разработке 1С

_A public guide in Russian on AI in 1C:Enterprise development. CI checks its links, downloads and examples, and one of its business rules is written and tested in the 1C language. [English summary](#in-english)._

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

- [Карта этапов разработки](https://apolenkov.github.io/onec-ai-guide-site/journey.html): семь этапов от требований до сопровождения.
- [Как выбрать подход](https://apolenkov.github.io/onec-ai-guide-site/docs/decision.html): какие сведения собрать и как сравнить варианты.
- [Как организовать разработку 1С с ИИ](https://apolenkov.github.io/onec-ai-guide-site/docs/team-patterns.html): хранилище или Git, ревью, проверки.
- [Кейсы и ограничения](https://apolenkov.github.io/onec-ai-guide-site/docs/evidence.html): опубликованные замеры и чем они ограничены.

## Печатные материалы

[Сравнение вариантов](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261219/decision.pdf) · [Порядок работы](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261219/operating-model.pdf) · [Презентация](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261219/briefing.pdf) · [Архивная карта](https://github.com/apolenkov/onec-ai-guide-site/releases/download/guide-pdf-20261219/knowledge-map.pdf)

## In English

A public guide, in Russian, for teams that build on 1C:Enterprise. It maps where AI assistants help across the delivery lifecycle (requirements, design, code, review, tests, delivery, support), how to choose a tool when source code and data access are restricted, and how to measure the result. The site is static HTML published with GitHub Pages. Every pull request runs script lint, HTML validation, unit tests of the checks, internal link and anchor checks, a comparison of the pages with their build from the course sources, a comparison of each PDF with the full text of its HTML and listed dated facts, and Playwright scenarios for the interactive order example and navigation. The order rule is also written in the 1C language in `examples/order-address/`: CI runs its test with OneScript and checks the code with BSL Language Server. The code and build files are MIT-licensed. The text, downloads and the JSON and YAML files with data of the guide are CC BY 4.0 (see `LICENSE` and `LICENSE-CONTENT`).

Apart from the initial commit, every change reaches `main` through a pull request that the maintainer merges. CI runs on each pull request, and [REVIEW.md](REVIEW.md) sets the review rules. See "Как сделан проект".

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
index.html, journey.html, practice.html   карта курса, карта этапов, практика (собираются из courses/)
docs/<глава>.html, <глава>-02.html         главы; -02 и -03 — следующие части той же главы
training/                                   презентация для директора
templates/                                  карточка задачи и журнал измерений с синтетической строкой
*.js, *.css                                 сценарии и стили страниц; тоже собираются из courses/
examples/order-address/                     правило заказа на языке 1С и его тест
scripts/                                    сборка сайта, локальный сервер, проверка ссылок и скачиваемых файлов
courses/ai-sdlc/                            исходники сайта: главы, страницы, колоды, данные, видео (README внутри)
courses/onec-learning/                      учебный курс «1С от операции до аудита»
tools/                                      общие инструменты сборки курсов: колоды, озвучка, шрифты
tests/unit/, tests/e2e/                     тесты проверок и сценарии Playwright
openspec/                                   требования к изданию и принятые изменения
```

Как вносить правки: [CONTRIBUTING.md](CONTRIBUTING.md). Сообщить об уязвимости: [SECURITY.md](SECURITY.md).

## Как сделан проект

На коммите `07e3d8b` (2026-12-06) все коммиты в `main`, кроме начального, пришли через pull request. Слито 19 PR, каждый слил аккаунт `apolenkov`. [CONTRIBUTING.md](CONTRIBUTING.md) требует сначала описать новое требование как OpenSpec change в `openspec/changes/` и архивировать его в PR, который его закрывает. В `openspec/specs/` сейчас три спецификации.

Тексты, проверки и тесты готовят в том числе ИИ-агенты. На том же коммите три из 38 коммитов в `main` несут трейлер `Co-Authored-By: Claude`: `2a7e5a4` (2026-11-28), `595f9b3` и `bbea092` (оба 2026-12-06). Сообщение слитого PR #17 содержит 32 такие строки. Первый такой коммит датирован 2026-11-28, поэтому по истории git нельзя сказать, как написаны остальные 35.

С PR #17 (`bbea092`, 2026-12-06) CI запускается на каждом pull request. Он проверяет скрипты и HTML, ссылки и якоря, сверяет PDF с HTML, проверяет правило заказа на 1С и прогоняет сценарии в браузере.

[REVIEW.md](REVIEW.md) (PR #13, 2026-12-02) требует ревью в свежем контексте, отдельного от автора. С PR #19 (2026-12-06) в нем записано, что правку, которую написала модель, до слияния проверяет модель другого семейства. Замечания пишет ревьюер, исправляет автор.

Решения записаны в `design.md` архивных OpenSpec changes:

- [заказ с пустым адресом](openspec/changes/archive/2026-12-06-align-order-warning-only/design.md): 1С показывает предупреждение и проводит заказ без подтверждения, функция решения не принимает флаг подтверждения;
- [проверки публикации](openspec/changes/archive/2026-12-06-add-publication-checks/design.md): внутренние ссылки блокируют PR, внешние проверяет `lychee` раз в неделю и перед выпуском, чтобы сбой чужого сайта не останавливал PR; с 16.12.2026 внешние ссылки проверяются по ручному запуску `gh workflow run links.yml`;
- [правило заказа на языке 1С](openspec/changes/archive/2026-12-06-add-onec-order-rule/design.md): тест идет на OneScript без платформы 1С, выпуск закреплен и проверяется по SHA-256.

Границы проверок: OneScript и BSL Language Server проверяют функцию решения и код 1С, но не запускают форму документа и не доказывают проведение заказа на платформе 1С.

Как ведутся открытые репозитории вместе с кодирующими агентами, рассказано на странице [Как я веду open source](https://apolenkov.github.io/portfolio-site/open-source/).

## Лицензия

Код и сборка распространяются по лицензии MIT, текст гайда и его данные по лицензии CC BY 4.0. Что к чему относится и текст MIT: [LICENSE](LICENSE). Полный текст CC BY 4.0: [LICENSE-CONTENT](LICENSE-CONTENT).

- **MIT:** код и сборка, то есть все файлы, кроме названных в следующем пункте и двух текстов лицензий. Это правило заказа на языке 1С и его тест (`examples/`), сценарии страниц (`.js`), стили (`.css`), проверки (`scripts/`), тесты (`tests/`), workflows GitHub Actions, `package.json`, `package-lock.json` и файлы настроек инструментов.
- **CC BY 4.0:** страницы HTML, документы Markdown, скачиваемые PDF, изображения, шаблоны CSV, тексты курсов в `courses/` и файлы с данными гайда: `scripts/download-facts.json`, `examples/order-address/cases.json` и `courses/ai-sdlc/data/*.yaml`.

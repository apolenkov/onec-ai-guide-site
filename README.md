# ИИ в разработке 1С

Как делают доработку 1С и что на каждом этапе берет на себя ИИ: в картинках, на примерах заказа покупателя. Инструменты: 1С:Напарник и GigaChat, для установки с нуля на Mac, Windows и Debian еще Claude Code.

![Четыре кадра: семь этапов доработки 1С; заказ без телефона — предупредить, но провести; ИИ готовит черновики и ищет ошибки, человек проверяет и выпускает; открытый учебный сайт с установкой и примером](docs/gif/overview.gif)

**Сайт:** [https://apolenkov.github.io/onec-ai-guide-site/](https://apolenkov.github.io/onec-ai-guide-site/)

## Другой пример: заказ без адреса доставки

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
- [установка с нуля](https://apolenkov.github.io/onec-ai-guide-site/start.html): модульные тесты сверяют код и ответы терминала на страницах с файлами примера.

Этапы на страницах, например [«Код»](https://apolenkov.github.io/onec-ai-guide-site/index.html#code), показывают другую задачу, заказ без телефона: сборка берет ее код из [`rule.bsl`](courses/ai-sdlc/site/guide/reference/rule.bsl) и [`form.bsl`](courses/ai-sdlc/site/guide/reference/form.bsl).

**Что этими проверками не доказано.** OneScript выполняет только функцию `НужноПредупреждение`; окно 1С на сайте нарисовано. CI не выполняет форму, сообщение, запись и проведение на платформе 1С: один раз их [проверили на учебной платформе](examples/order-address/README.md#проверено-на-учебной-платформе). Движения, права и своя конфигурация требуют отдельного протокола. Имена метаданных в BSL иллюстративные; проведение из списка и обмен требуют отдельной приемки, если включены в задачу.

## Что на сайте

- [Стандарт разработки 1С](https://apolenkov.github.io/onec-ai-guide-site/): схема из семи этапов и под ней каждый этап без ИИ, потом инструменты команды и как их внедрить.
- [Процесс с ИИ](https://apolenkov.github.io/onec-ai-guide-site/ai.html): те же этапы. Что делает ИИ, что решает человек, сколько времени это экономит и что подключить к своему порядку работы.
- [Вопросы](https://apolenkov.github.io/onec-ai-guide-site/faq.html): зачем нужны правила и ответы на возражения, с доказательством и командами для повтора.
- [Инфраструктура](https://apolenkov.github.io/onec-ai-guide-site/infra.html): где работает разработчик 1С, что из Astra Dev Platform нужно, что купить и как провести пилот.
- [Цены и окупаемость](https://apolenkov.github.io/onec-ai-guide-site/price.html): сколько стоит ИИ за первый год и сколько часов в неделю вернут деньги.
- [Источники](https://apolenkov.github.io/onec-ai-guide-site/sources.html): откуда цифры, какой ИИ доступен из России, сколько стоит и куда уходят данные.
- С нуля на [Mac с Apple Silicon (arm64)](https://apolenkov.github.io/onec-ai-guide-site/start.html), [Windows](https://apolenkov.github.io/onec-ai-guide-site/start-windows.html) и [Debian](https://apolenkov.github.io/onec-ai-guide-site/start-debian.html): от первого запуска кода 1С до задачи для ИИ. Непройденные шаги помечены; команды Windows не запускали, на Debian прошли шаги 1–3; шаги 4–5 ведут через [Docker](examples/onec-docker/README.md), по командам страницы их не запускали.

## Проверить локально

Для чтения достаточно открыть сайт. Для локальной проверки установите Git, [Node.js](https://nodejs.org/) 26.7.0 или новее (версия в `.node-version`) с npm и [gitleaks](https://github.com/gitleaks/gitleaks): его запускают хуки перед коммитом и отправкой.

В терминале получите репозиторий и перейдите в него (если он уже скачан, достаточно перейти в его папку):

```sh
git clone https://github.com/apolenkov/onec-ai-guide-site.git
cd onec-ai-guide-site
node --version
npm ci
npx playwright install chromium
npm run build:site   # собрать страницы из courses/ai-sdlc в корень репозитория
npm run check       # линтер, сборка, ссылки, тесты, сценарии в браузере
```

Для просмотра запустите сервер из корня в отдельном терминале:

```sh
npm run serve   # сайт на http://127.0.0.1:4173/
```

Сервер ждёт запросов; остановите его Ctrl+C или продолжайте работу в другом терминале.

### Как собрать обзорную GIF

Кадры хранятся в [docs/gif/scene.html](docs/gif/scene.html): четыре кадра по 720×600
пикселей. После `npm ci` и `npx playwright install chromium` выполните из корня
репозитория (в Mac/Linux или Git Bash; для склейки нужен отдельно установленный
ImageMagick):

```sh
frames=$(mktemp -d)
scene=$(node -p 'require("node:url").pathToFileURL("docs/gif/scene.html").href')
for k in 0 1 2 3; do
  npx --no-install playwright screenshot --viewport-size="720,600" --wait-for-selector=".scene:not([hidden])" "$scene?k=$k" "$frames/frame-$k.png"
done
magick -delay 400 "$frames/frame-0.png" -delay 300 "$frames/frame-1.png" -delay 400 "$frames/frame-2.png" -delay 300 "$frames/frame-3.png" -loop 0 "$frames/overview.gif"
magick identify -format '%wx%h %T\n' "$frames/overview.gif"
```

Ожидаются четыре кадра 720×600 с задержками 400, 300, 400 и 300 сотых секунды
(14 секунд всего). Сначала проверьте файл из временной папки `$frames`; исходная
картинка `docs/gif/overview.gif` этой командой не изменяется.

Проверка BSL выполняется отдельно от `npm run check`: `oscript examples/order-address/test.os` (OneScript 2.2.0). Она нужна при правке `examples/order-address/`. В CI отдельный job также запускает BSL Language Server. Успешный `npm run check` не означает выполнения проверок на платформе 1С.

Перед коммитом Gitleaks проверяет имена изменённых файлов и подготовленные изменения, перед отправкой — имена и содержимое в истории HEAD (`npm run scan:history`). Значения совпадений скрыты. Отдельный job в CI проверяет все файлы по правилам из `.gitleaks.toml`. Все файлы сразу: `gitleaks dir --config .gitleaks.toml --redact .`.

## Устройство репозитория

```text
index.html, ai.html, faq.html, start*.html, infra.html, price.html, sources.html  страницы сайта, собираются из courses/ai-sdlc/site
styles/, *.js                                    стили и сценарии страниц, тоже из сборки
journey.html, practice.html, team.html, adp.html,
process/, docs/, templates/, training/           прежние адреса: каждый ведет на новое место
courses/onec-learning/slides/   восемь прежних адресов курса: каждый ведет в пример на GitHub
404.html                                         страница для неизвестного адреса, правится руками
examples/order-address/                          правило заказа на языке 1С и его тест
scripts/                                         команды этого сайта: сборка, локальный сервер, проверка ссылок, список адресов
courses/ai-sdlc/                                 исходники сайта (README внутри)
tools/                                           общий код не одного сайта: сборка скриптов для браузера, разбор Markdown
tests/unit/, tests/e2e/                          тесты проверок и сценарии Playwright
openspec/                                        требования к сайту
```

Пример, сделанный по этому стандарту: https://github.com/apolenkov/onec-order-reference

Как вносить правки: [CONTRIBUTING.md](CONTRIBUTING.md). Сообщить об уязвимости: [SECURITY.md](SECURITY.md). Правила общения: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). История изменений: [CHANGELOG.md](CHANGELOG.md).

## Как сделан проект

Каждая правка попадает в `main` через pull request. Новое требование сначала описывают в `openspec/changes/`; когда правка готова, требование переходит в `openspec/specs/`, а план удаляют. Порядок: [CONTRIBUTING.md](CONTRIBUTING.md).

Тексты, проверки и тесты готовят в том числе ИИ-агенты. Правку, которую написала модель, до слияния проверяет модель другого семейства в свежем контексте: замечания пишет ревьюер, исправляет автор. Правила ревью: [REVIEW.md](REVIEW.md).

Полный набор проверок выполняют на компьютере перед слиянием: скрипты и HTML, ссылки и якоря, сверка страниц со сборкой, сценарии в браузере. CI запускают вручную: повторять локальный прогон на каждом pull request незачем. Раз в неделю сам запускается только поиск ошибок и уязвимостей. CI нужен для проверок, которых нет в `npm run check`: правило заказа в OneScript, BSL Language Server и поиск секретов.

Решения записаны в OpenSpec-спецификациях:

- [правило заказа](openspec/specs/onec-order-rule/spec.md): 1С предупреждает о пустом адресе и проводит заказ без подтверждения; тест идет на OneScript без платформы 1С;
- [страницы](openspec/specs/guide-pages/spec.md): процесс, этапы, вопросы, вид и доступность;
- [установка](openspec/specs/guide-install/spec.md): шаги новичка на Windows, Mac и Debian;
- [инфраструктура](openspec/specs/guide-infrastructure/spec.md): рабочее место, что купить, пилот;
- [тексты и источники](openspec/specs/guide-publication/spec.md): что считать фактом, что помечать, лицензии;
- [проверки публикации](openspec/specs/publication-checks/spec.md): сборка, ссылки, прежние адреса. Внешние ссылки проверяет `lychee` по ручному запуску `gh workflow run links.yml`, чтобы сбой чужого сайта не останавливал слияние.

Границы проверок: OneScript и BSL Language Server проверяют функцию решения и код 1С, но не запускают форму документа и не доказывают проведение заказа на платформе 1С.

## Лицензия

Код и сборка распространяются по лицензии MIT, тексты и данные примера по лицензии CC BY 4.0. Что к чему относится и текст MIT: [LICENSE](LICENSE). Полный текст CC BY 4.0: [LICENSE-CONTENT](LICENSE-CONTENT).

- **MIT:** код и сборка, то есть все файлы, кроме двух текстов лицензий и названного в следующем пункте. Это правило заказа на языке 1С и его тест (`examples/`), сценарии страниц (`.js`), стили (`.css`), проверки (`scripts/`), тесты (`tests/`), workflows GitHub Actions, `package.json`, `package-lock.json` и файлы настроек инструментов.
- **CC BY 4.0:** страницы HTML, документы Markdown, PDF и PowerPoint прежних выпусков, тексты страниц в `courses/` и строки примера `examples/order-address/cases.json`.

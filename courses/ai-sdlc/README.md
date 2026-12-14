# ИИ в работе команды 1С

Руководство для команды разработки 1С: порядок работы от заявки до выпуска и где в нём помогает ИИ.
Готовый сайт: [apolenkov.github.io/onec-ai-guide](https://apolenkov.github.io/onec-ai-guide/).
С чего начать: [что открыть под каждую задачу](docs/reading-map.md), [сквозной разбор по семи этапам](https://apolenkov.github.io/onec-ai-guide/journey.html), [практики по этапам](docs/sdlc-research.md), [стандарт разработки](docs/sdlc-standard/README.md), [как выбрать решение и процесс](docs/decision.md), [учебный пример заказа](https://apolenkov.github.io/onec-ai-guide/practice.html#experience).

## Что внутри

```text
courses/ai-sdlc/
|-- .gitignore                              не берём в Git: выгрузки и скачанное
|-- README.md                               этот файл
|-- task/                                  наши задания и требования
|   |-- ai-in-1c-open-questions.md          шесть вопросов для следующего поиска
|   `-- openspec/                           требования OpenSpec
|       |-- config.yaml                     настройка OpenSpec
|       |-- changes/                        изменения в работе
|       |   `-- plan-onec-private-briefing/ колода для беседы с лидом
|       |       |-- design.md               формат, порядок показа, проверка
|       |       |-- proposal.md             зачем и что входит
|       |       |-- tasks.md                что сделано и что осталось
|       |       `-- specs/                  требования изменения
|       |               `-- spec.md         что колода показывает
|       `-- specs/                          действующие требования
|           |-- publication/                требования к сайту
|           |   `-- spec.md                 что сайт даёт читателю
|           `-- research-library/           требования к главам
|               `-- spec.md                 что обязаны содержать главы
|-- data/                                   числа для сборки; читает slides/data-tokens.ts
|   |-- cases.yaml                          числа случаев; колода «ИИ в 1С», брифинг
|   |-- pilot.yaml                          сроки пилота; колода стандарта, беседа
|   `-- site.yaml                           страницы и дни; колода «ИИ в 1С»
|-- docs/                                   главы руководства и стандарт
|   |-- ai-dlc.md                           переход на AWS AI-DLC, главы 1–2
|   |-- astra-platform.md                   Astra Developer Platform и 1С
|   |-- business-cases.md                   опыт бизнеса и пользователей
|   |-- decision-part-2.md                  продолжение главы
|   |-- decision.md                         как выбрать решение и процесс
|   |-- evidence-part-2.md                  продолжение главы
|   |-- evidence.md                         кейсы ИИ в 1С: разработка, замеры
|   |-- learning.md                         учебная дорожка
|   |-- measurement.md                      метрики процесса и ИИ
|   |-- operating-model-part-2.md           продолжение главы
|   |-- operating-model.md                  роли и порядок работы команды
|   |-- pilot.md                            сквозной пример заказа
|   |-- reading-map.md                      что открыть под каждую задачу
|   |-- sdlc-research.md                    семь этапов разработки с ИИ
|   |-- team-patterns-part-2.md             продолжение главы
|   |-- team-patterns.md                    практики команды
|   |-- tools-part-2.md                     продолжение каталога
|   |-- tools.md                            каталог инструментов
|   |-- ai-dlc/                             остальные главы про AI-DLC
|   |   |-- 01-method.md                    глава 3: метод по первоисточникам
|   |   |-- 02-onec.md                      глава 4: метод в команде 1С
|   |   |-- 03-transition.md                глава 5: переход от SDLC
|   |   |-- 04-background.md                глава 6: фон
|   |   `-- 05-sources.md                   глава 8: источники
|   |-- sdlc-standard/                      стандарт разработки 1С и ИИ
|   |   |-- 01-example.md                   пример: доработка от заявки до выпуска
|   |   |-- 02-roles-flow.md                роли, поток задачи, готовность
|   |   |-- 03-code-envs-review.md          код, базы, ревью
|   |   |-- 04-checks-build-release.md      проверки, сборка, выпуск
|   |   |-- 05-metrics.md                   метрики стандарта
|   |   |-- 06-ai-layer.md                  слой ИИ поверх стандарта
|   |   |-- 07-transition-roles-risks.md    роли перехода, риски, остановка
|   |   |-- 07-transition.md                как внедрять стандарт
|   |   |-- 08-director-talk.md             3 минуты и вопросы директора
|   |   |-- 09-sources.md                   источники стандарта
|   |   `-- README.md                       стандарт на одном экране
|   `-- templates/                          шаблоны для команды
|       |-- pilot.csv                       журнал задач пилота
|       `-- task.md                         карточка изменения 1С
|-- references/                             чужое, на что опирались
|-- site/                                   сайт руководства
|   |-- atlas.browser.ts                    раскрытие этапов на карте
|   |-- atlas.css                           оформление карты
|   |-- atlas.html                          journey.html: карта семи этапов
|   |-- build-config.ts                     список глав и копируемых файлов
|   |-- build.ts                            собирает сайт из docs/ и site/
|   |-- chapter-links.test.ts               тесты ссылок между главами
|   |-- chapter-links.ts                    ссылки между главами
|   |-- chapter-pages.test.ts               тесты страниц глав
|   |-- chapter-pages.ts                    страницы глав
|   |-- chapter-return.browser.ts           возврат из главы к теме
|   |-- chapter-source.test.ts              тесты склейки
|   |-- chapter-source.ts                   склейка главы с продолжением
|   |-- checked.ts                          элемент списка по индексу или ошибка
|   |-- fetch-exports.test.ts               тесты скачивания выгрузок
|   |-- fetch-exports.ts                    скачивает DOCX, PDF, PPTX из релиза
|   |-- landing.test.ts                     тесты главной и карты этапов
|   |-- landing.ts                          главная, карта этапов, практика
|   |-- learning-path.browser.ts            шаги учебного разбора
|   |-- lesson-choice.html                  разбор: условия работы команды
|   |-- lesson-example.html                 разбор: заказ без адреса
|   |-- lesson-project.html                 разбор: этапы задачи
|   |-- map.css                             оформление карты и библиотеки
|   |-- order-example.browser.ts            учебный заказ в браузере
|   |-- overview-figure.css                 оформление рисунка
|   |-- overview-figure.html                рисунок заказа на главной
|   |-- overview-work.html                  блок главной: инструменты
|   |-- overview.css                        оформление главной
|   |-- overview.html                       главная страница
|   |-- practice.html                       practice.html: учебный разбор заказа
|   |-- publication.test.ts                 тесты собранного сайта
|   |-- README.md                           сборка, тесты, публикация сайта
|   |-- site.css                            общее оформление сайта
|   `-- team-reader.css                     шапка главы для команды
`-- slides/                                 колоды, брифинг, видео
    |-- build.ts                            печатает deck.pdf и slide-NN.png
    |-- check-links.test.ts                 тесты разбора ссылок
    |-- check-links.ts                      проверяет ссылки в PDF
    |-- data-tokens.test.ts                 тесты подстановки
    |-- data-tokens.ts                      подставляет числа из data/
    |-- links.browser.ts                    ссылки колод: g: и m: ведут на руководство и отчёт, все открываются в новой вкладке
    |-- pptxgen.ts                          PptxGenJS для сборок PowerPoint
    |-- ai-in-1c-development/               колода «ИИ в разработке 1С», 9 слайдов
    |   |-- deck.css                        оформление
    |   |-- index.html                      слайды
    |   `-- fonts/                          шрифты колоды
    |       |-- LICENSE.md                  лицензия шрифтов: SIL OFL 1.1
    |       |-- onest-cyrillic.woff2        Onest, кириллица
    |       |-- onest-latin-ext.woff2       Onest, латиница расширенная
    |       |-- onest-latin.woff2           Onest, латиница
    |       |-- unbounded-cyrillic.woff2    Unbounded, кириллица
    |       `-- unbounded-latin.woff2       Unbounded, латиница
    |-- sdlc-standard-and-ai/               колода «Стандарт и ИИ», 15 слайдов
    |   |-- deck.css                        оформление
    |   |-- index.html                      первые слайды, подключает остальные
    |   |-- slides-2.browser.ts             слайды 8–12: выпуск, метрики, данные
    |   |-- slides-3.browser.ts             слайды 13–15: внедрение, риски
    |   `-- video/                          видео доклада и озвучка
    |       |-- build-video-neural.test.ts  тесты сцен и голосов
    |       |-- build-video-neural.ts       собирает talk-1c.mp4
    |       |-- README.md                   как подключить озвучку Qwen
    |       |-- spoken-words.yaml           как звучит ИИ
    |       |-- talk.md                     текст доклада и озвучки
    |       |-- talk.test.ts                озвучка = видео, sha256
    |       |-- tts-neural.check.ts         тесты запуска озвучки
    |       |-- tts-neural.test.ts          тесты разбора ответов
    |       |-- tts-neural.ts               озвучка локальной Qwen
    |       |-- tts-neural/                 части озвучки: сервер, клиент Gradio, склейка
    |       `-- voice/                      образец голоса
    |           `-- female-ref.txt          слова образца голоса
    `-- training/                           брифинг «Как применять ИИ в 1С», 8 слайдов
        |-- briefing.css                    оформление
        |-- briefing.html                   слайды; их копирует сайт
        |-- build-briefing-pptx.check.ts    тесты собранного PowerPoint
        |-- build-briefing-pptx.test.ts     тесты текста слайдов
        `-- build-briefing-pptx.ts          собирает PowerPoint из HTML
```

## Сборка

Все команды из корня рабочей области под Node.js 26 и новее. Сначала `npm ci --ignore-scripts` в корне: зависимости курса, сайта и колод в одном `package.json` корня.

| Что собрать | Команда | Где результат |
| --- | --- | --- |
| Колода в PDF и PNG | `npm run deck:onec -- <папка колоды>` | `slides/<колода>/deck.pdf`, `slide-NN.png` |
| Проверка ссылок в PDF | `npm run check-links:onec -- [--online] <путь к deck.pdf>` (без `--online` сеть не трогает) | отчёт в консоли |
| Глава с продолжениями | `npm run chapter:onec -- docs/<глава>.md` | склеенный текст главы в консоли |


Числа на слайдах стоят метками `{{файл.ключ}}` и берутся из [data/](data/cases.yaml): сборка подставляет значение, а `index.html`, открытый напрямую, показывает метки.

## Готовые выгрузки

**Видео доклада «Стандарт разработки 1С и ИИ поверх него»:** [talk-1c.mp4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-849716388), озвучка Deepgram Flux Vladimir.
**Ролик «AI-DLC в 1С»:** 81 с, 1920×1080, по-русски, [MP4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-814215961), sha256 `6e24c3beb134484266ed01ba51b82485f43a2625fe152da7a9e568ffd06a9b63`.

| Колода | PDF |
| --- | --- |
| [Стандарт разработки 1С и ИИ поверх него](slides/sdlc-standard-and-ai/index.html) | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-847515935) |
| [ИИ в разработке 1С](slides/ai-in-1c-development/index.html) | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-846224117) |

Остальные выгрузки: [релиз exports-2026-12-12](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/exports-2026-12-12).

# ИИ в работе команды 1С

Руководство для команды разработки 1С: порядок работы от заявки до выпуска и где в нём помогает ИИ.
[Карта курса](https://apolenkov.github.io/onec-ai-guide-site/) объединяет семь этапов, практику, главы и файлы.
С чего начать: [что открыть под каждую задачу](docs/reading-map.md), [сквозной разбор по семи этапам](https://apolenkov.github.io/onec-ai-guide-site/journey.html), [практики по этапам](docs/sdlc-research/sdlc-research.md), [стандарт разработки](docs/sdlc-standard/README.md), [как выбрать решение и процесс](docs/decision/decision.md), [учебный пример заказа](https://apolenkov.github.io/onec-ai-guide-site/practice.html#experience).

## Что внутри

```text
courses/ai-sdlc/
|-- .gitignore                              не берём в Git: выгрузки и скачанное
|-- README.md                               этот файл
|-- task/                                  наши задания и требования
|   |-- ai-in-1c-open-questions.md          шесть вопросов для следующего поиска
|   `-- openspec/                           требования OpenSpec
|       |-- config.yaml                     настройка OpenSpec
|       `-- specs/                          действующие требования
|           |-- publication/                требования к сайту
|           |   `-- spec.md                 что сайт даёт читателю
|           `-- research-library/           требования к главам
|               `-- spec.md                 что обязаны содержать главы
|-- data/                                   числа для сборки; читает slides/data-tokens.ts
|   |-- cases.yaml                          числа случаев; колода «ИИ в 1С», брифинг
|   |-- pilot.yaml                          сроки пилота; колода стандарта
|   `-- site.yaml                           страницы и дни; колода «ИИ в 1С»
|-- docs/                                   главы руководства и стандарт
|   |-- reading-map.md                      что открыть под каждую задачу
|   |-- ai-dlc.md                           переход на AWS AI-DLC, главы 1–2
|   |-- astra-platform/
|   |   `-- astra-platform.md               Astra Developer Platform и 1С
|   |-- business-cases/
|   |   `-- business-cases.md               опыт бизнеса и пользователей
|   |-- decision/
|   |   |-- decision-process-cases-and-fix.md процесс, кейсы, фиксация решения
|   |   |-- decision-self-check-and-result.md самопроверка, результат ученика
|   |   `-- decision.md                     как выбрать решение и процесс
|   |-- evidence/
|   |   |-- evidence-mcp-and-enterprise-cases.md MCP, предприятия, выводы, источники
|   |   `-- evidence.md                     кейсы ИИ в 1С: разработка, замеры
|   |-- learning/
|   |   |-- learning-host-materials-and-results.md материалы ведущему, итог занятия
|   |   |-- learning-self-check-and-result.md самопроверка, результат ученика
|   |   `-- learning.md                     учебная дорожка
|   |-- metrics/
|   |   |-- metrics-reading-example-and-csv.md стоимость, пример чтения, словарь CSV
|   |   `-- metrics.md                      метрики процесса и ИИ
|   |-- operating-model/
|   |   |-- operating-model-examples-and-rollback.md примеры, выпуск и откат
|   |   `-- operating-model.md              роли и порядок работы команды
|   |-- pilot/
|   |   |-- pilot-release-and-rollback.md        выпуск и откат
|   |   `-- pilot.md                        сквозной пример заказа
|   |-- sdlc-research/
|   |   `-- sdlc-research.md                семь этапов разработки с ИИ
|   |-- team/
|   |   |-- team-checks-acceptance-and-metrics.md проверки, приёмка, результат
|   |   `-- team.md                         практики команды
|   |-- tools/
|   |   |-- tools-ide-1c-testing-and-benchmarks.md IDE, продукт 1С, тесты, бенчмарки
|   |   `-- tools.md                        каталог инструментов
|   |-- ai-dlc/                             остальные главы про AI-DLC
|   |   |-- 01-method.md                    глава 3: метод по первоисточникам
|   |   |-- 02-onec-napernik-and-teams.md        Напарник и опыт команд 1С
|   |   |-- 02-onec.md                      глава 4: метод в команде 1С
|   |   |-- 03-transition.md                глава 5: переход от SDLC
|   |   |-- 04-background.md                глава 6: фон
|   |   `-- 05-sources.md                   глава 8: источники
|   |-- sdlc-standard/                      стандарт разработки 1С и ИИ
|   |   |-- README.md                       стандарт на одном экране
|   |   |-- ai-layer/
|   |   |   |-- 06-ai-layer-services-and-configs.md сервисы, модели, конфигурации
|   |   |   |-- 06-ai-layer-law-and-measurement.md  закон, ИБ, измерение
|   |   |   `-- 06-ai-layer.md              слой ИИ поверх стандарта
|   |   |-- checks-build-release/
|   |   |   |-- 04-checks-build-release-support-and-incidents.md сопровождение, инциденты
|   |   |   `-- 04-checks-build-release.md  проверки, сборка, выпуск
|   |   |-- code-envs-review/
|   |   |   |-- 03-code-envs-review-test-bases-and-review.md базы, данные, ревью
|   |   |   `-- 03-code-envs-review.md      код, базы, ревью
|   |   |-- director-talk/
|   |   |   `-- 08-director-talk.md         3 минуты и вопросы директора
|   |   |-- example/
|   |   |   |-- 01-example-transition-assessment.md оценка перехода
|   |   |   `-- 01-example.md               пример: доработка от заявки до выпуска
|   |   |-- metrics/
|   |   |   `-- metrics.md                  метрики стандарта
|   |   |-- roles-flow/
|   |   |   |-- 02-roles-flow-task-classes-and-rhythm.md классы задач, ритм
|   |   |   `-- 02-roles-flow.md            роли, поток задачи, готовность
|   |   |-- sources/
|   |   |   `-- 09-sources.md               источники стандарта
|   |   `-- transition/
|   |       |-- 07-transition-v-edt.md этап В и расширение EDT
|   |       |-- 07-transition-roles-risks.md роли перехода, риски, остановка
|   |       `-- 07-transition.md            как внедрять стандарт
|   `-- templates/                          шаблоны для команды
|       |-- pilot.csv                       журнал задач пилота
|       `-- task.md                         карточка изменения 1С
|-- site/                                   сайт руководства: страницы, сборка, тесты; файлы — в site/README.md
`-- slides/                                 колоды, брифинг, видео; дерево — в slides/README.md
```

## Сборка

Все команды из корня репозитория под Node.js 26 и новее. Сначала `npm ci --ignore-scripts`: зависимости курса, сайта и колод в одном `package.json`.

| Что собрать           | Команда                                                                                     | Где результат                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Сайт                  | `npm run build:site` (сверка с корнем репозитория: `npm run check:site`)                    | страницы сайта в корне репозитория                                                 |
| Колода в PDF и PNG    | `npm run build:deck -- <папка колоды>`                                                      | `.cache/build/standalone/courses/ai-sdlc/slides/<колода>/deck.pdf`, `slide-NN.png` |
| Проверка ссылок в PDF | `npm run check:deck-links -- [--online] <путь к deck.pdf>` (без `--online` сеть не трогает) | отчёт в консоли                                                                    |
| Брифинг в PowerPoint  | `npm run build:briefing`                                                                    | `.cache/build/standalone/courses/ai-sdlc/slides/training/briefing.pptx`            |
| Глава с продолжениями | `npm run join:chapter -- docs/<глава>/<глава>.md`                                           | склеенный текст главы в консоли                                                    |
| Видео доклада         | `TTS=deepgram npm run build:video` (платный) или `TTS=qwen npm run build:video` (локальный) | `.cache/build/standalone/courses/ai-sdlc/slides/sdlc-standard-and-ai/talk-1c.mp4`  |

Тесты: `npm test` в корне; он же запускает проверку сборок (`test:builds`) и сверку сайта (`check:site`). Тесты сборок `*.check.ts` собирают файл или запускают ffmpeg, их можно запустить отдельно: `npm run test:builds`. Код для браузера лежит в `*.browser.ts`, страницы грузят `.js` с тем же именем: его собирает `npm run build:browser`, сборки колод пишут его сами. Листание колод — общий [tools/course/deck.browser.ts](../../tools/course/deck.browser.ts): сборка колоды пишет его во временную копию в `.cache/`. Эти `.js` в Git не попадают (кроме страниц сайта в корне, их пишет `npm run build:site`). Выгрузки колод, `.cache/` и `*.mp4` в Git не попадают. Для колод нужны Google Chrome (путь в `CHROME`), `pdftoppm` и `pdfinfo`, для «ИИ в разработке 1С» ещё `qrencode`. Видео озвучивает `TTS=deepgram` через платный Deepgram (только когда назван явно) или `TTS=qwen` локальной моделью с вашим образцом голоса; без `TTS` или с другим значением сборка выходит с кодом 64 до любой работы. Новый текст озвучки отправляем в платный сервис только после слова владельца ([video/README.md](slides/sdlc-standard-and-ai/video/README.md)). Подробности про сайт: [site/README.md](site/README.md), про колоды: [slides/README.md](slides/README.md).

Числа на слайдах стоят метками `{{файл.ключ}}` и берутся из [data/](data/cases.yaml): сборка подставляет значение, а `index.html`, открытый напрямую, показывает метки.

## Готовые выгрузки

**Видео доклада «Стандарт разработки 1С и ИИ поверх него»:** [talk-1c.mp4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-849716388), озвучка Deepgram Flux Vladimir.
**Ролик «AI-DLC в 1С»:** 81 с, 1920×1080, по-русски, [MP4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-814215961), sha256 `6e24c3beb134484266ed01ba51b82485f43a2625fe152da7a9e568ffd06a9b63`.

| Колода                                                                            | PDF                                                                                                         |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [Стандарт разработки 1С и ИИ поверх него](slides/sdlc-standard-and-ai/index.html) | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-847515935) |
| [ИИ в разработке 1С](slides/ai-in-1c-development/index.html)                      | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-846224117) |

Остальные выгрузки: [релиз exports-2026-12-12](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/exports-2026-12-12).

Документы курса в выдаче — только PDF: брифинг, матрица выбора и порядок работы команды.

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
|   |-- learning-part-2.md                  продолжение главы
|   |-- learning.md                         учебная дорожка
|   |-- measurement-part-2.md               продолжение главы
|   |-- operating-model-part-2.md           продолжение главы
|   |-- measurement.md                      метрики процесса и ИИ
|   |-- operating-model.md                  роли и порядок работы команды
|   |-- pilot-part-2.md                     продолжение главы
|   |-- pilot.md                            сквозной пример заказа
|   |-- reading-map.md                      что открыть под каждую задачу
|   |-- sdlc-research.md                    семь этапов разработки с ИИ
|   |-- team-patterns-part-2.md             продолжение главы
|   |-- team-patterns.md                    практики команды
|   |-- tools-part-2.md                     продолжение каталога
|   |-- tools.md                            каталог инструментов
|   |-- ai-dlc/                             остальные главы про AI-DLC
|   |   |-- 01-method.md                    глава 3: метод по первоисточникам
|   |   |-- 02-onec-part-2.md               продолжение главы
|   |   |-- 02-onec.md                      глава 4: метод в команде 1С
|   |   |-- 03-transition.md                глава 5: переход от SDLC
|   |   |-- 04-background.md                глава 6: фон
|   |   `-- 05-sources.md                   глава 8: источники
|   |-- sdlc-standard/                      стандарт разработки 1С и ИИ
|   |   |-- 01-example-part-2.md            продолжение
|   |   |-- 01-example.md                   пример: доработка от заявки до выпуска
|   |   |-- 02-roles-flow-part-2.md         продолжение
|   |   |-- 02-roles-flow.md                роли, поток задачи, готовность
|   |   |-- 03-code-envs-review-part-2.md   продолжение
|   |   |-- 03-code-envs-review.md          код, базы, ревью
|   |   |-- 04-checks-build-release-part-2.md продолжение
|   |   |-- 04-checks-build-release.md      проверки, сборка, выпуск
|   |   |-- 05-metrics.md                   метрики стандарта
|   |   |-- 06-ai-layer-part-2.md           продолжение
|   |   |-- 06-ai-layer-part-3.md           продолжение
|   |   |-- 06-ai-layer.md                  слой ИИ поверх стандарта
|   |   |-- 07-transition-part-2.md         продолжение
|   |   |-- 07-transition-roles-risks.md    роли перехода, риски, остановка
|   |   |-- 07-transition.md                как внедрять стандарт
|   |   |-- 08-director-talk.md             3 минуты и вопросы директора
|   |   |-- 09-sources.md                   источники стандарта
|   |   `-- README.md                       стандарт на одном экране
|   `-- templates/                          шаблоны для команды
|       |-- pilot.csv                       журнал задач пилота
|       `-- task.md                         карточка изменения 1С
|-- references/                             чужое, на что опирались
|-- site/                                   сайт руководства: страницы, сборка, тесты; файлы — в site/README.md
`-- slides/                                 колоды, брифинг, видео; дерево — в slides/README.md
```

## Сборка

Все команды из корня рабочей области под Node.js 26 и новее. Сначала `npm ci --ignore-scripts` в корне: зависимости курса, сайта и колод в одном `package.json` корня.

| Что собрать           | Команда                                                                                               | Где результат                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Колода в PDF и PNG    | `npm run deck:onec -- <папка колоды>`                                                                 | `slides/<колода>/deck.pdf`, `slide-NN.png`  |
| Проверка ссылок в PDF | `npm run check-links:onec -- [--online] <путь к deck.pdf>` (без `--online` сеть не трогает)           | отчёт в консоли                             |
| Глава с продолжениями | `npm run chapter:onec -- docs/<глава>.md`                                                             | склеенный текст главы в консоли             |


Числа на слайдах стоят метками `{{файл.ключ}}` и берутся из [data/](data/cases.yaml): сборка подставляет значение, а `index.html`, открытый напрямую, показывает метки.

## Готовые выгрузки

**Видео доклада «Стандарт разработки 1С и ИИ поверх него»:** [talk-1c.mp4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-849716388), озвучка Deepgram Flux Vladimir.
**Ролик «AI-DLC в 1С»:** 81 с, 1920×1080, по-русски, [MP4](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-814215961), sha256 `6e24c3beb134484266ed01ba51b82485f43a2625fe152da7a9e568ffd06a9b63`.

| Колода                                                                            | PDF                                                                                                             |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [Стандарт разработки 1С и ИИ поверх него](slides/sdlc-standard-and-ai/index.html) | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-847515935) |
| [ИИ в разработке 1С](slides/ai-in-1c-development/index.html)                      | [PDF](https://github.com/apolenkov/onec-ai-guide-site/releases/download/exports-2026-12-12/asset-846224117) |

Остальные выгрузки: [релиз exports-2026-12-12](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/exports-2026-12-12).

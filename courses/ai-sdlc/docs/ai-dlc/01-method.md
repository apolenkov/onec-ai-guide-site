[Оглавление](../ai-dlc.md)

# 3. AI-DLC по первоисточникам (A1)

### Что предложил Raja SP

В статье Builder Center от 23 июля и в статье AWS DevOps Blog от 31 июля 2025 года один автор описал **Inception, Construction, Operations**. В Inception команда переводит бизнес-цель в требования и части работы. В Construction проектирует, реализует и проверяет каждую часть. В Operations использует тот же контекст при подготовке и сопровождении выпуска. Обе публикации выражают позицию автора метода. [Первоначальная публикация](https://builder.aws.com/content/30HonEOE2KzaYCYlyDRdbE25yxz/ai-driven-development-life-cycle-reimagining-software-engineering), [Статья AWS](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/).

- **Intent** - бизнес- или техническая цель. Для учебного примера 1С возьмем цель "при повторном проведении документа резерв остается прежним".
- **Unit of Work** - связная часть цели с проверяемым результатом. Здесь в нее войдут правило движения регистра, код проведения и тест на повторное проведение. Один объект метаданных сам по себе еще не определяет границу работы.
- **Bolt** - короткая итерация, в которую команда берет такую часть работы целиком или частично. Завершение в этом примере означает, что коллега воспроизвел нужное движение на стенде. Длительность команда определяет по задаче. [Определения Intent, Unit и Bolt в документе автора](https://prod.d13rzhkk8cj2z0.amplifyapp.com/aidlc.pdf).

**Mob Elaboration** - общая рабочая встреча. Перед командой одна цель. Агент предлагает требования, истории и разбиение на части. Владелец продукта разрешает вопросы о результате, аналитик проверяет смысл, инженеры находят пропуски. Решение группы попадает в материалы проекта.

**Mob Construction** - совместная работа над реализацией. Агент предлагает модель, конструкцию, код и тесты. Архитектор или разработчик разбирает варианты с коллегами, команда проверяет результат и решает, что принять. [Два ритуала в описании AWS](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/), [Роли и ход работы](https://prod.d13rzhkk8cj2z0.amplifyapp.com/aidlc.pdf).

### Что в последнем выпуске

**Пять фаз и 33 стадии - верно для каталога** стабильной версии **v2.11.5** от 25.11.2026. В описании архитектуры сказано: "33 stage files across 5 phase directories". Каждый идентификатор стадии учтен один раз. Я отдельно пересчитал идентификаторы в таблицах фаз. Следом, 29.11.2026, вышла предварительная сборка **v2.11.6-preview.20261128.1** (дата в имени тега - 28.11). В ее описании архитектуры тот же счет. Дальше в отчете используется стабильная версия. [Релиз](https://github.com/awslabs/aidlc-workflows/releases/tag/v2.11.5), [Предварительная сборка](https://github.com/awslabs/aidlc-workflows/releases/tag/v2.11.6-preview.20261128.1), [Архитектура стабильной версии](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/01-architecture.md), [Архитектура предварительной сборки](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.6-preview.20261128.1/docs/reference/01-architecture.md).

| Фаза в v2.11.5 | Стадии в справочнике | Что получает команда |
|---|---|---|
| Initialization | [0.1-0.3, всего 3](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/initialization.md) | Рабочее пространство, сведения о проекте и начальное состояние. |
| Ideation | [1.1-1.7, всего 7](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/ideation.md) | Цель и границы продукта. По ситуации - исследование, оценка ограничений, состав команды и эскиз. |
| Inception | [2.1-2.9, всего 9](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/inception.md) | Требования, части работы и план. Для существующего решения - разбор кода. При необходимости - истории, модель предметной области и контракты. |
| Construction | [3.1-3.7, всего 7](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/construction.md) | Проектные решения и код по частям работы, затем общая сборка и проверка. При необходимости - настройка непрерывной интеграции (CI). |
| Operation | [4.1-4.7, всего 7](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/operation.md) | Подготовка среды и выпуска, наблюдение за работой, действия при сбое, проверка производительности, обратная связь. |

**Как выбрать стадии.** Стартовые стадии Initialization выполняются в каждом профиле автоматически. Остальное зависит от профиля, типа задачи и состояния проекта.

В таблице AWS у Classic указано "15 / 30", у Express - "7 / 30". Знаменатель исключает общую инициализацию. Это размер заданного маршрута до учета условных стадий.

Classic пропускает Ideation и заканчивает на Build and Test. Express подходит для уже понятной задачи и пропускает, в частности, выделение частей работы и планирование поставки. Feature охватывает весь каталог после инициализации, но, например, создание среды нужно лишь при соответствующем условии. [Профили и правило подсчета](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/guide/workflow-profiles.md), [Условия выполнения Operation](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stages/operation.md).

**Кто дает согласие.** Обычная точка выбора - `Approve` или `Request Changes`. При возврате команда уточняет требования или план, агент вносит изменения и вновь показывает результат.

В Classic человек принимает каждую выполненную стадию Inception. При Construction по частям человек утверждает план кода каждой части и выбирает порядок промежуточных проверок. Одно одобрение может покрывать несколько проектных стадий. Зафиксированное согласие на план разработки не дает агенту полномочий на продуктивную базу 1С. Последнее - предлагаемое правило выпуска команды. [Протокол стадии](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/04-stage-protocol.md), [Точки одобрения в Classic](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/guide/workflow-profiles.md).

**Что остается после встречи.** Для каждой цели пакет ведет запись в `aidlc/spaces/…/intents/…`. Там лежат `aidlc-state.md`, журнал решений в `audit/` и материалы стадий. Требования, план и результаты проверок нужны следующему исполнителю. `stage-graph.json` описывает каталог, а `runtime-graph.json` показывает путь конкретной задачи. Для 1С к записи стоит приложить версию конфигурации, состав расширений и идентификатор испытанной сборки. [Артефакты на диске](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/01-architecture.md), [Граф запуска](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/reference/13-runtime-graph.md), [Почему важна связь с поставкой](https://infostart.ru/1c/articles/2825274/).

### Установка пакета и поддерживаемые агенты

AWS Labs распространяет правила и исполняемый пакет по лицензии **MIT No Attribution (MIT-0)**. В поставке есть настройки Claude Code (`claude`), Codex CLI (`codex`), Cursor (`cursor`), GitHub Copilot (`copilot`), opencode (`opencode`), Kiro IDE и Kiro CLI на движке v3 (`kiro`), прежнего Kiro CLI (`kiro-v2`). EDT и 1С:Напарник в перечне отсутствуют. Условия передачи проектных данных определяет также поставщик выбранной модели. [Текст лицензии](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/LICENSE), [Совместимые агенты и команды](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/README.md), [Пример условий сервиса 1С](https://code.1c.ai/user_agreement/).

Для пробы в проекте команда выбирает совместимый агент, берет установщик нужного релиза (`install.sh` для Unix или `install.ps1` для Windows) и устанавливает команду `aidlc`. Затем настраивает проект, например `aidlc config --harness codex`, и запускает `aidlc doctor`. Для правил Codex CLI нужен рабочий каталог Git, иначе агент не увидит обработчики событий проекта. Cursor вне Git тоже может их пропустить. Для команды с хранилищем 1С подойдет отдельный Git-каталог с разрешенной выгрузкой.

В чате Codex вход - `$aidlc`, в Claude Code - `/aidlc`. Проверка готовности у AWS заканчивается реальным вопросом агента и принятым ответом человека. Для изолированной сети предусмотрена установка из заранее доставленного комплекта. Маршрут запросов выбранной модели проверяют отдельно. [Инструкция AWS Labs](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/guide/01-getting-started.md), [Установка без сети](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/README.md), [Проверка перед рабочей встречей](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/docs/guide/facilitator-guide.md).

### Данные о применении и критика

| Кто сообщает | Что наблюдали | Как читать результат |
|---|---|---|
| Dynata и AWS, октябрь 2026 | На выбранной функциональности сервисной платформы команда работала с Kiro. Цитата: "Approximately 70 percent reduction in development phase time". База сравнения: "about four sprints were completed in roughly 1 sprint of developer time". | Компания сравнивала время этапа разработки с собственной оценкой по обычному планированию. Число сопоставимых реализаций и контрольная группа не приведены. Это не замер срока до промышленного выпуска. [Отчет участников](https://aws.amazon.com/blogs/architecture/how-dynata-scaled-ai-across-the-development-lifecycle-with-ai-dlc-and-kiro-ide/). |
| Canly, практикум в апреле 2026 | "There were 33 participants in total across 7 teams". Здесь измерены люди и команды, участвовавшие в практикуме. Участники отмечали трудность выбора критериев одобрения и переноса практики на существующий продукт. | Масштаб обучения известен. По этим данным нельзя рассчитать экономию разработки. [Ретроспектива Canly](https://note.com/canly/n/n85ba9c85de57?hl=en). |
| mybest, сентябрь 2026 | Если человек за клавиатурой слабо знает предметную область, обсуждение останавливается. Если коллеги обсуждают решение отдельно, агент продолжает со старым контекстом. | Организационная цена метода. Ведущему стоит сразу записывать решение и возвращать его группе на проверку. [Опыт команды](https://note.com/mybest_product/n/n5113e47ef2da?hl=en). |

В Builder Center автор метода обещал "5X to 20X increase in velocity". У этого диапазона в статье нет выборки, периода наблюдения и определения единицы скорости. Для бюджета отдела 1С его использовать нельзя. В проверенных материалах нет контролируемой оценки эффекта самого AI-DLC отдельно от Kiro, подготовки участников и выбора задач. [Заявление автора](https://builder.aws.com/content/30HonEOE2KzaYCYlyDRdbE25yxz/ai-driven-development-life-cycle-reimagining-software-engineering), [Как проводился практикум Dynata](https://aws.amazon.com/blogs/architecture/how-dynata-scaled-ai-across-the-development-lifecycle-with-ai-dlc-and-kiro-ide/).

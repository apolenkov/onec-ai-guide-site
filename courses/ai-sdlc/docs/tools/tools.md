# Каталог инструментов для разработки 1С с ИИ

Возможности описаны по материалам авторов и поставщиков. Для выбора проверьте совместимость инструмента со своей версией 1С.

## Как выбирать

| Задача команды                               | Инструмент и где взять                                                                                                                                                       | Как проверить результат                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Уточнить требования и разбить работу         | Встроенные команды и навыки [1С:Напарника](https://code.1c.ai/support/) в EDT, либо роли и навыки из [`ai_rules_1c`](https://github.com/comol/ai_rules_1c)                   | Заказчик подтверждает критерии приемки. Проверьте лицензию `ai_rules_1c` до копирования его файлов                 |
| Исследовать метаданные и API платформы       | [1С:Напарник](https://code.1c.ai/support/) в EDT или [`bsl-context` MCP](https://github.com/Regsorm/bsl-context)                                                             | Сверьте имя объекта, сигнатуру метода и версию платформы с метаданными и синтакс-помощником целевой базы           |
| Изменить код с учетом БСП                    | [Skill по БСП](https://github.com/brake71/1c-ssl-skills/tree/v0.17/skills/bsp) для версии БСП 3.1.11; установщик для Codex, Claude Code и OpenCode опубликован в репозитории | Сверьте сигнатуры с XML-выгрузкой используемой БСП, запустите анализ BSL и проверьте diff                          |
| Найти ошибки и навигацию в BSL               | [BSL Language Server](https://github.com/1c-syntax/bsl-language-server) и его расширение для [Claude Code](https://github.com/1c-syntax/claude-code-bsl-lsp)                 | Запустите диагностику на измененных модулях и зафиксируйте версию сервера и настройки проекта                      |
| Проверить логику и пользовательский сценарий | [YAxUnit](https://github.com/bia-technologies/yaxunit) для unit-тестов; [Vanessa Automation](https://github.com/Pr-Mex/vanessa-automation) для функциональных сценариев      | Получите отчет тестов на целевой тестовой базе, сохраните данные, версии платформы и конфигурации                  |
| Выбрать модель для BSL-задач                 | [PRISM](https://prism.genlab-1c.ru/) и его [репозиторий](https://github.com/genlab-1c/prism)                                                                                 | Сопоставьте опубликованный набор с задачами команды, затем проверьте кандидатов на одинаковых обезличенных задачах |

Лицензия определяет условия кода. Отдельно проверьте условия модели, права агента и MCP-инструментов, сетевой маршрут и передаваемые данные. Одна и та же инструкция может работать с разными моделями и правами, а название плагина не определяет маршрут данных. Корпоративные договоры и настройки доступа в исследовании не проверялись.

По публикации на Хабре, Cursor и Claude Code недоступны пользователям из России с 04.09.2026. [Хабр, 05.09.2026](https://habr.com/ru/articles/1078814/)

## Skills и набор ролей

Пакет правил AWS AI-DLC версии v2.11.5 поставляет настройки для Claude Code, Codex CLI, Cursor, GitHub Copilot, opencode и Kiro. EDT и 1С:Напарник в этом перечне отсутствуют. [Совместимые агенты AWS](https://raw.githubusercontent.com/awslabs/aidlc-workflows/v2.11.5/README.md), [AI-DLC в команде 1С](../ai-dlc.md).

### `1c-ssl-skills`: узкий навык по БСП

Переносимый skill для Codex, Claude Code и OpenCode. Содержит `skills/bsp/SKILL.md`, 24 справки и `scripts/bsp_api.py` для сверки API с XML-выгрузкой БСП. Лицензия MIT. Автор указывает БСП 3.1.11, для другой версии сверяйте содержание с поставкой.

Проверены тег `v0.17` и commit `579d8a49d1a125ce3cb424ede8032118d798d8f3` от 22 ноября 2026 года через GitHub API. Точный файл [`skills/bsp/SKILL.md`](https://github.com/brake71/1c-ssl-skills/blob/579d8a49d1a125ce3cb424ede8032118d798d8f3/skills/bsp/SKILL.md). Установку и выполнение не проводили.

Источник: [README и состав](https://github.com/brake71/1c-ssl-skills/tree/579d8a49d1a125ce3cb424ede8032118d798d8f3), [лицензия MIT](https://github.com/brake71/1c-ssl-skills/blob/579d8a49d1a125ce3cb424ede8032118d798d8f3/LICENSE).

### `ai_rules_1c`: правила, команды и роли для разных агентов

Набор процессов, команд и ролей `planner`, `architect`, `developer`, `tester`, `code-reviewer`, с навыками тестов и поиска кода. Commit `f4dbf88a4d77231bd310f11598515d4b7522ec70` от 26 ноября 2026 года, проверен через GitHub API. Примеры: [`content/agents/planner.md`](https://github.com/comol/ai_rules_1c/blob/f4dbf88a4d77231bd310f11598515d4b7522ec70/content/agents/planner.md), [`content/skills/1c-business-tests/SKILL.md`](https://github.com/comol/ai_rules_1c/blob/f4dbf88a4d77231bd310f11598515d4b7522ec70/content/skills/1c-business-tests/SKILL.md).

README перечисляет Claude Code, Codex, Cursor, OpenCode, DeepSeek Harness, Kimi, Qwen и другие агенты. Инсталлятор переносит команды, адаптеры, правила и навыки в форматы клиента. Набор помогает задать планирование, разработку, тесты и ревью; фактическое применение зависит от клиента, выбранной модели и ее прав.

GitHub API не распознал лицензию, корневой `LICENSE` не найден. Пакет и команды не запускали. До выяснения лицензии ссылайтесь на оригинал, не копируйте файлы.

Источники: [`README.md` на проверенном commit](https://github.com/comol/ai_rules_1c/blob/f4dbf88a4d77231bd310f11598515d4b7522ec70/README.md), [каталог ролей](https://github.com/comol/ai_rules_1c/tree/f4dbf88a4d77231bd310f11598515d4b7522ec70/content/agents), [каталог навыков](https://github.com/comol/ai_rules_1c/tree/f4dbf88a4d77231bd310f11598515d4b7522ec70/content/skills).

## MCP с контекстом платформы

### `bsl-context`: локальная справка и валидация BSL

MCP-сервер индексирует `shcntx_ru.hbk` установленной платформы. Он ищет типы и методы, показывает члены типов, конструкторы и значения перечислений, проверяет вызовы, выражения и целые модули BSL. Также находит зарезервированные имена. Требуются Rust и локальная платформа, справка в репозитории не поставляется. `platform_path` задают явно, поскольку API зависит от версии.

Доступны stdio и локальный Streamable HTTP. Инструменты работают со справкой и диагностикой, без исполнения BSL в ИБ. Проверьте whitelist и сетевой bind. Лицензия MIT.

Commit `ae7e07759d6c1eec6a75b261daa0af67e9298202` от 27 ноября проверен через GitHub API. Тегированной версии нет. Сервер не собирали и не подключали к IDE. См. [`README.md` на commit](https://github.com/Regsorm/bsl-context/blob/ae7e07759d6c1eec6a75b261daa0af67e9298202/README.md).

Источники: [README и перечень MCP-инструментов](https://github.com/Regsorm/bsl-context/tree/ae7e07759d6c1eec6a75b261daa0af67e9298202), [лицензия MIT](https://github.com/Regsorm/bsl-context/blob/ae7e07759d6c1eec6a75b261daa0af67e9298202/LICENSE).

## Продолжение главы

- [IDE и статические проверки](tools-ide-1c-testing-and-benchmarks.md#ide-и-статические-проверки)
- [Официальный продукт 1С](tools-ide-1c-testing-and-benchmarks.md#официальный-продукт-1с)
- [Тестирование](tools-ide-1c-testing-and-benchmarks.md#тестирование)
- [Бенчмарк моделей](tools-ide-1c-testing-and-benchmarks.md#бенчмарк-моделей)
- [Как применять инструменты в работе команды](tools-ide-1c-testing-and-benchmarks.md#как-применять-инструменты-в-работе-команды)

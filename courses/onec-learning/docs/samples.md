# Пять открытых образцов 1С

```text
Vanessa Runner --> один справочник в XML и EDT
ГитКонвертер   --> структура прикладного проекта EDT
YAxUnit        --> документ, тест на BSL и сборка в CI
Vanessa        --> сценарий с действиями пользователя
BSL LS         --> правило анализа и BSL-файл для его проверки
```

## 1. Vanessa Runner

**Для чего открыть.** Сопоставь один и тот же `Справочник1` в двух форматах. В XML описание справочника лежит отдельно от каталога с его кодом. В EDT описание и модуль объекта лежат в одной папке. Пример маленький, его используют для проверок инструмента сборки.

- XML. Открой [`tests/e2e/fixtures/cf/Configuration.xml`](https://github.com/vanessa-opensource/vanessa-runner/blob/643ac63ec338ddda1343182c6da4a4518e16a145/tests/e2e/fixtures/cf/Configuration.xml) и [`tests/e2e/fixtures/cf/Catalogs/Справочник1.xml`](https://github.com/vanessa-opensource/vanessa-runner/blob/643ac63ec338ddda1343182c6da4a4518e16a145/tests/e2e/fixtures/cf/Catalogs/%D0%A1%D0%BF%D1%80%D0%B0%D0%B2%D0%BE%D1%87%D0%BD%D0%B8%D0%BA1.xml). Модуль объекта и управляемая форма лежат в [`tests/e2e/fixtures/cf/Catalogs/Справочник1`](https://github.com/vanessa-opensource/vanessa-runner/tree/643ac63ec338ddda1343182c6da4a4518e16a145/tests/e2e/fixtures/cf/Catalogs/%D0%A1%D0%BF%D1%80%D0%B0%D0%B2%D0%BE%D1%87%D0%BD%D0%B8%D0%BA1).
- EDT. Открой [`tests/e2e/fixtures/edt/Конфигурация/src/Configuration/Configuration.mdo`](https://github.com/vanessa-opensource/vanessa-runner/blob/643ac63ec338ddda1343182c6da4a4518e16a145/tests/e2e/fixtures/edt/%D0%9A%D0%BE%D0%BD%D1%84%D0%B8%D0%B3%D1%83%D1%80%D0%B0%D1%86%D0%B8%D1%8F/src/Configuration/Configuration.mdo) и [`tests/e2e/fixtures/edt/Конфигурация/src/Catalogs/Справочник1`](https://github.com/vanessa-opensource/vanessa-runner/tree/643ac63ec338ddda1343182c6da4a4518e16a145/tests/e2e/fixtures/edt/%D0%9A%D0%BE%D0%BD%D1%84%D0%B8%D0%B3%D1%83%D1%80%D0%B0%D1%86%D0%B8%D1%8F/src/Catalogs/%D0%A1%D0%BF%D1%80%D0%B0%D0%B2%D0%BE%D1%87%D0%BD%D0%B8%D0%BA1). Сравни путь к `ObjectModule.bsl` и расширение файла формы.
- Автоматизация. В [`README.md`](https://github.com/vanessa-opensource/vanessa-runner/blob/643ac63ec338ddda1343182c6da4a4518e16a145/README.md) есть команды `vrunner`, в [`.github/workflows/e2e-edt.yml`](https://github.com/vanessa-opensource/vanessa-runner/blob/643ac63ec338ddda1343182c6da4a4518e16a145/.github/workflows/e2e-edt.yml) видны установка EDT и запуск тестов.

Публикует `vanessa-opensource`. [Репозиторий](https://github.com/vanessa-opensource/vanessa-runner), [коммит `643ac63`](https://github.com/vanessa-opensource/vanessa-runner/commit/643ac63ec338ddda1343182c6da4a4518e16a145), [данные GitHub](https://api.github.com/repos/vanessa-opensource/vanessa-runner).

## 2. 1С:ГитКонвертер

**Для чего открыть.** Посмотри, как в EDT размещают метаданные прикладной конфигурации, форму справочника и общий модуль. Проект переносит историю из хранилища конфигураций 1С в Git.

- Начни с [`GitConverter/.project`](https://github.com/1C-Company/GitConverter/blob/55d71967c41825256e48b9c7d2b13224a88a76e4/GitConverter/.project) и [`GitConverter/src/Configuration/Configuration.mdo`](https://github.com/1C-Company/GitConverter/blob/55d71967c41825256e48b9c7d2b13224a88a76e4/GitConverter/src/Configuration/Configuration.mdo). Затем открой [`GitConverter/src/Catalogs/ВерсииХранилища`](https://github.com/1C-Company/GitConverter/tree/55d71967c41825256e48b9c7d2b13224a88a76e4/GitConverter/src/Catalogs/%D0%92%D0%B5%D1%80%D1%81%D0%B8%D0%B8%D0%A5%D1%80%D0%B0%D0%BD%D0%B8%D0%BB%D0%B8%D1%89%D0%B0). В одной папке есть описание справочника, модуль объекта, модуль менеджера и формы.
- Найди код переиспользуемых процедур в [`GitConverter/src/CommonModules/КонвертацияХранилища/Module.bsl`](https://github.com/1C-Company/GitConverter/blob/55d71967c41825256e48b9c7d2b13224a88a76e4/GitConverter/src/CommonModules/%D0%9A%D0%BE%D0%BD%D0%B2%D0%B5%D1%80%D1%82%D0%B0%D1%86%D0%B8%D1%8F%D0%A5%D1%80%D0%B0%D0%BD%D0%B8%D0%BB%D0%B8%D1%89%D0%B0/Module.bsl). Назначение проекта и переход на EDT описаны в [`docs/Home.md`](https://github.com/1C-Company/GitConverter/blob/55d71967c41825256e48b9c7d2b13224a88a76e4/docs/Home.md).
- [`.github/workflows/docs.yml`](https://github.com/1C-Company/GitConverter/blob/55d71967c41825256e48b9c7d2b13224a88a76e4/.github/workflows/docs.yml) показывает публикацию документации. Пример сборки конфигурации смотри в YAxUnit.

Публикует фирма "1С" через `1C-Company`. Образец для чтения структуры EDT. [Репозиторий](https://github.com/1C-Company/GitConverter), [коммит `55d7196`](https://github.com/1C-Company/GitConverter/commit/55d71967c41825256e48b9c7d2b13224a88a76e4), [данные GitHub](https://api.github.com/repos/1C-Company/GitConverter).

## 3. YAxUnit

**Для чего открыть.** Проследи бизнес-логику документа и разберись, как команда собирает расширения и запускает тесты 1С на тестовой базе.

- В учебной конфигурации открой [`fixtures/demo-configuration/src/Documents/РасходТовара/ObjectModule.bsl`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/fixtures/demo-configuration/src/Documents/%D0%A0%D0%B0%D1%81%D1%85%D0%BE%D0%B4%D0%A2%D0%BE%D0%B2%D0%B0%D1%80%D0%B0/ObjectModule.bsl). В `ОбработкаПроведения` найди запись о расходе в регистре `ТоварныеЗапасы`. Объявление регистра лежит в [`fixtures/demo-configuration/src/AccumulationRegisters/ТоварныеЗапасы/ТоварныеЗапасы.mdo`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/fixtures/demo-configuration/src/AccumulationRegisters/%D0%A2%D0%BE%D0%B2%D0%B0%D1%80%D0%BD%D1%8B%D0%B5%D0%97%D0%B0%D0%BF%D0%B0%D1%81%D1%8B/%D0%A2%D0%BE%D0%B2%D0%B0%D1%80%D0%BD%D1%8B%D0%B5%D0%97%D0%B0%D0%BF%D0%B0%D1%81%D1%8B.mdo).
- В [`tests/src/CommonModules/ОМ_ЮТЗапросы/Module.bsl`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/tests/src/CommonModules/%D0%9E%D0%9C_%D0%AE%D0%A2%D0%97%D0%B0%D0%BF%D1%80%D0%BE%D1%81%D1%8B/Module.bsl) прочитай `ИсполняемыеСценарии` и проверку поля через `ЮТест.ОжидаетЧто(...).Равно(...)`.
- CI начинается в [`.github/workflows/perform-tests.yml`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/.github/workflows/perform-tests.yml). По нему открой [`step-export-xml.yml`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/.github/workflows/step-export-xml.yml) (EDT в XML), [`step-build-artifacts-windows.yml`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/.github/workflows/step-build-artifacts-windows.yml) (импорт и файлы поставки) и [`step-run-tests.yml`](https://github.com/bia-technologies/yaxunit/blob/8b225d1bd5ff8682a7a393cf967946316b566f38/.github/workflows/step-run-tests.yml) (база, запуск и публикация `report.xml` в формате JUnit).

Публикует BIA Technologies. [Репозиторий](https://github.com/bia-technologies/yaxunit), [коммит `8b225d1`](https://github.com/bia-technologies/yaxunit/commit/8b225d1bd5ff8682a7a393cf967946316b566f38), [данные GitHub](https://api.github.com/repos/bia-technologies/yaxunit).

## 4. Vanessa Automation

**Для чего открыть.** Прочитай тест интерфейса на Gherkin. В нем видно, какие действия пользователя выполняет тест и какое состояние формы он проверяет.

- В [`features/Core/CheckSteps/МодифицированностьФормы.feature`](https://github.com/Pr-Mex/vanessa-automation/blob/1b59a82982bb709bcd394ecbb96e39b66d9bf5af/features/Core/CheckSteps/%D0%9C%D0%BE%D0%B4%D0%B8%D1%84%D0%B8%D1%86%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D1%8C%D0%A4%D0%BE%D1%80%D0%BC%D1%8B.feature) проследи создание элемента справочника, правку поля и исчезновение признака изменений после записи. Другие тесты того же типа лежат в [`features/Core/CheckSteps`](https://github.com/Pr-Mex/vanessa-automation/tree/1b59a82982bb709bcd394ecbb96e39b66d9bf5af/features/Core/CheckSteps).
- В [`.github/workflows/main.yml`](https://github.com/Pr-Mex/vanessa-automation/blob/1b59a82982bb709bcd394ecbb96e39b66d9bf5af/.github/workflows/main.yml) есть отдельный пример статической проверки через Sonar. Шаги пользовательского сценария смотри в `.feature`.

Публикует `Pr-Mex`. [Репозиторий](https://github.com/Pr-Mex/vanessa-automation), [коммит `1b59a82`](https://github.com/Pr-Mex/vanessa-automation/commit/1b59a82982bb709bcd394ecbb96e39b66d9bf5af), [данные GitHub](https://api.github.com/repos/Pr-Mex/vanessa-automation).

## 5. BSL Language Server

**Для чего открыть.** Сопоставь объяснение диагностики с файлом, на котором ее проверяют. Пример помогает читать предупреждения линтера, даже если среда 1С еще не установлена.

- Открой [`docs/diagnostics/EmptyCodeBlock.md`](https://github.com/1c-syntax/bsl-language-server/blob/e146f70113c236562053bd17239a84c734cd1547/docs/diagnostics/EmptyCodeBlock.md) и [`src/test/resources/diagnostics/EmptyCodeBlockDiagnostic.bsl`](https://github.com/1c-syntax/bsl-language-server/blob/e146f70113c236562053bd17239a84c734cd1547/src/test/resources/diagnostics/EmptyCodeBlockDiagnostic.bsl). Найди пустой блок и вариант с кодом внутри.
- В [`docs/index.md`](https://github.com/1c-syntax/bsl-language-server/blob/e146f70113c236562053bd17239a84c734cd1547/docs/index.md) найди `--analyze`, `--srcDir` и `--reporter`. По этим параметрам видно, как передать папку с исходниками и получить отчет для CI.

Публикует сообщество `1c-syntax`. [Репозиторий](https://github.com/1c-syntax/bsl-language-server), [коммит `e146f70`](https://github.com/1c-syntax/bsl-language-server/commit/e146f70113c236562053bd17239a84c734cd1547), [данные GitHub](https://api.github.com/repos/1c-syntax/bsl-language-server).

Ссылки на открытые проекты проверены 17.12.2026.

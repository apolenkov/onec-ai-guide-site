# Обучение 1С: онбординг и колода

Личное обучение 1С: с нуля до чтения рабочих проектов.

```text
courses/onec-learning/
|-- README.md                  этот файл
|-- docs/                      наши тексты
|   |-- glossary.md            термины 1С в переводе на язык обычной разработки
|   |-- onboarding.md          что такое 1С простыми словами и маршрут на первую неделю
|   `-- samples.md             пять открытых проектов 1С для разбора
`-- slides/                    колода «1С и ИИ с нуля»
    |-- deck.css               оформление слайдов
    |-- deck.browser.ts        листание, заметки, подвал источников при печати
    |-- index.html             слайды; грузит deck.js и notes.js
    `-- notes.browser.ts       заметки и источники к слайдам
```

Тексты: [онбординг](docs/onboarding.md), [словарь](docs/glossary.md), [открытые проекты](docs/samples.md).

Скрипты колоды написаны на TypeScript (`*.browser.ts`), страница грузит `deck.js` и `notes.js`. Их в Git нет:
перед открытием колоды выполните из корня рабочей области `npm ci` (один раз) и `npm run build:browser` — она пишет `.js` рядом с исходниками.
Колода открывается в браузере из файла [slides/index.html](slides/index.html):
стрелки листают слайды, кнопка «Заметки и источники» показывает пояснение к текущему слайду.
PDF колоды лежит в релизе
[archive-onec-learning-2026-12-12](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/archive-onec-learning-2026-12-12).

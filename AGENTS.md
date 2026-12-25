# onec-ai-guide-site

Открытый сайт «ИИ в разработке 1С» на GitHub Pages. Отдает корень ветки `main`.

## Где что лежит

```text
courses/ai-sdlc/site/    исходники сайта, карта внутри в README
courses/onec-learning/slides/   восемь прежних адресов курса: сборка строит страницы переезда в пример на GitHub
*.html, process/, templates/, training/, styles/, *.js   собранный результат
docs/                      собранный результат: прежние адреса глав, а не документация
404.html                 единственная страница, которую правят руками
scripts/                 сборка, сервер, проверка ссылок, список адресов
tools/                   общий код сборки
examples/order-address/  правило заказа на языке 1С и его тест
tests/                   unit и e2e
openspec/                требования
standards/               копия общего эталона
```

## Сборка

1. Правьте исходники в `courses/ai-sdlc/site/`.
2. `npm run build:site`, затем закоммитьте исходники вместе с результатом.
3. После новой страницы или якоря: `npm run record:addresses`.

PDF и PowerPoint прежних выпусков лежат в релизах GitHub: их не пересобирают и не заменяют.

## Команды

```sh
npm ci
npm run serve         # http://127.0.0.1:4173/
npm run check:site    # корень равен сборке
npm run check         # перед слиянием
oscript examples/order-address/test.os   # при правке примера
```

## Запрещено

- Править руками собранные файлы и списки адресов `scripts/published-*.json`.
- Менять или убирать опубликованные адреса и якоря.
- Менять `standards/`: копия с контрольной суммой.
- Писать в файлы персональные и внутренние данные, пути своей машины.
- Обходить хуки (`--no-verify`).

Правки, проверки и pull request: [CONTRIBUTING.md](CONTRIBUTING.md). Ревью: [REVIEW.md](REVIEW.md). Обзор проекта: [README.md](README.md).

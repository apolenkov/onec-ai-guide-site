# Колоды, брифинг и видео

Колоды и брифинг руководства «ИИ в работе команды 1С»: [README курса](../README.md). Числа на слайдах берутся из [data/](../data/cases.yaml) через `data-tokens.ts`.

```text
courses/ai-sdlc/slides/
|-- build.ts                            печатает deck.pdf и slide-NN.png
|-- build.test.ts                       тесты очистки профиля Chrome и старых кадров
|-- check-links/                        проверка ссылок в PDF
|   |-- check-links.ts                  проверяет ссылки в PDF
|   `-- check-links.test.ts             тесты разбора ссылок
|-- data-docs.test.ts                   числа глав сверены с data/cases.yaml
|-- data-tokens.test.ts                 тесты подстановки
|-- data-tokens.ts                      подставляет числа из data/
|-- deck-split.test.ts                  тесты колод с продолжением: страница и печатная копия показывают все слайды по порядку
|-- links.browser.ts                    ссылки колод: g: и m: ведут на руководство и отчёт, все открываются в новой вкладке
|-- pptxgen.ts                          PptxGenJS для сборок PowerPoint
|-- sequence.test.ts                    тесты последовательного запуска
|-- sequence.ts                         запускает задачи по одной, в порядке списка
|-- ai-in-1c-development/               колода «ИИ в разработке 1С», 9 слайдов
|   |-- deck.css                        оформление
|   |-- index.html                      слайды 1–3, подключает остальные
|   |-- slides-2.browser.ts             слайды 4–9: данные, выводы, внедрение
|   `-- fonts/                          шрифты колоды
|       |-- LICENSE.md                  лицензия шрифтов: SIL OFL 1.1
|       |-- onest-cyrillic.woff2        Onest, кириллица
|       |-- onest-latin-ext.woff2       Onest, латиница расширенная
|       |-- onest-latin.woff2           Onest, латиница
|       |-- unbounded-cyrillic.woff2    Unbounded, кириллица
|       `-- unbounded-latin.woff2       Unbounded, латиница
|-- sdlc-standard-and-ai/               колода «Стандарт и ИИ», 15 слайдов
|   |-- deck.css                        оформление
|   |-- index.html                      слайды 1–5, подключает остальные
|   |-- slides-1.browser.ts             слайды 6–7: код, окружения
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
|       |-- tts-neural/                 части озвучки Qwen: сервер, клиент Gradio, склейка
|       |   |-- audio.ts                частота wav, предложения строки, склейка ffmpeg
|       |   |-- backend.ts              локальный сервер Qwen: запуск, ожидание, остановка
|       |   |-- gradio.ts               клиент Gradio: соединение и разбор ответов
|       |   `-- model.ts                поиск весов Qwen в кэшах Hugging Face
|       `-- voice/                      образец голоса
|           `-- female-ref.txt          слова образца голоса
`-- training/                           брифинг «Как применять ИИ в 1С», 8 слайдов
    |-- briefing.css                    оформление
    |-- briefing.html                   слайды; их копирует сайт
    |-- build-briefing-pptx.check.ts    тесты собранного PowerPoint
    |-- build-briefing-pptx.test.ts     тесты текста слайдов
    `-- build-briefing-pptx.ts          собирает PowerPoint из HTML
```

Сборка колод, брифинга и видео, нужные программы и запреты озвучки — в таблице «Сборка» [README курса](../README.md#сборка).

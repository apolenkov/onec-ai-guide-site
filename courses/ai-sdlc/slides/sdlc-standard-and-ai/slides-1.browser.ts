// Classic script of the deck page: a block, so the slide scripts do not share a global `stage`.
{
  const stage = document.getElementById("stage");
  if (!stage) throw new Error("slides-1: на странице нет #stage");
  stage.insertAdjacentHTML(
    "beforeend",
    `
<section class="slide">
<h2>У каждой части кода один источник истины, путь к Git не останавливает очередь</h2>
<div class="body">
<div class="sto">
<div class="in"><div><b>Задача</b>ревью до помещения</div><div><b>Хранилище технического проекта</b>новое, из файла .cf основного; объединение после ревью и тестов</div><div><b>Хранилище исправлений</b>новое на каждую исправительную версию, правка повторяется в основном</div></div>
<svg width="110" height="234" viewBox="0 0 110 234" aria-hidden="true"><path d="M0 35C55 35 50 117 106 117" stroke="#233645" stroke-width="3" fill="none"/><path d="M0 117C55 117 50 117 106 117" stroke="#233645" stroke-width="3" fill="none"/><path d="M0 199C55 199 50 117 106 117" stroke="#233645" stroke-width="3" fill="none"/></svg>
<div class="one a"><b>Основное хранилище</b><p>Всегда можно выпустить: помещают только проверенное</p></div>
<div></div>
<div class="card"><h3>Метка выпуска</h3></div>
</div>
<p class="lbl">Путь к Git: основная конфигурация остается в хранилище</p>
<div class="pipe sm">
<div class="card a"><h3>Хранилище</h3><p>источник истины</p></div>
<div class="card a"><h3>Выгрузка в XML</h3><p>пакетный режим или ibcmd</p></div>
<div class="card a"><h3>Зеркало в Git</h3><p>только чтение</p></div>
<div class="card a"><h3>Анализ кода</h3><p>BSL Language Server</p></div>
<div class="card"><h3>Первое расширение</h3><p>в EDT и Git, практика стандарта</p></div>
</div>
<p class="rule">Расширение не правят одновременно в хранилище и в Git.</p>
</div>
<footer><span>Источник: Стандарт SDLC 1С, раздел Код, окружения, ревью. Первое расширение: практика стандарта. Принцип постепенного перехода: <a href="https://its.1c.ru/db/content/edtdoc/src/topics/t000219.html">методика 1С</a>, хранилища: <a href="https://its.1c.ru/db/v8std/content/709/hdoc">стандарт 1С 709</a></span></footer>
</section>

<section class="slide">
<h2>Проверки идут на тестовой базе, рабочая база только для выпуска</h2>
<div class="body">
<div class="env">
<div class="lb">Минимальный уровень</div>
<div class="card a">База разработчика, подключена к хранилищу</div>
<div class="card a" style="background:none;box-shadow:none;border:2px dashed #b9c4d1;color:var(--muted);font-weight:400">сборочной нет: выгрузка и анализ скриптом</div>
<div class="card a">Общая изолированная тестовая база</div>
<div class="card a">Предрабочая копия для обновления типовой</div>
<div class="card prod">Рабочая база<small>только испытанный файл, выпускает ответственный</small></div>
<div class="lb">Целевой уровень</div>
<div class="card a">База из ветки задачи</div><div class="card a">Сборочная база из коммита в CI</div><div class="card a">Тестовая база на сборку-кандидат</div><div class="card a">Предрабочая копия при изменении структуры</div>
<div></div><div class="ck">правка и отладка</div><div class="ck">сборка и автопроверки</div><div class="ck">приемка, права, регрессия</div><div class="ck">репетиция выпуска на объеме рабочих данных</div><div class="ck">работа пользователей</div>
</div>
<p class="rule">В тестовой базе отключены рабочие обмены и внешние отправки. Если в копии есть персональные данные, они обезличены. Рабочая база не заменяет тестовую.</p>
</div>
<footer><span>Источник: Стандарт SDLC 1С, раздел Код, окружения, ревью. На сайте: <a href="g:docs/pilot.html">если тестового стенда нет</a></span></footer>
</section>
`,
  );
}

// Classic script of the deck page: a block, so the slide scripts do not share a global `stage`.
{
  const stage = document.getElementById("stage");
  if (!stage) throw new Error("slides-2: на странице нет #stage");
  stage.insertAdjacentHTML(
    "beforeend",
    `
<section class="slide">
<h2>Мерить у себя: время задачи и часы всех ролей</h2>
<div class="body">
<div class="two">
<div><h3>Ощущение и замер расходятся</h3><span class="s">METR, 2025: {{cases.metr.developers}} опытных разработчиков, {{cases.metr.tasks}} задач в открытых проектах. Не 1С</span>
<div class="div">
<div><div class="bar feel">{{cases.metr.feelPercent}}%</div></div><div class="lab">Ощущение участников: с ИИ на {{cases.metr.feelPercent}}% быстрее</div>
<div class="lab r">Замер: с ИИ на {{cases.metr.measuredPercent}}% дольше</div><div><div class="bar meas">{{cases.metr.measuredPercent}}%</div></div>
<div class="ends"><span>быстрее</span><span>дольше</span></div>
</div>
<p class="upd">Обновление METR, 24.02.2026: точно оценить эффект в новом замере авторам не удалось. По их мнению, в начале 2026 года ИИ, вероятно, ускорял разработчиков сильнее, чем в 2025.</p>
</div>
<div><h3>Часы разработки упали, аналитиков выросли</h3><span class="s">iTeal, часы в месяц, январь и август 2026. Учет одной компании без контрольной группы</span>
<svg class="slope" viewBox="0 0 640 330" width="640" height="330" role="img" aria-label="Аналитика с {{cases.iteal.analyticsStart}} до {{cases.iteal.analyticsEnd}} часов, разработка с {{cases.iteal.devStart}} до {{cases.iteal.devEnd}} часов">
<line x1="150" y1="16" x2="150" y2="292" stroke="#d3dbe4" stroke-width="2"/><line x1="470" y1="16" x2="470" y2="292" stroke="#d3dbe4" stroke-width="2"/>
<path d="M150 111.5 L470 29.4" stroke="#0f2340"/>
<path d="M150 172 L470 265.5" stroke="#5d6d81"/>
<circle cx="150" cy="111.5" r="8" fill="#0f2340"/><circle cx="470" cy="29.4" r="8" fill="#0f2340"/><circle cx="150" cy="172" r="8" fill="#5d6d81"/><circle cx="470" cy="265.5" r="8" fill="#5d6d81"/>
<text class="v" x="132" y="119" text-anchor="end">{{cases.iteal.analyticsStart}}</text><text class="v" x="132" y="180" text-anchor="end">{{cases.iteal.devStart}}</text>
<text class="v" x="490" y="37">{{cases.iteal.analyticsEnd}}</text><text x="490" y="62">аналитика</text>
<text class="v" x="490" y="262">{{cases.iteal.devEnd}}</text><text x="490" y="287">разработка</text>
<text x="150" y="322" text-anchor="middle">январь</text><text x="470" y="322" text-anchor="middle">август</text>
</svg>
</div>
</div>
<p class="moral">Поэтому в журнале считаем срок от принятия задачи до готовности к выпуску, все часы вместе с проверками и переделками и отмечаем, где помогал ИИ.</p>
</div>
<footer><span>Источник: <a href="https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/">METR, 10.07.2025</a> и <a href="https://metr.org/blog/2026-02-24-uplift-update/">24.02.2026</a>, <a href="https://iteal.ru/blog/ai-v-komande-1c/">iTeal, 21.09.2026</a>, <a href="g:docs/measurement.html">метрики на сайте</a></span></footer>
</section>

<section class="slide">
<h2>Порядок работы: ИИ готовит, человек решает</h2>
<div class="body">
<div class="lanes">
<div></div>
<div class="st"><em>1</em>Запрос</div><div class="st"><em>2</em>Анализ</div><div class="st"><em>3</em>Проверки</div><div class="st"><em>4</em>Разработка</div><div class="st"><em>5</em>Проверка коллегой</div><div class="st"><em>6</em>Приемка</div><div class="st"><em>7</em>Выпуск</div><div class="st"><em>8</em>Наблюдение</div>
<div class="lh"><span class="tag t-ai">ИИ</span></div>
<div class="cell ai">разбирает устную заявку, дает примеры</div><div class="cell ai">находит объект и место вызова</div><div class="cell ai">пишет тест по бизнес-правилу</div><div class="cell ai">предлагает правку</div><div class="cell ai">сверяет изменение с примерами</div><div></div><div></div><div></div>
<div class="lh"><span class="tag t-hum">Человек</span></div>
<div class="cell hu">заказчик, аналитик</div><div class="cell hu">аналитик, разработчик</div><div class="cell hu">аналитик, разработчик, тестировщик</div><div class="cell hu">разработчик проверяет предложения ИИ</div><div class="cell hu">другой разработчик</div><div class="cell hu">заказчик, аналитик или тестировщик проверяют сценарий на тестовой базе</div><div class="cell hu">ответственный за выпуск: копия базы, выпуск</div><div class="cell hu">ответственный за выпуск: сценарий, журнал регистрации</div>
<div class="gate"><span>Выпуск только после всех обязательных проверок</span></div>
</div>
<div class="rules"><p>ИИ не выпускает изменения и не подключается к рабочей базе. Пропущенная обязательная проверка блокирует выпуск так же, как ошибка.</p><p>Порядок подходит для Конфигуратора с хранилищем и для EDT (новая среда 1С) с Git.</p></div>
</div>
<footer><span>Источник: <a href="g:docs/pilot.html">восемь шагов на сайте</a>, <a href="g:docs/team-patterns.html">задания для ИИ</a></span></footer>
</section>

<section class="slide">
<h2>1С:Напарник отправляет код на серверы 1С: до подключения нужно решение ИБ</h2>
<div class="body">
<div class="flow">
<div class="box b1"><h3>Наша конфигурация</h3><p>запросы разработчика, метаданные, формы, модули</p></div>
<div class="arr">п. 9<svg width="120" height="24" viewBox="0 0 120 24"><path d="M4 12H104M96 4l12 8-12 8" stroke="#bf3f0b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="box b2"><h3>Серверы 1С</h3><p>плагин в EDT без доплаты до {{cases.api.pluginFreeUntil}}; API (подключение из других программ) с 1 декабря платный, от {{cases.api.priceFromRub}} ₽ за ключ в месяц</p></div>
<div class="arr">п. 10<svg width="120" height="24" viewBox="0 0 120 24"><path d="M4 12H104M96 4l12 8-12 8" stroke="#bf3f0b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="box b3"><h3>Права 1С на этот код</h3><p>бессрочная безвозмездная лицензия; 1С может передавать права своим сотрудникам и подрядчикам, в том числе для обучения моделей</p></div>
</div>
<div class="ask"><span class="tag t-hum">Вопрос к ИБ</span><p>Вправе ли команда дать такую лицензию на код заказчика?</p></div>
<small>Согласие дается самим использованием: кто начал работать с Напарником, принял соглашение целиком. Лицензиат подтверждает, что вправе дать такую лицензию.</small>
</div>
<footer><span>Источник: <a href="https://code.1c.ai/user_agreement/">соглашение 1С:Напарника, п. 9-10 и вводная часть</a>, <a href="https://code.1c.ai/support/">справка</a>, <a href="https://1c.ru/news/info.jsp?id=35186">письмо 1С № 35186</a></span></footer>
</section>

<section class="slide">
<h2>Как команда может проверить ИИ на своих задачах</h2>
<div class="body">
<ol class="milestones">
<li><h3>Условия работы</h3><p>ИБ и владельцы кода уточняют, какой код можно передавать в 1С. Если передача запрещена, команда проверяет порядок работы без Напарника.</p></li>
<li><h3>Первые доработки</h3><p>Команда берет похожие задачи из своей очереди. В журнале видно, где помогал ИИ и сколько времени потратил каждый участник.</p></li>
<li><h3>После выпуска</h3><p>Команда отмечает ошибки, которые обнаружились после выпуска, и связывает их с доработками.</p></li>
<li><h3>Разбор результатов</h3><p>Если есть похожие задачи без ИИ, команда сравнивает часы и ошибки. Первые наблюдения помогают решить, что стоит проверить дальше.</p></li>
</ol>
</div>
<footer><span>Материалы руководства: <a href="g:docs/decision.html">выбор инструмента</a>, <a href="g:docs/measurement.html">метрики</a>, <a href="g:templates/pilot.csv">журнал задач</a></span></footer>
</section>

<section class="slide dark">
<h2>Что взять из руководства для первой доработки</h2>
<div class="body materials">
<ul>
<li><h3><a href="g:docs/pilot.html">Восемь шагов доработки</a></h3><p>Как распределить работу между людьми и ИИ от заявки до выпуска.</p></li>
<li><h3><a href="g:templates/pilot.csv">Журнал задач</a></h3><p>Куда записать время участников, проверки и ошибки после выпуска.</p></li>
<li><h3><a href="g:practice.html">Учебный разбор</a></h3><p>Как разобрать заказ от первого вопроса к ИИ до проверки перед выпуском.</p></li>
</ul>
<div class="site"><img src="qr-site.png" alt="QR-код сайта руководства"><a href="g:">apolenkov.github.io/onec-ai-guide-site</a></div>
</div>
<footer><span>Руководство для команды 1С</span></footer>
</section>

<section class="slide">
<h2>Первоисточники</h2>
<div class="body"><table class="src">
<tbody>
<tr><td>Руководство для команды</td><td><a href="g:">apolenkov.github.io/onec-ai-guide-site</a></td></tr>
<tr><td>Замер METR</td><td><a href="https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/">metr.org, 10.07.2025</a></td></tr>
<tr><td>Обновление METR</td><td><a href="https://metr.org/blog/2026-02-24-uplift-update/">metr.org, 24.02.2026</a></td></tr>
<tr><td>Опрос "Магнита", слайд 16</td><td><a href="m:">доклад Magnit Tech на сайте 1С</a></td></tr>
<tr><td>Интегратор, {{cases.integrator.tasks}} задач</td><td><a href="https://cifp.ru/2026/10/13/ii-v-proektah-1s-uskorenie-v-6-8-raza-na-realnyh-zadachah/">cifp.ru, 13.10.2026</a></td></tr>
<tr><td>DNS, документ за {{cases.dns.hours}} часа</td><td><a href="https://infostart.ru/journal/news/mir-1s/kak-s-pomoshchyu-ii-agentov-sozdali-novyy-dokument-v-1s-za-chetyre-chasa-vmesto-dvukh-dney_2826336/">Инфостарт, 23.10.2026</a></td></tr>
<tr><td>Прогон PRISM</td><td><a href="https://infostart.ru/1c/articles/2794367/">Инфостарт, замер {{cases.prism.date}}</a></td></tr>
<tr><td>Часы iTeal</td><td><a href="https://iteal.ru/blog/ai-v-komande-1c/">iteal.ru, 21.09.2026</a></td></tr>
<tr><td>Соглашение 1С:Напарника</td><td><a href="https://code.1c.ai/user_agreement/">code.1c.ai</a></td></tr>
<tr><td>Бесплатный период, API и тарифы</td><td><a href="https://1c.ru/news/info.jsp?id=35186">письмо 1С № 35186, 25.11.2026</a></td></tr>
</tbody></table></div>
<footer><span>Цифры сверены по этим страницам 28-30.11.2026. Все ссылки открылись без входа при проверке 30.11.</span></footer>
</section>
`,
  );
}

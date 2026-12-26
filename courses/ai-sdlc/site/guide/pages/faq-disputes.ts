// The six disputes about the commands of the Configurator: the answer and what 1C printed on 25 and 26 December 2026.

import { PLATFORM_TRIALS } from "../reference.ts";
import { type Question, rawCommands, WINDOWS } from "./faq-question.ts";

const REPEAT_TITLE = "Команды и пояснения к ним";
const trial = (label: string): string => `, <a href="${PLATFORM_TRIALS}">${label}</a>`;

const ADMIN =
  '<a href="https://its.1c.ru/db/v854doc/bookmark/adm/TI000000493">Руководство администратора, приложение 7</a>';
const TOPIC = "https://forum.infostart.ru/forum9/topic335369/";
const FORUM = `<a href="${TOPIC}">тема на форуме Инфостарта</a>`;
const METHOD =
  '<a href="https://its.1c.ru/db/content/metod8dev/src/developers/platform/metod/query/i8102594.htm">методика 1С</a>';

export const disputes: readonly Question[] = [
  {
    id: "gde-params",
    jump: "ГДЕ и параметры",
    question: "«Условия всегда ставим в параметры, так велит стандарт»",
    answer:
      "По измерению, например по валюте, да: ответ тот же. По реквизиту или ресурсу ответ может стать другим, это показано в методике 1С",
    proof:
      '<table aria-label="Курсы валют из примера методики"><tbody><tr><th scope="col">Дата</th><th scope="col">Валюта, измерение</th><th scope="col">Курс</th><th scope="col">Источник, реквизит</th></tr><tr><td>19.03</td><td>USD</td><td>31.00</td><td>печать</td></tr><tr><td>19.03</td><td>EUR</td><td>34.00</td><td>печать</td></tr><tr><td>20.03</td><td>USD</td><td>31.10</td><td>интернет</td></tr></tbody></table><p>Просим последние курсы из печати. Сначала выбрать последние, потом отобрать (ГДЕ): только EUR. Сначала отобрать, потом выбрать последние (параметры): EUR и USD. Пример из методики 1С, мы повторили его на учебной 1С, ответы совпали:</p><pre>по реквизиту, ГДЕ:         EUR 34.00\nпо реквизиту, параметры:   EUR 34.00; USD 31.00\nпо измерению, ГДЕ:         USD 31.10\nпо измерению, параметры:   USD 31.10</pre>',
    from: `<a href="https://its.1c.ru/db/content/metod8dev/src/developers/platform/metod/query/i8102594.htm">методика 1С о виртуальных таблицах срезов</a>`,
    repeat: rawCommands(
      REPEAT_TITLE,
      "Нужен периодический регистр сведений, где у валюты последняя запись из другого источника,\nа более ранняя из нужного, как USD в таблице. Иначе ответы совпадут\n\nВЫБРАТЬ Валюта, Курс ИЗ РегистрСведений.КурсыВалют.СрезПоследних() ГДЕ Источник = &Источник\nВЫБРАТЬ Валюта, Курс ИЗ РегистрСведений.КурсыВалют.СрезПоследних(, Источник = &Источник)\n\nи по измерению, ответы одинаковые:\nВЫБРАТЬ Валюта, Курс ИЗ РегистрСведений.КурсыВалют.СрезПоследних() ГДЕ Валюта = &Валюта\nВЫБРАТЬ Валюта, Курс ИЗ РегистрСведений.КурсыВалют.СрезПоследних(, Валюта = &Валюта)",
    ),
  },
  {
    id: "one-module",
    jump: "Один модуль",
    question: "«У нас хранилище, а не Git, и вся конфигурация выгружается долго»",
    answer:
      "Git не нужен. Захватите модуль в хранилище, выгрузите до и после правки. Еще три приема в следующих трех ответах",
    proof:
      "<p>Выгрузили один модуль за несколько секунд:</p><pre>/DumpConfigToFiles до -listFile список.txt     код 0\nCommonModules/ЗаказыПокупателейКлиентСервер.xml\nCommonModules/ЗаказыПокупателейКлиентСервер/Ext/Module.bsl</pre><p>В другой модуль вверх добавили процедуру и запустили BSL LS для проверки кода:</p><pre>BSL LS до:      строка 3 EmptyCodeBlock\nBSL LS после:   строка 7 EmptyCodeBlock, 13 EmptyCodeBlock,\n                7 MagicNumber, 1 ConsecutiveEmptyLines\nпо номерам строк новых 4, по тексту и числу 3:\nстрока 13 старая, это бывшая строка 3</pre><p>Большую конфигурацию не замеряли.</p><p><b>Документация 1С:</b> -listFile «указывает файл со списком объектов метаданных и/или внешних свойств, которые будут выгружены».</p>",
    from: ADMIN + trial("Выгрузка и замечания"),
    repeat: rawCommands(
      REPEAT_TITLE,
      WINDOWS +
        'список.txt в кодировке UTF-8 с BOM, одна строка: ОбщийМодуль.ИмяМодуля\nформы и другие вложенные объекты пишите отдельными строками\nпапки do, posle, o1 и o2 в C:\\proba создайте пустыми\nнужны Java 21 и bsl-language-server-1.0.7-exec.jar: github.com/1c-syntax/bsl-language-server/releases\nкоманды java запускайте из папки, где лежит этот файл\n\nB DESIGNER /F "C:\\база" /DumpConfigToFiles "C:\\proba\\do" -listFile "C:\\proba\\список.txt" /Out "C:\\proba\\1.txt"\nправка в Конфигураторе, сохранить, закрыть\nB DESIGNER /F "C:\\база" /DumpConfigToFiles "C:\\proba\\posle" -listFile "C:\\proba\\список.txt" /Out "C:\\proba\\2.txt"\njava -jar bsl-language-server-1.0.7-exec.jar analyze -s "C:\\proba\\do" -o "C:\\proba\\o1" -r json\njava -jar bsl-language-server-1.0.7-exec.jar analyze -s "C:\\proba\\posle" -o "C:\\proba\\o2" -r json\n\nв двух отчетах сравните code и message: чего стало больше, то новое.\nОдно замечание убрали, а такое же добавили: счет не изменится, это увидит ревьюер',
    ),
  },
  {
    id: "exit-code",
    jump: "Код возврата",
    question: "«Код возврата надежен, на нем все держится»",
    answer:
      "Ошибка в модуле дала 101. При ошибке расширения и код возврата, и /DumpResult показали 0",
    proof:
      '<pre>/CheckModules -ThinClient -Server, в модуле ошибка\nкод возврата: 101, DumpResult: 101\nотчет: {ОбщийМодуль…(46,6)}: Ожидается выражение\n\n/CheckCanApplyConfigurationExtensions, доработка сломана\nкод возврата: 0, DumpResult: 0\nотчет: ПробаРасширение (1): Не найден метод\n"НужноПредупреждениеОТелефоне", указанный в аннотации\nметода "Пр_Телефон".</pre><p><b>Документация 1С:</b> 0 «команда выполнена успешно», 1 «при выполнении команды произошла ошибка», 101 «при выполнении команды обнаружены ошибки в данных». Какой код вернет проверка расширений при ошибке, отдельно не сказано, поэтому читаем отчет.</p>',
    from: ADMIN + trial("Проверка расширения"),
    repeat: rawCommands(
      REPEAT_TITLE,
      WINDOWS +
        'Нужна копия базы, где доработка уже сломана: шаги 1-3 из вопроса «Сломанную доработку наши проверки поймают и так»\nB DESIGNER /F "C:\\копия" /CheckCanApplyConfigurationExtensions -AllZones /Out "C:\\proba\\posle.txt" /DumpResult "C:\\proba\\kod.txt"\nв kod.txt будет 0, в posle.txt «Не найден метод»\n\nДля кода 101 сделайте ошибку в общем модуле копии, сохраните и закройте\nB DESIGNER /F "C:\\копия" /CheckModules -ThinClient -Server /Out "C:\\proba\\moduli.txt" /DumpResult "C:\\proba\\kod1.txt"\nв kod1.txt будет 101\n\nСкрипту пропускать BOM в начале файла, пустые строки и строки с /Z: это заголовки областей данных. Остальное ошибка',
    ),
  },
  {
    id: "one-line",
    jump: "Одна строка",
    question: "«Мы всегда пишем загрузку и обновление в одной строке»",
    answer:
      "И пишите: эта пара сработала. Не дописывайте к ней проверку: выполнится только она, загрузки не будет, а код останется 0",
    proof:
      '<pre>/LoadCfg новая.cf /UpdateDBCfg\nкод 0, "Загрузка конфигурации успешно завершена",\n"Обновление конфигурации успешно завершено"\n\n/LoadCfg новая.cf /UpdateDBCfg /CheckModules -ThinClient -Server\nкод 0, "Синтаксических ошибок не обнаружено!"\nвыгрузка /DumpCfg после этого: 72 564 байта, как у пустой базы;\nсам файл новая.cf: 81 794 байта</pre><p><b>Документация 1С:</b> /UpdateDBCfg «допускается указывать после» /LoadCfg, поэтому пара законна. Что будет, если дописать проверку, в справке мы не нашли, это показала проба.</p>',
    from: ADMIN,
    repeat: rawCommands(
      REPEAT_TITLE,
      WINDOWS +
        'Положите свой файл конфигурации как C:\\proba\\vasha.cf\nB CREATEINFOBASE File="C:\\proba\\ib"\nB DESIGNER /F "C:\\proba\\ib" /DumpCfg "C:\\proba\\pusto.cf"\nB DESIGNER /F "C:\\proba\\ib" /LoadCfg "C:\\proba\\vasha.cf" /UpdateDBCfg /CheckModules -ThinClient -Server /Out "C:\\proba\\otchet.txt"\nB DESIGNER /F "C:\\proba\\ib" /DumpCfg "C:\\proba\\posle.cf"\nposle.cf того же размера, что pusto.cf: загрузки не было',
    ),
  },
  {
    id: "ext-check",
    jump: "Проверка расширений",
    question: "«Сломанную доработку наши проверки поймают и так»",
    answer:
      "Переименовали функцию, которую меняла доработка. Проверки модулей и конфигурации прошли. 1С открылась без сообщений, а доработка перестала работать. После обновления базы проверка расширений нашла ошибку",
    proof: `<p>Напоминает ли 1С о телефоне:</p><div class="tiles"><div><b>Да</b>1. Без доработки 1С напоминает о телефоне</div><div class="y"><b>Нет</b>2. Доработка отключила напоминание</div><div class="bad"><b>Да</b>3. Базу обновили, доработка молча не работает</div></div><pre>новый код загружен, но /UpdateDBCfg еще не было:\n  /CheckModules                ошибок нет\n  /CheckConfig, 16 ключей      ошибок нет\n  проверка расширений          пусто\nпосле /UpdateDBCfg:\n  /CheckModules                ошибок нет\n  /CheckConfig, 16 ключей      ошибок нет\n  журнал регистрации           записи об ошибке нет\n  проверка расширений          Не найден метод "НужноПредупреждениеОТелефоне"</pre><p><b>Ответ поддержки 1С,</b> его привел разработчик на <a href="${TOPIC}">форуме Инфостарта</a> 14.01.2026: «Начиная с версии 8.3.11 применимость расширений выполняется относительно конфигурации БД», то есть новый код виден проверке только после /UpdateDBCfg. Там меняли тип реквизита, у нас имя функции.</p><p><b>Документация 1С:</b> /Check<wbr>Can<wbr>Apply<wbr>Configuration<wbr>Extensions, «проверка применимости расширений».</p><p>26.12.2026 при запуске 1С вызвали функцию напрямую: Да → Нет → Да. Форму не проверяли.</p>`,
    from: FORUM + ", " + ADMIN + trial("Проверка действия"),
    repeat: rawCommands(
      REPEAT_TITLE,
      WINDOWS +
        'Нужна копия базы и расширение, где есть &Вместо("Имя")\n1. в основной конфигурации переименуйте функцию "Имя" вместе с вызовами,\n   нажмите Ctrl+S, не F7, и закройте Конфигуратор\n2. B DESIGNER /F "C:\\копия" /CheckCanApplyConfigurationExtensions -AllZones /Out "C:\\proba\\do.txt"\n3. B DESIGNER /F "C:\\копия" /UpdateDBCfg /Out "C:\\proba\\obnovlenie.txt"\n4. B DESIGNER /F "C:\\копия" /CheckCanApplyConfigurationExtensions -AllZones /Out "C:\\proba\\posle.txt"\n5. B DESIGNER /F "C:\\копия" /CheckModules -ThinClient -Server -AllExtensions /Out "C:\\proba\\moduli.txt"\n6. откройте 1С и проверьте доработку, потом журнал регистрации\nв do.txt и moduli.txt ошибок нет, в posle.txt «Не найден метод»\n\n-AllZones проверяет и базы с областями данных, вместе с -Extension его указывать нельзя\n/CheckConfig мы запускали с ключами -ConfigLogIntegrity -IncorrectReferences -ThinClient\n-WebClient -Server -ExternalConnection -ThickClientManagedApplication\n-ThickClientServerManagedApplication -ThickClientOrdinaryApplication -ExtendedModulesCheck\n-CheckUseModality -CheckUseSynchronousCalls -UnreferenceProcedures -HandlersExistence\n-EmptyHandlers -AllExtensions',
    ),
  },
  {
    id: "other-platform",
    jump: "8.3 и Windows",
    question: "«У нас 8.3 и Windows, а вы пробовали на учебной 8.5»",
    answer:
      "Верно, у вас мы не пробовали. Не верьте на слово: команды рядом, повторите их на копии своей базы. Если выйдет иначе, правило не берем",
    proof: `<p>Ответ про ГДЕ и параметры взят из методики 1С. Проверку расширений на 8.3.26 описал разработчик на <a href="${TOPIC}">форуме</a>: до обновления базы проверка ошибок не нашла. Но там меняли тип реквизита, и ошибку показало само обновление. Остальное под Windows и 8.3 не проверено.</p>`,
    from: FORUM + ", " + METHOD,
    repeat: rawCommands(
      REPEAT_TITLE,
      "Запустите на копии своей базы команды четырех вопросов выше, от «У нас хранилище» до «Сломанную доработку», ответ будет про вашу версию",
    ),
  },
];

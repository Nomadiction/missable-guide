# 06. Валидация фазы 1

Дата: 2026-12-09. Патч: Title Update 930.087.001, запись от 2026-12-08.

Внимание, спойлеры: события глав (уровень 2) и условия концовок (уровень 3) в разделе о гипотезах.

Все ключевые утверждения фазы 1 перепроверены по первоисточникам. Из 27 пунктов 17 подтвердились, 5 уточнены, 5
остались непроверенными, опровергнутых среди наших выводов нет. Потолок уверенности прежний, средний, так как
подтверждения с экрана игры по-прежнему нет: проверка шла по страницам, а не по консоли.

## Как проверяли

В фазе 1 факты GTABase были взяты из поисковой выдачи, и на валидации выяснилось почему. Инструмент чтения страниц
отдаёт по GTABase сохранённые копии времён до релиза: в них список миссий ещё "coming soon", а про Focus написано,
что Rockstar механику не раскрыла. Поэтому семь страниц GTABase прочитаны вживую, через встроенный браузер на
компьютере владельца: список миссий, управление, Focus, Criminal Profile, концовки, деньги и BuckMe, карта, а также
Privacy Policy и llms.txt. Это чтение отдельных страниц глазами, как у обычного посетителя, а не выгрузка базы.

Что прочитать не удалось и почему:

| Что | Причина | Что дальше |
| --- | --- | --- |
| IGN, карта и условия | Сайт закрыт для инструмента чтения, обходить запрет через браузер нельзя. В поиске фрагментов карты IGN тоже нет | Владелец открывает карту и условия сам, присылает скриншот легенды с числами и текст условий |
| Mod Guidelines Rockstar | Страница отдаёт только метаданные | Остаётся по пересказам изданий |
| Terms of Service Rockstar | То же | Прочитать руками |
| Репозиторий gtadb, папки с данными | GitHub закрыл эти пути для инструмента (robots) | Склонировать репозиторий на компьютере владельца |
| Оригиналы GameSpot и Polygon | Прямых ссылок в выдаче нет | Найти и открыть руками |

## Источники и право

| № | Что утверждали | Чем проверили | Итог |
| --- | --- | --- | --- |
| 1 | Версия игры: Title Update 930.087.001, две записи | Статья Rockstar Support напрямую | Подтверждено. Запись от 2026-11-30 содержит 117 исправлений, от 2026-12-08 ещё 13. Уточнение: поле Last Updated показывает 30 ноября, хотя запись от 8 декабря в статье есть, поэтому дату патча берём из заголовка записи, а не из этого поля |
| 2 | Сборки 01.003.000 и 01.003.001 на PS5 | Та же статья | Уточнено. В официальной статье номеров сборок нет, они известны только от изданий |
| 3 | Rockstar исправила проценты BuckMe | Та же статья | Подтверждено |
| 4 | Патч закрыл дюпы денег (так писала сводка в X) | Та же статья | Не подтверждено. В тексте Rockstar такого пункта нет, поэтому в наши документы это не попадает |
| 5 | GTABase: "All Rights Reserved", страницы Terms нет | Сайт вживую | Подтверждено. В Privacy Policy & Cookies только персональные данные и реклама, условий использования контента нет |
| 6 | GTABase: llms.txt это список разделов, а не разрешение | Файл вживую | Подтверждено. Слов о правах, атрибуции или разрешениях в файле нет |
| 7 | GTABase: публичного API нет | Сайт вживую | Не найден, вывод прежний |
| 8 | GTABase: живая карта с категориями | Страница карты вживую | Подтверждено и уточнено: на 2026-12-09 там 8674 точки в 119 категориях. Это порядок объёма, на который стоит рассчитывать |
| 9 | gtadb: данные под CC BY 4.0, брать через git | Раздел Landmark Data на map.gtadb.org вживую | Подтверждено. Сайт сам пишет, что данные ориентиров, фото и тайлы можно брать для своих целей, свежие версии под CC BY 4.0 лежат на GitHub. Ориентиров сейчас 6064 |
| 10 | gtadb: происхождение тайлов неизвестно | Настройки карты вживую | Не проверено. Сайт происхождение не называет, набор тайлов значится как "Day". По виду это карта из игры, и бот-конкурент прямо пишет то же. Риск остаётся, тайлы не берём |
| 11 | gtadb: формат данных и координаты | Репозиторий | Не проверено, пути закрыты для инструмента |
| 12 | gta.wiki: CC BY-NC-SA | Privacy Policy на gta.wiki | Подтверждено и уточнено: CC BY-NC-SA 3.0 действует на текст с 2026-03-15, более ранние правки под CC BY-SA 3.0. Отдельная страница Copyright просит спрашивать разрешение перед прямым копированием |
| 13 | Политика Rockstar о фанатском контенте | Прочитана напрямую ещё в фазе 1 | Без изменений |
| 14 | Mod Guidelines от 2026-09-10 | Страница Rockstar | Не проверено. Попутно нашлось расхождение в дате: издания называют 10 сентября, а в адресе страницы стоит метка 20260922 |
| 15 | IGN: публичного API нет, условия не прочитаны | Поиск | Не проверено, см. таблицу выше |
| 16 | Факты о Telegram Mini Apps и aiogram | Официальная документация, фаза 1 | Без изменений, читались напрямую |

## Гипотезы владельца

| № | Что утверждали | Чем проверили | Итог |
| --- | --- | --- | --- |
| 17 | H1: в конце главы 1 пропадают наличные, основной счёт и тайник, остаётся Family Savings | GTABase, статья о деньгах от 2026-11-19 | Подтверждено. Tourist Trap запирает игрока в трёх последних миссиях главы. Теряются наличные, checking, тайник под полом, дом и личные машины. Остаются Family Savings (до $5000), уровень отношений и уникальное оружие |
| 18 | H1: найденное оружие не переносится (Rare Thief) | Та же статья | Уточнено, появилось расхождение. GTABase пишет, что подобранное уникальное оружие остаётся. Идёт в данные как `disputed` |
| 19 | H2: $5000 это потолок Family Savings в главе 1, у checking лимит $15000 | Та же статья, таблица целей | Подтверждено |
| 20 | H2: лестница целей Family Savings | Две статьи GTABase | Уточнено. Вариантов теперь три, и ведущим стал другой: $5000, $10000, $100000, $500000, $1000000 при потолке $2000000 (таблица GTABase, timesaver.gg, rawrtp.com). Вариант meowdb и KeenGamer совпадает с колонкой лимитов checking, и похоже, что колонки там перепутаны. Сама GTABase в статье о концовках даёт третий ряд ($5000, $15000, $100000, $2000000), то есть противоречит себе |
| 21 | H3: в главе 1 есть пропускаемые задания | GTABase, список миссий | Подтверждено. Значок MISSABLE в главе 1 стоит у четырёх заданий: Get Shirley's Rum, Steal the Scooter, Meditate with Lucia и Ring the Bell!. Уточнение в пользу игрока: по GTABase пропуск таких заданий не стоит ни трофеев, ни 100% |
| 22 | H4: регистрация через миссию Moses, гараж через Daily Driver | GTABase, список миссий | Подтверждено косвенно: в главе 2 Moses идёт 32-й, Daily Driver 36-й. Число гаражей спорное: 8 на продажу у Red Bull, 13 на карте TheGamer, 21 на карте GTABase |
| 23 | H5: повтора миссий нет, точки невозврата Tourist Trap и Checking Out | GTABase, список миссий и FAQ | Подтверждено. GTABase прямо пишет, что повтора нет и что автосохранение одно, а ручных слотов 15. Checking Out закрывает главу 2 (43-я миссия), Sunset стоит предпоследней в главе 4 (99-я) |
| 24 | H5: пропускаемых опциональных миссий 6 или 8 | Тот же список | Уточнено. В тексте GTABase сказано 6, а значков MISSABLE в списке 8: к четырём из главы 1 добавляются Race Against Yago и Pick Up Shayna в главе 3, Pool Day и Attend Eddie Acosta's Party в главе 4. С gta6pocket.com это уже два источника за 8. Попутное расхождение: Output Lag относит Pick Up Shayna к главе 4 |
| 25 | H5: сюжетных миссий 91, 93, 97 или 109 | Тот же список | Уточнено, расхождение объяснилось. GTABase считает 109, так как выносит короткие сюжетные задания в отдельные строки, а редакции их не считают. По главам у GTABase: 1, 24, 18, 30, 27, 9 |
| 26 | H6: Focus на L3 + R3, тратится только в бою, возвращается сам, быстрее от кофе и чая, сна и душа | GTABase, статья о Focus от 2026-11-20 | Подтверждено. Дополнение: навсегда шкалу растят тиры, гольф (паттинг), бильярд и рыбалка, на время помогают еда, напитки и адреналин |
| 27 | H7: пять уровней профиля, выстрел в конечность нелетален, профиль влияет на концовку | GTABase, статьи о Criminal Profile (2026-11-23) и концовках (2026-12-02); Forbes напрямую | Подтверждено. В Focus красные зоны летальные, жёлтые нет, выстрел в руку или ногу выводит из строя и держит профиль чистым. Концовок по GTABase восемь, решают три вещи: отношения, Family Savings и профиль |

## Что изменилось в спорных вопросах

Порог профиля для концовки. Спор сузился и, похоже, держится на словах. GTABase, SVG и ещё несколько сайтов требуют
Professional у обоих персонажей для лучшей концовки. Автор Forbes прошёл игру сам (около 150 часов, выше Hardened
не поднимался) и пишет, что Hardened хватает для "хорошей" концовки, а убийства врагов в миссиях профиль не портят.
Лучшая и хорошая концовки у GTABase разные (восьмая и седьмая), поэтому утверждения могут не противоречить друг
другу. До своей проверки статус остаётся `disputed`.

Слова Rockstar о концовках. Источник стал крепче: кроме пересказов интервью Polygon нашлось отдельное интервью Роба
Нельсона журналу Retcon с тем же набором факторов (близость героев, Criminal Profile, отложенные деньги). Должность
Нельсона источники называют по-разному: Head of Development у Retcon и GTABase, co-head of Rockstar North у
пересказов Polygon. Оригинал Polygon не открыт.

Управление. Расхождение из `03-hypotheses.md` снято. Страница GTABase собрана, по её словам, с экранов схем
управления в самой игре и обновлена 2026-12-08: огонь из транспорта там стоит на R1, а L1 достаёт оружие. То есть
gmtreks.com был прав, просто остальные сайты описывали только стрельбу пешком на R2. Блок на удержании Cross,
контратака на Cross, захват на удержании R2 и тяжёлый удар на удержании Square тоже подтвердились.

## Новые факты, которых не было в фазе 1

Все пока с одного источника, GTABase, поэтому статус `unverified`:

1. Перед переездом в конце главы 2 сюжет не двинется, пока не накоплено $15000 (миссия Prepare for Vice City). Для
   гипотезы H4 о ресурсах главы 2 это главное число.
2. Наличные пропадают ещё и в миссии Recalibration, которая идёт прямо перед Tourist Trap.
3. В кармане помещается до $20000 на персонажа. Второй источник, gta6.house, мог взять цифру у GTABase.
4. Покупки до $999 идут из наличных, дороже списываются с BuckMe.
5. Выбор в миссии Hey Arnold! сразу меняет профиль Джейсона.

Из скриншотов бота-конкурента пришли наводки, проверена одна: трофеев 55, из них 1 платиновый, 2 золотых, 6
серебряных и 46 бронзовых, платина называется Vice Got a Price!. С этим согласны Gfinity, allthings.how и ещё
десяток сайтов. Остальное (время платины около 200 часов, суммы в тайниках, код от бара) не проверялось.

## Что это значит для проекта

1. Модель данных выдержала проверку: три статуса из четырёх понадобились уже на 27 пунктах, а поле `origin`
   оказалось необходимым, так как GTABase служит первоисточником для многих сайтов уровня D.
2. GTABase надёжнее, чем казалось в фазе 1, но противоречит себе минимум в трёх местах (6 и 8 пропускаемых, 26 и 27
   опциональных, два ряда целей Family Savings). Одной её ссылки для `verified` мало.
3. Читать GTABase можно только вживую. Сохранённые копии устарели, и это надо учитывать при каждой перепроверке
   после патча.
4. Без консоли владельца дальше не сдвинуться: всё, что осталось спорным, решается одним экраном в игре.

## Второй проход: поиском по всему, что осталось одиночным или спорным

Дата: 2026-12-09, после опроса владельца. Проверено 22 пункта: 11 подтвердились, 6 остались спорными (но спор
сузился), 4 остались непроверенными, 1 оказался нашей ошибкой и исправлен.

### Ошибка, которую нашёл этот проход

В `05-telegram-platform-facts.md` последней версией Bot API была названа 10.1. Это неверно: по официальному журналу
изменений последняя версия 10.5 от 2026-11-22, а 10.1 была лишь последней, где менялись поля запуска Mini App.
Попутно нашлось изменение, которое прямо касается архитектуры: с Bot API 10.2 (2026-07-14) методы Mini App
запрещены с адресов, отличных от домена самого приложения, защита включается для всех с 2026-07-20. Документ 05
исправлен.

### Что подтвердилось

| № | Утверждение | Чем подтверждено | Итог |
| --- | --- | --- | --- |
| 1 | Последний патч на 2026-12-09 всё ещё Title Update 930.087.001, запись от 8 декабря | GamesRadar, Insider Gaming, Game Rant, Push Square | Подтверждено. Сборку PS5 01.003.001 называют Push Square, Beebom и VICE, в официальной статье её по-прежнему нет |
| 2 | Перед концом главы 2 нужно $15000 | PowerPyx (текст задания в игре: "Make at least $15,000"), GTABase, GTA BOOM (проверено руками), Rare Thief | Подтверждено. Это уже не одиночный факт. Мелкий спор: GTA BOOM и games.gg пишут, что деньги должны лежать именно в BuckMe |
| 3 | Деньги после главы 2 не теряются | Rare Thief | Один источник, `unverified`, но согласуется с Conquest Capped |
| 4 | Rainy Day Fund: фиксированные $5000 в ящике под полом | Player.One, KeenGamer, Rare Thief, games.gg, playgta6 и ещё четыре сайта | Подтверждено. Сумма не зависит от того, сколько лежало в тайнике |
| 5 | Гаражей на продажу восемь, от $5000 до $50000 | space4games (своё прохождение), KeenGamer, allthings.how, meowdb | Подтверждено. Цены от $4000 до $40000 у части сайтов это те же цены со скидкой 20% от BuckMe Gold |
| 6 | Точка невозврата главы 4: миссия Sunset | VGC, PowerPyx, VICE, Game Rant, Game8 | Подтверждено. Свободная игра возвращается после Operation Savage Glory в главе 5 |
| 7 | У Люсии есть пятый уровень силы, у Джейсона потолок 4 | Rare Thief, Sportskeeda, Screen Rant, GameRiv, Conquest Capped | Подтверждено. Открывается в миссии Making Gainz в главе 4 |
| 8 | Выбор в Hey Arnold! меняет профиль и приносит $10000 позже | GamesRadar, Game Rant, GTABase, Gamer Tweak | Подтверждено. Пощадил: отметка Restrained и $10000 в главе 4. Убил: отметка Hardened |
| 9 | Купленное оружие возвращается в главе 2 | Rare Thief, KeenGamer, Game Rant и TheGamer (в пересказе grindcoast) | Подтверждено. Забирается из оружейного шкафчика Ammu-Nation |
| 10 | Mod Guidelines Rockstar: запрет подавать проект как одобренный, "не лицензия" | Прямые цитаты у GTA Intel, TechPowerUp (полный текст), Game Developer, PC Gamer, Gizmodo | Подтверждено по пяти изданиям. Дата 10 сентября стоит у PC Gamer и GTA Intel. Саму страницу открыть так и не удалось |
| 11 | aiogram поддерживает актуальный Bot API | PyPI и документация aiogram | Подтверждено: версия 3.34.0 от 2026-11-22 поддерживает Bot API 10.5 |
| 12 | Трофеев 55: 1, 2, 6 и 46 по металлам | Gfinity, allthings.how, KeenGamer и другие | Подтверждено. Скрытых 28 |

### Что осталось спорным

| № | Вопрос | Вариант 1 | Вариант 2 | Что изменилось |
| --- | --- | --- | --- | --- |
| 13 | Лестница целей Family Savings | $5000, $10000, $100000, $500000, $1000000, $2000000: GTABase, GTA BOOM (проверено руками), Tech4Gamers, gta6guides.cc, timesaver.gg, theclick.gg, retrobroker, oana-art | $5000, $100000, $500000, $1000000, $2000000: meowdb, KeenGamer | Восемь источников против двух. Первый вариант ведущий, второй, похоже, перепутал колонку целей с колонкой лимитов |
| 14 | Одежда после главы 1 | Пропадает: Rare Thief, KeenGamer, Output Lag | Остаётся: Game Rant и TheGamer (в пересказе grindcoast), gametruth, game-checklists | Спор не решён, источников стало больше с обеих сторон. Решает пункт B10 списка экранов |
| 15 | Когда доступен Rainy Day Fund | В главе 2, но дом под охраной полиции: playgta6, Player.One, tposegaming | С начала главы 3, когда оцепление снято: cut.pro, Rare Thief | Вероятно, оба правы: забрать можно и в главе 2, но с риском розыска |
| 16 | Нужны ли стероиды для пятого уровня Люсии | Да: Rare Thief, Sportskeeda, Screen Rant, Conquest Capped | Нет, уровень даёт сама миссия: Eurogamer (в пересказе gta6.house), GameRiv | Новый спор |
| 17 | Платит ли первая цель Family Savings проценты | $2000 в миссии Coffee Break: gta6guides.cc, KeenGamer | Цели денег не платят: games.gg | Проценты как механику подтверждает патчноут Rockstar, спорна только сумма |
| 18 | Сколько всего гаражей | 12: Tech4Gamers, game-checklists | 15, 18 и 21: vifieldguide, gtaforever, карта GTABase | Разница в том, считать ли гаражи изданий и наград |

Отдельно о баге, который показал, зачем нужно поле патча. Output Lag советовал не трогать дело Kelly County Missing
Persons в главе 3, так как оно ломало прохождение. Баг был настоящим: о нём писали Polygon и GAMINGbible (в
пересказах), первый патч его не исправил. По данным gta6bugs.com и gta6info.in его закрыло обновление 01.003.000 от
30 ноября. В официальном тексте Rockstar он по имени не назван, там общая строка об исправлении блокирующих ошибок
во всех главах. Совет "только в главе 2" после патча устарел, и в мануал он пойдёт с пометкой версии.

### Что осталось непроверенным

| № | Что | Почему |
| --- | --- | --- |
| 19 | IGN: карта и условия использования | Сайт закрыт для инструмента чтения, в поиске нет ни фрагментов карты, ни текста условий |
| 20 | Terms of Service Rockstar, полный текст | Найдены только даты: новые условия действуют с 2025-03-28 (статья Rockstar Support от 2025-02-26). Сам текст не прочитан |
| 21 | Происхождение тайлов gtadb | По GTA Intel в репозитории лежат фанатские отрисовки YANIS и DuPz0r. Что стоит за нынешним набором "Day" на сайте, не сказано нигде |

Оригиналы GameSpot и Polygon о концовках поиском не нашлись. Условия лучшей концовки теперь держатся на GTABase,
Insider Gaming и Metaforge, а слова Роба Нельсона на интервью журналу Retcon и на пересказах Polygon.

### Попутные находки

1. Карта мира: по PowerPyx её размер 175 кв. км (16 на 10,9 км), округов пять: Mariana, Vice-Dale, Kelly, Leonard,
   Lummox. Источник один, но для своей векторной карты это исходные рамки.
2. Товарные знаки: кроме 16 заявок от 28 октября Take-Two подала ещё 26 заявок 29 и 30 октября, из них пять на
   логотип "Vice City Leonida". Обе новости от одного издания, TalkEsport, со снимками реестра USPTO.
3. Наличные перед Tourist Trap: о потере в миссии Recalibration пишут уже пять сайтов, но все, похоже, со слов
   GTABase, а PowerPyx относит потерю к самой Tourist Trap. Совет от этого не меняется: сдать наличные до
   Recalibration.
4. Ещё одно задание только для главы 1: Find the Lost Drugs (thegameswiki, gtaculture со ссылкой на PowerPyx). В
   списке GTABase у него значка MISSABLE нет, нужна сверка.

## Страницы, на которых стоит этот документ

- https://support.rockstargames.com/articles/2Xfk96a8GyQSMKFrogTzNL/gtavi-title-update-930-087-001-notes-ps5-xbox-series-x-or-s
- https://www.gtabase.com/gta-6/missions/
- https://www.gtabase.com/articles/gta-6/gta-6-controls-guide-ps5-xbox-button-layout
- https://www.gtabase.com/articles/gta-6/gta-6-focus-ability-explained-how-it-works-what-it-does
- https://www.gtabase.com/articles/gta-6/gta-6-criminal-profile-explained-professional-to-psycho
- https://www.gtabase.com/gta-6/articles/gta-6-endings-explained
- https://www.gtabase.com/gta-6/articles/how-to-keep-your-money-safe-in-gta-6
- https://www.gtabase.com/gta-6/map/
- https://www.gtabase.com/privacy-policy-cookies
- https://www.gtabase.com/llms.txt
- https://map.gtadb.org/
- https://gta.wiki/w/GTA_Wiki:Privacy_Policy
- https://gta.wiki/w/GTA_Wiki:Copyrights
- https://www.forbes.com/sites/paultassi/2026/11/23/clearing-up-false-info-about-the-gta-6-criminal-profile-system/
- https://retconmagazine.com/gta-vi-rob-nelson-interview/
- https://www.gameleap.com/articles/gta-6-endings-best-ending
- https://www.thegamer.com/gta-6-interactive-map-every-location-in-leonida/
- https://www.gfinityesports.com/article/gta-6-trophies-achievements-guide-all-55-unlocks-detailed
- https://core.telegram.org/bots/api-changelog
- https://pypi.org/project/aiogram
- https://www.gamesradar.com/games/grand-theft-auto/gta-6-update-patch-notes/
- https://www.pushsquare.com/guides/gta-6-patch-notes
- https://www.powerpyx.com/gta-6-prepare-for-vice-city-walkthrough/
- https://www.gtabase.com/gta-6/missions/prepare-for-vice-city
- https://www.gtaboom.com/gta-6-prepare-for-vice-city-walkthrough-1e7b
- https://rarethief.com/do-you-lose-your-money-after-chapter-2-in-gta-vi/
- https://www.gtaboom.com/gta-6-buckme-guide-how-the-family-savings-milestones-work-2990
- https://gta6guides.cc/missions/save-for-the-future/
- https://www.keengamer.com/articles/guides/gta-6-chapter-2-lost-money-what-carries-over-and-how-to-get-it-back/
- https://grindcoast.com/gta-6-news/gta-6-end-of-chapter-1
- https://www.gametruth.com/guides/gta-6-chapter-1-point-of-no-return/
- https://www.player.one/gta-6-guide-how-make-5000-fast-chapter-2-164602
- https://cut.pro/en/blog/gta-6-jasons-house-after-chapter-1-2026
- https://playgta6.co.uk/how-to-recover-jasons-stash-gta-6/
- https://www.gta6info.in/news/gta-6-missing-persons-softlock-stuck-as-lucia-cant-switch-jason/
- https://gta6bugs.com/bugs/gta-6-chapter-3-jason-greyed-out-softlock-after-missing-persons
- https://rarethief.com/gta-vi-making-gainz-walkthrough/
- https://screenrant.com/gta-6-steroids-accept-decline-making-gainz-choice/
- https://gta6.house/guides/gta-6-making-gainz-steroids-choice
- https://space4games.com/en/games-en/gta-6-buy-garage-all-garages-prices-guide/
- https://www.keengamer.com/articles/guides/gta-6-all-garage-locations-and-prices/
- https://www.videogameschronicle.com/guide/gta-6-chapter-4-mission-list-every-mission-in-order-point-of-no-return/
- https://gamertagmythras.com/blog/gta-6/gta-6-points-of-no-return-missables
- https://www.gamesradar.com/games/grand-theft-auto/should-you-spare-arnold-in-gta-6/
- https://gamerant.com/gta-6-shoot-or-spare-arnold-grand-theft-auto-6-hey-arnold/
- https://gtaintel.com/news/rockstar-mod-guidelines-explained-gta-6
- https://techpowerup.com/352912/rockstar-imposes-limitations-on-gta-vi-mods
- https://support.rockstargames.com/articles/27dhHBKfNOiAOjSPbr6jFG/legal-terms-update-faq
- https://www.talkesport.com/gta-6/take-two-macca-the-gator-rockstar-trademarks-gta-6/
- https://www.powerpyx.com/?p=370486
- https://thegameswiki.com/gta6/wiki/missable-content-and-points-of-no-return

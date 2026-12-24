# 05. Правовые тексты, имя бота, лицензии

Дата: 2026-12-11. Шаг 6 плана фазы 3 (`memory/phase3-plan.md`). Основа: разбор права
(`docs/research/02-legal-licensing.md`), решения о первой версии и хостинге
(`docs/decisions/2026-12-11_app-basics.md`, `docs/decisions/2026-12-11_hosting-github-pages.md`) и ответы владельца
на опрос 2026-12-11 (`docs/decisions/2026-12-11_name-licences-feedback.md`).

Тексты ниже это черновики для фазы 4: в приложение и в @BotFather они попадают как есть, правится только то, что
стоит в угловых скобках. Тексты интерфейса пишутся простыми словами, без словаря из `prompts/VOCABULARY.PROMPT.txt`.

## Имя бота

Отображаемое имя: Missable Guide. Username: `@MissableGuideBot`. Выбрал владелец из четырёх вариантов без названий
из игры. На 2026-12-11 у этого username на t.me нет страницы, то есть он, скорее всего, свободен, но окончательно
это видно только при регистрации в @BotFather. Если занят, запасные: `@StoryCheckpointBot`, `@SunstateAtlasBot`,
`@HeistHandbookBot` (тоже без страниц на t.me).

Имя прямо называет главную пользу приложения, предупреждение о пропускаемом, и не содержит ни "GTA", ни "Vice
City", ни "Leonida": по последнему Take-Two подала заявки на товарные знаки в октябре 2026 года
(`docs/decisions/2026-12-09_phase2-decisions.md`).

Тексты для @BotFather:

| Поле | ru | en |
| --- | --- | --- |
| Короткое описание | Неофициальный справочник по Grand Theft Auto VI: что не пропустить в каждой главе. | Unofficial Grand Theft Auto VI guide: what not to miss in each chapter. |
| Описание | Что не пропустить до конца главы, миссии, коллекции, карта районов, управление DualSense. У каждого факта источники и дата проверки, спорное показано обоими вариантами. Справочник неофициальный и с Rockstar Games и Take-Two Interactive не связан. Связь: @stashowner | What to grab before a chapter ends, missions, collectibles, a district map and DualSense controls. Every fact shows its sources and check date, and disputed ones show both versions. This guide is unofficial and not affiliated with Rockstar Games or Take-Two Interactive. Contact: @stashowner |

## Пометка "неофициальный"

Стоит внизу первого экрана и на странице "О проекте". Внизу экрана она появляется вместе с данными, а не раньше них
(почему, в `01-screens.md`). Нужна по правилам Telegram о чужом брендинге (Bot Developer Terms, 5.2(c)) и по Mod
Guidelines Rockstar, которые запрещают выглядеть одобренным Rockstar.

ru: "Неофициальный фанатский справочник. Не связан с Rockstar Games и Take-Two Interactive и не одобрен ими.
Grand Theft Auto, названия, персонажи и места из игры принадлежат их владельцам."

en: "Unofficial fan guide. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft
Auto and the game's names, characters and places belong to their owners."

## Политика приватности

Telegram требует свою политику у каждого бота и Mini App (Bot Developer Terms, раздел 4). Наша короткая, так как
своего сервера нет и мы ничего не храним. Подключается в @BotFather ссылкой на страницу в приложении.

ru:

> Справочник не собирает и не хранит данные пользователей на своих серверах: своих серверов у него нет.
>
> Ваши настройки (язык, глава, режим спойлеров, размер текста), отметки прогресса и закладки хранятся в облачном
> хранилище Telegram (CloudStorage) и привязаны к вашему аккаунту и этому боту. Мы их не видим и никуда не передаём.
> Внутри Telegram их копия хранится ещё и на вашем устройстве, чтобы справочник открывался без сети. Настройки и отметки удаляет кнопка
> "Сбросить прогресс" в настройках, закладки убираются по одной на экране закладок. Если открыть справочник в браузере
> вне Telegram, те же данные хранятся только в этом браузере.
>
> Код для переноса отметок собирается на вашем устройстве. В нём только отметки, без имени и аккаунта, и мы его не
> получаем.
>
> Справочник размещён на GitHub Pages. Как любой хостинг, GitHub может записывать технические данные запросов
> (например IP-адрес) по своей политике конфиденциальности. Рекламы, аналитики и сторонних счётчиков в справочнике
> нет.
>
> Если вы пишете нам через кнопку "Сообщить о неточности", сообщение приходит в Telegram аккаунту @stashowner
> и используется только для правки справочника.
>
> Вопросы: @stashowner. Дата редакции: 24 декабря 2026 г.

en:

> This guide does not collect or store user data on its own servers: it has none.
>
> Your settings (language, chapter, spoiler mode, text size), progress marks and bookmarks are kept in Telegram cloud
> storage (CloudStorage), tied to your account and this bot. We cannot see them and do not share them. Inside Telegram a copy
> is also kept on your device, so the guide opens without a network. The "Reset progress" button in settings deletes
> the settings and marks; bookmarks are removed one by one on the bookmarks screen. If you open the guide in a browser
> outside Telegram, the same data stays only in that browser.
>
> The code that moves your marks is made on your device. It holds only the marks, without your name or account, and we
> never receive it.
>
> The guide is hosted on GitHub Pages. Like any host, GitHub may log technical request data (such as IP address)
> under its own privacy policy. There are no ads, analytics or third-party trackers.
>
> If you write to us via "Report an inaccuracy", the message goes to the Telegram account @stashowner and is
> used only to fix the guide.
>
> Questions: @stashowner. Last updated: 24 December 2026.

## Обратная связь

Кнопка "Сообщить о неточности" ведёт в личный аккаунт владельца @stashowner (решение владельца от 2026-12-11). Так проще всего: без сервера
и без отдельной группы. Цена в том, что аккаунт виден всем игрокам, поэтому до выпуска стоит закрыть в настройках
приватности Telegram номер телефона и решить, кто может писать и звонить. Если сообщений станет много, кнопку
можно перевести на группу правкой одной ссылки.

## Лицензии

| Что | Лицензия | Файл |
| --- | --- | --- |
| Код (`scripts/`, фронтенд) | MIT | `LICENSE` в корне |
| Данные и тексты (`data/`, `docs/manual/`) | CC BY 4.0 | `LICENSE-DATA` в корне, ссылка из `data/README.md` |

Почему так: MIT короткая и разрешает всё с сохранением авторства, а CC BY 4.0 разрешает брать данные с указанием
источника и совместима с данными gtadb.org под той же лицензией. CC BY-SA 4.0 владелец не выбрал: она заставляет
тех, кто берёт, открывать производное, и это строже, чем нужно бесплатному фанатскому проекту.

Что лицензия не покрывает, пишется в `LICENSE-DATA` прямо:
1. Названия, персонажи, места и товарные знаки из игры: они принадлежат Rockstar Games и Take-Two Interactive.
2. Ориентиры gtadb.org в `data/anchors/`: они под CC BY 4.0 от gtadb с атрибуцией "gtadb.org and all contributors".
   Тайлы карты gtadb в репозиторий не входят, их качает CI, а подпись "GTA VI Map Tiles (CC BY 4.0), map.gtadb.org",
   которую просит автор gtadb, стоит на странице источников, и ссылка на неё есть в окне легенды на карте
   (`docs/decisions/2026-12-24_no-captions-on-pictures.md`).
3. Чужие тексты: их в данных нет, у фактов только ссылки на источники.

Картинки лежат в `project/`, но MIT на них тоже не распространяется, это сказано в README. Кадры мест в
`project/src/modules/map/assets/places/` принадлежат Rockstar Games: они взяты со страницы "Media & Artwork" на сайте
Rockstar, которая сама предлагает скачивать и делиться, а "© Rockstar Games" о них стоит на странице источников.
Каждый файл скачан с разрешения владельца (`docs/decisions/2026-12-18_images.md`). По жалобе Rockstar кадры убираются
первыми: экран места без файла просто показывается без картинки. Кадры глав в
`project/src/modules/chapters/assets/frames/` устроены так же. Тайлы gtadb сами нарисованы по карте из игры, поэтому
по жалобе Rockstar убираются вместе с кадрами: шаг CI с `fetch_map_tiles.py` удаляется, и экран карты сам переходит на
схему плашек.

Правообладатель в обоих файлах: "GTABOT contributors", год 2026 (решение владельца от 2026-12-12, пункт 6). Файлы
лежат в корне с 2026-12-12.

## Порядок при жалобе правообладателя

Контакт стоит в описании бота и на странице "О проекте". По запросу Rockstar или Take-Two спорное убирается из
данных и приложения за сутки, решение записывается в `docs/decisions/`. Так записано в
`docs/research/02-legal-licensing.md`, и Terms of Service Rockstar (раздел 8) предполагают такой же порядок
уведомлений.

## Что остаётся владельцу до выпуска

1. Зарегистрировать бота в @BotFather и проверить username. Токен в репозиторий не кладётся и в фазе 4 вообще не
   нужен: кода у бота нет.
2. Вписать свой аккаунт и имя или псевдоним в угловые скобки выше.
3. Закрыть в приватности Telegram номер телефона.

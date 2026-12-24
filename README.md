# Missable Guide: неофициальный справочник по GTA VI для Telegram

Неофициальный фанатский справочник. Не связан с Rockstar Games и Take-Two Interactive и не одобрен ими. Grand Theft
Auto, названия, персонажи и места из игры принадлежат их владельцам.

*Unofficial fan guide to Grand Theft Auto VI as a Telegram Mini App, in Russian and English. Not affiliated with or
endorsed by Rockstar Games or Take-Two Interactive. Every fact carries its sources, the patch it was checked on and
the check date; disputed facts show every version.*

## Что это

Telegram Mini App поверх проверенного мануала: что не пропустить до конца главы, миссии, коллекции, схема округов и
районов, управление DualSense, чит-коды. Игрок верит совету, так как у каждого факта видны источники, патч и дата
проверки, а спорное показано обоими вариантами. Проект бесплатный: без рекламы, подписок и платного контента.
Платформа одна, PS5.

Тексты и данные свои. С чужих сайтов ничего не копируется и не скрейпится, у факта стоят только ссылки на источники.
Арта, логотипов и снимков игры в приложении и мануале нет.

## Как устроено

| Путь | Что там |
| --- | --- |
| `data/` | Факты в YAML: утверждения с источниками, миссии, коллекции, точки, машины, управление |
| `scripts/` | Проверка данных, сборка мануала и бандла приложения, проверка стиля текстов |
| `docs/manual/` | Мануал на двух языках, собирается из `data/` скриптом и руками не правится |
| `project/` | Mini App: React 19, TypeScript, Vite, без своего сервера |
| `docs/` | Исследование, проект приложения, решения и журналы ревью |

Факт попадает в мануал и приложение только со статусом `verified` или `disputed`. Правила проверки (сколько нужно
независимых источников, какого уровня, что делать при расхождении) описаны в `AGENTS.md` и
`docs/research/04-data-model.md`.

## Как запустить

Нужны Python 3.13 и Node 24. Из корня репозитория:

```
pip install -r scripts/requirements.txt
python scripts/validate_data.py
python scripts/build_manual.py
python scripts/build_bundle.py
python scripts/fetch_map_tiles.py
python -m unittest discover -s scripts/tests
```

Потом приложение из `project/`:

```
npm ci
npm run dev
npm run check
npm run e2e
```

Вне Telegram приложение работает как обычная страница и хранит настройки в `localStorage`. Сквозные тесты и
поддельный клиент Telegram описаны в `project/e2e/README.md`.

## Лицензии

Код (`scripts/`, `project/`) под MIT, файл `LICENSE`. Данные и мануал (`data/`, `docs/manual/`) под CC BY 4.0 с
указанием "GTABOT contributors", файл `LICENSE-DATA`. Лицензия не распространяется на названия, персонажей, места и
товарные знаки из игры, а ориентиры карты в `data/anchors/` взяты у gtadb.org под их CC BY 4.0 ("gtadb.org and all
contributors").

Лицензия проекта не распространяется на картинки. Картинки групп тем в
`project/src/modules/reference/assets/groups/` владелец сгенерировал сам. Кадры мест в
`project/src/modules/map/assets/places/` официальные, со страницы Rockstar "Media & Artwork", они принадлежат Rockstar
Games, и в приложении это сказано на странице источников (решение владельца от 2026-12-24). Так же устроены кадры глав в
`project/src/modules/chapters/assets/frames/` и первого запуска в `project/src/modules/onboarding/assets/steps/`. Тайлы карты в репозиторий не входят: CI качает их из
rolux/gtadb.org, они под CC BY 4.0 с подписью "GTA VI Map Tiles (CC BY 4.0), map.gtadb.org", которая стоит на
странице источников.

## Ошибка в факте

В приложении у каждого факта есть кнопка "Сообщить о неточности". Если правообладатель просит что-то убрать, это
убирается из данных и приложения за сутки (`docs/design/05-legal-texts.md`).

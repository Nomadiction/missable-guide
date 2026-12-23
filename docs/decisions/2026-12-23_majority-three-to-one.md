# Одиночный вариант убирается при перевесе 3 против 1

Дата: 2026-12-23. Решил владелец опросом после ночной работы.

## Решение

Спорный факт получает статус `verified`, а вариант убирается, если сходятся три условия:

1. Основную версию держат три и больше независимых источника, и хотя бы один из них уровня A или B.
2. Вариант держит один источник.
3. Источники основной версии варианту прямо противоречат, а не молчат о нём.

Это смягчает правило (d) из `2026-12-11_rule-d-strong-majority.md`: там нужны три издания уровня B. Уверенность `medium`
остаётся у фактов, которые проходят и правило (d), у остальных она `low`.

## Почему

Пометка "Спорный" на факте, который подтверждают почти все, сбивает игрока сильнее, чем редкая ошибка большинства.
Отказались от того, чтобы держать оба варианта до появления игры.

## Что стало проверенным

Несогласный источник из факта убран, так как приложение читало бы его как подтверждение. Если игра покажет другое, факт
вернётся в `disputed` с ним.

| Факт | Несогласный источник | Что пишет | Уверенность |
| --- | --- | --- | --- |
| manifest-canyon-county | beebom-meditation | отдельная местность севернее Kelly | medium |
| save-slot-total | vgc-autosave | 15 слотов, один под автосохранение | medium |
| garage-bonita-district | meowdb-garages | Bonita Court в Washington Beach | medium |
| sf-trophy-excluded | fextralife-strangers | три цепочки идут в счёт трофея | medium |
| trophies-grade-breakdown | pushsquare-trophy | 5 серебряных и 47 бронзовых | medium |
| underwater-kenton-overlap | powerpyx-kenton | все семь мест Кентона идут в счёт | medium |
| kitty-labs-count | powerpyx-kitty-labs | 14 лабораторий | low |
| photo-studio-save | sportskeeda-photo-mode | снимок попадает в галерею телефона | low |
| day-length | thegamer-day-length | сутки длятся 120 минут | low |
| trophies-hidden-count | pushsquare-trophy | 27 скрытых, Personal Best виден | low |
| vehicles-moses-limit | vice-money-fast | лимита на продажу нет | low |
| fishing-study-vs-catch | redbull-wildlife | рыбу нужно поймать | low |
| safehouse-shower | gamesradar-ch1-house | душ даёт выносливость | low |
| sf-alvan-relationship | beebom-missing-persons | отношения растут, если прийти вдвоём | low |

## Что осталось спорным

Из 13 фактов в вопросе порог не прошли шесть: motel-office-after-checking-out, unique-gang-operation-variants и
unique-killtelligence-sm69 (два источника против одного), pns-count (нет источника уровня A или B),
postgame-limit-raised-by (вариант держат четыре источника), moses-no-tracker-only (основная версия о главе 3 молчит).

## Остальные ответы того же опроса

1. Карта без сети остаётся схемой, плитки в телефоне не хранятся: приложение остаётся лёгким.
2. Расстояния на английском остаются в метрах и километрах, как на русском.
3. Обновлений новее 930.087.001 в статье поддержки Rockstar нет, владелец проверил сам. Факты сверены по нему.

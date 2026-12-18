# Спор снимается перевесом, Savage Glory засчитан

Дата: 2026-12-18. Решил владелец опросом после перепроверки фактов того же дня (`docs/review_logs/phase4-61-facts-recheck.md`).

1. Пять спорных фактов переходят в verified по варианту большинства, хотя источник другого варианта свою страницу не
   исправил и уровня A нет: surrender-violent (вариант Psycho, четыре издания уровня B), control-default-grapple,
   control-default-yell, setting-motion-blur-default-10, vehicles-scooter-premium-price. Это отступление от правила
   фактов 2 в `AGENTS.md`, где спор держится до исправления источника. Поэтому уверенность у них `low`. Несогласные
   источники из фактов убраны, так как приложение и мануал показывают список источников без заметок и читали бы их
   как подтверждающие. Они записаны здесь, и если игра покажет иначе, факт вернётся в `disputed` с ними:

   | Факт | Несогласный источник | Что пишет |
   | --- | --- | --- |
   | surrender-violent | gamerant-die-or-surrender | сдаться можно только ниже Violent |
   | surrender-violent | gtawiki-criminal-profile | с Violent сдаться уже нельзя |
   | control-default-grapple | beebom-controls, shacknews-controls | захват простым нажатием R2, без удержания |
   | control-default-yell | gamingbible-hidden-inputs | крик двойным нажатием R3 |
   | setting-motion-blur-default-10 | gtabase-settings | размытие по умолчанию 10, страница при проверке отдавала 403 |
   | vehicles-scooter-premium-price | gamerant-scooter-premium, gamerant-spend-money | $12000, один сайт |
2. ch5-unfreeze-after-savage-glory переходит в verified с уверенностью `low`: фраза PowerPyx "всё отобранное
   возвращается" читается как покрывающая и текущий счёт. Прямо счёт ни один источник не называет, это прочтение
   записано в заметке источника powerpyx-savage-glory.

3. Позже в тот же день drones-fee ($250 за гонку дронов) снят по правилу (d) из
   `docs/decisions/2026-12-11_rule-d-strong-majority.md`: $250 держат три издания уровня B, плюс страница allthings
   от 2026-12-16 приводит подсказку игры с этой суммой, а $500 пишет только thegamer-drones (страница от 2026-11-27
   не исправлена). Уверенность `medium`, так как правило (d) выполнено целиком. Если игра покажет $500, факт вернётся в
   `disputed` с thegamer-drones.

Агент предлагал оставить оба случая как были, по правилу. Владелец выбрал перевес, так как спорная пометка на факте,
который подтверждают четыре издания, сбивает игрока сильнее, чем риск ошибки на `low`.

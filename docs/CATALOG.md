# КАТАЛОГ: материалы, пропсы, звуки, враги, оружие

## 1. Материалы (`MaterialLibrary.get(name)`)

Металлы: `brass`, `brass_dark`, `brass_polished`, `copper`, `copper_oxidized`, `bronze`, `iron`, `iron_rusty`, `steel`, `steel_dark`, `gold`.
Камень: `stone_blocks`, `stone_smooth`, `stone_dark`, `cobble`, `brick_red`, `brick_dark`, `concrete`, `plaster`, `marble`, `tiles_checker`, `slate`, `rock`.
Дерево: `wood_planks`, `wood_dark`, `wood_panel`, `parquet`, `wood_rough`.
Прочее: `leather`, `fabric_red`, `fabric_green`, `fabric_dark`, `canvas`, `rubber`, `coal`, `dirt`, `gravel`, `grass`, `hedge`, `glass`, `glass_frosted`, `parchment`, `carpet_red`, `carpet_green`, `water`, `black`, `white`, `skin`.
Светящиеся: `glow_lamp` (тёплый 0xffc878), `glow_aether` (0x5fe8ff), `glow_ember` (0xff6a1a), `glow_red` (0xff2a1a), `glow_green` (0x7dff6a), `glow_gold` (0xffd76a), `glow_amber` (0xffa030), `glow_violet` (0xb48cff).

Палитра: тёплая медь/латунь против холодной бирюзы эфира; тёмные, насыщенные тона; грязь и копоть на нижнем ярусе, мрамор и золото — на верхнем.

## 2. Пропсы

Соглашения: напольные — начало координат в центре на уровне пола (y = 0 — пол); настенные — начало на поверхности стены, лицевая сторона +Z; потолочные — начало в точке крепления, висят вниз; подбираемые — центр предмета; двери — центр проёма на уровне пола, полотно вдоль локальной X, толщина вдоль Z ≤ 0.12.
Параметры в скобках — со значениями по умолчанию. Все фабрики: `(P, o = {}) => THREE.Group` (см. `ARCHITECTURE.md` §5.5).

### `props_struct.js` → `PROPS_STRUCT`

Свет: `lamp_wall({color=0xffc878, intensity=30, distance=10})`, `lamp_hanging({len=1.2, intensity=40, distance=12})`, `lamp_post({h=3.6, intensity=60, distance=16})`, `lamp_desk({})`, `lamp_aether({h=2.4, intensity=35, distance=12})`, `chandelier({r=0.8, arms=6})`, `searchlight({range=30})` (вращается, видимый луч), `candle({})`, `brazier({})`.
Архитектура: `pillar({h=4, r=0.3, mat='stone_smooth', square=false})`, `beam({len=6, mat='wood_dark', axis='x'})`, `truss({len=8, h=1.2})`, `railing({len=3, h=1.05, mat='iron'})`, `fence({len=4, h=1.6})`, `gate_arch({w=3, h=3.4, mat='stone_smooth'})`, `catwalk({len=6, w=1.4, rail='both'})`, `window({w=1.4, h=1.8, lit=false})`, `door_frame({w=1.4, h=2.4, mat='wood_dark', round=false})`, `chain({len=3})`, `cable({a, b, sag=0.5})`, `vent_fan({r=0.6, speed=2})`, `grate({w=1.2, d=0.8})`, `manhole({})`, `awning({w=2.4, d=1.2, mat='fabric_red'})`, `sign({text, w=1.6, h=0.5, style='brass'})`, `street_clock({h=4})`.
Мебель: `table({w=1.6, d=0.9, h=0.8, mat='wood_dark', round=false})`, `chair({mat='wood_dark'})`, `stool({})`, `desk({w=1.8})`, `workbench({w=2.2})`, `shelf({w=1.6, h=2, d=0.4})`, `bookshelf({w=1.6, h=2.4})`, `cabinet({w=1.2, h=1.9})`, `bed({})`, `cot({})`, `sofa({w=2})`, `bench({w=1.8})`, `crate({size=1, mat='wood_rough'})`, `crate_stack({n=3, seed=1})`, `barrel({h=1.1, r=0.4, mat='wood_dark'})`, `locker({w=0.6, h=2})`, `rug({w=3, d=2, mat='carpet_red'})`, `market_stall({w=2.4, awning='fabric_red'})`, `cart({})`.
Сад: `planter({w=1.2, flowers=true})`, `tree({h=5, r=2.2, kind='oak'})` (kind: oak|cypress|brass), `hedge({len=4, h=1.2, thick=0.7})`, `fountain({r=2.2})`, `statue({h=2.6, kind='founder'})` (founder|automaton|angel), `tombstone({})`.
Декор: `gramophone({})`, `music_box({})`, `telescope({})`, `orrery({r=1.5})`, `globe({r=0.4})`, `book_pile({n=4})`, `papers({})`, `bottles({n=3})`, `tools({})`, `stove({})`, `painting({w=1.2, h=0.9, kind=0})`, `poster({w=0.8, h=1.1, kind=0})`, `blueprint_board({w=1.6, h=1.1, kind=0})`, `banner({w=1.2, h=3, mat='fabric_red'})`. У `painting/poster/blueprint_board` `kind` 0–5 — разные сюжеты на canvas-текстуре (пропаганда Гильдии, розыск, чертёж механизма, портрет, пейзаж с дирижаблями, афиша).

### `props_tech.js` → `PROPS_TECH`

Трубы и пар: `pipe_run({points, r=0.12, mat='copper', flanges=true, collide=false})`, `pipe_straight({len=4, r=0.12, mat='copper', axis='x'})`, `pipe_vertical({h=4, r=0.15, mat='copper'})`, `pipe_valve({r=0.2, spin=0, wall=false})`, `pipe_bundle({len=6, n=3})`, `steam_vent({rate=1, dir=[0,1,0]})`, `boiler({h=2.6, r=0.9})`, `tank({h=3, r=1, mat='iron_rusty'})`, `tank_h({len=4, r=1, mat='iron_rusty'})`, `furnace({w=2, h=2.4, d=1.6})`, `pump({w=1.2})`, `pressure_gauge({r=0.18})`.
Шестерни и часы: `gear({r=0.6, teeth=12, thick=0.12, mat='brass', speed=0.6, axis='z', hole=0.08, spokes=5, collide=false})`, `gear_wall({r=1.2, seed=1})`, `gear_big({r=3, thick=0.4, speed=0.15, mat='brass', collide=true})`, `pendulum({len=4, r=0.5, speed=0.8})`, `clock_wall({r=0.6})`, `clock_face({r=4})`.
Машины: `engine({w=3, h=2.4, d=1.6})`, `piston_press({h=3, speed=1})`, `generator({h=2.2})`, `aether_tank({h=1.8})`, `control_panel({w=1.6})`, `conveyor({len=6, w=1.2, speed=0.6})`, `crane({h=5, arm=4})`, `lift_platform({w=2, d=2})`, `cage({w=2, h=2.4, d=2})` (`setState('open', 0..1)`).
Транспорт: `airship({len=18, r=3.2})`, `tram({len=6, w=2.4})`, `rail_track({len=10})`.
Интерактивные модели: `door_wood({w=1.4, h=2.4})`, `door_metal({w=1.4, h=2.4})`, `door_double({w=2.8, h=2.6})`, `door_iris({r=1.3})`, `gate_bars({w=3, h=2.8})` — у всех `setState('open', 0..1)`; `lever_floor({h=1.1})` (`setState('on', 0|1)`), `valve_wheel({r=0.35})` (`setState('turn', 0..1)`), `keypad({})` (`setState('locked', bool)`), `terminal({w=0.9})`, `workbench_upgrade({})`, `chest({w=0.9})` (`setState('open', 0..1)`), `corpse_automaton({})`.
Подбираемые: `pickup_ammo({kind='rivets'})` (rivets|shells|coils|cells|grenades), `pickup_health({})`, `pickup_cog({})`, `pickup_key({})`, `pickup_note({})`, `pickup_item({})`, `pickup_gear_seraph({})` (светящаяся ornate-шестерня, вращается, свет), `pickup_flower({})`, `pickup_watch_spring({})`, `pickup_music_box({})`, `pickup_bomb({})`.
Обломки: `debris_gear({})`, `debris_plate({})`, `debris_pipe({})`.

## 3. Звуки (`G.audio.play(name, opts)` / `loop`)

Интерфейс: `ui_click`, `ui_hover`, `ui_open`, `ui_close`, `ui_toast`, `ui_objective`, `ui_error`, `ui_key`, `ui_page`.
Игрок: `step_stone`, `step_metal`, `step_wood`, `step_dirt`, `jump`, `land`, `hurt`, `death`, `heartbeat`, `pickup_ammo`, `pickup_item`, `pickup_cog`, `pickup_note`, `pickup_key`, `pickup_health`, `pickup_gear`.
Оружие: `wrench_swing`, `wrench_hit`, `rivet_fire`, `shotgun_fire`, `shotgun_pump`, `tesla_fire`, `aether_charge`, `aether_fire`, `grenade_throw`, `grenade_bounce`, `explosion`, `explosion_big`, `reload_start`, `reload_end`, `empty_click`, `weapon_switch`, `ricochet`, `impact_metal`, `impact_stone`, `impact_wood`, `impact_automaton`.
Мир: `door_open`, `door_close`, `door_locked`, `door_unlock`, `gate_open`, `iris_open`, `lever`, `valve`, `steam_burst`, `steam_hiss`, `lift_start`, `lift_stop`, `keypad_ok`, `keypad_err`, `chest_open`, `terminal_on`, `alarm`, `thunder`, `clock_chime`, `bell_toll`, `gear_grind`, `voice_blip`.
Враги: `guard_alert`, `guard_attack`, `guard_hit`, `guard_death`, `drone_shot`, `drone_death`, `hound_growl`, `hound_bite`, `hound_death`, `heavy_step`, `heavy_cannon`, `heavy_slam`, `heavy_death`, `sentry_shot`, `boss_voice`, `boss_beam`, `boss_teleport`, `boss_death`, `automaton_break`.
Фоновые слои (`setAmbience`): `amb_steam`, `amb_wind`, `amb_machinery`, `amb_drip`, `amb_market`, `amb_garden`, `amb_tower`, `amb_heart`, `amb_fire`.
Зацикленные (`loop`): `loop_engine`, `loop_generator`, `loop_steam`, `loop_drone`, `loop_clock_tick`, `loop_conveyor`, `loop_fan`.
Музыка (`Music.setMood`): `menu`, `explore`, `calm`, `tension`, `combat`, `boss`, `sorrow`, `triumph`, `silence`. Стингеры: `objective`, `reveal`, `death`, `victory`.

## 4. Враги (`Enemies.spawn(type, opts)`)

| type | Имя | hp | Скорость | Урон | Заметки |
|---|---|---|---|---|---|
| `guard` | Страж | 70 | 3.4 | 14 (ближний) | гуманоид-автоматон, патрулирует |
| `drone` | Стрекоза | 35 | 5.5 | 8 (болт) | летает на 2.6 м, кружит |
| `hound` | Гончая | 45 | 6.8 | 10 (укус) | быстрая, стайная |
| `heavy` | Молотобоец | 320 | 2.2 | 30 (пушка, splash 3 м) / 35 (удар) | уязвимое место — клапан на спине |
| `sentry` | Турель | 90 | 0 | 10, 3 выстр./с | неподвижна, обзор 22 м |
| `boss_volfart` | Вольфарт | 900 | 4.0 | 15–40 | 3 фазы (66 % / 33 %): выстрелы и рывок → призыв дронов → лучи и «остановка времени» |

## 5. Оружие

| id | Имя | Урон | Магазин | Запас (макс.) | Темп | Перезарядка |
|---|---|---|---|---|---|---|
| `wpn_wrench` | Гаечный ключ | 40 | — | — | 1.8/с | — |
| `wpn_rivet` | Заклёпочный пистолет | 20 | 10 | 120 | 5/с | 1.3 с |
| `wpn_shotgun` | Паровой дробовик | 8 × 9 | 4 | 40 | 0.9 с | 2.2 с |
| `wpn_tesla` | Искровой разрядник | 28 × 3 цели | 6 | 36 | 1.5/с | 2.0 с |
| `wpn_aether` | Эфирная винтовка | 85, пробивает | 3 | 18 | 0.8/с | 2.4 с |

Гранаты (`ammo_grenades`, максимум 6): урон 120, радиус 5 м, бросок по `alt`. Подбираемое: заклёпки 12, гильзы 6, катушки 6, ячейки 3, гранаты 1, аптечка +50, шестерни 10–25.

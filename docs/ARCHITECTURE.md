# АРХИТЕКТУРА «Медный Реквием»

Стимпанк-шутер от первого лица с сюжетной кампанией. Three.js r187 (WebGL2) в Android WebView.
Всё — текстуры, модели, звук, музыка — генерируется процедурно в рантайме, внешних ассетов нет.

Сопутствующие документы: `docs/STORY.md` (сюжет, уровни, флаги), `docs/CATALOG.md` (материалы, пропсы, звуки, предметы).

## 0. Правила для всех модулей

1. ES-модули, `import * as THREE from 'three'`, аддоны — `three/addons/...`. Никаких других зависимостей.
2. **Комментарии в коде запрещены.** Имена файлов, функций и переменных — на английском; строки интерфейса — на русском.
3. Каждый агент пишет ТОЛЬКО свои файлы (список в задании). Чужие файлы не редактировать, `package.json`/`build.mjs`/`src/main.js`/`docs/*` не трогать.
4. Сборку (`npm run build`) не запускать — она идёт параллельно у других. Проверка: `node tools/smoke.mjs tools/tests/<свой>.test.mjs` и при желании `npx esbuild <свой вход> --bundle --format=esm --outfile=/tmp/<имя>/out.js --log-level=warning`.
5. Никаких сетевых запросов, `fetch`, загрузки файлов. Никаких `eval`.
6. Производительность — мобильный WebGL: минимум draw calls, общие материалы, геометрия через `gfx/geom.js`, слияние статики, пулы объектов. Никаких аллокаций `new Vector3()` в горячих циклах — использовать модульные временные векторы.
7. Время: `G.time` (игровое, секунды уровня), `G.dt` (длительность кадра), `G.realTime`. `dt` может быть 0 (пауза).
8. Ошибки не глотать: при невозможности что-то создать — `console.warn`/`console.error` с понятным текстом.
9. Все публичные функции и классы — по контракту ниже. Если чего-то не хватает — реализовать разумно, но не менять сигнатуры.

## 1. Сборка

`npm run build` → esbuild собирает `src/main.js` в `www/game.js` (+ `www/game.css`, `www/index.html`, шрифты). CI копирует `www/` в `android/app/src/main/assets/www/` и собирает APK.

## 2. Координаты и единицы

- 1 единица = 1 метр. Y — вверх. «Север» = −Z, «юг» = +Z, «восток» = +X, «запад» = −X.
- Игрок: рост 1.8 (присед 1.15), радиус 0.35, высота глаз 1.62 (присед 1.0).
- Геометрия уровня — выровненные по осям коробки; коллизии — AABB. Визуал может быть любым.
- Свет: `PointLight` в канделах (лампа 20–80, distance 8–16, decay 2). Экспозиция ACES ≈ 1.0–1.3.

## 3. Глобальный контекст `G` и события

`src/core/globals.js` экспортирует `G` (объект) и `bus` (шина). Все системы лежат в `G`:

`bus, settings, save, input, physics, audio, music, renderer, scene, camera, postfx, sky, lights, particles, fx, mats, kit, props, level, player, weapons, enemies, projectiles, npcs, story, ui`

Плюс поля кадра: `G.time, G.dt, G.realTime, G.frame, G.state, G.debug, G.dev`.

Модули обращаются друг к другу через `G.<система>` **в момент вызова** (не на момент импорта). Создавать системы должен движок (`core/engine.js`); модуль не должен сам конструировать чужие системы.

Имена событий — `EV` из `globals.js` (`G.bus.on(EV.PLAYER_DAMAGE, fn)`). Шина синхронная; обработчик не должен бросать исключений.

## 4. Фундамент (уже написан, не менять)

- `src/core/globals.js` — `G`, `bus`, `EV`.
- `src/core/mathutil.js` — `clamp, clamp01, lerp, remap, smoothstep, damp, approach, wrapAngle, angleDiff, dampAngle, ease*, RNG, mulberry32, hash2, valueNoise2, fbm2, noise1, tileValueNoise, tileFbm, tileWorley, TAU, DEG, dist2, dist3`.
- `src/gfx/geom.js` — геометрия: `box, bevelBox, cyl, cone, sphere, torus, lathe, plane, quad, ringGeo, gear, arch, segTube, polyTube, tube, rivets, boxUV, scaleUV, prep, merge, xf`. Все функции возвращают неиндексированную геометрию с атрибутами `position/normal/uv`. Подробности — в коде.
- `tools/smoke.mjs` + `tools/mockdom.mjs` — стенд: `node tools/smoke.mjs tools/tests/x.test.mjs`. Тест экспортирует `default async function`, который бросает исключение при провале. В Node доступны мок-`document`, `canvas` 2D, `localStorage`, `AudioContext` (всё-подходит), `window`. WebGL-контекста нет — `WebGLRenderer` в тестах не создавать.
- `tools/shot.mjs` — headless-прогон в Chromium с WebGL (Mesa EGL). Запускает координатор.

## 5. Контракты модулей

### 5.1 `gfx/materials.js` + `gfx/textures.js` — библиотека PBR-материалов

```js
export class MaterialLibrary {
  constructor()
  async init(onProgress)   // onProgress(fraction 0..1, label); генерирует текстуры и материалы
  get(name)                // → THREE.MeshStandardMaterial (кэш). Неизвестное имя → console.warn и 'iron'
  has(name)
  names()                  // → string[]
  dispose()
}
```

Правила:
- Все имена — из `docs/CATALOG.md` (раздел «Материалы»). Материал общий на имя (не клонировать).
- Текстуры бесшовные, `RepeatWrapping`, мипмапы, анизотропия 4. Размер из `G.settings.get('texSize')` (256/512/1024; в тестах 64).
- Набор на материал: `map` (sRGB), `normalMap`, `roughnessMap` + `metalnessMap` — одна и та же ORM-текстура (G = roughness, B = metalness, R = AO).
- `material.userData.tile` — метров на один повтор текстуры; `material.userData.surface` — `'metal'|'wood'|'stone'|'glass'|'cloth'|'dirt'|'water'|'flesh'`; `material.userData.emissive` = true у светящихся.
- Светящиеся материалы: `emissive` + `emissiveIntensity` 2–5 (под bloom), без карт.
- `glass`: прозрачный (`transparent`, `opacity` 0.2–0.35, `depthWrite: false`), сильные отражения.
- Генерация — на canvas через `document.createElement('canvas')` и попиксельно через `ImageData`; шумы — `tileFbm`, `tileWorley` из `mathutil`. Время `init` на телефоне — до ~6 с, поэтому `onProgress` обязателен.

### 5.2 `gfx/postfx.js`, `gfx/sky.js`, `gfx/lights.js`

```js
export class PostFX {
  constructor(renderer, scene, camera)
  setSize(w, h)                       // CSS-пиксели; pixelRatio берётся из renderer.getPixelRatio()
  setQuality(q)                       // {bloom, bloomStrength, bloomRadius, bloomThreshold, grain, vignette, chroma, aa}
  render(dt)
  setDamage(v)                        // 0..1 красная виньетка
  setLowHealth(v)                     // 0..1 обесцвечивание + пульсация
  setFade(v)                          // 0..1 чёрная заливка
  setFlash(colorHex, v)               // 0..1 цветная вспышка
  setTimeWarp(v)                      // 0..1 хроматика + лёгкое искажение (босс)
  setSaturation(v)                    // 0..2
  dispose()
}
export class Sky {
  constructor(renderer, scene)
  setEnvironment(env)                 // см. ниже
  update(dt, camera)
  sunDirection                        // THREE.Vector3 (направление НА солнце)
  bakeEnvironment()                   // PMREM → scene.environment (+ scene.environmentIntensity)
  dispose()
}
export const SKY_PRESETS              // string[]
export class LightPool {
  constructor(scene, count)
  add(desc)                           // → handle {set(desc), remove()}
  clear()
  setCount(n)                         // меняет число PointLight (перекомпиляция шейдеров — только при смене качества)
  update(dt, camPos)
  count
}
// desc: {x, y, z, color: 0xffc878, intensity: 30, distance: 12, flicker: 0..1, enabled: true, priority: 1}
```

`PostFX`: EffectComposer (HalfFloat; при отсутствии `EXT_color_buffer_float` — UnsignedByte) → RenderPass → UnrealBloomPass (на половинном разрешении) → финальный ShaderPass (виньетка, зерно, хроматическая аберрация, цветокоррекция «тёплая медь / холодная тень», damage/lowHealth/fade/flash/timeWarp/saturation) → OutputPass (ACES + sRGB). Все параметры — uniform'ы, без перекомпиляции. В тестах не создавать (нужен WebGL) — но конструктор не должен падать без `renderer`? Конструктор принимает настоящий renderer; тесты проверяют только чистые функции (например, экспорт `FINAL_SHADER`).

`Sky.setEnvironment(env)`:
```js
{ preset: 'sunset_amber', fogColor: 0x..|undefined, fogDensity: 0.012, ambient: 1.0 (множитель), exposure: 1.1,
  sunDir: [x,y,z]|undefined, sunColor, sunIntensity, skyColor, groundColor, skyline: true|false, clouds: 0..1, stars: 0..1 }
```
Пресеты (обязательны): `sunset_amber` (закат, тёплый), `overcast_industrial` (серо-зелёный смог), `night_garden` (луна, звёзды, сине-зелёный), `storm` (гроза, тёмный), `underground` (чёрный фон, тёмно-бурый туман, без неба), `golden` (золотой час в башне), `interior_warm`, `interior_cold`.
Реализация: купол-небо на шейдере (градиент, солнце/луна, fbm-облака, звёзды), `scene.fog = FogExp2`, `HemisphereLight`, `DirectionalLight` (солнце/луна; `sunLight` доступен движку для теней), кольцо силуэтов города/островов с огнями (небоскрёбы, башни, дирижабли) для уличных уровней, слой облаков под городом. Для `underground`/`interior_*` небо не рисуется (фон — цвет тумана).

`LightPool`: ровно `count` `PointLight` в сцене; каждый кадр выбирает `count` лучших источников по оценке `intensity*priority/(d²+1)` с гистерезисом и плавно переносит свет (без «прыжков» яркости). Мерцание — шум `noise1`.

### 5.3 `gfx/particles.js`, `gfx/effects.js`

```js
export class Particles {
  constructor(scene, max = 3000)
  emit(desc)                          // один выброс; desc ниже
  update(dt, camera)
  setDensity(k)                       // 0..1 множитель количества
  clear()
  activeCount
}
// desc: { pos:[x,y,z]|Vector3, count, life:[min,max], size:[min,max], speed:[min,max], dir:[x,y,z], spread:0..1 (конус),
//   gravity, drag, color:[startHex, endHex], alpha:[start,end], kind:'soft'|'smoke'|'spark'|'ember'|'dust'|'steam'|'debris' }
// пресеты: steam(pos, dir, amount), smoke, sparks(pos, dir, count), embers, dust, splash
export class Effects {
  constructor(scene, particles, lights)   // lights — LightPool (для вспышек)
  update(dt)
  tracer(from, to, colorHex = 0xffd9a0, width = 0.02)
  impact(point, normal, surface)          // искры/пыль + декаль (пул декалей, 64 шт.)
  muzzleFlash(pos, dir, scale = 1)        // спрайт + вспышка света
  explosion(pos, radius = 4)              // вспышка, дым, искры, ударная волна, осколки
  steamBurst(pos, dir, amount = 1)
  lightning(from, to, colorHex = 0x9fe8ff) // ломаная линия, живёт 0.12 с
  beam(from, to, colorHex, width)         // энергетический луч, живёт 0.2 с
  debris(pos, count, matName)             // разлетающиеся куски с гравитацией (пул, до 80)
  lightFlash(pos, colorHex, intensity, duration)
  shake(amount, duration = 0.3)           // → G.bus.emit('fx:shake', {amount, duration}); тряску камеры делает движок
  clear()
}
```
Частицы — CPU-симуляция, один `THREE.Points` на тип смешивания (аддитивный/обычный) с кастомным шейдером (размер в мире, затухание по расстоянию, мягкий спрайт из процедурной текстуры). Без аллокаций в `update`.

### 5.4 `world/levelkit.js` — конструктор геометрии уровня

```js
export class LevelKit {
  constructor({ mats, physics, particles, lights, audio })
  begin(opts = {})                     // начать уровень; opts: {chunkSize: 24, name}
  root                               // THREE.Group всей статики уровня
  // --- сырая геометрия ---
  box(x, y, z, w, h, d, mat, opts = {})  // центр по X/Z, y — НИЗ коробки. opts: {collide=true, surface, castShadow=true, uvRot=false}
  mesh(geometry, mat, matrix4, opts)     // произвольная статика; opts.collider = {min,max} (опционально)
  wall(x1, z1, x2, z2, y, h, thick, mat, opts)  // стена по оси X или Z
  floor(x, z, w, d, y, mat, opts)        // плита пола (толщина 0.3 вниз)
  // --- комнаты ---
  room(spec)                           // → Room (см. ниже)
  stairs(spec)                         // → {min,max}
  platform(spec)                       // → {min,max}
  arch(spec)                           // декоративный портал
  pillar(spec)
  // --- пропсы ---
  placeProp(name, opts)                // opts: {x, y, z, rotY=0, scale=1, ...параметры пропса}; возвращает handle
  // --- прочее ---
  addLight(desc)                       // → handle LightPool
  addEmitter(desc)                     // постоянный эмиттер частиц
  addAnimator(fn)                      // fn(t, dt)
  finalize()                           // слить буферы в меши по (материал, чанк), добавить в root; вернуть {meshes, tris, colliders}
  dispose()
}
```

`room(spec)`:
```js
{ x, z, y = 0, w, d, h = 4,                 // центр, высота пола, размеры интерьера, высота
  floor = 'stone_blocks', wall = 'brick_red', ceil = 'wood_dark',   // материалы
  wainscot = null,                          // материал нижней панели стен (1.1 м)
  baseboard = true, cornice = false, beams = false,
  thick = 0.3,                              // толщина стен (наружу от интерьера)
  doors = [{ side: 'n'|'s'|'e'|'w', at = 0, w = 1.4, h = 2.3 }],      // at — смещение от центра стены вдоль неё
  windows = [{ side, at = 0, w = 1.4, y = 1.0, h = 1.6, glass = true }],
  omit = [],                                // стороны без стены
  noFloor = false, noCeil = false, floorHoles = [{x, z, w, d}],       // x,z — мировые координаты центра дыры
  name = '' }
```
Возврат: `{ name, min:[x,y,z], max:[x,y,z], center:[x,y,z], doors: { n:[{x,y,z,w,h,axis}], s:[...], e:[...], w:[...] }, windows: {...}, inside(p) }`.
`axis` двери: `'x'` — проём в стене, идущей вдоль X (проходят по Z); `'z'` — наоборот. Координаты двери — центр проёма на уровне пола.

Правила: пол — плита с коллайдером; потолок — плита; каждая стена — сегменты вокруг проёмов (коробки с коллайдерами), перемычки над дверями, подоконные части; окна — проём с рамой и стеклом (стекло — коллайдер с флагом `bullets:false`? Нет: стекло пропускает пули, блокирует ходьбу). Наличники/плинтусы/карнизы/балки — декоративные. UV — мировые (box-проекция) с учётом `material.userData.tile`.

`stairs(spec)`: `{ x, y, z, dir: 'n'|'s'|'e'|'w', w = 1.6, rise, run, steps, mat = 'wood_dark', solid = true }` — лестница от (x,y,z) (центр нижней кромки) вверх в сторону `dir`; ступени — коробки с коллайдерами (высота ступени ≤ 0.25).

`platform(spec)`: `{ x, y, z, w, d, h = 0.3, mat = 'iron', railing = '' | 'n'|'s'|'e'|'w' в любой комбинации, legs = false }`.

`arch(spec)`: `{ x, y, z, w, h, axis = 'x', depth = 0.5, frame = 0.2, mat = 'stone_smooth', round = true }`.
`pillar(spec)`: `{ x, y, z, h, r = 0.3, mat = 'stone_smooth', square = false, cap = true }`.

Статика сливается в меши по `(материал, чанк XZ)`. Чанк — `chunkSize` метров. Меши: `castShadow`/`receiveShadow` по флагу; `matrixAutoUpdate = false`.

`placeProp`: берёт `G.props.create(name, params)`, ставит в мир; статические меши пропса сливаются в чанки; коллайдеры (локальные AABB `group.userData.colliders`) переводятся в мировые AABB (поворот — кратные 90° либо по ограничивающему боксу); `userData.lights` → `addLight`; `userData.emitters` → `addEmitter`; `userData.animate` → `addAnimator`; `userData.sounds` (зацикленные звуки) → `G.audio.loop`. Возвращает `{ group (только динамические части), colliders, lights, emitters }`.

### 5.5 `world/props_*.js` — каталог пропсов

Каждый пропс — фабрика `(P, o = {}) => THREE.Group`, где `P = { mats, geom (модуль), rng }`, `o` — параметры (см. `docs/CATALOG.md`).
Контракт группы:
- `group.userData.colliders = [{ min:[x,y,z], max:[x,y,z], surface }]` — локальные AABB (необязательно).
- `group.userData.lights = [{ pos:[x,y,z], color, intensity, distance, flicker }]`.
- `group.userData.emitters = [{ type:'steam'|'smoke'|'sparks'|'embers'|'dust', pos, dir, rate, spread }]`.
- `group.userData.animate = (t, dt, group) => {}` — анимация; анимируемые меши должны иметь `userData.dynamic = true` (или быть внутри подгруппы с этим флагом) — остальные будут слиты в статику.
- `group.userData.sounds = [{ name, pos, volume }]` — зацикленный звук.
- Для интерактивных моделей: `group.userData.setState(name, value)`.

Все меши — из `geom.js` (неиндексированные, с uv), материалы — `P.mats.get(name)`. Один материал на меш. Следить за числом треугольников (пропс ≤ 3–6 тыс. треугольников).

### 5.6 `core/physics.js`, `core/input.js`, `game/player.js`

```js
export class Physics {
  constructor()
  addBox({ min, max, solid = true, bullets = true, sight = true, surface = 'stone', tag })  // → collider {id, min, max, enabled, ...}
  removeBox(c)
  query(min, max)                         // → collider[] (пересекающиеся AABB), через spatial hash (ячейка 4 м)
  raycast(origin, dir, maxDist, mask = 'bullets')  // → {dist, point, normal, collider} | null; mask: 'bullets'|'sight'|'solid'
  lineOfSight(a, b)                       // → bool
  overlap(min, max, mask = 'solid')       // → bool
  moveCharacter(body, dt)                 // тело: {pos:Vector3 (ступни), vel:Vector3, radius, height, stepHeight=0.45, onGround, hitWall, hitCeil}
  clear()
  count
}
export class Input {
  constructor(domElement)
  update()                                // вызывать в КОНЦЕ кадра (сброс нажатий)
  move                                   // {x, y} −1..1 (y — вперёд)
  lookDX, lookDY                          // накопленный поворот за кадр, радианы (с учётом чувствительности)
  down(action), pressed(action), released(action)
  setVirtualMove(x, y); addVirtualLook(dx, dy); setVirtualAction(name, down); tapVirtual(name)
  setSensitivity(v); setInvertY(b); setTouchMode(b)
  requestLock(); exitLock(); locked
  enabled
}
export const ACTIONS = ['fire','alt','reload','jump','crouch','sprint','interact','lantern','nextWeapon','prevWeapon','weapon1','weapon2','weapon3','weapon4','weapon5','journal','pause','map']
export class Player {
  constructor()
  spawn(pos, yaw)
  update(dt)
  pos, vel, yaw, pitch, health, maxHealth, stamina, crouched, onGround, alive, lanternOn, eyeHeight
  getEye(out), getForward(out)
  damage(amount, sourcePos = null, kind = 'hit'); heal(amount); kill()
  addShake(amount)
  radius = 0.35; height = 1.8
  speedWalk = 4.3; speedSprint = 6.6; speedCrouch = 2.1; jumpSpeed = 5.4; gravity = 18
}
```
Физика: только статические AABB. `moveCharacter` — поосевое движение с выталкиванием, автоподъём на ступеньки (`stepHeight`), гравитация, `onGround`. Коллайдеры с `solid` блокируют ходьбу; `bullets` — пули; `sight` — обзор ИИ.

Input: клавиатура (WASD/стрелки, Shift — бег, Ctrl/C — присед, Space — прыжок, E — действие, R — перезарядка, F — фонарь, Q/1–5 — оружие, Tab/J — журнал, Esc/P — пауза, ЛКМ — огонь, ПКМ — альтернативный огонь) + мышь через Pointer Lock + виртуальный ввод для тач-экрана. Нажатия срабатывают по фронту.

Player: движение с ускорением/торможением, покачивание головы, присед (плавно), прыжок, урон с тряской, смерть → `EV.PLAYER_DEAD`, шаги → `EV.PLAYER_STEP` с поверхностью (по коллайдеру под ногами). Фонарь — `SpotLight`, прикреплён к камере (включается `lanternOn`). Здоровье 100, выносливость 0..1 (бег), восстанавливается. Игрок не может ходить, когда `G.state !== 'playing'` (кроме 'cutscene' — тогда управление отключено).

### 5.7 `audio/sfx.js`, `audio/music.js`, `audio/audio.js`

```js
export class AudioSys {
  constructor()
  async unlock()                          // вызвать по жесту пользователя; создаёт/возобновляет AudioContext
  setVolumes({master, sfx, music})        // 0..1
  setListener(pos, forward, right)        // Vector3
  play(name, opts = {})                   // one-shot; opts: {pos: Vector3|[x,y,z], volume = 1, pitch = 1}; без pos — в голове
  loop(name, opts = {})                   // → {setVolume(v), setPos(pos), stop(fade = 0.3)}
  setAmbience(names)                      // string[] фоновых слоёв; плавный переход
  update(dt)
  ready
}
export class Music {
  constructor(audioSys)
  setMood(mood)                           // 'menu'|'explore'|'calm'|'tension'|'combat'|'boss'|'sorrow'|'triumph'|'silence'
  update(dt)
  stinger(name)                           // 'objective'|'reveal'|'death'|'victory'
}
```
Все звуки — синтез WebAudio (шум + фильтры + огибающие, FM-звон металла). Пространственная позиция — панорама + затухание по расстоянию (без HRTF). Список имён — `docs/CATALOG.md` (раздел «Звуки»). Неизвестное имя → `console.warn`, без исключения.

### 5.8 `ui/*` — интерфейс (HTML/CSS поверх канваса)

```js
export class UI {
  constructor(rootElement)                // #ui
  setState(state)                         // 'loading'|'menu'|'playing'|'paused'|'dialogue'|'cutscene'|'dead'|'ending'|'journal'
  loading(progress, text)
  // HUD
  hud: {
    setVisible(b),
    setHealth(cur, max), setStamina(v), setLantern(b),
    setAmmo({ mag, magSize, reserve, name, reloading }),      // reloading: 0..1 | null
    setWeapons(list),                                          // [{id, name, active, owned}]
    setObjective(text), setPrompt(text | null), setCrosshair({visible, spread, hit}),
    hitMarker(kill), damageFrom(angle), setMarker(screenX, screenY, distance, visible)
    setCompass(yaw, marks)                                     // marks: [{angle, kind:'objective'|'enemy'|'poi'}]
  }
  toast(text, icon), banner(text, sub), hint(text, seconds = 5), subtitle(speaker, text, seconds = 4)
  zoneTitle(text), titleCard(title, subtitle, text)            // titleCard → Promise
  fade(to, seconds)                                            // → Promise
  showMenu(), hideMenu(), showPause(), hidePause(), showJournal(tab), hideJournal()
  showNote(note)                                               // → Promise (закрыта)
  showKeypad({ title, hint, length })                          // → Promise<string|null>
  showDeath(), hideDeath(), showEnding(ending), showCredits()
  dialogue: { show({speaker, text, choices, index}), hide() }  // choices: [{text, disabled, hint}]
  setTouch(enabled)                                            // показать/скрыть тач-панели
  on(name, fn)                                                 // см. ниже
}
```
События UI: `start`, `continue`, `resume`, `restart`, `toMenu`, `quit`, `journal:closed`, `note:closed`, `dialogue:next`, `dialogue:choose` (index), `ending:done`, `settings:changed` ({key, value}), `keypad` (value|null).
Стиль — стимпанк: латунь, медь, кожа, пергамент; шрифты из `assets/fonts` (если есть) с запасным `Georgia, 'Times New Roman', serif`. Кнопки ≥ 48 px, тач-панели: левый джойстик, правая зона обзора, кнопки огня/перезарядки/прыжка/приседа/действия/фонаря/смены оружия/журнала/паузы. Тач-панели вызывают `G.input.setVirtualMove/addVirtualLook/setVirtualAction/tapVirtual`. Весь интерфейс — на русском. Тексты брать из `G.story.data` (`TEXT`, `ITEMS`, `NOTES`, `CODEX`, `CHAPTERS`, `QUESTS`).

### 5.9 `game/npc.js` — модели людей

```js
export function createNPC(look)           // → THREE.Group с userData: { update(dt, playerPos, talking), setTalking(b), height }
export const NPC_LOOKS                   // готовые образы: { rat, marika, willem, klein, krot, mimi, ilza, schulz, ignis, worker_m, worker_f, erasm, seraphim, volfart_human }
```
`look`: `{ gender:'m'|'f', height, build, skin, hair, hairStyle, beard, hat:'top'|'bowler'|'goggles'|'cap'|'none', coat, coatColor, apron, trousers, shoes, glasses, scarf, mask }`. Модель — из примитивов (торс-пальто, голова, руки, ноги, шляпа, очки), ~1.5–3 тыс. треугольников, материалы из `P.mats`. Анимации: дыхание, покачивание, поворот головы/корпуса к игроку, «разговор» (жестикуляция).

### 5.10 `content/story/*.js` — сюжетные данные (только данные, без логики)

- `chapters.js` → `CHAPTERS`
- `dialogues.js` → `DIALOGUES`
- `notes.js` → `NOTES`
- `codex.js` → `CODEX`, `CODEX_UNLOCK`
- `quests.js` → `QUESTS`
- `items.js` → `ITEMS`, `UPGRADES`
- `endings.js` → `ENDINGS`
- `text.js` → `TEXT`
- `index.js` → `export const STORY = { CHAPTERS, DIALOGUES, NOTES, CODEX, CODEX_UNLOCK, QUESTS, ITEMS, UPGRADES, ENDINGS, TEXT }`

Форматы:

```js
// CHAPTERS
{ id: 'prologue', level: 'prologue', title: 'Пролог', subtitle: 'Мастерская', intro: 'текст на заставке',
  music: 'explore', final: 'pro_end',
  objectives: [{ id: 'pro_talk_rat', text: 'Поговорить с мастером Рэтом', flag: 'pro_talk_rat', requires: [], hint: '' }] }
// DIALOGUES
{ id: { title,
  nodes: {
    start: { speaker: 'Гедеон Рэт', text: ['реплика', 'ещё реплика'], next: 'n2' | 'end',
             choices: [{ text: '...', next: 'n3', require: 'flag', requireNot: 'flag2', requireItem: 'id', set: ['flag'], give: [['item', n]], take: [['item', n]], disabledText: '...' }],
             set: ['flag'], give: [['item', n]], take: [['item', n]],
             variants: [{ require: 'flag', requireNot, requireItem, text: [...], next, set, give, take }] } } } }
// NOTES
{ id: { title, author, date, text: ['абзац', ...], unlockCodex: ['codex_id'] } }
// CODEX
{ id: { title, category: 'Люди'|'Места'|'Фракции'|'Техника'|'История', text: ['абзац', ...] } }
// CODEX_UNLOCK: { flag: ['codex_a', 'codex_b'] }
// QUESTS (побочные)
{ id: { title, giver, desc, steps: [{ text, flag }], reward: [['item', n]], finalFlag: 'sq_x_done' } }
// ITEMS
{ id: { name, type: 'weapon'|'ammo'|'consumable'|'currency'|'key'|'quest', icon: 'weapon'|'ammo'|'health'|'cog'|'key'|'gear'|'note'|'tool'|'bomb'|'flower'|'box'|'watch', desc } }
// UPGRADES
{ id: { name, desc, cost: [cogs...], max: 3 } }
// ENDINGS
{ id: { title, subtitle, text: ['абзац'], variants: [{ require: 'flag', requireNot, text: ['доп. абзац'] }] } }
```
`require`/`requireNot` — имена флагов; `requireItem` — предмет в инвентаре. Все `flag`, `item`, `codex`, `note`, `dialogue`, `quest`, `objective` id — из `docs/STORY.md`; выдумывать новые можно только для мелких деталей с префиксом уровня (`pro_`, `ch1_`…).

### 5.11 `game/weapons.js`, `game/projectiles.js`

```js
export class Weapons {
  constructor()
  async init()                            // создаёт модели и пул; вешает на камеру
  give(id), has(id)
  select(id), next(), prev()
  addAmmo(type, n)
  update(dt)                              // ввод, стрельба, перезарядка, отдача, анимации
  current, owned                          // id; string[]
  getAmmo(type)                           // → {mag, reserve}
  reset()
  toJSON()/fromJSON()
}
export class Projectiles {
  constructor()
  spawn(desc)                             // {kind:'rivet'|'pellet'|'bolt'|'grenade'|'cannon'|'aether', pos, dir, speed, damage, owner:'player'|'enemy', radius, gravity, life, explosion}
  update(dt)
  clear()
}
```
Оружие: `wpn_wrench` (ближний бой), `wpn_rivet`, `wpn_shotgun`, `wpn_tesla`, `wpn_aether`; граната — `alt`-огонь дробовика? Нет: гранаты — отдельный расходник `ammo_grenades`, бросок по `alt` у любого оружия (кроме ключа). Попадания — `EV.WEAPON_HIT`, урон через `G.enemies.damage(enemy, amount, point, dir)` и `G.player.damage(...)`.

### 5.12 `core/navgrid.js`, `game/enemies.js`

```js
export class NavGrid {
  constructor(physics, bounds, cell = 0.75)
  build()                                 // проходимость клеток + высота пола; до 3 слоёв по высоте
  findPath(from, to)                      // → [{x,y,z}, ...] | null (A*, 8 соседей)
  nearestWalkable(p, maxR = 3)            // → {x,y,z} | null
  heightAt(x, z, yHint)                   // → y | null
  walkable(x, z, yHint)
}
export class Enemies {
  constructor()
  setNav(nav)
  spawn(type, opts)                       // opts: {x, y, z, yaw, patrol: [[x,z],...], group, dormant, onDeath(enemy), onPhase(phase, enemy)} → enemy
  update(dt)
  damage(enemy, amount, point, dir)       // → bool (убит)
  alertGroup(group, pos)
  killAll(), clear()
  list                                    // живые
  on(name, fn)                            // 'dead' (enemy), 'phase'
}
export const ENEMY_TYPES                  // {guard, drone, hound, heavy, sentry, boss_volfart} с полями {name, hp, speed, damage, ...}
```
Враги: `guard` (Страж, ближний бой), `drone` (Стрекоза, летает и стреляет), `hound` (Гончая, быстрая), `heavy` (Молотобоец, босс-танк с паровой пушкой), `sentry` (неподвижная турель), `boss_volfart` (3 фазы). Состояния ИИ: `idle/patrol → suspicious → combat → search`; обнаружение по зрению (конус 110°, дальность 18 м, `physics.lineOfSight`) и слуху (бег/выстрелы). Патрули — по точкам. При отсутствии пути — прямое движение с коллизией.

### 5.13 Движок, уровни, сюжет (пишет координатор)

`core/engine.js` (класс `Game`), `world/level.js` (загрузка уровня, интерактивные объекты, триггеры, двери), `game/story.js` (флаги, цели, диалоги, инвентарь, сохранения), `core/settings.js`, `core/save.js`, `content/levels/*.js`.

## 6. API уровня (`L`)

Файл `src/content/levels/<id>.js`:
```js
export default {
  id: 'prologue', name: 'Мастерская', chapter: 'prologue',
  env: { preset: 'sunset_amber', fogDensity: 0.012, ambient: 1.0, exposure: 1.1 },
  music: 'explore',
  build(L) { /* ... */ },
};
```
`L` (LevelBuilder) — методы (все координаты мировые):

- Геометрия: `L.box`, `L.wall`, `L.floor`, `L.room`, `L.stairs`, `L.platform`, `L.arch`, `L.pillar`, `L.mesh` — прокси к `LevelKit` (возвращают то же, что и киты).
- `L.prop(name, {x, y, z, rotY = 0, scale = 1, ...params})` — поставить пропс.
- `L.light({x, y, z, color, intensity, distance, flicker})`, `L.emitter({type, x, y, z, dir, rate, spread})`, `L.anim(fn)`.
- `L.spawn({x, y, z, yaw})` — старт игрока. `L.marker(objectiveId, {x, y, z})` — точка цели для HUD.
- `L.zone(name, {min, max, title})` — именованная зона (показ названия при входе).
- `L.soundZone({min, max, ambience: [names], volume})`.
- `L.door({id, at: {x,y,z,w,h,axis}, model = 'door_wood', locked = false, key, auto = true, flag, lockedText, onUse(L)})` — `flag`: открыть, когда выставлен флаг.
- `L.lever({id, x, y, z, rotY, flag, once = true, onUse(L, state)})`, `L.valve({...})` (то же + пар), `L.keypad({id, x, y, z, rotY, code, hint, onUnlock(L)})`, `L.terminal({id, x, y, z, rotY, title, text, onUse(L)})`.
- `L.pickup(item, {x, y, z, n = 1})` — подбирается касанием. `L.item(item, {x, y, z, n = 1})` — по действию. `L.note(noteId, {x, y, z})` — по действию, открывает текст.
- `L.chest({id, x, y, z, rotY, loot: [[item, n], ...]})`, `L.workbench({x, y, z, rotY})`, `L.lift({id, x, y, z, w, d, to: {x, y, z, yaw}, label})`.
- `L.npc({id, x, y, z, yaw, name, look: 'rat' | {...}, talk: (L) => dialogueId | null})`.
- `L.enemy(type, {x, y, z, yaw, patrol, group, dormant, onDeath(L, enemy)})`.
- `L.trigger({id, min, max, once = true, onEnter(L), onExit(L)})`.
- `L.encounter({id, trigger: {min, max}, spawns: [{type, x, y, z, yaw}], waves: [[{type, x, y, z, yaw}], ...], lock: [doorIds], onClear(L), music = 'combat'})`.
- `L.cutscene({id, shots: [{from: [x,y,z], to: [x,y,z], lookFrom: [x,y,z], lookTo: [x,y,z], time, speaker, text}], onEnd(L), skippable = true})`.
- `L.poi(name, {x, y, z, yaw, pitch})` — отладочные точки обзора (≥ 8 на уровень).

Контекст `L` (доступен в колбэках): `L.setFlag(name, value = true)`, `L.flag(name)`, `L.give(item, n)`, `L.take(item, n)`, `L.has(item)`, `L.dialogue(id)`, `L.toast(text)`, `L.objective(id)` (= setFlag флага цели), `L.endLevel()`, `L.checkpoint()`, `L.spawnEnemy(type, opts)`, `L.openDoor(id)`, `L.closeDoor(id)`, `L.lockDoor(id)`, `L.after(seconds, fn)`, `L.fade(to, seconds)`, `L.sound(name, pos)`, `L.title(text)`, `L.hint(text)`, `L.face(x, z)` (повернуть игрока).

## 7. Тестирование

- Модульные тесты: `tools/tests/<модуль>.test.mjs` через `tools/smoke.mjs`.
- Интеграция: `tools/shot.mjs` (headless Chromium + WebGL) — запускает координатор.
- Критерий готовности модуля: тест проходит; при импорте нет побочных эффектов, требующих `G.*` (системы создаются снаружи).

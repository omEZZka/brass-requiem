# Медный Реквием (Brass Requiem)

Стимпанк-шутер от первого лица с сюжетной кампанией. Three.js (WebGL2) внутри Android WebView.

## Сборка

- Веб-бандл: `npm ci && npm run build` → `www/`
- APK: GitHub Actions (`.github/workflows/apk.yml`) — push в `main` или тег `v*`, артефакт `brass-requiem-apk`.
- Локально: `cd android && ./gradlew :app:assembleRelease`

## Структура

- `src/` — исходники игры
- `android/` — обёртка WebView (Java, без внешних зависимостей)
- `docs/ARCHITECTURE.md` — архитектура и контракты модулей
- `tools/` — тестовый стенд (Node, без браузера)

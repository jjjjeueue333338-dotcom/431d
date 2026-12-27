# ⬢ Obsidian Client

**Лаунчер Minecraft + визуальный клиент (ClickGUI / HUD) в одном приложении.**
Тёмный пиксельный интерфейс, реальный запуск игры через Mojang-манифест, 49 модулей с биндами и настройками.

```
┌──────────────────────────────────────────────────────────────┐
│ ⬢ OBSIDIAN CLIENT  v1.0.0        RShift — ClickGUI           │
├──────────┬───────────────────────────────────────────────────┤
│ Играть   │  ▓▓▓▓▓▓ воксельный пейзаж на закате ▓▓▓▓▓▓        │
│ Клиент   │  Твой мир.                                       │
│ Настройки│  Твои правила.                                   │
│ Консоль  │  [Версия 1.21.4 ▾]  [ ▶ ИГРАТЬ ]  [ Превью ]     │
│ В игре   │  Клиент · Окружение · Серверы · Запуск            │
└──────────┴───────────────────────────────────────────────────┘
```

---

## 1. Что внутри

### Лаунчер

| Возможность | Детали |
|---|---|
| Реальный запуск Minecraft | Манифест `piston-meta.mojang.com` → `client.jar` → библиотеки → ассеты → аргументы JVM → `spawn(java)` |
| Любая версия | Загружается живой список версий Mojang; офлайн — встроенный список 1.8.9 … 1.21.x |
| Автопоиск Java | `JAVA_HOME`, PATH, `Program Files\Java`, Adoptium, Microsoft JDK, Zulu, Corretto, `/usr/lib/jvm`, macOS bundles; парсится мажорная версия |
| Офлайн-профиль | ник + UUID по алгоритму офлайн-серверов (MD5-совместимый), скин-голова из палитры ника |
| Память / окно | слайдер Xmx от 1 до 32 ГБ, разрешение, полный экран, `closeOnLaunch` |
| Прогресс и консоль | пошаговый оверлей запуска, живой вывод JVM в разделе «Консоль» |
| Демо-режим | полная имитация сборки версии, если Java или сети нет |

### Визуальный клиент

* **ClickGUI** (`RShift`) — 6 перетаскиваемых окон по категориям, чекбоксы модулей, `ПКМ` — настройки внутри окна.
* **HUD**: watermark с FPS/Ping/TPS, ArrayList активных модулей, keystrokes (живые, нажмите WASD в превью), координаты, броня, эффекты, хотбар с сердцами/едой/XP, прицел.
* **Модули** (49): Combat, Movement, Player, Render, World, Misc — у большинства слайдеры, режимы и бинды.
* **Эффекты, которые реально видны в превью**: `ESP` (Box/Glow/2D/Wireframe) с полосками HP, `Tracers`, `Nametags`, `FullBright`, `XRay`, `MotionBlur`, `Zoom` (удерживайте `C`), `TimeChanger` (День/Закат/Ночь меняет сцену), `Ambience`, `KillAura` (TargetHUD).
* **Бинды** работают в превью: нажмите клавишу модуля — модуль включится, всплывёт уведомление.
* Конфигурация и позиции окон сохраняются в `localStorage`, тема (акцент) — в настройках.

### Горячие клавиши (в превью игры)

| Клавиша | Действие |
|---|---|
| `RShift` | открыть/закрыть ClickGUI |
| `ESC` | закрыть GUI или вернуться в лаунчер |
| `C` | зум |
| `R / G / F / X / T / V / N / B` | бинды модулей по умолчанию |
| `W A S D`, `Space`, ЛКМ/ПКМ | живые keystrokes |

---

## 2. Быстрый старт

### Готовый `.exe` — уже собран

```
release/ObsidianClient-1.0.0-portable.exe   (84 МБ, portable, без установки)
```

Это **single-file** сборка на Node SEA: внутри exe лежит весь интерфейс и ядро лаунчера.
Запуск → поднимается локальный сервер и открывается отдельное окно Edge (app-mode, без адресной строки)
→ лаунчер ищет Java, тянет версию и запускает Minecraft. Файлы игры — в `%APPDATA%\.obsidian-client`.
Лог: `%APPDATA%\.obsidian-client\launcher.log`.

Пересобрать: `npm run build:portable` (нужен Node 22; `node.exe` подтянется из npm автоматически).

### Только посмотреть (браузер)

```bash
npm install
npm run dev        # http://localhost:4310
```

Веб-версия — это полный интерфейс лаунчера и клиента; реальный запуск игры доступен только в desktop-сборке (в браузере Java не запустить).

### Собрать «полноценный» desktop EXE (Electron, собственное окно)

**Вариант А — двойной клик:** `build-exe.bat`
Скрипт сам поставит зависимости, соберёт интерфейс и упакует portable-EXE. Результат: `release\ObsidianClient-1.0.0-portable.exe` (~90 МБ, установка не нужна).

**Вариант Б — вручную:**

```bash
npm install
npm run dist:win          # portable EXE
npm run dist:win:nsis     # классический установщик
```

**Вариант В — без своего ПК:** GitHub → вкладка **Actions** → `Build Windows EXE` → `Run workflow`. Через ~3 минуты в артефактах лежит готовый `.exe`.

**Linux:** `npm run dist:linux` → AppImage.

### Режим разработки

```bash
npm run dev:electron      # Vite + Electron с горячей перезагрузкой
```

---

## 3. Как работает запуск игры

1. `electron/minecraft.cjs` запрашивает манифест Mojang и JSON выбранной версии.
2. Скачивает `client.jar`, все библиотеки по правилам `os/features`, распаковывает нативы (`.dll/.so`) из jar во внутренний распаковщик на `zlib`.
3. Тянет asset-index и объекты ассетов (12 параллельных потоков), пишет в `.obsidian-client/assets`.
4. Собирает JVM-аргументы и game-аргументы с подстановкой `${placeholders}` — поддерживаются и `arguments.game` (1.13+), и `minecraftArguments` (старые версии).
5. Запускает `java`, стримит stdout/stderr в консоль лаунчера.

Каталог данных: `%APPDATA%\.obsidian-client` (Linux/macOS — `~/.obsidian-client`):

```
.obsidian-client/
├── assets/          индексы и объекты
├── libraries/       библиотеки
├── versions/1.21.4/ client.jar
├── natives/         распакованные .dll
├── game/            рабочая папка Minecraft (saves, mods, options.txt)
└── launcher-config.json
```

Игра запускается **без** переопределения загрузчика: это ванильный профиль. Моды можно класть в `game/mods` (нужен соответствующий загрузчик в профиле версии).

---

## 4. Структура проекта

```
portable/
  server.cjs        сервер интерфейса + HTTP-мост window.obsidian (для single-file exe)
tools/
  build-portable.mjs  сборка exe: esbuild → SEA-blob → postject → PE-подсистема GUI
electron/
  main.cjs          окно, IPC, CSP, настройки
  preload.cjs       безопасный мост window.obsidian
  minecraft.cjs     манифест, загрузки, распаковка нативов, запуск JVM
src/
  App.tsx           состояние, навигация, сценарий запуска
  data/modules.ts   каталог 49 модулей: категории, настройки, бинды
  lib/store.ts      профиль/настройки/модули + localStorage, FPS-хук
  lib/api.ts        мост Electron ↔ браузер, офлайн-UUID
  components/
    TitleBar, Sidebar, PlayView, ClientView, SettingsView, LogsView,
    LaunchOverlay, ui.tsx (иконки, слайдеры, пиксель-спрайты)
    game/GameView.tsx  сцена, эффекты, ESP, трассеры, бинды
    game/ClickGUI.tsx  перетаскиваемые окна категорий
    game/Hud.tsx       все HUD-элементы и хотбар
  styles.css        дизайн-система (~1900 строк)
public/             воксельные фоны (сгенерированы)
build/icon.png      иконка приложения
```

---

## 5. Честные ограничения

* **Клиент визуальный:** ClickGUI, HUD и модули живут в приложении и настраивают профиль. Модули **не внедряются** в процесс Java-игры — для настоящего ESP/KillAura в игре нужен Fabric/Forge-мод. Лаунчер к этому готов: следующим шагом добавляется bridge-мод, который читает `launcher-config.json` и рисует тот же HUD в игре.
* **Аккаунты:** офлайн-профиль работает в одиночке и на серверах с `online-mode=false`. Вход Microsoft требует свой `client_id` (OAuth) — заглушка в настройках аккаунта.
* **Две сборки:** `release/ObsidianClient-1.0.0-portable.exe` — самодостаточный single-file launcher (Node SEA + окно Edge), собран здесь. Полноценный desktop-вариант на Electron (своя рамка окна, свои кнопки) собирается командой `npm run dist:win` или через `build-exe.bat` — для него нужны бинарники Electron, которых в этой песочнице нет.

---

## 6. Лицензия

Apache-2.0 (см. `LICENSE`). Minecraft — торговая марка Mojang Studios; проект не связан с Mojang и не распространяет файлы игры.

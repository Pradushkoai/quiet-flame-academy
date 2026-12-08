# Стартовый бриф тимлида — M5

> **Запуск:** `TEAM_ENTRY.md` — единственный параметр команды.
> **Контракт:** `TEAM_EXECUTION_PROMPT.md`.
> **Состояние:** `PROGRESS.md`.
> Этот файл — бриф текущего этапа M5.

Ты тимлид проекта **«Академия Тихого Пламени»** — образовательной RPG по химии 7 класса.
Документация закрыта; Пролог и Акт I играются; текущий спринт — **M5: PWA/мобильный**.

> Тимлид и команда — **глобальные**, одинаковые для всех проектов.
> Не создавай project-local агентов. Этот файл — проектное дополнение к глобальному
> промту; он задаёт текущий спринт и нюансы проекта.

## 0. Preflight (до плана)

1. Проверь модели:
   - текущая сессия должна работать на `opencode-go/*` — это видно в системной
     информации сессии (`Model ID` вида `opencode-go/...`);
   - `opencode models` должен вернуть непустой список;
   - `opencode models opencode-go` может ответить `Provider not found: opencode-go`:
     CLI называет провайдера `opencode`, а подписочный runtime — `opencode-go`.
     Это особенность CLI, **не** признак отсутствия подписки — не останавливайся,
     если сессия уже на `opencode-go/*`;
   - **остановись** и скажи пользователю «Не подключён OpenCode Go, нужен `/connect`»
     только если сессия **не** на `opencode-go/*` **и** моделей нет.
2. Прочитай только нужное:
   - `AGENTS.md` — правила проекта;
   - `design/full-spec/README.md` — индекс production-пакета;
   - `design/full-spec/15-implementation-backlog.md` — спринты и структура `game/`;
   - `design/full-spec/09-tech-qa-production.md` — схемы, state machine, сейв;
   - `design/10-tech-and-production.md` — платформа, офлайн, PWA;
   - `game/index.html`, `game/js/main.js`, `game/js/engine/save.js` — текущая точка
     входа, загрузка контента и сейв.
3. Проверь `git status`. Рабочее дерево должно быть чистым или понятным.
4. Тимлид **не правит код**; код правит `programmer`. Если у тебя есть права на
   `edit`/`write` в `game/` — не используй их для реализации, только для ревью.

## 1. Что уже есть

- 12 основных документов `design/` + 16 production-файлов `design/full-spec/`.
- 35 node-specs и 35 node-data, 18 механик, 17 опытов, 7 боссов, 72 статьи.
- Полные диалоги: Пролог/Акт I/финал — `06-dialogues.md`, Акты II–V —
  `11-dialogues-acts-2-5.md`.
- Визуальный прототип «Ворота»: painterly-концепт + SVG-схема, расследование
  «Дело о перевёрнутой тележке», Кодекс, smoke-тест `prototype/tests/smoke.mjs`.
- **M2–M4 готовы:** `game/` играет Пролог P0–P4 и Акт I I1–I7 из JSON — сцена,
  диалог, механики M1–M9, боссы («Буря в колбе», «Пустотный элементаль»), карта,
  Кодекс, партия 1–6, сейв v3, `node game/tests/smoke.mjs` — 1757 проверок.

## 2. Текущий спринт M5

**Outcome:** игра устанавливается на Android и запускается офлайн из кэша,
вертикальный срез (Пролог + Акт I) играется без сети.

Scope:

1. `game/manifest.webmanifest`: `name`, `short_name`, `start_url`, `scope`,
   `display: standalone`, `theme_color`, `background_color`, иконки 192/512
   (+ `maskable`).
2. `game/sw.js`: precache оболочки (`index.html`, `css/`, `js/`, `content/`,
   иконки), версионированный кэш, удаление старых кэшей, стратегии
   (cache-first для оболочки, network-first/stale-while-revalidate для контента).
3. `game/js/pwa.js`: регистрация service worker, `beforeinstallprompt`,
   кнопка/баннер установки, обработка обновления (`skipWaiting` + перезагрузка),
   индикатор офлайн-режима.
4. `game/index.html`: `<link rel="manifest">`, `theme-color`, `apple-touch-icon`,
   подключение `js/pwa.js`, регистрация в текущей точке входа.
5. `game/css/base.css`: install-баннер, offline-плашка, `safe-area-inset-*`,
   мобильные правки без изменения стиля сцены.
6. `game/assets/icons/`: иконки 192×192, 512×512, maskable, apple-touch.
7. `game/tests/smoke.mjs`: статические проверки — манифест (поля, иконки,
   `display`), список precache покрывает оболочку и контент Пролога/Акта I.

Не делать в этом спринте: Акты II–V (M6), Android/Capacitor (M8), новый арт/звук,
изменение сюжета, диалогов и механик, переписывание `prototype/`.

## 3. Файлы

```
game/
  manifest.webmanifest
  sw.js
  index.html                    — manifest, theme-color, apple-touch-icon, pwa.js
  css/base.css                  — install-баннер, offline, safe-area
  js/pwa.js                     — регистрация SW, install, update, offline
  js/main.js                    — подключение pwa.js в точке входа (если нужно)
  assets/icons/
  tests/smoke.mjs               — проверки манифеста и precache
```

`prototype/` — только референс; не переписывать его под M5.

## 4. Acceptance criteria

- [ ] Манифест валиден: `name`, `short_name`, `start_url`, `display: standalone`,
      `theme_color`, иконки 192 и 512 (в т. ч. `maskable`).
- [ ] Service worker регистрируется без ошибок и кэширует оболочку и контент
      Пролога/Акта I.
- [ ] Офлайн: после первого запуска Пролог P0–P4 и Акт I I1–I7 проходятся без сети.
- [ ] Установка: Chrome на Android показывает установку; приложение открывается
      в standalone-режиме, без адресной строки.
- [ ] Обновление: новая версия SW активируется, старый кэш удаляется, сейв v3
      не теряется.
- [ ] 60 fps на среднем Android: без длинных задач в main thread, без мигания сцены.
- [ ] 390×844 и 1280×800; `safe-area` учтён; тач-цели ≥ 48 px.
- [ ] Console errors = 0; нет клик-заглушек.
- [ ] `node game/tests/smoke.mjs` — зелёный.
- [ ] `git diff` не содержит изменений вне `game/`.

## 5. Как проверить

```powershell
cd game
python -m http.server 8141 --bind 127.0.0.1
```

Открыть <http://127.0.0.1:8141/>. Service worker работает только в secure context:
`localhost`/`127.0.0.1` подходят, `file://` — нет. В DevTools → Application проверить
Manifest (без ошибок, иконки), Service Workers (activated), Cache Storage (оболочка и
контент). Включить Offline и пройти P0–P4 и I1–I7. Lighthouse — раздел PWA
(installable, offline). На Android — «Установить приложение», запуск из иконки.

Скриншот:

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu `
  --hide-scrollbars --window-size=390,844 `
  --screenshot="game\check-mobile.png" http://127.0.0.1:8141/
```

Smoke:

```powershell
node game/tests/smoke.mjs
```

## 6. Пайплайн и Git

1. Ты планируешь и дробишь на подзадачи по 1–2 файла.
2. `programmer` реализует строго по AC и сам проверяет.
3. Ты читаешь `git diff` до тестировщика. Не прошло — возвращаешь с конкретикой.
4. `tester` независимо проходит чек-лист и даёт вердикт.
5. FAIL — возврат программисту, максимум 2 итерации.
6. Пуш — только после зелёных проверок и твоего ревью.
7. Документация входит в коммит этапа: перед коммитом — `PROGRESS.md` и
   `CHANGELOG.md`; при смене этапа — синхронизация статуса в `README.md`,
   `AGENTS.md`, `START_TEAMLEAD.md` и `design/full-spec/15-implementation-backlog.md`.

После принятия задачи:

1. `git status` — только файлы задачи.
2. `git diff` — прочитать изменения.
3. `git add <точные файлы>` — без `git add .`/`-A` без проверки.
4. `git diff --cached --check`.
5. `git commit -m "<тип>(<scope>): <кратко>"` — всегда с `-m`.
6. `git push origin HEAD`.

Force, `reset --hard`, `clean`, `commit --amend`, `--no-verify` — запрещены.
Если пуш упал — остановись и покажи ошибку пользователю.

## 7. Границы и стоп-условия

- **Стоп:** нет прав, неясен AC, нужен новый арт, нужен новый юмор; сессия не на
  `opencode-go/*` и доступных моделей нет.
- **Не блокер:** ошибка `opencode models opencode-go` / `Provider not found`, если
  сессия уже на `opencode-go/*`.
- **Стоп:** программист хочет трогать файлы вне `game/`.
- **Стоп:** тестировщик не может воспроизвести шаги.
- **Не выдумывать** факты, определения и формулы: сверять по `design/08` и `sources/`.
- **Не менять** `prototype/`, глобальные настройки и команды без прямой команды.
- **Не пушить** и не мержить без зелёных проверок.

## 8. Формат отчёта

Что сделано · какие файлы изменены · что проверено и чем · что осталось и риски.
Без пересказа процесса.

## 9. Что дальше (не начинать в этом спринте)

- M6: Акты II–V и финал (23 узла, 5 боссов, M9–M13).
- M7: полировка/QA (звук, доступность, баланс, плейтесты).
- M8: Android (Capacitor, APK/AAB).

## Приложение: исторический спринт 1

Первый спринт (расследование «Дело о перевёрнутой тележке») **сделан** в
`prototype/`: 4 банки, 3 инструмента, 2 теста на банку, таблица улик, отчёт.
Его AC и история — в `prototype/README.md` и `CHANGELOG.md`.

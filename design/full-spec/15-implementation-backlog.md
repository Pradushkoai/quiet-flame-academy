# Implementation Backlog — как начинать код

> **Статус этапов ведётся в `PROGRESS.md`.** При смене этапа обновлять статусы и
> здесь; изменения фиксировать в `CHANGELOG.md`.

## 0. Текущий статус

- **M0–M7 — `done`.** Документация, арт-прототип, движок, Пролог P0–P4, Акт I I1–I7,
  Акты II–V, финал F1, звук (синтез WebAudio), Кодекс 60 статей (таблица №1–72
  покрыта), полировка, PWA/мобильный (manifest, service worker, офлайн, установка)
  реализованы; код игры — в `game/`.
- **Текущий цикл — полировка-2** (контент-аудит формулировок + UI-пасс; завершён
  2026-12-14). **Следующий нумерованный этап — M8 (Android):** отложен до полной
  готовности — решение пользователя 2026-12-14; требуется среда сборки
  (Android SDK/Capacitor).
- Подробные статусы, чек-листы и журнал — только в `PROGRESS.md`.

## 1. Структура кода

```
game/
  index.html
  css/
    base.css
    ui.css
    scenes.css
  js/
    main.js
    engine/
      content.js
      scene.js
      dialogue.js
      tasks/
        m0-hotspots.js
        m1-sort.js
        m2-lens.js
        m3-mass.js
        m4-pipeline.js
        m5-formula.js
        m6-ar.js
        m7-mr.js
        m8-valency.js
        m9-signs.js
        m10-balance.js
        m11-apparatus.js
        m12-titration.js
        m13-water.js
      boss.js
      party.js
      save.js
      audio.js
      effects.js
      input.js
    ui/
      map.js
      codex.js
      inventory.js
      settings.js
      class-mode.js
  content/
    acts/
    nodes/
    dialogues/
    tasks/
    bosses/
    codex/
    characters/
    items/
    strings/
  assets/
    backgrounds/
    characters/
    props/
    ui/
    audio/
  tests/
```

`prototype/` остаётся референсом; новый код — в `game/`.

## 2. Спринты

### M1. Арт-прототип (сделан)
- Один экран «Ворота» в финальном стиле.
- Кот, Магистр, Рита, тележка, банки.
- Проверка: силуэты, палитра, свет, 390×844.
- **AC:** один экран без «набора фигур», читаем на телефоне.

### M2. Движок (2–3 нед.)
- Загрузка JSON, scene manager, dialogue runner, save.
- M1 (сортировка/ярлыки) и M9 (наблюдения) как первые модули.
- **AC:** P0–P1 играются из JSON, сейв/загрузка, console errors = 0.

### M3. Пролог (2–3 нед.)
- P0–P4, босс, Кодекс, звёзды, искры.
- **AC:** 45–50 мин, все AC, мобильная вёрстка, скриншоты.

### M4. Акт I (3–4 нед.)
- I1–I7, M6/M7/M8, Периодик.
- **AC:** 60–70 мин, все AC, партия 1–6.

### M5. PWA/мобильный (1–2 нед.)
- Manifest, service worker, офлайн, установка.
- **AC:** установка на Android, офлайн-запуск, 60 fps.

### M6. Акты II–V + финал (8–12 нед.) — готово 2026-12-14
- 23 узла (22 + финал), M9–M13, 5 боссов (II5, III6, IV6, V5, F1), диалоги.
- **AC:** все AC, трассировка без дыр.

### M7. Полировка/QA (2–4 нед.) — готово 2026-12-14
- Звук (синтез WebAudio), доступность, баланс; плейтесты — перенесены post-release.
- **AC:** QA-план подготовлен (чек-листы прогона); плейтесты «3–5 детей, 1 класс, 2 учителя» перенесены post-release — решение пользователя 2026-12-14.

### M8. Android (1–2 нед.)
- Capacitor, иконки, splash, Play Store.
- **AC:** APK/AAB, 12+, приватность, офлайн.

## 3. Первый спринт кода (M2)

1. `game/index.html` + `css/base.css` + `js/main.js`.
2. `engine/content.js`: загрузка `content/acts/prologue.json`, `nodes/P0.json`,
   `dialogues/P0.json`.
3. `engine/scene.js`: сцена + диалог.
4. `tasks/m1-sort.js`: P0 labels.
5. `tasks/m9-signs.js`: 2 теста на банку.
6. `engine/save.js`: localStorage.
7. `tests/smoke.mjs`: P0 happy path.

**AC:** P0 проходится, 8 тестов, 4 ярлыка, сейв, 390×844, console errors = 0.

## 4. Зависимости

- M1 → M2 (арт-стиль).
- M2 → M3.
- M3 → M4.
- M4 → M5.
- M3–M4 → M6.
- M6 → M7.
- M7 → M8.

## 5. Definition of Done (код)

- AC узла пройдены.
- Нет console errors.
- 390×844 и 1280×800.
- Сейв/загрузка.
- Партия 1–6.
- Доступность: текст, контраст, движение, клавиатура.
- Скриншот/видео.
- Ревью диффа.
- Критик: PLAN проверен до реализации — `OK`.
- Критик: DIFF/контент проверены после `programmer` — `OK`.
- Тесты зелёные.

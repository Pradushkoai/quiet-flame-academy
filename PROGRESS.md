---
current_stage: M6
status: in_progress
last_commit: "f9682c0"
last_update: "2026-12-11"
next_action: "M6E: финал F1 — план готов и утверждён (см. журнал 2026-12-11), исполнение не начато"
blockers: []
---

# PROGRESS — состояние разработки

> Этот файл — единственный источник состояния. Его читает `TEAM_ENTRY.md`
> при каждом запуске. Обновлять после каждого checkpoint/этапа.

## 1. Текущее состояние

- **Этап:** M6 — Акты II–V + финал (M6A, M6B, M6C, M6D приняты; следующий — M6E).
- **Статус:** `in_progress`.
- **Последний коммит:** `f9682c0` (BASE M6D); M6D (Акт V) принят — smoke 5236 PASS.
- **Следующее действие:** M6E — финал F1; план готов и утверждён
  (чекпоинт 2026-12-11), исполнение не начато.
- **Блокеры:** нет.

> `last_commit` — коммит перед обновлением этого состояния. Если `git log`
> новее, это нормально: доверяй `git log` и обнови поле при следующем
> checkpoint.

## 2. Карта этапов

| Этап | Статус | Условие завершения |
|---|---|---|
| M0 — документация | `done` | `design/full-spec/` собран |
| M1 — арт-прототип | `done` | `prototype/` работает |
| M2 — движок + P0 | `done` | P0 из JSON, сейв, smoke |
| **M3 — Пролог** | `done` | P0–P4, 45–50 мин |
| M4 — Акт I | `done` | I1–I7, 60–70 мин |
| M5 — PWA/мобильный | `done` | install + offline |
| M6 — Акты II–V + финал | `in_progress` | 23 узла, 5 боссов |
| M7 — полировка/QA | `pending` | QA-план, плейтесты |
| M8 — Android | `pending` | APK/AAB |
| FINAL — приёмка | `pending` | §11 execution prompt |

## 3. M2 — чек-лист

- [x] Прочитать `TEAM_ENTRY.md`, `TEAM_EXECUTION_PROMPT.md`, `START_TEAMLEAD.md`.
- [x] Прочитать P0 в `05-node-specs.md`, `12-node-data.md`, `06-dialogues.md`.
- [x] Создать `game/index.html`, `game/css/base.css`, `game/js/main.js`.
- [x] `engine/content.js`: загрузка `prologue.json`, `P0.json`, `dialogues/P0.json`.
- [x] `engine/scene.js` и `engine/dialogue.js`.
- [x] P0: 4 банки, 3 инструмента, 2 теста на банку, таблица улик.
- [x] P0: 4 ярлыка, итоговый отчёт, ошибка не блокирует.
- [x] `engine/save.js`: localStorage, версия, загрузка, сброс.
- [x] `game/tests/smoke.mjs`: P0 happy path.
- [x] 390×844 и 1280×800, тач-цели ≥ 48 px.
- [x] Console errors = 0; нет клик-заглушки.
- [x] Коммит `feat(M2): ...` + push.
- [x] Обновить `PROGRESS.md`: `status: done`, `last_commit`, журнал.

## 4. M3–M8 — критерии выхода

### M3. Пролог
- [x] P0–P4, босс «Буря в колбе».
- [x] Кодекс, звёзды, искры, карта.
- [x] 45–50 минут; мобильная вёрстка; скриншоты.

### M4. Акт I
- [x] I1–I7, M6/M7/M8, Периодик.
- [x] 60–70 минут; партия 1–6.

### M5. PWA/мобильный
- [x] Manifest, service worker, офлайн-оболочка.
- [x] Установка на Android, офлайн-запуск, 60 fps.

### M6. Акты II–V + финал
- [x] M6A — Акт II II1–II5, M9 (признаки реакций), M10 (весы уравнений),
      босс II5 «Хаос Несбалансированных Реакций», карта акта, офлайн-кэш,
      Кодекс +5 статей (23), smoke 2637.
- [x] M6B — Акт III III1–III6, M11 (прибор), босс III6: контент III1–III6,
      M11, ash-босс, `act3`, Кодекс +7, smoke 3490; runtime-тест III6 подтверждён,
      diff-critic `OK`.
- [x] M6C — Акт IV IV1–IV6, механика M12, босс IV6 — **done**: диспетчер M12
      в `main.js` (`case "M12"` → `createTitrationTask`), босс IV6 «Соляной
      страж» (`kind: "salt"` → `createSaltBoss`), офлайн-precache Акта IV
      (`VERSION 2026-12-11.1`, `act4.json`, IV1–IV6, `m12-titration.js`), фикс
      валидатора M12 (`start_ph` задачи обязателен только без `solutions` —
      boot IV3-T1), smoke-блок Акта IV с проверкой `validateContent` по акту;
      smoke 4480 PASS, boot Акта IV зелёный.
- [x] M6D — Акт V V1–V5, M13, босс V5 — **done**: контент V1–V5 и диалоги
      (M2 линза / M7 / M1 факт-миф / M4 порядок; M12+M5; M10+M12 титрование+M5;
      M13 ×3; босс); механика M13 «Очистка воды» (`m13-purification.js`, режимы
      order + choice, acceptable-флаги — озон/хлор/УФ допустимы после
      фильтрования, выбор метода пишется в сейв `state.choiceId` — данные для
      финальной сцены M6E); босс V5 «Кислотный туман» (`kind: "fog"` →
      `createFogBoss`: метр кислотности 100 → 0, фазы M12 среда / M12 титрование /
      M13 очистка + выбор, «Рассеять остаток», награда: ранг Мастер, item
      `chamber_invite`, 3 искры); Кодекс +9 статей (water, water_properties,
      water_cycle, bases, alkali, hydroxyl_group, neutralization, ecology,
      water_treatment) — всего 44; `act5.json` зарегистрирован, upcoming: финал
      «Чертог Весов» после V5; офлайн-precache Акта V и `m13`
      (`VERSION 2026-12-11.2`); доки-выравнивание по решениям 2026-12-11
      (12-node-data / 05-node-specs / 10-traceability / 03-mechanics-bible);
      smoke 5236 PASS.
- [ ] Финал F1 — pending.
- [ ] 23 узла (II1–II5, III1–III6, IV1–IV6, V1–V5, F1) — готово 22/23
      (Акты II–V).
- [ ] 5 боссов: II5, III6, IV6, V5, F1 — готово 4/5 (II5, III6, IV6, V5).
- [ ] Финальный выбор и эпилог; трассировка без дыр.

#### M6E — утверждённый план (чекпоинт 2026-12-11)

План прошёл 2 итерации критика (2 BLOCK → правки утверждены пользователем
2026-12-11); исполнение приостановлено до следующего сеанса.

- **F1 «Разрыв Равновесия» — 5 фаз:** M5 (H₂O) / M10 (2H₂+O₂=2H₂O) /
  M11 (кислород, тлеющая лучинка, ответ `splint`) / M12 medium (кислота
  красная→кислая, после щёлочи фиолетовый→нейтральная; уравнение в prompt) /
  M4 order (отстаивание→фильтрование→перегонка; контракт stations/answer/errors
  по образцу V1-T4).
- **Метр «равновесие»** 0→100 (good +20 за фазу, один раз; bad −10; cap 100);
  comic при 0 — не проигрыш; «Достроить равновесие» при недоборе; после 100 —
  экран выбора.
- **Финальный выбор:** 3 формулировки канона (`06-dialogues.md` 673–676), все
  валидны; `choice.intro` — «Держи. Последняя страница…»; `choice.collectiveNote`
  — «Финальное решение — за всей партией…»; при входе в выбор вращение хода
  (`onPhase`) не вызывается.
- **Награда:** rank «Хранитель Кодекса» (точная строка, `07-bosses.md`:133),
  sparks 3, item `null`; звёзды финала начисляются **всем** участникам партии
  (`completeNode` при `bossData.choice.collectiveNote` — цикл по `state.party`).
- **Эпилог** на экране результата (`main.js`, `showNodeResult` при
  `bossData.epilogue`): вариант по `nodeProgress.tasks.boss.choice` (таблица
  `06-dialogues` 687–691) + строка об озере по
  `state.progress.V5.tasks.boss.tasks["V5-B3"].method.choiceId` →
  `epilogue.lake {ozone, chlorine, uv}` (фолбэк) + посттитры (693–697);
  «Кампания пройдена — спасибо за игру!» уже встроено в `nextStepLabel`.
- **Валидатор `content.js`:** `validateBossNode` — 3 или 5 фаз; для balance:
  `meter.start` 0, `goal === cap`, `choice` ≥2 опций с `id/text/epilogue/finalLine`
  + `collectiveNote`.
- **Регистрация:** `acts/finale.json` (id `finale`, title «Финал. Чертог Весов»,
  region/palette `hall`, music `orchestra`, rank `keeper`, nodes `["F1"]`);
  `index.json`: acts += finale, upcoming-запись finale удалить; `map.js`: бейдж
  «финал» для finale.
- **Скоуп (16 файлов):** `nodes/F1.json`, `dialogues/F1.json`, `acts/finale.json`,
  `acts/index.json`, `boss.js`, `main.js`, `content.js`, `map.js`, `sw.js`,
  `smoke.mjs`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`, `AGENTS.md`,
  `START_TEAMLEAD.md`, `design/full-spec/15-implementation-backlog.md`
  (доки этапа M6→done при закрытии M6E).
- **Волны:** 1) контент F1 ∥ finale+map ∥ валидатор `content.js`;
  2) `boss.js`+`main.js`; 3) `sw.js`+`smoke.mjs`; 4) доки этапа;
  5) тестер (сид-F1, три варианта выбора, партия из 3 — звёзды всем, офлайн) +
  критик диффа.

### M7. Полировка/QA
- [ ] Звук, доступность, баланс.
- [ ] QA-план; 3–5 детей, 1 класс, 2 учителя.
- [ ] Нет блокеров.

### M8. Android
- [ ] Capacitor, иконки, splash.
- [ ] APK/AAB, 12+, приватность, офлайн.

## 5. Журнал возобновлений

| Дата | Этап | Коммит | Статус | Заметка |
|---|---|---|---|---|
| 2026-12-08 | setup | `a41bdf3` | done | документация и аудит |
| 2026-12-08 | setup | `a417816` | done | создана точка входа, контракт и состояние |
| 2026-12-08 | sync | `986ceb1` | done | состояние синхронизировано с репозиторием |
| 2026-12-08 | setup | `f2a85d5` | done | ложный preflight исправлен; M2 готов к запуску |
| 2026-12-08 | M2 | `abde0e0` | done | P0 из JSON: сцена, диалог, тесты, ярлыки, отчёт, сейв, smoke 315 |
| 2026-12-08 | M3 | d3b6bec | done | Пролог P0–P4: P1–P3, босс, карта, Кодекс, сейв, smoke 867 |
| 2026-12-08 | M4 | 6fc0a86 | done | Акт I I1–I7: M5–M8, void-босс, партия 1–6, Кодекс, smoke 1757 |
| 2026-12-08 | M5 | 0ab9399 | done | PWA: manifest, SW, офлайн, install, smoke 1972 |
| 2026-12-09 | M6A | — (checkpoint) | done | Акт II II1–II5, M9/M10, босс Хаос, карта, offline, smoke 2637 |
| 2026-12-09 | M6B | `08648b6` | done | Акт III III1–III6, M11, ash-босс, act3, codex +7, smoke 3490; runtime-тест III6 PASS, diff-critic OK |
| 2026-12-10 | M6C | — (checkpoint) | in_progress | контент Акта IV IV1–IV6, `act4`, Кодекс +5 (35), движок M12; интеграция (карта, SW, smoke-подключение) pending |
| 2026-12-11 | M6C | — (в рабочем дереве до коммита) | done | интеграция Акта IV: M12, Соляной страж, офлайн, smoke 4480 |
| 2026-12-11 | M6D | — (в рабочем дереве до коммита) | done | Акт V V1–V5, M13, Кислотный туман, Кодекс 44, офлайн, smoke 5236 |
| 2026-12-11 | M6E | — (план, не начат) | planned | финал F1: бриф и план готовы, 2 BLOCK критика сняты правками, исполнение приостановлено пользователем |

## 6. Допущения

- Финальный арт/звук — плейсхолдеры; они не блокируют код.
- Плейтесты M7 могут уточнить баланс, но не меняют структуру этапов.
- При расхождении документов приоритет у `design/full-spec/`.

## 7. Финальная приёмка

- [ ] 35 узлов, 7 боссов, 18 механик, 17 опытов, 72 статьи.
- [ ] Партия 1–6, команды 7+, класс.
- [ ] Сейв/экспорт/сброс.
- [ ] PWA + Android.
- [ ] Нет клик-заглушек, таймеров, проигрыша.
- [ ] 12+, QA зелёный.
- [ ] `PROGRESS.md` — `complete`.

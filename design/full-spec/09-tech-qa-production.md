# Tech, QA, Production — контракт и план

## 1. Архитектура

- Статическая PWA: HTML/CSS/JS, без сервера, офлайн.
- Контент — JSON, движок отдельно.
- Рендер: DOM/SVG для UI и текста, Canvas для частиц/эффектов.
- Звук: WebAudio/HTML5, локальные файлы.
- Сейв: localStorage + экспорт/импорт JSON.
- Android позже: Capacitor, без переписывания.

## 2. Схемы данных

### act.json
```json
{
  "id": "act1",
  "title": "Зал элементов",
  "region": "hall",
  "rank": "apprentice",
  "nodes": ["I1","I2","I3","I4","I5","I6","I7"],
  "palette": "hall",
  "music": "hall_theme"
}
```

### node.json
```json
{
  "id": "I4",
  "act": "act1",
  "title": "Рунный конструктор",
  "section": "§7",
  "pages": [47,49],
  "type": "lesson",
  "duration_min": 9,
  "scene": "hall_door",
  "tasks": ["F1","F2"],
  "codex": ["formula","index"],
  "rewards": {"stars_max":3,"sparks":1,"item":"rune_key"},
  "tags": ["§7","formula"],
  "next": "I5"
}
```

### task.json
```json
{
  "id": "F1",
  "mechanic": "M5",
  "prompt": "Собери формулу воды",
  "target": {"name":"вода","formula":"H2O"},
  "palette": ["H","O","C","N"],
  "hints": {"nudge":"Сколько атомов?","rule":"Индекс справа внизу","solution":["H","2","O"]},
  "scoring": {"three_star_errors":0,"two_star_errors":2},
  "tags": ["§7","formula"],
  "party": "relay",
  "a11y": {"alt":"Собери H2O","keyboard":true}
}
```

### mechanic.json
```json
{
  "id": "M5",
  "name": "Конструктор формул",
  "input": "drag",
  "validation": "composition",
  "state": ["palette","field","indices"],
  "feedback": ["snap","sparkle","error"],
  "hints": 3,
  "accessibility": ["keyboard","screenreader"]
}
```

### boss.json
```json
{
  "id": "boss_act1",
  "title": "Пустотный элементаль",
  "meter": {"name":"пустота","start":100,"goal":0,"good":-20,"bad":10},
  "phases": [
    {"mechanic":"M1","task":"B1"},
    {"mechanic":"M5","task":"B2"},
    {"mechanic":"M8","task":"B3"}
  ],
  "rewards": {"rank":"apprentice","page":"periodic_table"}
}
```

### codex.json
```json
{
  "id": "formula",
  "term": "Химическая формула",
  "short": "Запись состава символами и индексами",
  "example": "H2O",
  "mistake": "Индекс и коэффициент — не одно и то же",
  "section": "§7",
  "pages": [47,49],
  "tags": ["§7"]
}
```

### character.json
```json
{
  "id": "cat",
  "name": "Лакмус",
  "role": "companion",
  "portraits": {"neutral":"cat_neutral.png","angry":"cat_angry.png"},
  "states": ["neutral","angry","sad","curious","indifferent","happy"],
  "voice": "short_sarcastic"
}
```

### save.json
```json
{
  "version": 1,
  "profile": "solo_1",
  "party": [{"name":"Стажёр","style":"alchemist","color":"amber"}],
  "progress": {"act1":{"I1":{"stars":3,"best":3}}},
  "codex": ["substance","body","mixture"],
  "inventory": ["funnel","filter","burner"],
  "sparks": 7,
  "settings": {"text":2,"motion":true,"music":0.8,"sfx":0.9},
  "updated": "2026-12-08T12:00:00Z"
}
```

## 3. State machine

```
BOOT → TITLE → PARTY_SETUP → MAP → SCENE → TASK → RESULT → MAP
                                  ↓        ↓
                                CODEX    HINT
                                  ↓
                                PAUSE
MAP → BOSS → RESULT → RANK → NEXT_ACT
CLASS: LOBBY → SESSION → NODE → EXPORT
```

Правила: пауза в любом состоянии; выход с автосейвом; босс не блокирует
следующий акт без победы.

## 4. Валидация и ответы

- `exact`: нормализация регистра, пробелов, запятой/точки, H₂O/H2O.
- `set`: все верные, без лишних; частичный успех.
- `order`: строгий порядок; частичный по парам.
- `numeric`: ±0,5 % или ±1.
- `composition`: символы + индексы + порядок.
- `balance`: атомы по каждому элементу; минимальные целые.
- `rubric`: выбор из 3 объяснений.

Ответ: `{ok, partial, errors[], hint}`.

## 5. Сейв

- Автосейв после узла/хаба; ручное — меню.
- До 6 профилей.
- Экспорт/импорт JSON.
- Миграции по `version`.
- Сброс с подтверждением.
- Класс-сессия не пишется в профиль.

## 6. PWA и Android

- Manifest, иконки, fullscreen, landscape.
- Service worker: оболочка + ассеты акта.
- Первый запуск онлайн, далее офлайн.
- Android: Capacitor, статус-бар, back, экспорт файлов.
- Play Store: 12+, без рекламы/покупок, приватность.

## 7. Доступность

- Три размера текста; высокий контраст.
- `prefers-reduced-motion` + ручной переключатель.
- Иконки + подписи к цветам.
- Тач-цели ≥ 48 px; клавиатура.
- Без таймеров; пауза всегда.

## 8. QA-план

### 8.1. По узлам
Для каждого из 35:
- пройти сюжет;
- проверить 3+ решения;
- проверить ошибку и подсказку;
- проверить итог/отчёт;
- 390×844 и 1280×800;
- console errors = 0;
- скриншот.

### 8.2. По механикам
- верный/неверный/частичный ответ;
- повторный вход;
- сброс;
- партия 1–6;
- reduced motion;
- клавиатура.

### 8.3. Контент
- все § покрыты;
- все формулы/числа по `sources/`;
- все статьи Кодекса открываются;
- нет клик-заглушек;
- нет запрещённого контента.

### 8.4. Устройства
- Android-планшет 10";
- Android-телефон 6";
- ноутбук 1366×768;
- проектор 1920×1080;
- Chrome (основной), Edge, Firefox.

### 8.5. Плейтесты
- 3–5 детей 12–13 лет (соло);
- 1 класс (сессия);
- 2 учителя (интервью).

## 9. Производственный backlog

| Этап | Что | Оценка |
|---|---|---|
| M0 | документация | текущий пакет |
| M1 | арт-прототип | 1–2 нед. |
| M2 | движок + P0–P1 | 2–3 нед. |
| M3 | Пролог | 2–3 нед. |
| M4 | Акт I | 3–4 нед. |
| M5 | PWA/мобильный | 1–2 нед. |
| M6 | Акты II–V | 8–12 нед. |
| M7 | полировка/QA | 2–4 нед. |
| M8 | Android | 1–2 нед. |

## 10. Трассировка

Матрица `design/full-spec/10-traceability.md`:

| § | Узел | Механика | Опыт | Кодекс | Ассет | Звук | AC |
|---|---|---|---|---|---|---|---|
| 1 | P1 | M1 | 1 | body | class | chalk | G1–G6 |
| 2 | P2 | M2/M3 | 1 | mixture | kitchen | bubbles | G1–G6 |
| … | … | … | … | … | … | … | … |

Правило: нет строки — нет узла; нет AC — нет приёмки.

## 11. Definition of Done (документация)

- [ ] 35 node-specs.
- [ ] 18 механик.
- [ ] Все диалоги.
- [ ] 7 боссов.
- [ ] 72 статьи.
- [ ] Все experiment cards.
- [ ] Арт-ассет-лист.
- [ ] Звук cue sheet.
- [ ] Схемы данных.
- [ ] QA-план.
- [ ] Трассировка.
- [ ] Open questions = 0.
- [ ] Пользователь подписал.

## 12. Gate D10

Код не начинается, пока чек-лист §11 не закрыт. После закрытия — старт M1.

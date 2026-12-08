// Smoke-проверка M2: контент P0, разметка и логика расследования.
// Только Node built-in, без зависимостей. Запуск: node game/tests/smoke.mjs
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const has = (name) => existsSync(new URL(name, root));

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
}

function checkFile(name) {
  ok(has(name), `нет обязательного файла: game/${name}`);
}

const files = [
  "index.html",
  "css/base.css",
  "js/main.js",
  "js/engine/content.js",
  "js/engine/scene.js",
  "js/engine/dialogue.js",
  "js/engine/save.js",
  "js/engine/tasks/m1-sort.js",
  "js/engine/tasks/m9-signs.js",
  "content/acts/prologue.json",
  "content/nodes/P0.json",
  "content/dialogues/P0.json",
  "tests/smoke.mjs"
];
files.forEach(checkFile);

const html = read("index.html");
const css = read("css/base.css");
const readJs = (name) => read(name);
const jsFiles = [
  "js/main.js",
  "js/engine/content.js",
  "js/engine/scene.js",
  "js/engine/dialogue.js",
  "js/engine/save.js",
  "js/engine/tasks/m1-sort.js",
  "js/engine/tasks/m9-signs.js"
];
const js = jsFiles.map(readJs).join("\n");

/* ---------- разметка ---------- */

const requiredIds = [
  "screen-title",
  "screen-scene",
  "screen-dialogue",
  "screen-task",
  "screen-report",
  "screen-result",
  "partyForm",
  "heroName",
  "styleOptions",
  "colorOptions",
  "players",
  "btnStart",
  "continueBox",
  "btnContinue",
  "btnReset",
  "bootError",
  "hotspots",
  "hotspotCount",
  "sceneText",
  "btnToDialogue",
  "btnShowHint",
  "speaker",
  "line",
  "portrait",
  "dialogueProgress",
  "btnNext",
  "btnSkipDialogue",
  "progressText",
  "jars",
  "tools",
  "evidence",
  "evidenceBody",
  "labels",
  "labelTarget",
  "btnTaskHint",
  "btnTaskReset",
  "btnOpenReport",
  "report",
  "reportTable",
  "reportStatus",
  "btnFixLabels",
  "btnDone",
  "resultStats",
  "btnPlayAgain",
  "btnResultReset",
  "sparkCount",
  "musicTag",
  "toast"
];

for (const id of requiredIds) {
  ok(html.includes(`id="${id}"`), `index.html: не найден id="${id}"`);
}

ok(/<script type="module" src="js\/main\.js">/.test(html), "index.html: нет module-скрипта js/main.js");
ok(html.includes('href="css/base.css"'), "index.html: не подключён css/base.css");
ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), "index.html: остался инлайн-<script> без src");
ok(!/onclick\s*=/i.test(html), "index.html: найден onclick= (клик-заглушка)");
ok(!/href="#"/.test(html), "index.html: найдена ссылка href=\"#\" (клик-заглушка)");
ok(!/<button[^>]*>\s*<\/button>/.test(html), "index.html: найдена пустая кнопка");

const buttonIds = [...html.matchAll(/id="(btn[A-Za-z0-9]+)"/g)].map((match) => match[1]);
ok(buttonIds.length >= 10, "index.html: меньше 10 кнопок с id");
// btnStart — submit формы #partyForm, поэтому проверяем обработчик формы.
const indirectButtons = { btnStart: "partyForm" };
for (const id of buttonIds) {
  const handler = indirectButtons[id] || id;
  ok(js.includes(handler), `кнопка ${id} не обрабатывается в JS (клик-заглушка)`);
}

ok(!/TODO/.test(html + js), "найден TODO");
ok(!/console\.error/.test(js), "JS содержит console.error");
ok(!/alert\(/.test(js), "JS содержит alert() вместо интерфейса");

/* ---------- CSS / адаптивность ---------- */

ok(css.includes("@media"), "css/base.css: нет media queries");
ok(css.includes("min-height:48px"), "css/base.css: нет тач-целей 48px");
ok(css.includes("prefers-reduced-motion"), "css/base.css: не учтён prefers-reduced-motion");
ok(css.includes("scene-frame"), "css/base.css: нет сцены");
ok(css.includes(".hotspot"), "css/base.css: нет стилей hotspot");
ok(/\.hotspot\{[^}]*min-width:48px/.test(css), "css/base.css: у .hotspot нет min-width:48px");
ok(/\.hotspot\{[^}]*min-height:48px/.test(css), "css/base.css: у .hotspot нет min-height:48px");

/* ---------- JSON ---------- */

function parseJSON(name) {
  try {
    return JSON.parse(read(name));
  } catch (error) {
    ok(false, `${name}: невалидный JSON — ${error.message}`);
    return null;
  }
}

const act = parseJSON("content/acts/prologue.json");
const node = parseJSON("content/nodes/P0.json");
const dialogue = parseJSON("content/dialogues/P0.json");

if (act) {
  ok(act.id === "act0", "act: id должен быть act0");
  ok(Array.isArray(act.nodes) && act.nodes.includes("P0"), "act: в nodes нет P0");
  ok(typeof act.region === "string" && act.region.length > 0, "act: нет region");
  ok(typeof act.palette === "string" && act.palette.length > 0, "act: нет palette");
  ok(typeof act.music === "string" && act.music.length > 0, "act: нет music-плейсхолдера");
}

if (node) {
  ok(node.id === "P0", "node: id должен быть P0");
  ok(node.act === "act0", "node: act должен ссылаться на act0");
  ok(typeof node.scene === "string" && node.scene.length > 0, "node: нет scene");
  ok(node.dialogue === "P0", "node: dialogue должен ссылаться на P0");
  ok(Array.isArray(node.tasks), "node: нет tasks");
  for (const taskId of ["P0-T1", "P0-T2", "P0-T3", "P0-T4"]) {
    ok(Array.isArray(node.tasks) && node.tasks.includes(taskId), `node: в tasks нет ${taskId}`);
    ok(node.taskData && node.taskData[taskId], `node: нет taskData.${taskId}`);
  }
  for (const mechanic of ["M0", "M1", "M9"]) {
    ok(Array.isArray(node.mechanics) && node.mechanics.includes(mechanic), `node: нет механики ${mechanic}`);
  }
  ok(node.rewards && node.rewards.sparks >= 1, "node: нет награды sparks");
  ok(Array.isArray(node.ac) && node.ac.length >= 5, "node: AC не описаны");

  const scene = node.sceneData || {};
  const hotspots = Array.isArray(scene.hotspots) ? scene.hotspots : [];
  ok(hotspots.length >= 3, "node: в сцене меньше 3 объектов");
  ok(hotspots.filter((spot) => spot.required).length >= 3, "node: меньше 3 обязательных объектов");
  for (const id of ["cart", "sign", "cat"]) {
    ok(hotspots.some((spot) => spot.id === id && spot.required), `node: нет обязательного объекта ${id}`);
  }
  for (const spot of hotspots) {
    ok(typeof spot.text === "string" && spot.text.length > 0, `node: у объекта ${spot.id} нет реплики`);
    ok(spot.rect && ["x", "y", "w", "h"].every((key) => Number.isFinite(spot.rect[key])), `node: у объекта ${spot.id} нет rect`);
  }

  // Тач-цели сцены: минимум 48×48 px на 390×844 и 1280×800,
  // без выхода за фрейм и без перекрытия hotspots.
  const MIN_TOUCH = 48;
  const viewports = [
    { label: "390×844", width: 390 - 32, height: (390 - 32) * 0.75 },
    { label: "1280×800", width: 1180 - 32, height: ((1180 - 32) * 640) / 1000 }
  ];
  for (const viewport of viewports) {
    const boxes = hotspots.map((spot) => {
      const x = (viewport.width * spot.rect.x) / 100;
      const y = (viewport.height * spot.rect.y) / 100;
      const w = Math.max((viewport.width * spot.rect.w) / 100, MIN_TOUCH);
      const h = Math.max((viewport.height * spot.rect.h) / 100, MIN_TOUCH);
      return { id: spot.id, x, y, w, h, right: x + w, bottom: y + h };
    });

    for (const box of boxes) {
      ok(
        box.w >= MIN_TOUCH && box.h >= MIN_TOUCH,
        `сцена ${viewport.label}: hotspot ${box.id} меньше 48 px (${box.w.toFixed(1)}×${box.h.toFixed(1)})`
      );
      ok(
        box.right <= viewport.width + 0.01 && box.bottom <= viewport.height + 0.01,
        `сцена ${viewport.label}: hotspot ${box.id} выходит за фрейм`
      );
    }

    for (const box of boxes) {
      for (const other of boxes) {
        if (other.id <= box.id) continue;
        const overlaps =
          box.x < other.right - 0.01 &&
          box.right > other.x + 0.01 &&
          box.y < other.bottom - 0.01 &&
          box.bottom > other.y + 0.01;
        ok(!overlaps, `сцена ${viewport.label}: hotspots ${box.id} и ${other.id} перекрываются`);
      }
    }
  }

  const t2 = node.taskData["P0-T2"] || {};
  const jars = Array.isArray(t2.jars) ? t2.jars : [];
  const tools = Array.isArray(t2.tools) ? t2.tools : [];
  ok(t2.mechanic === "M9", "P0-T2: механика должна быть M9");
  ok(jars.length === 4, "P0-T2: должно быть 4 банки");
  ok(tools.length === 3, "P0-T2: должно быть 3 инструмента");
  ok(t2.testsPerJar === 2, "P0-T2: должно быть 2 теста на банку");
  ok(jars.length * t2.testsPerJar === 8, "P0-T2: суммарно должно быть 8 тестов");
  for (const tool of ["water", "magnifier", "heat"]) {
    ok(tools.some((item) => item.id === tool), `P0-T2: нет инструмента ${tool}`);
  }
  for (const jar of jars) {
    ok(jar.observations && typeof jar.observations === "object", `P0-T2: у банки ${jar.id} нет наблюдений`);
    for (const tool of tools) {
      ok(
        jar.observations && typeof jar.observations[tool.field] === "string",
        `P0-T2: у банки ${jar.id} нет наблюдения ${tool.field}`
      );
    }
  }

  const t3 = node.taskData["P0-T3"] || {};
  ok(t3.mechanic === "M1", "P0-T3: механика должна быть M1");
  ok(Array.isArray(t3.substances) && t3.substances.length === 4, "P0-T3: должно быть 4 вещества");
  ok(t3.answer && Object.keys(t3.answer).length === 4, "P0-T3: нет ответа на 4 банки");
  const expected = { A: "salt", B: "sugar", C: "sand", D: "shavings" };
  for (const [jarId, substanceId] of Object.entries(expected)) {
    ok(t3.answer && t3.answer[jarId] === substanceId, `P0-T3: ответ для банки ${jarId} должен быть ${substanceId}`);
  }
}

if (dialogue) {
  ok(dialogue.id === "P0", "dialogue: id должен быть P0");
  ok(Array.isArray(dialogue.lines) && dialogue.lines.length >= 10, "dialogue: меньше 10 реплик");
  ok(dialogue.speakers && typeof dialogue.speakers === "object", "dialogue: нет списка speakers");
  for (const line of dialogue.lines || []) {
    ok(
      dialogue.speakers && dialogue.speakers[line.speaker],
      `dialogue: неизвестный говорящий ${line.speaker}`
    );
    ok(typeof line.text === "string" && line.text.length > 0, `dialogue: пустая реплика у ${line.speaker}`);
  }
  ok(Array.isArray(dialogue.choices), "dialogue: choices должен быть массивом");
}

/* ---------- маркеры логики ---------- */

const markers = {
  "js/engine/content.js": ["fetch", "loadAct", "loadNode", "loadDialogue", "validateContent"],
  "js/engine/scene.js": ["sceneData", "hotspots", "is-found", "aria-pressed", "required"],
  "js/engine/dialogue.js": ["lines", "dialogueDone", "onComplete", "К задаче"],
  "js/engine/save.js": ["localStorage", "version", "migrate", "reset"],
  "js/engine/tasks/m9-signs.js": [
    "testsPerJar",
    "getTests",
    "runTest",
    "observations",
    "evidenceCells",
    "is-wet",
    "is-magnified",
    "is-heated"
  ],
  "js/engine/tasks/m1-sort.js": ["applyLabel", "renderReport", "answer", "conclusion-wrong"],
  "js/main.js": ["showScene", "showDialogue", "showTask", "showReport", "showResult", "persist", "resetAll"]
};

for (const [name, list] of Object.entries(markers)) {
  const source = read(name);
  for (const marker of list) {
    ok(source.includes(marker), `${name}: не найден маркер «${marker}»`);
  }
}

/* ---------- отчёт не раскрывает несделанные тесты ---------- */

const m1Source = read("js/engine/tasks/m1-sort.js");
ok(m1Source.includes("state.tests[jar.id]"), "m1-sort: отчёт не читает сделанные тесты банки");
ok(m1Source.includes("tests.includes(tool.id)"), "m1-sort: отчёт не проверяет, сделан ли тест");
ok(
  m1Source.includes('tested ? jar.observations[tool.field] : "—"'),
  "m1-sort: отчёт показывает наблюдение без сделанного теста"
);
const m9Source = read("js/engine/tasks/m9-signs.js");
ok(
  m9Source.includes('tested ? jar.observations[tool.field] : "—"'),
  "m9-signs: таблица улик показывает наблюдение без сделанного теста"
);

/* ---------- рабочие сообщения ---------- */

const phrases = [
  "Сначала сделай 2 теста",
  "Образец закончился",
  "Этот тест уже сделан",
  "Выбери банку",
  "Повтор не тратит образец",
  "третий не нужен"
];
for (const phrase of phrases) {
  ok(js.includes(phrase), `JS: нет рабочего сообщения «${phrase}»`);
}

ok(html.includes("Исправить выводы"), "index.html: нет кнопки исправления выводов");
ok(html.includes("Итоговый отчёт"), "index.html: нет экрана итогового отчёта");

/* ---------- сейв и стартовый экран ---------- */

ok(js.includes("quiet-flame-academy"), "main.js: нет ключа localStorage");
ok(js.includes("partySize") && js.includes("activePlayer"), "main.js: стартовый экран не сохраняет партию");
ok(js.includes("localStorage"), "save.js: нет работы с localStorage");
ok(js.includes("save.load"), "main.js: сейв не загружается при старте");
ok(js.includes("save.reset"), "main.js: нет сброса сейва");

/* ---------- итог ---------- */

if (failures.length) {
  console.error(`FAIL: ${failures.length} из ${checks} проверок`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`OK: ${checks} проверок пройдено`);
process.exit(0);

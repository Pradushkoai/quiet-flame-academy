// Smoke-проверка Пролога P0–P4: контент, разметка, механики, босс, карта, Кодекс.
// Только Node built-in, без зависимостей. Запуск: node game/tests/smoke.mjs
import { existsSync, readFileSync } from "node:fs";
import {
  isMassCorrect,
  massFraction,
  nextFoam,
  orderMatches,
  sameSet,
  starsFor
} from "../js/engine/rules.js";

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

/* ---------- файлы ---------- */

const files = [
  "index.html",
  "css/base.css",
  "js/main.js",
  "js/engine/content.js",
  "js/engine/scene.js",
  "js/engine/dialogue.js",
  "js/engine/save.js",
  "js/engine/rules.js",
  "js/engine/dom.js",
  "js/engine/map.js",
  "js/engine/codex.js",
  "js/engine/boss.js",
  "js/engine/tasks/m1-sort.js",
  "js/engine/tasks/m9-signs.js",
  "js/engine/tasks/m1-classify.js",
  "js/engine/tasks/m0-compose.js",
  "js/engine/tasks/quiz.js",
  "js/engine/tasks/m2-lens.js",
  "js/engine/tasks/m3-mass.js",
  "js/engine/tasks/m4-pipeline.js",
  "content/acts/prologue.json",
  "content/nodes/P0.json",
  "content/nodes/P1.json",
  "content/nodes/P2.json",
  "content/nodes/P3.json",
  "content/nodes/P4.json",
  "content/dialogues/P0.json",
  "content/dialogues/P1.json",
  "content/dialogues/P2.json",
  "content/dialogues/P3.json",
  "content/dialogues/P4.json",
  "content/codex.json",
  "tests/smoke.mjs"
];
files.forEach(checkFile);

const html = read("index.html");
const css = read("css/base.css");
const jsFiles = files.filter((name) => name.endsWith(".js")).map(read);
const js = jsFiles.join("\n");

/* ---------- разметка ---------- */

const requiredIds = [
  "screen-title",
  "screen-map",
  "screen-hub",
  "screen-scene",
  "screen-dialogue",
  "screen-task",
  "screen-report",
  "screen-lesson",
  "screen-boss",
  "screen-result",
  "screen-codex",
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
  "mapBody",
  "mapStats",
  "btnMapCodex",
  "btnMapHub",
  "btnMapReset",
  "hubBody",
  "hotspots",
  "hotspotCount",
  "sceneText",
  "sceneGoal",
  "sceneArt",
  "sceneArtPlaceholder",
  "scenePlaceholderTitle",
  "btnToDialogue",
  "btnShowHint",
  "dialogueEyebrow",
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
  "lessonEyebrow",
  "lessonTitle",
  "lessonProgress",
  "taskBody",
  "btnLessonCodex",
  "btnLessonMap",
  "bossBody",
  "btnBossCodex",
  "resultEyebrow",
  "resultHeading",
  "resultText",
  "resultStars",
  "resultStats",
  "btnToHub",
  "btnToMap",
  "btnResultCodex",
  "codexBody",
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
ok(!/TODO/.test(html + js), "найден TODO");
ok(!/console\.error/.test(js), "JS содержит console.error");
ok(!/alert\(/.test(js), "JS содержит alert() вместо интерфейса");
ok(!/setInterval/.test(js), "JS содержит таймер setInterval");

const buttonIds = [...html.matchAll(/id="(btn[A-Za-z0-9]+)"/g)].map((match) => match[1]);
ok(buttonIds.length >= 20, "index.html: меньше 20 кнопок с id");
const indirectButtons = { btnStart: "partyForm" };
for (const id of buttonIds) {
  const handler = indirectButtons[id] || id;
  ok(js.includes(handler), `кнопка ${id} не обрабатывается в JS (клик-заглушка)`);
}

/* ---------- CSS / адаптивность ---------- */

ok(css.includes("@media"), "css/base.css: нет media queries");
ok(css.includes("min-height:48px"), "css/base.css: нет тач-целей 48px");
ok(css.includes("prefers-reduced-motion"), "css/base.css: не учтён prefers-reduced-motion");
ok(css.includes("scene-frame"), "css/base.css: нет сцены");
ok(css.includes(".hotspot"), "css/base.css: нет стилей hotspot");
ok(/\.hotspot\{[^}]*min-width:48px/.test(css), "css/base.css: у .hotspot нет min-width:48px");
ok(/\.hotspot\{[^}]*min-height:48px/.test(css), "css/base.css: у .hotspot нет min-height:48px");
for (const className of [
  ".map-node",
  ".map-stars",
  ".task-body",
  ".card-grid",
  ".quiz-option",
  ".lens-stage",
  ".mass-controls",
  ".station-chain",
  ".foam-meter",
  ".foam-fill",
  ".codex-card",
  ".scene-placeholder"
]) {
  ok(css.includes(className), `css/base.css: нет стиля ${className}`);
}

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
const nodeIds = ["P0", "P1", "P2", "P3", "P4"];
const nodes = Object.fromEntries(nodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const dialogues = Object.fromEntries(nodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)]));
const codex = parseJSON("content/codex.json");

if (act) {
  ok(act.id === "act0", "act: id должен быть act0");
  ok(Array.isArray(act.nodes), "act: нет nodes");
  for (const id of nodeIds) ok(act.nodes.includes(id), `act: в nodes нет ${id}`);
  ok(typeof act.region === "string" && act.region.length > 0, "act: нет region");
  ok(typeof act.palette === "string" && act.palette.length > 0, "act: нет palette");
  ok(typeof act.music === "string" && act.music.length > 0, "act: нет music-плейсхолдера");
}

/* ---------- общие проверки узлов ---------- */

const MIN_TOUCH = 48;
const viewports = [
  { label: "390×844", width: 390 - 32, height: (390 - 32) * 0.75 },
  { label: "1280×800", width: 1180 - 32, height: ((1180 - 32) * 640) / 1000 }
];

function checkScene(node) {
  const scene = node.sceneData || {};
  const hotspots = Array.isArray(scene.hotspots) ? scene.hotspots : [];
  ok(hotspots.length >= 3, `${node.id}: в сцене меньше 3 объектов`);
  ok(hotspots.filter((spot) => spot.required).length >= 3, `${node.id}: меньше 3 обязательных объектов`);
  for (const spot of hotspots) {
    ok(typeof spot.text === "string" && spot.text.length > 0, `${node.id}: у объекта ${spot.id} нет реплики`);
    ok(
      spot.rect && ["x", "y", "w", "h"].every((key) => Number.isFinite(spot.rect[key])),
      `${node.id}: у объекта ${spot.id} нет rect`
    );
  }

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
        `${node.id} ${viewport.label}: hotspot ${box.id} меньше 48 px (${box.w.toFixed(1)}×${box.h.toFixed(1)})`
      );
      ok(
        box.right <= viewport.width + 0.01 && box.bottom <= viewport.height + 0.01,
        `${node.id} ${viewport.label}: hotspot ${box.id} выходит за фрейм`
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
        ok(!overlaps, `${node.id} ${viewport.label}: hotspots ${box.id} и ${other.id} перекрываются`);
      }
    }
  }
}

for (const id of nodeIds) {
  const node = nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act0", `${id}: act должен ссылаться на act0`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  checkScene(node);
}

/* ---------- P0 ---------- */

const p0 = nodes.P0;
if (p0) {
  for (const taskId of ["P0-T1", "P0-T2", "P0-T3", "P0-T4"]) {
    ok(Array.isArray(p0.tasks) && p0.tasks.includes(taskId), `P0: в tasks нет ${taskId}`);
    ok(p0.taskData && p0.taskData[taskId], `P0: нет taskData.${taskId}`);
  }
  for (const mechanic of ["M0", "M1", "M9"]) {
    ok(Array.isArray(p0.mechanics) && p0.mechanics.includes(mechanic), `P0: нет механики ${mechanic}`);
  }

  const t2 = p0.taskData["P0-T2"] || {};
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
    for (const tool of tools) {
      ok(
        jar.observations && typeof jar.observations[tool.field] === "string",
        `P0-T2: у банки ${jar.id} нет наблюдения ${tool.field}`
      );
    }
  }

  const t3 = p0.taskData["P0-T3"] || {};
  ok(t3.mechanic === "M1", "P0-T3: механика должна быть M1");
  ok(Array.isArray(t3.substances) && t3.substances.length === 4, "P0-T3: должно быть 4 вещества");
  const expected = { A: "salt", B: "sugar", C: "sand", D: "shavings" };
  for (const [jarId, substanceId] of Object.entries(expected)) {
    ok(t3.answer && t3.answer[jarId] === substanceId, `P0-T3: ответ для банки ${jarId} должен быть ${substanceId}`);
  }
}

/* ---------- P1 ---------- */

const p1 = nodes.P1;
if (p1) {
  const t1 = p1.taskData["P1-T1"] || {};
  const cards = Array.isArray(t1.cards) ? t1.cards : [];
  ok(t1.mechanic === "M1", "P1-T1: механика должна быть M1");
  ok(cards.length === 9, "P1-T1: должно быть 9 карточек");
  ok(cards.filter((card) => card.bin === "body").length === 4, "P1-T1: должно быть 4 тела");
  ok(cards.filter((card) => card.bin === "substance").length === 5, "P1-T1: должно быть 5 веществ");
  const cup = cards.find((card) => card.id === "cup");
  ok(cup && cup.bin === "body" && cup.trap === true, "P1-T1: ловушка «стеклянная чашка» должна быть телом");
  for (const label of ["стол", "ложка", "гвоздь", "стекло", "алюминий", "железо", "вода", "сахар"]) {
    ok(cards.some((card) => card.label === label), `P1-T1: нет карточки «${label}»`);
  }
  ok(cards.some((card) => card.label.includes("чашка")), "P1-T1: нет карточки «чашка»");

  const t2 = p1.taskData["P1-T2"] || {};
  ok(t2.mechanic === "M0", "P1-T2: механика должна быть M0");
  ok(Array.isArray(t2.items) && t2.items.length === 3, "P1-T2: должно быть 3 предмета");
  const table = (t2.items || []).find((item) => item.id === "table");
  const cupItem = (t2.items || []).find((item) => item.id === "cup");
  const nail = (t2.items || []).find((item) => item.id === "nail");
  ok(table && sameSet(table.answer, ["wood", "metal", "paint"]), "P1-T2: стол — дерево, металл, краска");
  ok(cupItem && sameSet(cupItem.answer, ["glass"]), "P1-T2: чашка — стекло");
  ok(nail && sameSet(nail.answer, ["iron"]), "P1-T2: гвоздь — железо");

  const t3 = p1.taskData["P1-T3"] || {};
  ok(t3.mechanic === "quiz", "P1-T3: механика должна быть quiz");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "P1-T3: должен быть один верный ответ");
  ok(
    (t3.options || []).some((option) => option.correct && option.text.includes("предмет") && option.text.includes("материал")),
    "P1-T3: верный ответ — тело-предмет, вещество-материал"
  );
}

/* ---------- P2 ---------- */

const p2 = nodes.P2;
if (p2) {
  const t1 = p2.taskData["P2-T1"] || {};
  const samples = Array.isArray(t1.samples) ? t1.samples : [];
  ok(t1.mechanic === "M2", "P2-T1: механика должна быть M2");
  ok(samples.length === 6, "P2-T1: должно быть 6 смесей");
  ok(samples.filter((sample) => sample.type === "homogeneous").length === 2, "P2-T1: должно быть 2 однородные смеси");
  ok(samples.filter((sample) => sample.type === "heterogeneous").length === 4, "P2-T1: должно быть 4 неоднородные смеси");
  for (const id of ["broth", "sugar"]) {
    ok(samples.some((sample) => sample.id === id && sample.type === "homogeneous"), `P2-T1: ${id} — однородная`);
  }
  for (const id of ["milk", "soup", "sand", "compote"]) {
    ok(samples.some((sample) => sample.id === id && sample.type === "heterogeneous"), `P2-T1: ${id} — неоднородная`);
  }
  ok(t1.lens && t1.lens.normal === "взгляд" && t1.lens.zoom === "×1000", "P2-T1: нет переключателя взгляд/×1000");
  ok(samples.every((sample) => typeof sample.particles === "string" && sample.particles.length > 0), "P2-T1: у смеси нет частиц");

  const t2 = p2.taskData["P2-T2"] || {};
  ok(t2.mechanic === "M3", "P2-T2: механика должна быть M3");
  ok(t2.solvent_mass === 200, "P2-T2: 200 г воды");
  ok(t2.answer === 10.5, "P2-T2: ответ 10,5 г соли");
  ok(t2.tolerance === 0.5, "P2-T2: допуск ±0,5 г");
  ok(isMassCorrect(t2, 10.5), "P2-T2: 10,5 г должен быть верным");
  ok(isMassCorrect(t2, 10.0), "P2-T2: 10,0 г в допуске");
  ok(isMassCorrect(t2, 11.0), "P2-T2: 11,0 г в допуске");
  ok(!isMassCorrect(t2, 11.2), "P2-T2: 11,2 г вне допуска");
  ok(Math.abs(massFraction(10.5, 200) * 100 - 5) < 0.1, "P2-T2: 10,5 г на 200 г воды — около 5 %");

  const t3 = p2.taskData["P2-T3"] || {};
  ok(t3.mechanic === "quiz" && t3.topic === "M2", "P2-T3: quiz по теме M2");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "P2-T3: один верный ответ");
  ok(
    (t3.options || []).some((option) => option.correct && option.text.includes("жира")),
    "P2-T3: верный ответ про капли жира"
  );
}

/* ---------- P3 ---------- */

const p3 = nodes.P3;
if (p3) {
  const t1 = p3.taskData["P3-T1"] || {};
  ok(t1.mechanic === "M4" && t1.mode === "components", "P3-T1: M4/components");
  ok(t1.mixture && sameSet(t1.mixture.components, ["sand", "salt", "water"]), "P3-T1: песок, соль, вода");
  ok((t1.options || []).filter((option) => option.correct).length === 3, "P3-T1: три верных компонента");

  const t2 = p3.taskData["P3-T2"] || {};
  ok(t2.mechanic === "M4" && t2.mode === "methods", "P3-T2: M4/methods");
  ok((t2.options || []).filter((option) => option.correct).length === 4, "P3-T2: четыре метода");
  for (const id of ["settling", "filtering", "distillation", "evaporation"]) {
    ok((t2.options || []).some((option) => option.id === id && option.correct), `P3-T2: нет метода ${id}`);
  }

  const t3 = p3.taskData["P3-T3"] || {};
  ok(t3.mechanic === "M4" && t3.mode === "order", "P3-T3: M4/order");
  ok(Array.isArray(t3.stations) && t3.stations.length === 4, "P3-T3: четыре станции");
  const expectedOrder = ["settling", "filtering", "distillation", "evaporation"];
  ok(orderMatches(t3.answer, expectedOrder), "P3-T3: порядок отстаивание → фильтрование → перегонка → выпаривание");
  ok(!orderMatches(t3.answer, ["settling", "filtering", "evaporation", "distillation"]), "P3-T3: выпаривание до перегонки — ошибка");
  ok(typeof t3.safety === "string" && t3.safety.length > 0, "P3-T3: нет safety");
  ok(t3.errors && Object.keys(t3.errors).length >= 2, "P3-T3: ошибки порядка не объяснены");
}

/* ---------- P4 boss ---------- */

const p4 = nodes.P4;
if (p4) {
  ok(p4.type === "boss", "P4: тип должен быть boss");
  const boss = p4.bossData || {};
  ok(boss.meter && boss.meter.name === "пена", "P4: метр пены");
  ok(boss.meter.start === 0, "P4: старт пены 0");
  ok(boss.meter.goal === 100, "P4: цель 100");
  ok(boss.meter.good === -20 && boss.meter.bad === 10, "P4: верное −20, ошибка +10");
  ok(boss.meter.cap === 100, "P4: cap 100");
  ok(nextFoam(20, boss.meter, "good") === 0, "P4: верное действие уменьшает пену на 20");
  ok(nextFoam(0, boss.meter, "bad") === 10, "P4: ошибка увеличивает пену на 10");
  ok(nextFoam(95, boss.meter, "bad") === 100, "P4: пена доходит до 100");
  ok(nextFoam(100, boss.meter, "good") === 80, "P4: верное действие снижает пену со 100 до 80");

  const phases = Array.isArray(boss.phases) ? boss.phases : [];
  ok(phases.length === 3, "P4: три фазы");
  ok(phases[0] && phases[0].mechanic === "M2", "P4 фаза 1: M2");
  ok(phases[1] && phases[1].mechanic === "M4", "P4 фаза 2: M4");
  ok(phases[2] && phases[2].mechanic === "M4", "P4 фаза 3: M4");

  const rounds = (phases[0] && phases[0].rounds) || [];
  ok(rounds.length === 3, "P4 фаза 1: три раунда");
  ok(rounds.some((round) => round.id === "soup" && round.answer === "heterogeneous"), "P4: суп — неоднородная");
  ok(rounds.some((round) => round.id === "broth" && round.answer === "homogeneous"), "P4: процеженный бульон — однородная");
  ok(rounds.some((round) => round.id === "compote" && round.answer === "heterogeneous"), "P4: компот — неоднородная");

  const layers = (phases[1] && phases[1].layers) || [];
  ok(layers.length === 3, "P4 фаза 2: три слоя");
  ok(layers.some((layer) => layer.id === "sand" && layer.answer === "filtering"), "P4: песок — фильтрование");
  ok(layers.some((layer) => layer.id === "salt" && layer.answer === "evaporation"), "P4: соль — выпаривание");
  ok(layers.some((layer) => layer.id === "water" && layer.answer === "distillation"), "P4: вода — перегонка");

  ok(
    phases[2] && orderMatches(phases[2].answer, ["settling", "filtering", "distillation", "evaporation"]),
    "P4 фаза 3: порядок разделения"
  );
  ok(boss.comic && boss.comic.text.includes("утк"), "P4: комичная сцена с уткой");
  ok(boss.comic && typeof boss.comic.hint === "string" && boss.comic.hint.length > 0, "P4: обязательная подсказка");
  ok(p4.rewards && p4.rewards.rank === "Ученик", "P4: ранг Ученик");
  ok(p4.rewards && p4.rewards.item === "prologue_page", "P4: страница Кодекса");
  ok(p4.rewards && Array.isArray(p4.rewards.tools) && p4.rewards.tools.length === 3, "P4: набор инструментов");
  ok(p4.rewards && p4.rewards.sparks === 3, "P4: искры за босса +3");
}

/* ---------- диалоги ---------- */

for (const id of nodeIds) {
  const dialogue = dialogues[id];
  if (!dialogue) continue;
  ok(dialogue.id === id, `${id}: dialogue.id должен быть ${id}`);
  ok(Array.isArray(dialogue.lines) && dialogue.lines.length >= 8, `${id}: меньше 8 реплик`);
  ok(dialogue.speakers && typeof dialogue.speakers === "object", `${id}: нет списка speakers`);
  for (const line of dialogue.lines || []) {
    ok(dialogue.speakers && dialogue.speakers[line.speaker], `${id}: неизвестный говорящий ${line.speaker}`);
    ok(typeof line.text === "string" && line.text.length > 0, `${id}: пустая реплика у ${line.speaker}`);
  }
  ok(Array.isArray(dialogue.choices), `${id}: choices должен быть массивом`);
}

/* ---------- Кодекс ---------- */

if (codex) {
  const articles = Array.isArray(codex.articles) ? codex.articles : [];
  const ids = articles.map((article) => article.id);
  for (const id of ["body", "substance", "mixture", "mass_fraction", "separation", "observation"]) {
    ok(ids.includes(id), `Кодекс: нет статьи ${id}`);
  }
  ok(new Set(ids).size === ids.length, "Кодекс: повторяются id статей");
  for (const article of articles) {
    ok(article.term && article.short, `Кодекс: статья ${article.id} без term/short`);
    ok(article.example, `Кодекс: статья ${article.id} без примера`);
    ok(article.mistake, `Кодекс: статья ${article.id} без типичной ошибки`);
    ok(Array.isArray(article.pages), `Кодекс: статья ${article.id} без страниц`);
  }
}

/* ---------- логика правил ---------- */

ok(sameSet(["a", "b"], ["b", "a"]), "rules: sameSet не зависит от порядка");
ok(!sameSet(["a", "b"], ["a", "b", "c"]), "rules: sameSet ловит лишний элемент");
ok(!sameSet(["a", "a"], ["a", "b"]), "rules: sameSet ловит дубликат");
ok(orderMatches(["a", "b", "c"], ["a", "b", "c"]), "rules: orderMatches верный порядок");
ok(!orderMatches(["a", "b", "c"], ["b", "a", "c"]), "rules: orderMatches ловит перестановку");
ok(starsFor(0) === 3, "rules: 0 ошибок — 3 звезды");
ok(starsFor(2) === 2, "rules: 2 ошибки — 2 звезды");
ok(starsFor(3) === 1, "rules: 3 ошибки — 1 звезда");

/* ---------- маркеры логики ---------- */

const markers = {
  "js/engine/content.js": ["loadAct", "loadNodes", "loadDialogues", "loadCodex", "validateContent"],
  "js/engine/scene.js": ["sceneData", "hotspots", "is-found", "aria-pressed", "required"],
  "js/engine/dialogue.js": ["lines", "dialogueDone", "onComplete", "К задаче"],
  "js/engine/save.js": ["localStorage", "version", "migrate", "reset"],
  "js/engine/rules.js": ["massFraction", "isMassCorrect", "orderMatches", "nextFoam", "starsFor", "sameSet"],
  "js/engine/map.js": ["isNodeUnlocked", "map-stars", "renderHub"],
  "js/engine/codex.js": ["codex-card", "is-locked", "is-open"],
  "js/engine/boss.js": ["nextFoam", "foam-fill", "comic", "orderMatches"],
  "js/engine/tasks/m9-signs.js": ["testsPerJar", "getTests", "runTest", "observations", "evidenceCells"],
  "js/engine/tasks/m1-sort.js": ["applyLabel", "renderReport", "answer", "conclusion-wrong"],
  "js/engine/tasks/m1-classify.js": ["card-grid", "trap", "is-placed"],
  "js/engine/tasks/m0-compose.js": ["sameSet", "compose-item", "Проверить"],
  "js/engine/tasks/quiz.js": ["quiz-option", "correct", "is-ok"],
  "js/engine/tasks/m2-lens.js": ["×1000", "particles", "lens-stage", "classify"],
  "js/engine/tasks/m3-mass.js": ["isMassCorrect", "mass-slider", "massFraction"],
  "js/engine/tasks/m4-pipeline.js": ["station-chain", "station-btn", "orderMatches", "components"],
  "js/main.js": [
    "showMap",
    "showHub",
    "openCodex",
    "enterNode",
    "completeNode",
    "initBoss",
    "initGenericTasks",
    "starsFor",
    "renderMap",
    "renderHub",
    "renderCodex"
  ]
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
  "третий не нужен",
  "Пена",
  "Масса раствора — сумма",
  "ошибка не блокирует"
];
for (const phrase of phrases) {
  ok(js.includes(phrase) || html.includes(phrase), `JS/HTML: нет рабочего сообщения «${phrase}»`);
}

/* ---------- сейв и стартовый экран ---------- */

ok(js.includes("quiet-flame-academy"), "main.js: нет ключа localStorage");
ok(js.includes("partySize") && js.includes("activePlayer"), "main.js: стартовый экран не сохраняет партию");
ok(read("js/engine/save.js").includes("SAVE_VERSION = 2"), "save.js: версия сейва должна быть 2");
ok(js.includes("save.load"), "main.js: сейв не загружается при старте");
ok(js.includes("save.reset"), "main.js: нет сброса сейва");
ok(js.includes("state.codex") && js.includes("state.inventory"), "main.js: сейв не хранит Кодекс/инвентарь");
ok(js.includes("state.sparks"), "main.js: сейв не хранит искры");

/* ---------- итог ---------- */

if (failures.length) {
  console.error(`FAIL: ${failures.length} из ${checks} проверок`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`OK: ${checks} проверок пройдено`);
process.exit(0);

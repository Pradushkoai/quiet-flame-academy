// Smoke-проверка Пролога P0–P4, Акта I I1–I7, Акта II II1–II5, Акта III III1–III6,
// Акта IV IV1–IV6, Акта V (V1–V5) и Финала (F1):
// контент, разметка, механики, боссы (пена, пустота, хаос, копоть, соль, туман и равновесие), карта, партия и Кодекс.
// Только Node built-in, без зависимостей. Запуск: node game/tests/smoke.mjs
import { existsSync, readFileSync } from "node:fs";
import {
  compositionMatches,
  formatFormula,
  isMassCorrect,
  massFraction,
  nextActive,
  nextFoam,
  orderMatches,
  parseFormula,
  phasePlayer,
  sameSet,
  starsFor
} from "../js/engine/rules.js";
import { SAVE_VERSION } from "../js/engine/save.js";
import { renderPartyBar } from "../js/engine/party.js";
import { validateContent } from "../js/engine/content.js";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const has = (name) => existsSync(new URL(name, root));

function pngSize(name) {
  try {
    const buffer = readFileSync(new URL(name, root));
    if (buffer.length < 24) return null;
    if (buffer.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } catch (error) {
    return null;
  }
}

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
  "js/engine/party.js",
  "js/engine/audio.js",
  "js/engine/boss.js",
  "js/engine/boss-void.js",
  "js/engine/tasks/m1-sort.js",
  "js/engine/tasks/m9-signs.js",
  "js/engine/tasks/m10-balance.js",
  "js/engine/tasks/m1-classify.js",
  "js/engine/tasks/m1-match.js",
  "js/engine/tasks/m0-compose.js",
  "js/engine/tasks/m0-spot.js",
  "js/engine/tasks/quiz.js",
  "js/engine/tasks/m2-lens.js",
  "js/engine/tasks/m3-mass.js",
  "js/engine/tasks/m4-pipeline.js",
  "js/engine/tasks/formula-builder.js",
  "js/engine/tasks/m5-formula.js",
  "js/engine/tasks/m6-atoms.js",
  "js/engine/tasks/m7-mr.js",
  "js/engine/tasks/m8-valency.js",
  "js/engine/tasks/m11-apparatus.js",
  "js/engine/tasks/m12-titration.js",
  "js/engine/tasks/m13-purification.js",
  "content/acts/index.json",
  "content/acts/prologue.json",
  "content/acts/act1.json",
  "content/acts/act2.json",
  "content/acts/act3.json",
  "content/acts/act4.json",
  "content/acts/act5.json",
  "content/acts/finale.json",
  "content/nodes/P0.json",
  "content/nodes/P1.json",
  "content/nodes/P2.json",
  "content/nodes/P3.json",
  "content/nodes/P4.json",
  "content/nodes/I1.json",
  "content/nodes/I2.json",
  "content/nodes/I3.json",
  "content/nodes/I4.json",
  "content/nodes/I5.json",
  "content/nodes/I6.json",
  "content/nodes/I7.json",
  "content/nodes/II1.json",
  "content/nodes/II2.json",
  "content/nodes/II3.json",
  "content/nodes/II4.json",
  "content/nodes/II5.json",
  "content/nodes/III1.json",
  "content/nodes/III2.json",
  "content/nodes/III3.json",
  "content/nodes/III4.json",
  "content/nodes/III5.json",
  "content/nodes/III6.json",
  "content/nodes/IV1.json",
  "content/nodes/IV2.json",
  "content/nodes/IV3.json",
  "content/nodes/IV4.json",
  "content/nodes/IV5.json",
  "content/nodes/IV6.json",
  "content/nodes/V1.json",
  "content/nodes/V2.json",
  "content/nodes/V3.json",
  "content/nodes/V4.json",
  "content/nodes/V5.json",
  "content/nodes/F1.json",
  "content/dialogues/P0.json",
  "content/dialogues/P1.json",
  "content/dialogues/P2.json",
  "content/dialogues/P3.json",
  "content/dialogues/P4.json",
  "content/dialogues/I1.json",
  "content/dialogues/I2.json",
  "content/dialogues/I3.json",
  "content/dialogues/I4.json",
  "content/dialogues/I5.json",
  "content/dialogues/I6.json",
  "content/dialogues/I7.json",
  "content/dialogues/II1.json",
  "content/dialogues/II2.json",
  "content/dialogues/II3.json",
  "content/dialogues/II4.json",
  "content/dialogues/II5.json",
  "content/dialogues/III1.json",
  "content/dialogues/III2.json",
  "content/dialogues/III3.json",
  "content/dialogues/III4.json",
  "content/dialogues/III5.json",
  "content/dialogues/III6.json",
  "content/dialogues/IV1.json",
  "content/dialogues/IV2.json",
  "content/dialogues/IV3.json",
  "content/dialogues/IV4.json",
  "content/dialogues/IV5.json",
  "content/dialogues/IV6.json",
  "content/dialogues/V1.json",
  "content/dialogues/V2.json",
  "content/dialogues/V3.json",
  "content/dialogues/V4.json",
  "content/dialogues/V5.json",
  "content/dialogues/F1.json",
  "content/codex.json",
  "manifest.webmanifest",
  "sw.js",
  "js/pwa.js",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/maskable-512.png",
  "assets/icons/apple-touch-icon-180.png",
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
  "partyFields",
  "partyBar",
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
  "bossEyebrow",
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
  ".scene-placeholder",
  ".party-bar",
  ".party-chip",
  ".party-list",
  ".player-row",
  ".spot-grid",
  ".match-grid",
  ".match-slot",
  ".match-card",
  ".formula-panel",
  ".formula-target",
  ".formula-palette",
  ".atom-pool",
  ".atom-chain",
  ".pair-list",
  ".mr-row",
  ".valency-row",
  ".foam-meter.is-void"
]) {
  ok(css.includes(className), `css/base.css: нет стиля ${className}`);
}

for (const className of [".party-chip", ".match-card", ".formula-symbol", ".valency-btn", ".spot-cell", ".mr-input"]) {
  const escaped = className.replace(/\./g, "\\.");
  ok(
    new RegExp(`${escaped}\\{[^}]*min-height:48px`).test(css),
    `css/base.css: у ${className} нет тач-цели min-height:48px`
  );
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

/* ---------- Акт I: акты, узлы, контент I1–I7 ---------- */

const actNodeIds = ["I1", "I2", "I3", "I4", "I5", "I6", "I7"];
const actIndex = parseJSON("content/acts/index.json");
const act1 = parseJSON("content/acts/act1.json");
const act1Nodes = Object.fromEntries(actNodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const act1Dialogues = Object.fromEntries(actNodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)]));

const formulaSet = (task) => new Set(((task && task.targets) || []).map((target) => target.formula));
const subFormulas = (task) => ((task && task.targets) || []).map((target) => formatFormula(target.formula));

for (const id of actNodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (actIndex) {
  const acts = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(acts.includes("prologue"), "acts/index.json: нет prologue");
  ok(acts.includes("act1"), "acts/index.json: нет act1");
}

if (act1) {
  ok(act1.id === "act1", "act1: id должен быть act1");
  ok(Array.isArray(act1.nodes), "act1: нет nodes");
  for (const id of actNodeIds) ok(Array.isArray(act1.nodes) && act1.nodes.includes(id), `act1: в nodes нет ${id}`);
  ok(Array.isArray(act1.nodes) && act1.nodes.length === actNodeIds.length, "act1: в nodes лишние узлы");
  ok(typeof act1.region === "string" && act1.region.length > 0, "act1: нет region");
  ok(typeof act1.palette === "string" && act1.palette.length > 0, "act1: нет palette");
  ok(typeof act1.music === "string" && act1.music.length > 0, "act1: нет music-плейсхолдера");
}

for (const id of actNodeIds) {
  const node = act1Nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act1", `${id}: act должен ссылаться на act1`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

const ACT_SYMBOLS = ["H", "O", "C", "N", "Fe", "Al", "Cu", "S"];

/* ---------- I1: пропавшие символы ---------- */

const i1 = act1Nodes.I1;
if (i1) {
  const t1 = i1.taskData["I1-T1"] || {};
  ok(t1.mechanic === "M1" && t1.mode === "match", "I1-T1: M1/match");
  ok(sameSet((t1.slots || []).map((slot) => slot.id), ACT_SYMBOLS), "I1-T1: 8 символов H, O, C, N, Fe, Al, Cu, S");
  ok((t1.cards || []).length === 8, "I1-T1: должно быть 8 карточек элементов");
  const elementCards = {
    hydrogen: "H",
    oxygen: "O",
    carbon: "C",
    nitrogen: "N",
    iron: "Fe",
    aluminium: "Al",
    copper: "Cu",
    sulfur: "S"
  };
  for (const [cardId, symbol] of Object.entries(elementCards)) {
    const card = (t1.cards || []).find((item) => item.id === cardId);
    ok(card && card.slot === symbol, `I1-T1: ${cardId} должен вставать в клетку ${symbol}`);
  }

  const t2 = i1.taskData["I1-T2"] || {};
  ok(t2.mechanic === "M1" && t2.mode === "match", "I1-T2: M1/match");
  const mapCards = {
    lightest: "H",
    in_air: "O",
    coal: "C",
    most_air: "N",
    nail: "Fe",
    foil: "Al",
    wire: "Cu",
    volcano: "S"
  };
  for (const [cardId, symbol] of Object.entries(mapCards)) {
    const card = (t2.cards || []).find((item) => item.id === cardId);
    ok(card && card.slot === symbol, `I1-T2: ${cardId} должен указывать на ${symbol}`);
  }

  const t3 = i1.taskData["I1-T3"] || {};
  ok(t3.mechanic === "M0" && t3.mode === "spot", "I1-T3: M0/spot");
  const marked = (t3.cells || []).filter((cell) => cell.target);
  ok(marked.length === 1, "I1-T3: должна быть ровно одна метка Беспорядка");
  ok(marked[0] && marked[0].id === "cell_cu" && marked[0].label === "Cu", "I1-T3: метка — на клетке меди Cu");
}

/* ---------- I2: весы атомов ---------- */

const i2 = act1Nodes.I2;
if (i2) {
  const ar = { H: 1, C: 12, N: 14, O: 16, Al: 27, Fe: 56 };

  const t1 = i2.taskData["I2-T1"] || {};
  ok(t1.mechanic === "M6" && t1.mode === "order", "I2-T1: M6/order");
  ok((t1.atoms || []).length === 6, "I2-T1: должно быть 6 атомов");
  for (const [symbol, value] of Object.entries(ar)) {
    ok(
      (t1.atoms || []).some((atom) => atom.id === symbol && atom.ar === value),
      `I2-T1: Ar ${symbol} = ${value}`
    );
  }
  ok(orderMatches(t1.answer, ["H", "C", "N", "O", "Al", "Fe"]), "I2-T1: порядок Ar H < C < N < O < Al < Fe");

  const t2 = i2.taskData["I2-T2"] || {};
  ok(t2.mechanic === "M6" && t2.mode === "compare", "I2-T2: M6/compare");
  const pairChecks = { hc: ["H", "C"], no: ["N", "O"], alfe: ["Al", "Fe"] };
  for (const [pairId, [left, right]] of Object.entries(pairChecks)) {
    const pair = (t2.pairs || []).find((item) => item.id === pairId);
    ok(
      pair && pair.left === left && pair.right === right && pair.answer === "lt",
      `I2-T2: пара ${pairId} — ${left} легче ${right}`
    );
  }
  ok(
    t2.hints && t2.hints.rule && t2.hints.rule.includes("углерод") && t2.hints.rule.includes("12"),
    "I2-T2: эталон — углерод C = 12"
  );

  const t3 = i2.taskData["I2-T3"] || {};
  ok(t3.mechanic === "M6" && t3.mode === "explain", "I2-T3: M6/explain");
  const correct = (t3.options || []).filter((option) => option.correct);
  ok(correct.length === 1, "I2-T3: один верный ответ");
  ok(
    correct[0] && correct[0].text.includes("1/12") && correct[0].text.includes("углерод"),
    "I2-T3: ответ — сравнение с 1/12 массы атома углерода"
  );
}

/* ---------- I3: молекулярная мастерская ---------- */

const i3 = act1Nodes.I3;
if (i3) {
  const t1 = i3.taskData["I3-T1"] || {};
  ok(t1.mechanic === "M5" && t1.mode === "build", "I3-T1: M5/build");
  ok(sameSet([...formulaSet(t1)], ["H2", "O2", "H2O", "CO2"]), "I3-T1: молекулы H2, O2, H2O, CO2");
  ok(
    subFormulas(t1).every((formula) => /[₀₁₂₃₄₅₆₇₈₉]/.test(formula)),
    "I3-T1: формулы показываются с нижними индексами H₂, O₂, H₂O, CO₂"
  );

  const t2 = i3.taskData["I3-T2"] || {};
  ok(t2.mechanic === "M1", "I3-T2: механика M1");
  const simple = (t2.cards || []).filter((card) => card.bin === "simple").map((card) => card.label);
  const complex = (t2.cards || []).filter((card) => card.bin === "complex").map((card) => card.label);
  ok(sameSet(simple, ["O₂", "H₂", "Fe"]), "I3-T2: простые — O₂, H₂, Fe");
  ok(sameSet(complex, ["H₂O", "CO₂", "NaCl"]), "I3-T2: сложные — H₂O, CO₂, NaCl");

  const t3 = i3.taskData["I3-T3"] || {};
  ok(t3.mechanic === "M5" && t3.mode === "fix", "I3-T3: M5/fix");
  ok(t3.broken === "H3O", "I3-T3: сломанная модель H3O");
  ok(formulaSet(t3).has("H2O"), "I3-T3: исправление H3O → H2O");
}

/* ---------- I4: рунный конструктор ---------- */

const i4 = act1Nodes.I4;
if (i4) {
  const t1 = i4.taskData["I4-T1"] || {};
  ok(t1.mechanic === "M5" && t1.mode === "build", "I4-T1: M5/build");
  ok(sameSet([...formulaSet(t1)], ["H2O", "CO2", "CH4", "NH3"]), "I4-T1: формулы H2O, CO2, CH4, NH3");

  const t2 = i4.taskData["I4-T2"] || {};
  const counts = t2.counts || {};
  ok(t2.mechanic === "M5" && t2.mode === "read", "I4-T2: M5/read");
  ok(t2.formula === "H2SO4", "I4-T2: читается H2SO4");
  ok(counts.H === 2 && counts.S === 1 && counts.O === 4, "I4-T2: в H2SO4 2 H, 1 S, 4 O");

  const t3 = i4.taskData["I4-T3"] || {};
  ok(t3.mechanic === "M5" && t3.mode === "build", "I4-T3: M5/build");
  ok(formulaSet(t3).has("NH3"), "I4-T3: формула аммиака NH3");
}

/* ---------- I5: вес руны ---------- */

const i5 = act1Nodes.I5;
if (i5) {
  const t1 = i5.taskData["I5-T1"] || {};
  ok(t1.mechanic === "M7" && t1.mode === "compute", "I5-T1: M7/compute");
  const mrExpected = { H2O: 18, CO2: 44, CH4: 16, O2: 32, H2SO4: 98 };
  for (const [formula, value] of Object.entries(mrExpected)) {
    const item = (t1.formulas || []).find((entry) => entry.formula === formula);
    ok(item && item.expected === value, `I5-T1: Mr(${formula}) = ${value}`);
  }
  const ar = t1.ar || {};
  for (const item of t1.formulas || []) {
    const counts = parseFormula(item.formula);
    const sum = Object.entries(counts).reduce(
      (total, [symbol, count]) => total + (Number(ar[symbol]) || 0) * count,
      0
    );
    ok(sum === item.expected, `I5-T1: Mr(${item.formula}) не сходится с таблицей Ar (${sum})`);
  }

  const t2 = i5.taskData["I5-T2"] || {};
  ok(t2.mechanic === "M7" && t2.mode === "order", "I5-T2: M7/order");
  ok(orderMatches(t2.answer, ["H2SO4", "CO2", "O2", "H2O", "CH4"]), "I5-T2: порядок H₂SO₄ > CO₂ > O₂ > H₂O > CH₄");
  const mrList = (t2.items || []).map((item) => item.mr);
  ok(
    mrList.length === 5 && mrList.every((value, index) => index === 0 || mrList[index - 1] >= value),
    "I5-T2: Mr в наборе идут по убыванию"
  );

  const t3 = i5.taskData["I5-T3"] || {};
  const correct = (t3.options || []).filter((option) => option.correct);
  ok(t3.mechanic === "M7" && t3.mode === "explain", "I5-T3: M7/explain");
  ok(correct.length === 1, "I5-T3: один верный ответ");
  ok(
    correct[0] && correct[0].text.includes("сумма") && correct[0].text.includes("атомных масс"),
    "I5-T3: ответ — Mr есть сумма относительных атомных масс всех атомов"
  );
}

/* ---------- I6: крючки валентности ---------- */

const i6 = act1Nodes.I6;
if (i6) {
  const t1 = i6.taskData["I6-T1"] || {};
  ok(t1.mechanic === "M8" && t1.mode === "build", "I6-T1: M8/build");
  ok(sameSet([...formulaSet(t1)], ["H2O", "CO2", "Al2O3", "MgO", "NaCl"]), "I6-T1: H2O, CO2, Al2O3, MgO, NaCl");
  const valencies = t1.valencies || {};
  const expectedValency = { H: 1, O: 2, Al: 3, Mg: 2, Na: 1, Cl: 1 };
  for (const [symbol, value] of Object.entries(expectedValency)) {
    ok(valencies[symbol] === value, `I6-T1: валентность ${symbol} = ${value}`);
  }
  ok(
    subFormulas(t1).includes("Al₂O₃") && subFormulas(t1).includes("MgO"),
    "I6-T1: Al₂O₃ и MgO показываются с индексами"
  );

  const t2 = i6.taskData["I6-T2"] || {};
  ok(t2.mechanic === "M8" && t2.mode === "quiz", "I6-T2: M8/quiz");
  for (const [symbol, value] of Object.entries(expectedValency)) {
    ok(
      (t2.elements || []).some((element) => element.symbol === symbol && element.answer === value),
      `I6-T2: у ${symbol} должна быть валентность ${value}`
    );
  }

  const t3 = i6.taskData["I6-T3"] || {};
  ok(t3.mechanic === "M8" && t3.mode === "reverse", "I6-T3: M8/reverse");
  const reverse = Object.fromEntries((t3.items || []).map((item) => [item.formula, item.answer]));
  ok(reverse.Al2O3 === 3, "I6-T3: обратная задача Al2O3 → Al III");
  ok(reverse.MgO === 2, "I6-T3: обратная задача MgO → Mg II");
}

/* ---------- I7: босс «пустота» ---------- */

const i7 = act1Nodes.I7;
if (i7) {
  ok(i7.type === "boss", "I7: тип должен быть boss");
  const boss = i7.bossData || {};
  ok(boss.kind === "void", "I7: босс типа void");
  const meter = boss.meter || {};
  ok(meter.name === "пустота", "I7: метр пустоты");
  ok(meter.start === 100, "I7: пустота стартует со 100");
  ok(meter.goal === 0, "I7: цель пустоты — 0");
  ok(meter.good === -20 && meter.bad === 10, "I7: верное −20, ошибка +10");
  ok(meter.cap === 100, "I7: cap 100");
  ok(nextFoam(100, meter, "good") === 80, "I7: верное действие снижает пустоту со 100 до 80");
  ok(nextFoam(0, meter, "bad") === 10, "I7: ошибка добавляет 10");
  ok(nextFoam(95, meter, "bad") === 100, "I7: пустота доходит до 100");
  ok(nextFoam(0, meter, "good") === 0, "I7: пустота не уходит ниже нуля");

  const phases = Array.isArray(boss.phases) ? boss.phases : [];
  ok(phases.length === 3, "I7: три фазы");
  ok(phases[0] && phases[0].mechanic === "M1", "I7 фаза 1: M1 (символы)");
  ok(phases[1] && phases[1].mechanic === "M5", "I7 фаза 2: M5 (формулы)");
  ok(phases[2] && phases[2].mechanic === "M8", "I7 фаза 3: M8 (валентность)");
  for (const phase of phases) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `I7 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(i7.tasks) && i7.tasks.includes(phase.id), `I7: в tasks нет фазы ${phase.id}`);
  }
  const phase1 = (phases[0] && phases[0].task) || {};
  ok(sameSet((phase1.slots || []).map((slot) => slot.id), ACT_SYMBOLS), "I7-B1: 8 символов H, O, C, N, Fe, Al, Cu, S");
  ok(sameSet([...formulaSet((phases[1] && phases[1].task) || {})], ["H2O", "CO2", "CH4"]), "I7-B2: H2O, CO2, CH4");
  ok(sameSet([...formulaSet((phases[2] && phases[2].task) || {})], ["Al2O3", "MgO", "NaCl"]), "I7-B3: Al2O3, MgO, NaCl");

  ok(
    boss.comic && boss.comic.text.includes("пуст") && typeof boss.comic.hint === "string" && boss.comic.hint.length > 0,
    "I7: на 100 — комичная сцена и обязательная подсказка"
  );
  ok(typeof boss.victory === "string" && boss.victory.length > 0, "I7: победа описана");
  ok(i7.rewards && i7.rewards.rank === "Подмастерье", "I7: ранг Подмастерье");
  ok(i7.rewards && i7.rewards.item === "periodic_table", "I7: награда periodic_table");
  ok(i7.rewards && i7.rewards.sparks === 3, "I7: искры за босса +3");
  ok(Array.isArray(i7.codex) && i7.codex.includes("periodic"), "I7: в Кодексе узла есть periodic");
}

/* ---------- диалоги Акта I ---------- */

for (const id of actNodeIds) {
  const dialogue = act1Dialogues[id];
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

/* ---------- Акт II: акты, узлы, контент II1–II5 ---------- */

const act2NodeIds = ["II1", "II2", "II3", "II4", "II5"];
const act2 = parseJSON("content/acts/act2.json");
const act2Nodes = Object.fromEntries(act2NodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const act2Dialogues = Object.fromEntries(
  act2NodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)])
);

for (const id of act2NodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (actIndex) {
  const acts = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(acts.includes("act2"), "acts/index.json: нет act2 в списке актов");
  ok(
    acts.indexOf("act2") > acts.indexOf("act1"),
    "acts/index.json: act2 должен идти после act1"
  );
}

if (act2) {
  ok(act2.id === "act2", "act2: id должен быть act2");
  ok(Array.isArray(act2.nodes), "act2: нет nodes");
  for (const id of act2NodeIds) ok(Array.isArray(act2.nodes) && act2.nodes.includes(id), `act2: в nodes нет ${id}`);
  ok(Array.isArray(act2.nodes) && act2.nodes.length === act2NodeIds.length, "act2: в nodes лишние узлы");
  ok(typeof act2.region === "string" && act2.region.length > 0, "act2: нет region");
  ok(typeof act2.palette === "string" && act2.palette.length > 0, "act2: нет palette");
  ok(typeof act2.music === "string" && act2.music.length > 0, "act2: нет music-плейсхолдера");
}

for (const id of act2NodeIds) {
  const node = act2Nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act2", `${id}: act должен ссылаться на act2`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

/* ---------- II1: физика или химия, признаки ---------- */

const ii1 = act2Nodes.II1;
if (ii1) {
  const t1 = ii1.taskData["II1-T1"] || {};
  ok(t1.mechanic === "M1", "II1-T1: механика должна быть M1");
  ok((t1.cards || []).length === 8, "II1-T1: должно быть 8 явлений");
  const physical = (t1.cards || []).filter((card) => card.bin === "physical").map((card) => card.id);
  const chemical = (t1.cards || []).filter((card) => card.bin === "chemical").map((card) => card.id);
  ok(sameSet(physical, ["ice_melting", "water_boiling", "chalk_crushing", "alcohol_evaporation"]), "II1-T1: четыре физических явления");
  ok(sameSet(chemical, ["candle_burning", "iron_rusting", "milk_souring", "leaves_rotting"]), "II1-T1: четыре химических явления");

  const t2 = ii1.taskData["II1-T2"] || {};
  ok(t2.mechanic === "M9" && t2.mode === "observe", "II1-T2: M9/observe");
  ok(sameSet((t2.answer && t2.answer.candle) || [], ["gas", "heat"]), "II1-T2: у свечи газ и тепло");

  const t3 = ii1.taskData["II1-T3"] || {};
  ok(t3.mechanic === "M9" && t3.mode === "explain", "II1-T3: M9/explain");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "II1-T3: один верный ответ");
}

/* ---------- II2: признаки реакций ---------- */

const ii2 = act2Nodes.II2;
if (ii2) {
  const t1 = ii2.taskData["II2-T1"] || {};
  ok(t1.mechanic === "M9" && t1.mode === "observe", "II2-T1: M9/observe");
  ok((t1.experiments || []).length === 3, "II2-T1: три опыта");
  const expectedSigns = { e1: ["gas"], e2: ["precipitate"], e3: ["color"] };
  for (const [experiment, signs] of Object.entries(expectedSigns)) {
    ok(sameSet((t1.answer && t1.answer[experiment]) || [], signs), `II2-T1: у ${experiment} признаки ${signs.join(", ")}`);
  }

  const t2 = ii2.taskData["II2-T2"] || {};
  ok(t2.mechanic === "M9" && t2.mode === "classify", "II2-T2: M9/classify");
  ok(
    (t2.experiments || []).every((experiment) => t2.answer && t2.answer[experiment.id] === "chemical"),
    "II2-T2: все три опыта химические"
  );

  const t3 = ii2.taskData["II2-T3"] || {};
  ok(t3.mechanic === "M9" && t3.mode === "explain", "II2-T3: M9/explain");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "II2-T3: один верный ответ");
}

/* ---------- II3: Великие Весы ---------- */

const ii3 = act2Nodes.II3;
if (ii3) {
  const t1 = ii3.taskData["II3-T1"] || {};
  ok(t1.mechanic === "M10" && t1.mode === "weigh", "II3-T1: M10/weigh");
  ok(t1.answer === "equal", "II3-T1: в закрытом сосуде масса сохраняется");

  const t2 = ii3.taskData["II3-T2"] || {};
  ok(t2.mechanic === "M10" && t2.mode === "weigh", "II3-T2: M10/weigh");
  ok(t2.answer === "gas_escaped", "II3-T2: из открытого сосуда ушёл газ");

  const t3 = ii3.taskData["II3-T3"] || {};
  ok(t3.mechanic === "M10" && t3.mode === "balance", "II3-T3: M10/balance");
  ok(t3.answer === "add_gas", "II3-T3: вернуть сбежавший газ на чашу");
  ok((ii3.codex || []).includes("conservation"), "II3: в Кодексе узла есть conservation");
}

/* ---------- II4: уравнения ---------- */

const ii4 = act2Nodes.II4;
if (ii4) {
  const t1 = ii4.taskData["II4-T1"] || {};
  ok(t1.mechanic === "M10" && t1.mode === "balance", "II4-T1: M10/balance");
  const water = (t1.equations || []).find((item) => item.id === "water");
  ok(
    water && water.coefficients && water.coefficients.H2 === 2 && water.coefficients.O2 === 1 && water.coefficients.H2O === 2,
    "II4-T1: 2H2 + O2 = 2H2O"
  );

  const t2 = ii4.taskData["II4-T2"] || {};
  ok(t2.mechanic === "M10" && t2.mode === "balance", "II4-T2: M10/balance");
  const coal = (t2.equations || []).find((item) => item.id === "coal");
  const magnesium = (t2.equations || []).find((item) => item.id === "magnesium");
  ok(coal && coal.coefficients.C === 1 && coal.coefficients.O2 === 1 && coal.coefficients.CO2 === 1, "II4-T2: C + O2 = CO2");
  ok(magnesium && magnesium.coefficients.Mg === 2 && magnesium.coefficients.O2 === 1 && magnesium.coefficients.MgO === 2, "II4-T2: 2Mg + O2 = 2MgO");

  const t3 = ii4.taskData["II4-T3"] || {};
  ok(t3.mechanic === "M10" && t3.mode === "fix", "II4-T3: M10/fix");
  const spoiled = (t3.equations || []).find((item) => item.id === "spoiled_water");
  ok(spoiled && spoiled.given && spoiled.given.H2O === 4 && spoiled.coefficients.H2O === 2, "II4-T3: лишний коэффициент 4 перед H2O исправляется до 2");
}

/* ---------- II5: босс «хаос» ---------- */

const ii5 = act2Nodes.II5;
if (ii5) {
  ok(ii5.type === "boss", "II5: тип должен быть boss");
  ok(ii5.next === null, "II5: последний узел акта — next = null");
  const boss = ii5.bossData || {};
  ok(boss.kind === "chaos", "II5: босс типа chaos");
  const meter = boss.meter || {};
  ok(meter.name === "хаос", "II5: метр хаоса");
  ok(meter.start === 100, "II5: хаос стартует со 100");
  ok(meter.goal === 0, "II5: цель хаоса — 0");
  ok(meter.good === -20 && meter.bad === 10, "II5: верное −20, ошибка +10");
  ok(meter.cap === 100, "II5: cap 100");
  ok(nextFoam(100, meter, "good") === 80, "II5: верное действие снижает хаос со 100 до 80");
  ok(nextFoam(80, meter, "good") === 60, "II5: хаос идёт 100 → 80 → 60");
  ok(nextFoam(0, meter, "good") === 0, "II5: хаос не уходит ниже нуля");
  ok(nextFoam(95, meter, "bad") === 100, "II5: ошибка добивает хаос до 100");

  const phases = Array.isArray(boss.phases) ? boss.phases : [];
  ok(phases.length === 3, "II5: три фазы");
  ok(phases[0] && phases[0].mechanic === "M9", "II5 фаза 1: M9 (признаки)");
  ok(phases[1] && phases[1].mechanic === "M10", "II5 фаза 2: M10 (уравнения)");
  ok(phases[2] && phases[2].mechanic === "M10", "II5 фаза 3: M10 (исправление)");
  for (const phase of phases) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `II5 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(ii5.tasks) && ii5.tasks.includes(phase.id), `II5: в tasks нет фазы ${phase.id}`);
  }
  const phase1 = (phases[0] && phases[0].task) || {};
  ok(sameSet((phase1.answer && phase1.answer.e1) || [], ["gas", "heat"]), "II5-B1: признаки — газ и тепло");
  ok(phase1.classify && phase1.classify.answer === "chemical", "II5-B1: явление химическое");
  const phase2 = (phases[1] && phases[1].task) || {};
  ok((phase2.equations || []).length === 3, "II5-B2: три уравнения");
  const phase3 = (phases[2] && phases[2].task) || {};
  const spoiled = (phase3.equations || []).find((item) => item.id === "spoiled_water");
  ok(spoiled && spoiled.given && spoiled.given.H2O === 1 && spoiled.coefficients.H2O === 2, "II5-B3: испорченное уравнение исправляется до 2H2 + O2 = 2H2O");

  ok(
    boss.comic && boss.comic.text.includes("Хаос") && typeof boss.comic.hint === "string" && boss.comic.hint.length > 0,
    "II5: на 100 — комичная сцена и обязательная подсказка"
  );
  ok(typeof boss.victory === "string" && boss.victory.includes("двойник"), "II5: победа — Хаос становится двойником");
  ok(ii5.rewards && ii5.rewards.rank === "Алхимик", "II5: ранг Алхимик");
  ok(ii5.rewards && ii5.rewards.item === "chaos_mark", "II5: награда chaos_mark");
  ok(ii5.rewards && ii5.rewards.sparks === 3, "II5: искры за босса +3");
  ok(Array.isArray(ii5.codex) && ii5.codex.includes("signs") && ii5.codex.includes("equation"), "II5: в Кодексе узла signs и equation");
}

/* ---------- диалоги Акта II ---------- */

for (const id of act2NodeIds) {
  const dialogue = act2Dialogues[id];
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

/* ---------- Акт III: акты, узлы, контент III1–III6 ---------- */

const act3NodeIds = ["III1", "III2", "III3", "III4", "III5", "III6"];
const act3 = parseJSON("content/acts/act3.json");
const act3Nodes = Object.fromEntries(act3NodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const act3Dialogues = Object.fromEntries(
  act3NodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)])
);

for (const id of act3NodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (actIndex) {
  const acts = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(acts.includes("act3"), "acts/index.json: нет act3 в списке актов");
  ok(
    acts.indexOf("act3") > acts.indexOf("act2"),
    "acts/index.json: act3 должен идти после act2"
  );
}

if (act3) {
  ok(act3.id === "act3", "act3: id должен быть act3");
  ok(Array.isArray(act3.nodes), "act3: нет nodes");
  for (const id of act3NodeIds) ok(Array.isArray(act3.nodes) && act3.nodes.includes(id), `act3: в nodes нет ${id}`);
  ok(Array.isArray(act3.nodes) && act3.nodes.length === act3NodeIds.length, "act3: в nodes лишние узлы");
  ok(typeof act3.region === "string" && act3.region.length > 0, "act3: нет region");
  ok(typeof act3.palette === "string" && act3.palette.length > 0, "act3: нет palette");
  ok(typeof act3.music === "string" && act3.music.length > 0, "act3: нет music-плейсхолдера");
}

for (const id of act3NodeIds) {
  const node = act3Nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act3", `${id}: act должен ссылаться на act3`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

/* ---------- III1: воздух как смесь ---------- */

const iii1 = act3Nodes.III1;
if (iii1) {
  const t1 = iii1.taskData["III1-T1"] || {};
  ok(t1.mechanic === "M1", "III1-T1: механика должна быть M1");
  ok((t1.cards || []).length === 5, "III1-T1: должно быть 5 газов");
  const nitrogen = (t1.cards || []).filter((card) => card.bin === "nitrogen").map((card) => card.id);
  const oxygen = (t1.cards || []).filter((card) => card.bin === "oxygen").map((card) => card.id);
  const other = (t1.cards || []).filter((card) => card.bin === "other").map((card) => card.id);
  ok(sameSet(nitrogen, ["n2"]), "III1-T1: азот — только N₂");
  ok(sameSet(oxygen, ["o2"]), "III1-T1: кислород — только O₂");
  ok(sameSet(other, ["ar", "co2", "h2o"]), "III1-T1: в ~1 % — аргон, CO₂ и водяной пар");

  const t2 = iii1.taskData["III1-T2"] || {};
  ok(t2.mechanic === "M2" && t2.lens && t2.lens.zoom === "×1000", "III1-T2: M2 с увеличением ×1000");
  const samples = t2.samples || [];
  ok(samples.find((sample) => sample.id === "air" && sample.type === "mixture"), "III1-T2: воздух — смесь");
  ok(
    samples.filter((sample) => sample.type === "compound").length === 2,
    "III1-T2: вода и углекислый газ — соединения"
  );

  const t3 = iii1.taskData["III1-T3"] || {};
  ok(t3.mechanic === "quiz", "III1-T3: механика quiz");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "III1-T3: один верный ответ");
  ok((iii1.codex || []).includes("mixture"), "III1: в Кодексе узла есть mixture");
}

/* ---------- III2: кислород — элемент и простое вещество ---------- */

const iii2 = act3Nodes.III2;
if (iii2) {
  const t1 = iii2.taskData["III2-T1"] || {};
  ok(t1.mechanic === "M1", "III2-T1: механика должна быть M1");
  const element = (t1.cards || []).filter((card) => card.bin === "element").map((card) => card.id);
  const substance = (t1.cards || []).filter((card) => card.bin === "substance").map((card) => card.id);
  ok(sameSet(element, ["table_cell", "water_atoms", "co2_symbol"]), "III2-T1: три роли элемента O");
  ok(
    sameSet(substance, ["cylinder_gas", "colorless", "supports_burning"]),
    "III2-T1: три свойства простого вещества O₂"
  );

  const t2 = iii2.taskData["III2-T2"] || {};
  ok(t2.mechanic === "M7" && t2.mode === "compute", "III2-T2: M7/compute");
  const o2 = (t2.formulas || []).find((item) => item.id === "o2");
  ok(o2 && o2.expected === 32, "III2-T2: Mr(O₂) = 32");

  const t3 = iii2.taskData["III2-T3"] || {};
  ok(t3.mechanic === "M1", "III2-T3: механика должна быть M1");
  const fact = (t3.cards || []).filter((card) => card.bin === "fact").map((card) => card.id);
  const myth = (t3.cards || []).filter((card) => card.bin === "myth").map((card) => card.id);
  ok(sameSet(fact, ["supports", "no_color", "no_smell"]), "III2-T3: три верных свойства");
  ok(sameSet(myth, ["burns_itself", "is_mixture"]), "III2-T3: два мифа");
  ok((iii2.codex || []).includes("oxygen"), "III2: в Кодексе узла есть oxygen");
}

/* ---------- III3: горение ---------- */

const iii3 = act3Nodes.III3;
if (iii3) {
  const t1 = iii3.taskData["III3-T1"] || {};
  ok(t1.mechanic === "M9" && t1.mode === "observe", "III3-T1: M9/observe");
  ok((t1.experiments || []).length === 3, "III3-T1: три опыта горения");
  ok(sameSet((t1.answer && t1.answer.e1) || [], ["gas", "heat", "light"]), "III3-T1: у свечи газ, тепло и свет");
  ok(sameSet((t1.answer && t1.answer.e3) || [], ["heat", "light"]), "III3-T1: у спиртовки тепло и свет");
  ok(
    (t1.experiments || []).every((experiment) => typeof experiment.observation === "string" && experiment.observation.length > 0),
    "III3-T1: у каждого опыта есть наблюдение"
  );

  const t2 = iii3.taskData["III3-T2"] || {};
  ok(t2.mechanic === "M10" && t2.mode === "balance", "III3-T2: M10/balance");
  const coal = (t2.equations || []).find((item) => item.id === "coal");
  const hydrogen = (t2.equations || []).find((item) => item.id === "hydrogen");
  const sulfur = (t2.equations || []).find((item) => item.id === "sulfur");
  ok(coal && coal.coefficients.C === 1 && coal.coefficients.O2 === 1 && coal.coefficients.CO2 === 1, "III3-T2: C + O2 = CO2");
  ok(hydrogen && hydrogen.coefficients.H2 === 2 && hydrogen.coefficients.O2 === 1 && hydrogen.coefficients.H2O === 2, "III3-T2: 2H2 + O2 = 2H2O");
  ok(sulfur && sulfur.coefficients.S === 1 && sulfur.coefficients.O2 === 1 && sulfur.coefficients.SO2 === 1, "III3-T2: S + O2 = SO2");

  const t3 = iii3.taskData["III3-T3"] || {};
  ok(t3.mechanic === "M9" && t3.mode === "explain", "III3-T3: M9/explain");
  ok((t3.options || []).filter((option) => option.correct).length === 1, "III3-T3: один верный ответ");
  ok((iii3.codex || []).includes("combustion"), "III3: в Кодексе узла есть combustion");
}

/* ---------- III4: оксиды ---------- */

const iii4 = act3Nodes.III4;
if (iii4) {
  const t1 = iii4.taskData["III4-T1"] || {};
  ok(t1.mechanic === "M5" && t1.mode === "build", "III4-T1: M5/build");
  const targets = t1.targets || [];
  ok(
    sameSet(targets.map((target) => target.formula), ["CO2", "SO2", "Al2O3", "Fe2O3"]),
    "III4-T1: оксиды CO₂, SO₂, Al₂O₃, Fe₂O₃"
  );
  ok(sameSet(t1.palette || [], ["C", "O", "S", "Al", "Fe"]), "III4-T1: палитра C, O, S, Al, Fe");

  const t2 = iii4.taskData["III4-T2"] || {};
  ok(t2.mechanic === "M8" && t2.mode === "reverse", "III4-T2: M8/reverse");
  const items = t2.items || [];
  ok(items.length === 4, "III4-T2: четыре формулы");
  for (const [id, ask, answer] of [["co2", "C", 4], ["so2", "S", 4], ["al2o3", "Al", 3], ["fe2o3", "Fe", 3]]) {
    const item = items.find((entry) => entry.id === id);
    ok(item && item.ask === ask && item.answer === answer, `III4-T2: ${id} — валентность ${ask} = ${answer}`);
  }

  const t3 = iii4.taskData["III4-T3"] || {};
  ok(t3.mechanic === "M1", "III4-T3: механика должна быть M1");
  const good = (t3.cards || []).filter((card) => card.bin === "ok").map((card) => card.id);
  const bad = (t3.cards || []).filter((card) => card.bin === "bad").map((card) => card.id);
  ok(sameSet(good, ["co2", "so2", "al2o3", "fe2o3"]), "III4-T3: четыре верных оксида");
  ok(sameSet(bad, ["oxygen_oxide", "nao"]), "III4-T3: две ошибки — «оксид кислорода» и NaO");
  ok((iii4.codex || []).includes("oxides"), "III4: в Кодексе узла есть oxides");
}

/* ---------- III5: M11 — прибор и газ ---------- */

const iii5 = act3Nodes.III5;
if (iii5) {
  ok(iii5.type === "practice", "III5: тип должен быть practice");
  ok(Array.isArray(iii5.tasks) && iii5.tasks.length === 4, "III5: четыре задачи M11");
  ok((iii5.mechanics || []).includes("M11"), "III5: в механиках есть M11");
  ok(typeof iii5.safety === "string" && iii5.safety.length > 0, "III5: нет правила безопасности узла");

  const t1 = iii5.taskData["III5-T1"] || {};
  ok(t1.mechanic === "M11" && t1.mode === "assemble", "III5-T1: M11/assemble");
  ok(
    sameSet(t1.correct_order || [], ["test_tube", "delivery_tube", "stand", "crystallizer", "burner"]),
    "III5-T1: порядок пробирка → трубка → штатив → кристаллизатор → горелка"
  );
  ok(sameSet(t1.missing || [], ["stand", "burner"]), "III5-T1: в инструкции пропущены штатив и горелка");
  ok(typeof t1.instruction === "string" && t1.instruction.length > 0, "III5-T1: нет инструкции");

  const t2 = iii5.taskData["III5-T2"] || {};
  ok(t2.mechanic === "M11" && t2.mode === "collect", "III5-T2: M11/collect");
  ok(t2.gas && t2.gas.formula === "O2", "III5-T2: собираем кислород O₂");
  ok(t2.answer === "water", "III5-T2: кислород вытесняет воду");
  ok((t2.options || []).filter((option) => option.correct).length === 1, "III5-T2: один верный способ");

  const t3 = iii5.taskData["III5-T3"] || {};
  ok(t3.mechanic === "M11" && t3.mode === "test", "III5-T3: M11/test");
  ok(t3.test && t3.test.id === "splint" && t3.test.result === "вспыхивает", "III5-T3: тлеющая лучинка вспыхивает");
  ok(t3.answer === "splint", "III5-T3: проба — тлеющая лучинка");

  const t4 = iii5.taskData["III5-T4"] || {};
  ok(t4.mechanic === "M11" && t4.mode === "safety", "III5-T4: M11/safety");
  ok(t4.answer === "closed", "III5-T4: нельзя нагревать закрытую посуду");
  ok((t4.options || []).filter((option) => option.correct).length === 1, "III5-T4: одно безопасное действие");
  ok((iii5.codex || []).includes("gas"), "III5: в Кодексе узла есть gas");
}

/* ---------- III6: босс «копоть» ---------- */

const iii6 = act3Nodes.III6;
if (iii6) {
  ok(iii6.type === "boss", "III6: тип должен быть boss");
  ok(iii6.next === null, "III6: последний узел акта — next = null");
  const boss = iii6.bossData || {};
  ok(boss.kind === "ash", "III6: босс типа ash");
  const meter = boss.meter || {};
  ok(meter.name === "копоть", "III6: метр копоти");
  ok(meter.start === 100, "III6: копоть стартует со 100");
  ok(meter.goal === 0, "III6: цель копоти — 0");
  ok(meter.good === -20 && meter.bad === 10, "III6: верное −20, ошибка +10");
  ok(meter.cap === 100, "III6: cap 100");
  ok(nextFoam(100, meter, "good") === 80, "III6: верное действие снижает копоть со 100 до 80");
  ok(nextFoam(95, meter, "bad") === 100, "III6: ошибка добивает копоть до 100");
  ok(nextFoam(0, meter, "good") === 0, "III6: копоть не уходит ниже нуля");

  const phases = Array.isArray(boss.phases) ? boss.phases : [];
  ok(phases.length === 3, "III6: три фазы");
  ok(phases[0] && phases[0].mechanic === "M1", "III6 фаза 1: M1 (состав воздуха)");
  ok(phases[1] && phases[1].mechanic === "M10", "III6 фаза 2: M10 (горение)");
  ok(phases[2] && phases[2].mechanic === "M5", "III6 фаза 3: M5 (оксиды)");
  for (const phase of phases) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `III6 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(iii6.tasks) && iii6.tasks.includes(phase.id), `III6: в tasks нет фазы ${phase.id}`);
  }

  const phase1 = (phases[0] && phases[0].task) || {};
  const airBins = (phase1.cards || []).reduce((bins, card) => {
    bins[card.bin] = (bins[card.bin] || []).concat(card.id);
    return bins;
  }, {});
  ok(sameSet(airBins.nitrogen || [], ["n2"]), "III6-B1: азот — N₂");
  ok(sameSet(airBins.oxygen || [], ["o2"]), "III6-B1: кислород — O₂");
  ok(sameSet(airBins.other || [], ["ar", "co2", "h2o"]), "III6-B1: остальное — Ar, CO₂ и водяной пар");

  const phase2 = (phases[1] && phases[1].task) || {};
  const iron = (phase2.equations || []).find((item) => item.id === "iron");
  ok(iron && iron.coefficients.Fe === 4 && iron.coefficients.O2 === 3 && iron.coefficients.Fe2O3 === 2, "III6-B2: 4Fe + 3O2 = 2Fe2O3");

  const phase3 = (phases[2] && phases[2].task) || {};
  ok(
    sameSet((phase3.targets || []).map((target) => target.formula), ["CO2", "SO2", "Fe2O3"]),
    "III6-B3: оксиды CO₂, SO₂, Fe₂O₃"
  );
  const apparatus = phase3.apparatus || {};
  ok(
    sameSet(apparatus.correct_order || [], ["test_tube", "delivery_tube", "stand", "crystallizer", "burner"]),
    "III6-B3: прибор собирается в том же порядке"
  );
  ok(apparatus.gas && apparatus.gas.formula === "CO2", "III6-B3: получаем CO₂");
  ok(apparatus.test && apparatus.test.expected === "гаснет", "III6-B3: лучинка в CO₂ гаснет");

  ok(
    boss.comic && boss.comic.text.length > 0 && typeof boss.comic.hint === "string" && boss.comic.hint.length > 0,
    "III6: на 100 — комичная сцена и обязательная подсказка"
  );
  ok(typeof boss.victory === "string" && boss.victory.includes("Голем"), "III6: победа — Пепельный голем белеет");
  ok(iii6.rewards && iii6.rewards.rank === "Алхимик+", "III6: ранг Алхимик+");
  ok(iii6.rewards && iii6.rewards.item === "fertilizer_recipe", "III6: награда fertilizer_recipe");
  ok(iii6.rewards && iii6.rewards.sparks === 3, "III6: искры за босса +3");
  ok(Array.isArray(iii6.codex) && iii6.codex.includes("combustion"), "III6: в Кодексе узла combustion");
}

/* ---------- диалоги Акта III ---------- */

for (const id of act3NodeIds) {
  const dialogue = act3Dialogues[id];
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

/* ---------- Акт IV: акты, узлы, контент IV1–IV6 ---------- */

const act4NodeIds = ["IV1", "IV2", "IV3", "IV4", "IV5", "IV6"];
const act4 = parseJSON("content/acts/act4.json");
const act4Nodes = Object.fromEntries(act4NodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const act4Dialogues = Object.fromEntries(
  act4NodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)])
);

for (const id of act4NodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (actIndex) {
  const acts = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(acts.includes("act4"), "acts/index.json: нет act4 в списке актов");
  ok(
    acts.indexOf("act4") > acts.indexOf("act3"),
    "acts/index.json: act4 должен идти после act3"
  );
  const actsFinal = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(actsFinal.includes("finale"), "acts/index.json: нет finale в списке актов");
  ok(
    actsFinal.indexOf("finale") > actsFinal.indexOf("act5"),
    "acts/index.json: finale должен идти после act5"
  );
}

if (act4) {
  ok(act4.id === "act4", "act4: id должен быть act4");
  ok(Array.isArray(act4.nodes), "act4: нет nodes");
  for (const id of act4NodeIds) ok(Array.isArray(act4.nodes) && act4.nodes.includes(id), `act4: в nodes нет ${id}`);
  ok(
    Array.isArray(act4.nodes) && sameSet(act4.nodes, act4NodeIds) && act4.nodes.length === act4NodeIds.length,
    "act4: в nodes лишние узлы"
  );
  ok(typeof act4.region === "string" && act4.region.length > 0, "act4: нет region");
  ok(typeof act4.palette === "string" && act4.palette.length > 0, "act4: нет palette");
  ok(typeof act4.music === "string" && act4.music.length > 0, "act4: нет music-плейсхолдера");
  ok(act4.rank === "master", "act4: ранг акта должен быть master");
}

for (const id of act4NodeIds) {
  const node = act4Nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act4", `${id}: act должен ссылаться на act4`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

/* ---------- IV1: водород — легче воздуха ---------- */

const iv1 = act4Nodes.IV1;
if (iv1) {
  const t1 = iv1.taskData["IV1-T1"] || {};
  ok(t1.mechanic === "M11" && t1.mode === "test", "IV1-T1: M11/test");
  ok(t1.gas && t1.gas.formula === "H2", "IV1-T1: газ — водород H₂");
  ok(t1.test && t1.test.id === "pop", "IV1-T1: хлопок у отверстия пробирки");
  ok(t1.answer === "splint", "IV1-T1: верная опция — лучинка");
  ok((t1.options || []).filter((option) => option.correct).length === 1, "IV1-T1: один верный ответ");

  const t2 = iv1.taskData["IV1-T2"] || {};
  ok(t2.mechanic === "M7" && t2.mode === "compute", "IV1-T2: M7/compute");
  ok(t2.ar && t2.ar.H === 1, "IV1-T2: Ar(H) = 1");
  const h2 = (t2.formulas || [])[0] || {};
  ok(h2.id === "h2" && h2.expected === 2, "IV1-T2: Mr(H₂) = 2 · 1 = 2");

  const t3 = iv1.taskData["IV1-T3"] || {};
  ok(t3.mechanic === "M1", "IV1-T3: механика должна быть M1");
  const fact = (t3.cards || []).filter((card) => card.bin === "fact").map((card) => card.id);
  const myth = (t3.cards || []).filter((card) => card.bin === "myth").map((card) => card.id);
  ok(sameSet(fact, ["lighter_than_air", "burns", "colorless_odorless"]), "IV1-T3: три верных свойства водорода");
  ok(sameSet(myth, ["heavier_than_air", "dissolves_well"]), "IV1-T3: два мифа");
  ok((iv1.codex || []).includes("hydrogen"), "IV1: в Кодексе узла есть hydrogen");
}

/* ---------- IV2: восстановление ---------- */

const iv2 = act4Nodes.IV2;
if (iv2) {
  const t1 = iv2.taskData["IV2-T1"] || {};
  ok(t1.mechanic === "M10" && t1.mode === "balance", "IV2-T1: M10/balance");
  const copper = (t1.equations || []).find((item) => item.id === "copper");
  ok(
    copper && copper.coefficients.CuO === 1 && copper.coefficients.H2 === 1 && copper.coefficients.Cu === 1 && copper.coefficients.H2O === 1,
    "IV2-T1: CuO + H2 = Cu + H2O"
  );
  const iron = (t1.equations || []).find((item) => item.id === "iron");
  ok(
    iron && iron.coefficients.Fe2O3 === 1 && iron.coefficients.H2 === 3 && iron.coefficients.Fe === 2 && iron.coefficients.H2O === 3,
    "IV2-T1: Fe2O3 + 3H2 = 2Fe + 3H2O"
  );

  const t2 = iv2.taskData["IV2-T2"] || {};
  ok(t2.mechanic === "M10" && t2.mode === "weigh", "IV2-T2: M10/weigh");
  const weighings = t2.weighings || [];
  ok(weighings.length === 2 && weighings.every((item) => item.mass === 82), "IV2-T2: масса до и после — 82 г");
  ok(t2.answer === "copper_water", "IV2-T2: продукты — медь и вода");
  const t2Options = t2.options || [];
  ok(t2Options.length === 4 && t2Options.filter((option) => option.correct).length === 1, "IV2-T2: один верный вариант из четырёх");

  const t3 = iv2.taskData["IV2-T3"] || {};
  ok(t3.mechanic === "M9" && t3.mode === "explain", "IV2-T3: M9/explain");
  const t3Correct = (t3.options || []).filter((option) => option.correct);
  ok(t3Correct.length === 1, "IV2-T3: один верный ответ");
  ok(
    t3Correct[0] && t3Correct[0].id === "a" && /^Восстановление/.test(t3Correct[0].text || ""),
    "IV2-T3: восстановление — водород отнимает кислород"
  );
  ok((iv2.codex || []).includes("reduction"), "IV2: в Кодексе узла есть reduction");
}

/* ---------- IV3: кислоты и среда ---------- */

const iv3 = act4Nodes.IV3;
if (iv3) {
  const t1 = iv3.taskData["IV3-T1"] || {};
  ok(t1.mechanic === "M12" && t1.mode === "medium", "IV3-T1: M12/medium");
  const solutions1 = t1.solutions || [];
  const tubeAcid = solutions1.find((item) => item.id === "tube_acid");
  const tubeWater = solutions1.find((item) => item.id === "tube_water");
  const tubeBase = solutions1.find((item) => item.id === "tube_base");
  ok(
    tubeAcid && tubeAcid.start_ph === 2 && tubeAcid.colour === "красный" && tubeAcid.answer === "acid",
    "IV3-T1: кислота — pH 2, лакмус красный, среда кислая"
  );
  ok(
    tubeWater && tubeWater.start_ph === 7 && tubeWater.colour === "фиолетовый" && tubeWater.answer === "neutral",
    "IV3-T1: вода — pH 7, лакмус фиолетовый, среда нейтральная"
  );
  ok(
    tubeBase && tubeBase.start_ph === 12 && tubeBase.colour === "синий" && tubeBase.answer === "base",
    "IV3-T1: щёлочь — pH 12, лакмус синий, среда щелочная"
  );

  const t2 = iv3.taskData["IV3-T2"] || {};
  ok(t2.mechanic === "M12" && t2.mode === "safety", "IV3-T2: M12/safety");
  ok((t2.options || []).filter((option) => option.correct).length === 1, "IV3-T2: одно нарушение");
  ok(t2.answer === "taste", "IV3-T2: нарушение — пробовать на вкус");

  const t3 = iv3.taskData["IV3-T3"] || {};
  ok(t3.mechanic === "M5" && t3.mode === "build", "IV3-T3: M5/build");
  ok(sameSet((t3.targets || []).map((target) => target.formula), ["HCl", "H2SO4"]), "IV3-T3: кислоты HCl и H₂SO₄");
  ok(sameSet(t3.palette || [], ["H", "Cl", "S", "O"]), "IV3-T3: палитра H, Cl, S, O");
  ok((iv3.codex || []).includes("acids"), "IV3: в Кодексе узла есть acids");
}

/* ---------- IV4: кислота + металл ---------- */

const iv4 = act4Nodes.IV4;
if (iv4) {
  const t1 = iv4.taskData["IV4-T1"] || {};
  ok(t1.mechanic === "M10" && t1.mode === "balance", "IV4-T1: M10/balance");
  const zinc = (t1.equations || []).find((item) => item.id === "zinc");
  ok(
    zinc && zinc.coefficients.Zn === 1 && zinc.coefficients.HCl === 2 && zinc.coefficients.ZnCl2 === 1 && zinc.coefficients.H2 === 1,
    "IV4-T1: Zn + 2HCl = ZnCl2 + H2"
  );

  const t2 = iv4.taskData["IV4-T2"] || {};
  ok(t2.mechanic === "M11" && t2.mode === "test", "IV4-T2: M11/test");
  ok(t2.gas && t2.gas.formula === "H2", "IV4-T2: газ — водород H₂");
  ok(t2.answer === "pop", "IV4-T2: проба на водород — хлопок");

  const t3 = iv4.taskData["IV4-T3"] || {};
  ok(t3.mechanic === "M5" && t3.mode === "build", "IV4-T3: M5/build");
  ok(sameSet((t3.targets || []).map((target) => target.formula), ["ZnCl2"]), "IV4-T3: соль — ZnCl₂");
  ok((iv4.codex || []).includes("acid+metal"), "IV4: в Кодексе узла есть acid+metal");
}

/* ---------- IV5: соли ---------- */

const iv5 = act4Nodes.IV5;
if (iv5) {
  const t1 = iv5.taskData["IV5-T1"] || {};
  ok(t1.mechanic === "M5" && t1.mode === "build", "IV5-T1: M5/build");
  ok(
    sameSet((t1.targets || []).map((target) => target.formula), ["NaCl", "ZnCl2", "CuSO4"]),
    "IV5-T1: соли NaCl, ZnCl₂, CuSO₄"
  );

  const t2 = iv5.taskData["IV5-T2"] || {};
  ok(t2.mechanic === "M5" && t2.mode === "read", "IV5-T2: M5/read");
  ok(t2.formula === "CuSO4", "IV5-T2: читаем CuSO₄");
  ok(
    t2.counts && t2.counts.Cu === 1 && t2.counts.S === 1 && t2.counts.O === 4,
    "IV5-T2: CuSO₄ — 1 Cu, 1 S, 4 O"
  );

  const t3 = iv5.taskData["IV5-T3"] || {};
  ok(t3.mechanic === "M12", "IV5-T3: механика должна быть M12");
  ok(t3.start_ph === 7, "IV5-T3: раствор соли — pH 7");
  ok(t3.target && t3.target.min === 6 && t3.target.max === 8, "IV5-T3: допуск среды 6–8");
  ok(t3.answer === "litmus", "IV5-T3: среду проверяют лакмусом");
  const t3Options = t3.options || [];
  ok(t3Options.length === 4 && t3Options.filter((option) => option.correct).length === 1, "IV5-T3: один верный вариант из четырёх");
  ok((iv5.codex || []).includes("salts"), "IV5: в Кодексе узла есть salts");
}

/* ---------- IV6: босс «соль» ---------- */

const iv6 = act4Nodes.IV6;
if (iv6) {
  ok(iv6.type === "boss", "IV6: тип должен быть boss");
  ok(iv6.next === null, "IV6: последний узел акта — next = null");
  ok(
    Array.isArray(iv6.tasks) && sameSet(iv6.tasks, ["IV6-B1", "IV6-B2", "IV6-B3"]) && iv6.tasks.length === 3,
    "IV6: этапы босса IV6-B1…IV6-B3"
  );
  const boss = iv6.bossData || {};
  ok(boss.kind === "salt", "IV6: босс типа salt");
  const meter = boss.meter || {};
  ok(meter.name === "кислотность", "IV6: метр кислотности");
  ok(meter.start === 100, "IV6: кислотность стартует со 100");
  ok(meter.goal === 0, "IV6: цель кислотности — 0");
  ok(meter.good === -20 && meter.bad === 10, "IV6: верное −20, ошибка +10");
  ok(meter.cap === 100, "IV6: cap 100");
  ok(nextFoam(100, meter, "good") === 80, "IV6: верное действие снижает кислотность со 100 до 80");
  ok(nextFoam(80, meter, "good") === 60, "IV6: кислотность идёт 100 → 80 → 60");
  ok(nextFoam(0, meter, "good") === 0, "IV6: кислотность не уходит ниже нуля");
  ok(nextFoam(95, meter, "bad") === 100, "IV6: ошибка добивает кислотность до 100");

  const phases = Array.isArray(boss.phases) ? boss.phases : [];
  ok(phases.length === 3, "IV6: три фазы");
  ok(phases[0] && phases[0].mechanic === "M11", "IV6 фаза 1: M11 (проба газа)");
  ok(phases[1] && phases[1].mechanic === "M10", "IV6 фаза 2: M10 (уравнение)");
  ok(phases[2] && phases[2].mechanic === "M5", "IV6 фаза 3: M5 (формула соли)");
  ok(phases[1] && sameSet(phases[1].mechanics || [], ["M10", "M12"]), "IV6 фаза 2: проверка среды — M12");
  ok(phases[2] && sameSet(phases[2].mechanics || [], ["M5", "M12"]), "IV6 фаза 3: проверка среды — M12");
  for (const phase of phases) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `IV6 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(iv6.tasks) && iv6.tasks.includes(phase.id), `IV6: в tasks нет фазы ${phase.id}`);
  }

  const phase1 = (phases[0] && phases[0].task) || {};
  ok(phase1.mode === "test", "IV6-B1: M11/test");
  ok(phase1.gas && phase1.gas.formula === "H2", "IV6-B1: газ — водород H₂");
  ok(phase1.answer === "pop", "IV6-B1: проба на водород — хлопок");

  const phase2 = (phases[1] && phases[1].task) || {};
  const zinc = (phase2.equations || []).find((item) => item.id === "zinc");
  ok(
    zinc && zinc.coefficients.Zn === 1 && zinc.coefficients.HCl === 2 && zinc.coefficients.ZnCl2 === 1 && zinc.coefficients.H2 === 1,
    "IV6-B2: Zn + 2HCl = ZnCl2 + H2"
  );
  const medium2 = phase2.medium || {};
  ok(medium2.mode === "medium", "IV6-B2: проверка среды — M12/medium");
  const acidTube = (medium2.solutions || []).find((item) => item.id === "tube_acid");
  const saltTube = (medium2.solutions || []).find((item) => item.id === "tube_salt");
  ok(acidTube && acidTube.answer === "acid", "IV6-B2: в пробирке с кислотой среда кислая");
  ok(saltTube && saltTube.answer === "neutral", "IV6-B2: в пробирке с солью среда нейтральная");

  const phase3 = (phases[2] && phases[2].task) || {};
  ok(sameSet((phase3.targets || []).map((target) => target.formula), ["CuSO4"]), "IV6-B3: соль — CuSO₄");
  const medium3 = phase3.medium || {};
  ok(medium3.answer === "litmus", "IV6-B3: среду проверяют лакмусом");
  ok(
    medium3.start_ph === 7 && medium3.target && medium3.target.min === 6 && medium3.target.max === 8,
    "IV6-B3: pH 7 и допуск 6–8"
  );

  ok(
    boss.comic && typeof boss.comic.text === "string" && boss.comic.text.length > 0 && typeof boss.comic.hint === "string" && boss.comic.hint.length > 0,
    "IV6: на 100 — комичная сцена и обязательная подсказка"
  );
  ok(
    typeof boss.victory === "string" && boss.victory.includes("Беспорядок") && boss.victory.includes("Ярлыки — тирания"),
    "IV6: победа — Беспорядок и «Ярлыки — тирания»"
  );
  ok(iv6.rewards && iv6.rewards.rank === "Мастер", "IV6: ранг Мастер");
  ok(iv6.rewards && iv6.rewards.item === "temple_map", "IV6: награда temple_map");
  ok(iv6.rewards && iv6.rewards.sparks === 3, "IV6: искры за босса +3");
  ok(Array.isArray(iv6.codex) && iv6.codex.includes("salts"), "IV6: в Кодексе узла salts");
}

/* ---------- диалоги Акта IV ---------- */

for (const id of act4NodeIds) {
  const dialogue = act4Dialogues[id];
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

/* ---------- Акт IV: маркеры и цепочка загрузки ---------- */

const mainActSource = read("js/main.js");
ok(mainActSource.includes('case "M12"'), "main.js: нет ветки задач «M12»");
ok(mainActSource.includes("createSaltBoss"), "main.js: босс соли не подключён");
const bossActSource = read("js/engine/boss.js");
ok(bossActSource.includes("export function createSaltBoss"), "boss.js: нет createSaltBoss");

try {
  validateContent({
    act: act4,
    nodes: act4NodeIds.map((id) => act4Nodes[id]),
    dialogues: act4NodeIds.map((id) => act4Dialogues[id]),
    codex
  });
  ok(true, "act4: validateContent без ошибок");
} catch (error) {
  ok(false, `act4: validateContent — ${error.message}`);
}

/* ---------- Акт V: акты, узлы, контент V1–V5 ---------- */

const act5NodeIds = ["V1", "V2", "V3", "V4", "V5"];
const act5 = parseJSON("content/acts/act5.json");
const act5Nodes = Object.fromEntries(act5NodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const act5Dialogues = Object.fromEntries(
  act5NodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)])
);

for (const id of act5NodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (actIndex) {
  const acts5 = Array.isArray(actIndex.acts) ? actIndex.acts : [];
  ok(acts5.includes("act5"), "acts/index.json: нет act5 в списке актов");
  ok(
    acts5.indexOf("act5") > acts5.indexOf("act4"),
    "acts/index.json: act5 должен идти после act4"
  );
}

if (act5) {
  ok(act5.id === "act5", "act5: id должен быть act5");
  ok(Array.isArray(act5.nodes), "act5: нет nodes");
  for (const id of act5NodeIds) ok(Array.isArray(act5.nodes) && act5.nodes.includes(id), `act5: в nodes нет ${id}`);
  ok(
    Array.isArray(act5.nodes) && sameSet(act5.nodes, act5NodeIds) && act5.nodes.length === act5NodeIds.length,
    "act5: в nodes лишние узлы"
  );
  ok(typeof act5.region === "string" && act5.region.length > 0, "act5: нет region");
  ok(typeof act5.palette === "string" && act5.palette.length > 0, "act5: нет palette");
  ok(typeof act5.music === "string" && act5.music.length > 0, "act5: нет music-плейсхолдера");
  ok(act5.rank === "master", "act5: ранг акта должен быть master");
}

for (const id of act5NodeIds) {
  const node = act5Nodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "act5", `${id}: act должен ссылаться на act5`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

/* ---------- V1: вода — сложное вещество ---------- */

const v1 = act5Nodes.V1;
if (v1) {
  const t1 = v1.taskData["V1-T1"] || {};
  ok(t1.mechanic === "M2", "V1-T1: механика должна быть M2");
  const samples1 = t1.samples || [];
  const gasMix = samples1.find((item) => item.id === "gas_mix");
  const waterSample = samples1.find((item) => item.id === "water");
  ok(
    gasMix && gasMix.type === "mixture",
    "V1-T1: смесь водорода и кислорода — смесь"
  );
  ok(
    waterSample && waterSample.type === "compound",
    "V1-T1: вода — сложное вещество, а не смесь газов"
  );
  ok(
    sameSet((t1.types || []).map((type) => type.id), ["mixture", "compound"]),
    "V1-T1: две корзины — смесь и сложное вещество"
  );

  const t2 = v1.taskData["V1-T2"] || {};
  ok(t2.mechanic === "M7" && t2.mode === "compute", "V1-T2: M7/compute");
  ok(t2.ar && t2.ar.H === 1 && t2.ar.O === 16, "V1-T2: Ar(H) = 1, Ar(O) = 16");
  const water2 = (t2.formulas || [])[0] || {};
  ok(water2.id === "h2o" && water2.expected === 18, "V1-T2: Mr(H₂O) = 2 · 1 + 16 = 18");

  const t3 = v1.taskData["V1-T3"] || {};
  ok(t3.mechanic === "M1", "V1-T3: механика должна быть M1");
  const fact1 = (t3.cards || []).filter((card) => card.bin === "fact").map((card) => card.id);
  const myth1 = (t3.cards || []).filter((card) => card.bin === "myth").map((card) => card.id);
  ok(
    sameSet(fact1, ["boils_100", "ice_lighter", "dissolves_many"]),
    "V1-T3: три верных свойства воды"
  );
  ok(sameSet(myth1, ["gas_mixture", "ice_heavier"]), "V1-T3: два мифа о воде");
  ok(fact1.length === 3 && myth1.length === 2, "V1-T3: ровно 3 факта и 2 мифа");

  const t4 = v1.taskData["V1-T4"] || {};
  ok(t4.mechanic === "M4" && t4.mode === "order", "V1-T4: M4/order");
  ok(
    Array.isArray(t4.answer) && orderMatches(t4.answer, ["evaporation", "condensation", "precipitation", "runoff"]),
    "V1-T4: круговорот — испарение → конденсация → осадки → сток"
  );
  ok((v1.codex || []).includes("water"), "V1: в Кодексе узла есть water");
}

/* ---------- V2: основания ---------- */

const v2 = act5Nodes.V2;
if (v2) {
  const t1 = v2.taskData["V2-T1"] || {};
  ok(t1.mechanic === "M12" && t1.mode === "medium", "V2-T1: M12/medium");
  const solutions2 = t1.solutions || [];
  const baseTube = solutions2.find((item) => item.id === "tube_base");
  const waterTube = solutions2.find((item) => item.id === "tube_water");
  ok(
    baseTube && baseTube.start_ph === 13 && baseTube.colour === "синий" && baseTube.answer === "base",
    "V2-T1: щёлочь NaOH — pH 13, лакмус синий, среда щелочная"
  );
  ok(
    waterTube && waterTube.start_ph === 7 && waterTube.colour === "фиолетовый" && waterTube.answer === "neutral",
    "V2-T1: вода — pH 7, лакмус фиолетовый, среда нейтральная"
  );

  const t2 = v2.taskData["V2-T2"] || {};
  ok(t2.mechanic === "M5" && t2.mode === "build", "V2-T2: M5/build");
  const targets2 = t2.targets || [];
  ok(sameSet(targets2.map((target) => target.formula), ["NaOH", "Ca(OH)2"]), "V2-T2: основания NaOH и Ca(OH)₂");
  const calcium = targets2.find((target) => target.formula === "Ca(OH)2");
  ok(
    calcium && calcium.composition && calcium.composition.Ca === 1 && calcium.composition.O === 2 && calcium.composition.H === 2,
    "V2-T2: у Ca(OH)₂ состав Ca 1, O 2, H 2 — без него скобки не собрать"
  );

  const t3 = v2.taskData["V2-T3"] || {};
  ok(t3.mechanic === "M12" && t3.mode === "safety", "V2-T3: M12/safety");
  const safety2 = t3.options || [];
  ok(safety2.filter((option) => option.correct).length === 1, "V2-T3: ровно одно безопасное действие");
  ok(t3.answer === "safe", "V2-T3: безопасное действие — очки и перчатки");
  ok((v2.codex || []).includes("bases"), "V2: в Кодексе узла есть bases");
}

/* ---------- V3: нейтрализация ---------- */

const v3 = act5Nodes.V3;
if (v3) {
  const t1 = v3.taskData["V3-T1"] || {};
  ok(t1.mechanic === "M10" && t1.mode === "balance", "V3-T1: M10/balance");
  const neutralization = (t1.equations || []).find((item) => item.id === "hcl_naoh");
  ok(
    neutralization &&
      neutralization.coefficients.HCl === 1 &&
      neutralization.coefficients.NaOH === 1 &&
      neutralization.coefficients.NaCl === 1 &&
      neutralization.coefficients.H2O === 1,
    "V3-T1: HCl + NaOH = NaCl + H2O — все коэффициенты 1"
  );
  ok((t1.equations || []).length === 2, "V3-T1: должно быть ровно два уравнения");
  const vitriol = (t1.equations || []).find((item) => item.id === "vitriol");
  ok(
    vitriol &&
      vitriol.coefficients.H2SO4 === 1 &&
      vitriol.coefficients.KOH === 2 &&
      vitriol.coefficients.K2SO4 === 1 &&
      vitriol.coefficients.H2O === 2,
    "V3-T1: H2SO4 + 2KOH = K2SO4 + 2H2O — коэффициенты 1, 2, 1, 2"
  );

  const t2 = v3.taskData["V3-T2"] || {};
  ok(t2.mechanic === "M12" && t2.mode === "titration", "V3-T2: M12/titration");
  ok(t2.start_ph === 2, "V3-T2: кислая проба — pH 2");
  ok(t2.target && t2.target.min === 6 && t2.target.max === 8, "V3-T2: допуск среды 6–8");
  const drops3 = t2.drops || [];
  const drop = drops3.find((item) => item.id === "drop");
  const splash = drops3.find((item) => item.id === "splash");
  ok(drop && drop.delta === 1, "V3-T2: капля поднимает pH на 1");
  ok(splash && splash.delta === 7, "V3-T2: целая пипетка перескакивает зону — delta 7");

  const t3 = v3.taskData["V3-T3"] || {};
  ok(t3.mechanic === "M5" && t3.mode === "build", "V3-T3: M5/build");
  ok(sameSet((t3.targets || []).map((target) => target.formula), ["NaCl"]), "V3-T3: соль — NaCl");
  ok((v3.codex || []).includes("neutralization"), "V3: в Кодексе узла есть neutralization");
}

/* ---------- V4: экология ---------- */

const v4 = act5Nodes.V4;
if (v4) {
  const t1 = v4.taskData["V4-T1"] || {};
  ok(t1.mechanic === "M13" && t1.mode === "order", "V4-T1: M13/order");
  ok(
    Array.isArray(t1.correct_order) && orderMatches(t1.correct_order, ["settle", "filter", "disinfect"]),
    "V4-T1: очистка — отстаивание → фильтрование → обеззараживание"
  );

  const t2 = v4.taskData["V4-T2"] || {};
  ok(t2.mechanic === "M13" && t2.mode === "choice", "V4-T2: M13/choice");
  const options2 = t2.options || [];
  const acceptable2 = options2.filter((option) => option.acceptable).map((option) => option.id);
  const skip = options2.find((option) => option.id === "skip");
  ok(sameSet(acceptable2, ["ozone", "chlorine", "uv"]), "V4-T2: озон, хлор и УФ допустимы");
  ok(skip && skip.acceptable === false, "V4-T2: «не обеззараживать» недопустимо");
  ok(options2.every((option) => typeof option.why === "string" && option.why.length > 0), "V4-T2: у каждого варианта есть объяснение");

  const t3 = v4.taskData["V4-T3"] || {};
  ok(t3.mechanic === "M13" && t3.mode === "choice", "V4-T3: M13/choice");
  const options3 = t3.options || [];
  const acceptable3 = options3.filter((option) => option.acceptable).map((option) => option.id);
  const rejected3 = options3.filter((option) => !option.acceptable).map((option) => option.id);
  ok(sameSet(acceptable3, ["recycle"]), "V4-T3: допустим только сбор мусора на переработку");
  ok(sameSet(rejected3, ["river", "bury", "burn"]), "V4-T3: сброс, закапывание и сжигание отклонены");
  ok((v4.codex || []).includes("ecology"), "V4: в Кодексе узла есть ecology");
}

/* ---------- V5: босс «туман» ---------- */

const v5 = act5Nodes.V5;
if (v5) {
  ok(v5.type === "boss", "V5: тип должен быть boss");
  ok(v5.next === null, "V5: последний узел акта — next = null");
  ok(
    Array.isArray(v5.tasks) && sameSet(v5.tasks, ["V5-B1", "V5-B2", "V5-B3"]) && v5.tasks.length === 3,
    "V5: этапы босса V5-B1…V5-B3"
  );
  const boss5 = v5.bossData || {};
  ok(boss5.kind === "fog", "V5: босс типа fog");
  const meter5 = boss5.meter || {};
  ok(meter5.name === "кислотность", "V5: метр кислотности");
  ok(meter5.start === 100, "V5: кислотность стартует со 100");
  ok(meter5.goal === 0, "V5: цель кислотности — 0");
  ok(meter5.good === -20 && meter5.bad === 10, "V5: верное −20, ошибка +10");
  ok(meter5.cap === 100, "V5: cap 100");
  ok(nextFoam(100, meter5, "good") === 80, "V5: верное действие снижает кислотность со 100 до 80");
  ok(nextFoam(80, meter5, "good") === 60, "V5: кислотность идёт 100 → 80 → 60");
  ok(nextFoam(0, meter5, "good") === 0, "V5: кислотность не уходит ниже нуля");
  ok(nextFoam(95, meter5, "bad") === 100, "V5: ошибка добивает кислотность до 100");

  const phases5 = Array.isArray(boss5.phases) ? boss5.phases : [];
  ok(phases5.length === 3, "V5: три фазы");
  ok(phases5[0] && phases5[0].mechanic === "M12", "V5 фаза 1: M12 (среда по лакмусу)");
  ok(phases5[1] && phases5[1].mechanic === "M12", "V5 фаза 2: M12 (нейтрализация по капле)");
  ok(phases5[2] && phases5[2].mechanic === "M13", "V5 фаза 3: M13 (очистка озера)");
  ok(phases5[2] && sameSet(phases5[2].mechanics || [], ["M13"]), "V5 фаза 3: очистка — M13");
  for (const phase of phases5) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `V5 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(v5.tasks) && v5.tasks.includes(phase.id), `V5: в tasks нет фазы ${phase.id}`);
  }

  const phase5_1 = (phases5[0] && phases5[0].task) || {};
  ok(phase5_1.mode === "medium", "V5-B1: M12/medium");
  const solutions5 = phase5_1.solutions || [];
  const lakeSample = solutions5.find((item) => item.id === "lake_sample");
  const templeSample = solutions5.find((item) => item.id === "temple_sample");
  ok(
    lakeSample && lakeSample.start_ph === 3 && lakeSample.colour === "красный" && lakeSample.answer === "acid",
    "V5-B1: проба из озера — pH 3, лакмус красный, среда кислая"
  );
  ok(
    templeSample && templeSample.start_ph === 7 && templeSample.colour === "фиолетовый" && templeSample.answer === "neutral",
    "V5-B1: вода храма — pH 7, лакмус фиолетовый, среда нейтральная"
  );

  const phase5_2 = (phases5[1] && phases5[1].task) || {};
  ok(phase5_2.mode === "titration", "V5-B2: M12/titration");
  ok(phase5_2.start_ph === 2, "V5-B2: кислота — pH 2");
  const splash5 = (phase5_2.drops || []).find((item) => item.id === "splash");
  ok(splash5 && splash5.delta === 7, "V5-B2: целая пипетка перескакивает зону — delta 7");

  const phase5_3 = (phases5[2] && phases5[2].task) || {};
  ok(phase5_3.mode === "order", "V5-B3: M13/order");
  ok(sameSet(phase5_3.mechanics || [], ["M13"]), "V5-B3: у задачи ровно механика M13");
  ok(
    Array.isArray(phase5_3.correct_order) && orderMatches(phase5_3.correct_order, ["settle", "filter", "disinfect"]),
    "V5-B3: очистка — отстаивание → фильтрование → обеззараживание"
  );
  const method5 = phase5_3.method || {};
  ok(method5.mode === "choice", "V5-B3: метод обеззараживания — choice");
  const methodOptions = method5.options || [];
  const methodAcceptable = methodOptions.filter((option) => option.acceptable).map((option) => option.id);
  const methodSkip = methodOptions.find((option) => option.id === "skip");
  ok(sameSet(methodAcceptable, ["ozone", "chlorine", "uv"]), "V5-B3: озон, хлор и УФ допустимы");
  ok(methodSkip && methodSkip.acceptable === false, "V5-B3: «не обеззараживать» отклонено");

  ok(
    boss5.comic && typeof boss5.comic.text === "string" && boss5.comic.text.length > 0 && typeof boss5.comic.hint === "string" && boss5.comic.hint.length > 0,
    "V5: на 100 — комичная сцена и обязательная подсказка"
  );
  ok(
    typeof boss5.victory === "string" && boss5.victory.includes("Я хотел как лучше") && boss5.victory.includes("храм"),
    "V5: победа — «Я хотел как лучше» и храм поднимается из воды"
  );
  ok(v5.rewards && v5.rewards.rank === "Мастер", "V5: ранг Мастер");
  ok(v5.rewards && v5.rewards.item === "chamber_invite", "V5: награда chamber_invite");
  ok(v5.rewards && v5.rewards.sparks === 3, "V5: искры за босса +3");
  ok(Array.isArray(v5.codex) && v5.codex.includes("neutralization"), "V5: в Кодексе узла neutralization");
}

/* ---------- диалоги Акта V ---------- */

for (const id of act5NodeIds) {
  const dialogue = act5Dialogues[id];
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

/* ---------- Акт V: маркеры и цепочка загрузки ---------- */

ok(mainActSource.includes('case "M13"'), "main.js: нет ветки задач «M13»");
ok(mainActSource.includes("createFogBoss"), "main.js: босс тумана не подключён");
ok(bossActSource.includes("export function createFogBoss"), "boss.js: нет createFogBoss");

try {
  validateContent({
    act: act5,
    nodes: act5NodeIds.map((id) => act5Nodes[id]),
    dialogues: act5NodeIds.map((id) => act5Dialogues[id]),
    codex
  });
  ok(true, "act5: validateContent без ошибок");
} catch (error) {
  ok(false, `act5: validateContent — ${error.message}`);
}

/* ---------- Финал: акт, узел F1 и контент ---------- */

const finaleNodeIds = ["F1"];
const finale = parseJSON("content/acts/finale.json");
const finaleNodes = Object.fromEntries(finaleNodeIds.map((id) => [id, parseJSON(`content/nodes/${id}.json`)]));
const finaleDialogues = Object.fromEntries(
  finaleNodeIds.map((id) => [id, parseJSON(`content/dialogues/${id}.json`)])
);

for (const id of finaleNodeIds) {
  checkFile(`content/nodes/${id}.json`);
  checkFile(`content/dialogues/${id}.json`);
}

if (finale) {
  ok(finale.id === "finale", "finale: id должен быть finale");
  ok(Array.isArray(finale.nodes), "finale: нет nodes");
  ok(
    Array.isArray(finale.nodes) && sameSet(finale.nodes, finaleNodeIds) && finale.nodes.length === finaleNodeIds.length,
    "finale: в nodes ровно один узел F1"
  );
  ok(typeof finale.region === "string" && finale.region.length > 0, "finale: нет region");
  ok(typeof finale.palette === "string" && finale.palette.length > 0, "finale: нет palette");
  ok(typeof finale.music === "string" && finale.music.length > 0, "finale: нет music-плейсхолдера");
  ok(finale.rank === "keeper", "finale: ранг акта должен быть keeper");
}

for (const id of finaleNodeIds) {
  const node = finaleNodes[id];
  if (!node) continue;
  ok(node.id === id, `${id}: node.id должен быть ${id}`);
  ok(node.act === "finale", `${id}: act должен ссылаться на finale`);
  ok(typeof node.scene === "string" && node.scene.length > 0, `${id}: нет scene`);
  ok(node.dialogue === id, `${id}: dialogue должен ссылаться на ${id}`);
  ok(Array.isArray(node.tasks) && node.tasks.length >= 3, `${id}: меньше 3 задач`);
  ok(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${id}: нет механик`);
  ok(Array.isArray(node.codex) && node.codex.length > 0, `${id}: нет статей Кодекса`);
  ok(node.rewards && node.rewards.sparks >= 1, `${id}: нет награды sparks`);
  ok(Array.isArray(node.ac) && node.ac.length >= 4, `${id}: AC не описаны`);
  if (node.type !== "boss") {
    for (const taskId of node.tasks || []) {
      ok(node.taskData && node.taskData[taskId], `${id}: нет taskData.${taskId}`);
    }
  }
  checkScene(node);
}

/* ---------- F1: босс «равновесие» ---------- */

const f1 = finaleNodes.F1;
if (f1) {
  ok(f1.type === "boss", "F1: тип должен быть boss");
  ok(f1.next === null, "F1: последний узел кампании — next = null");
  ok(
    Array.isArray(f1.tasks) && sameSet(f1.tasks, ["F1-B1", "F1-B2", "F1-B3", "F1-B4", "F1-B5"]) && f1.tasks.length === 5,
    "F1: этапы босса F1-B1…F1-B5"
  );
  const bossF = f1.bossData || {};
  ok(bossF.kind === "balance", "F1: босс типа balance");
  const meterF = bossF.meter || {};
  ok(meterF.name === "равновесие", "F1: метр равновесия");
  ok(meterF.start === 0, "F1: равновесие стартует с нуля");
  ok(meterF.goal === 100, "F1: цель равновесия — 100");
  ok(meterF.good === 20 && meterF.bad === -10, "F1: верное +20, ошибка −10");
  ok(meterF.cap === 100, "F1: cap 100");
  ok(nextFoam(0, meterF, "good") === 20, "F1: верная фаза поднимает равновесие 0 → 20");
  ok(nextFoam(80, meterF, "good") === 100, "F1: равновесие идёт 80 → 100");
  ok(nextFoam(5, meterF, "bad") === 0, "F1: ошибка не роняет равновесие ниже нуля");
  ok(nextFoam(100, meterF, "good") === 100, "F1: равновесие не уходит выше cap");

  const phasesF = Array.isArray(bossF.phases) ? bossF.phases : [];
  ok(phasesF.length === 5, "F1: пять фаз");
  ok(
    phasesF.map((phase) => phase.mechanic).join(",") === "M5,M10,M11,M12,M4",
    "F1: порядок механик — M5, M10, M11, M12, M4"
  );
  for (const phase of phasesF) {
    ok(phase.task && phase.task.mechanic === phase.mechanic, `F1 фаза ${phase.id}: задача не совпадает с механикой`);
    ok(Array.isArray(f1.tasks) && f1.tasks.includes(phase.id), `F1: в tasks нет фазы ${phase.id}`);
  }

  const phaseF1 = (phasesF[0] && phasesF[0].task) || {};
  ok(phaseF1.mode === "build", "F1-B1: M5/build");
  ok(sameSet((phaseF1.targets || []).map((target) => target.formula), ["H2O"]), "F1-B1: формула воды — H₂O");

  const phaseF2 = (phasesF[1] && phasesF[1].task) || {};
  ok(phaseF2.mode === "balance", "F1-B2: M10/balance");
  const waterEquation = (phaseF2.equations || []).find((item) => item.id === "water");
  ok(
    waterEquation &&
      waterEquation.coefficients.H2 === 2 &&
      waterEquation.coefficients.O2 === 1 &&
      waterEquation.coefficients.H2O === 2,
    "F1-B2: 2H₂ + O₂ = 2H₂O — коэффициенты H2 2, O2 1, H2O 2"
  );

  const phaseF3 = (phasesF[2] && phasesF[2].task) || {};
  ok(phaseF3.mode === "test", "F1-B3: M11/test");
  ok(phaseF3.gas && phaseF3.gas.formula === "O2", "F1-B3: в пробирке кислород — O₂");
  ok(phaseF3.answer === "splint", "F1-B3: кислород доказывают тлеющей лучинкой");

  const phaseF4 = (phasesF[3] && phasesF[3].task) || {};
  ok(phaseF4.mode === "medium", "F1-B4: M12/medium");
  const solutionsF = phaseF4.solutions || [];
  const acidSampleF = solutionsF.find((item) => item.id === "acid_sample");
  const afterBaseF = solutionsF.find((item) => item.id === "after_base");
  ok(
    acidSampleF && acidSampleF.start_ph === 2 && acidSampleF.colour === "красный" && acidSampleF.answer === "acid",
    "F1-B4: проба кислоты — pH 2, лакмус красный, среда кислая"
  );
  ok(
    afterBaseF && afterBaseF.start_ph === 7 && afterBaseF.colour === "фиолетовый" && afterBaseF.answer === "neutral",
    "F1-B4: раствор после щёлочи — pH 7, лакмус фиолетовый, среда нейтральная"
  );

  const phaseF5 = (phasesF[4] && phasesF[4].task) || {};
  ok(phaseF5.mode === "order", "F1-B5: M4/order");
  ok(
    Array.isArray(phaseF5.answer) && orderMatches(phaseF5.answer, ["settle", "filter", "distill"]),
    "F1-B5: порядок разделения — отстаивание → фильтрование → перегонка"
  );
  ok(Array.isArray(phaseF5.stations) && phaseF5.stations.length >= 3, "F1-B5: меньше трёх станций разделения");

  ok(
    bossF.comic && typeof bossF.comic.text === "string" && bossF.comic.text.length > 0 && typeof bossF.comic.hint === "string" && bossF.comic.hint.length > 0,
    "F1: на нуле — комичная сцена и обязательная подсказка"
  );
  ok(
    typeof bossF.victory === "string" && bossF.victory.includes("Весы встали") && bossF.victory.includes("страниц"),
    "F1: победа — Весы встали, страницы вернулись"
  );

  const choiceF = bossF.choice || {};
  ok(typeof choiceF.prompt === "string" && choiceF.prompt.length > 0, "F1: у финального выбора нет вопроса");
  ok(typeof choiceF.intro === "string" && choiceF.intro.length > 0, "F1: у финального выбора нет вступления");
  ok(
    typeof choiceF.collectiveNote === "string" && choiceF.collectiveNote.length > 0,
    "F1: у финального выбора нет коллективной пометки"
  );
  const optionsF = Array.isArray(choiceF.options) ? choiceF.options : [];
  ok(optionsF.length === 3, "F1: в финальном выборе ровно три варианта");
  ok(
    optionsF.every((option) => !Object.prototype.hasOwnProperty.call(option, "acceptable")),
    "F1: Весы встают во всех вариантах — у опций нет поля acceptable"
  );
  for (const option of optionsF) {
    ok(typeof option.text === "string" && option.text.length > 0, `F1: вариант ${option.id} без текста`);
    ok(typeof option.epilogue === "string" && option.epilogue.length > 0, `F1: вариант ${option.id} без эпилога`);
    ok(typeof option.finalLine === "string" && option.finalLine.length > 0, `F1: вариант ${option.id} без финальной реплики`);
  }

  const epilogueF = bossF.epilogue || {};
  const lakeF = epilogueF.lake;
  ok(Boolean(lakeF) && typeof lakeF === "object" && !Array.isArray(lakeF), "F1: эпилог озера должен быть объектом");
  ok(
    lakeF &&
      typeof lakeF.ozone === "string" && lakeF.ozone.length > 0 &&
      typeof lakeF.chlorine === "string" && lakeF.chlorine.length > 0 &&
      typeof lakeF.uv === "string" && lakeF.uv.length > 0,
    "F1: эпилог озера выбирается по методу обеззараживания — озон, хлор, УФ"
  );
  const postCreditsF = Array.isArray(epilogueF.postCredits) ? epilogueF.postCredits : [];
  ok(postCreditsF.length >= 1, "F1: нет посттитров");
  for (const record of postCreditsF) {
    ok(typeof record.speaker === "string" && record.speaker.length > 0, "F1: посттитры без говорящего");
    ok(typeof record.text === "string" && record.text.length > 0, "F1: посттитры без реплики");
  }

  ok(f1.rewards && f1.rewards.rank === "Хранитель Кодекса", "F1: ранг Хранитель Кодекса");
  ok(f1.rewards && f1.rewards.sparks === 3, "F1: искры за финал +3");
  ok(f1.rewards && f1.rewards.item === null, "F1: у финала нет предмета-награды");
  ok(
    Array.isArray(f1.codex) &&
      sameSet(f1.codex, ["water", "equation", "oxygen", "neutralization"]) &&
      f1.codex.length === 4,
    "F1: в Кодексе узла water, equation, oxygen, neutralization"
  );
}

/* ---------- Кодекс: 16 новых статей связаны с узлами ---------- */

const codexNodeLinks = {
  P0: ["experiment", "safety"],
  P1: ["properties_of_substances"],
  P2: ["pure_substance", "mixture_types", "solution"],
  P3: ["labware"],
  I4: ["composition"],
  I6: ["valency_table"],
  II1: ["reaction"],
  II4: ["balancing_algorithm"],
  III4: ["oxide_names"],
  IV1: ["hydrogen_properties"],
  IV3: ["indicator"],
  IV5: ["substitution", "salt_names"]
};

for (const [nodeId, articleIds] of Object.entries(codexNodeLinks)) {
  const linkedNode = parseJSON(`content/nodes/${nodeId}.json`);
  for (const articleId of articleIds) {
    ok(
      Boolean(linkedNode) && (linkedNode.codex || []).includes(articleId),
      `${nodeId}: в Кодексе узла есть ${articleId}`
    );
  }
}

/* ---------- диалоги Финала ---------- */

for (const id of finaleNodeIds) {
  const dialogue = finaleDialogues[id];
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

/* ---------- Финал: маркеры и цепочка загрузки ---------- */

ok(mainActSource.includes("createBalanceBoss"), "main.js: финальный босс равновесия не подключён");
ok(bossActSource.includes("export function createBalanceBoss"), "boss.js: нет createBalanceBoss");

try {
  validateContent({
    act: finale,
    nodes: finaleNodeIds.map((id) => finaleNodes[id]),
    dialogues: finaleNodeIds.map((id) => finaleDialogues[id]),
    codex
  });
  ok(true, "finale: validateContent без ошибок");
} catch (error) {
  ok(false, `finale: validateContent — ${error.message}`);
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
  ok(articles.length === 60, `Кодекс: должно быть ровно 60 статей (сейчас ${articles.length})`);
  for (const id of [
    "atom",
    "element",
    "symbol",
    "periodic",
    "Ar",
    "molecule",
    "simple_substance",
    "complex_substance",
    "formula",
    "index",
    "Mr",
    "valency",
    "phenomena",
    "signs",
    "conservation",
    "equation",
    "coefficient",
    "air",
    "oxygen",
    "combustion",
    "oxidation",
    "oxides",
    "gas",
    "apparatus",
    "hydrogen",
    "reduction",
    "acids",
    "acid+metal",
    "salts",
    "water",
    "water_properties",
    "water_cycle",
    "bases",
    "alkali",
    "hydroxyl_group",
    "neutralization",
    "ecology",
    "water_treatment",
    "properties_of_substances",
    "experiment",
    "safety",
    "pure_substance",
    "mixture_types",
    "solution",
    "composition",
    "reaction",
    "indicator",
    "labware",
    "valency_table",
    "balancing_algorithm",
    "oxide_names",
    "hydrogen_properties",
    "substitution",
    "salt_names"
  ]) {
    ok(ids.includes(id), `Кодекс: нет статьи ${id}`);
  }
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

/* ---------- формулы, состав, партия (M15) ---------- */

ok(parseFormula("H2SO4").H === 2 && parseFormula("H2SO4").S === 1 && parseFormula("H2SO4").O === 4, "rules: parseFormula читает H2SO4");
ok(parseFormula("Al2O3").Al === 2 && parseFormula("Al2O3").O === 3, "rules: parseFormula читает Al2O3");
ok(formatFormula("H2SO4") === "H₂SO₄", "rules: formatFormula делает нижние индексы H₂SO₄");
ok(formatFormula("Al2O3") === "Al₂O₃", "rules: formatFormula делает Al₂O₃");
ok(
  compositionMatches([{ symbol: "H", count: 2 }, { symbol: "O", count: 1 }], "H2O"),
  "rules: compositionMatches собирает H2O"
);
ok(
  !compositionMatches([{ symbol: "H", count: 3 }, { symbol: "O", count: 1 }], "H2O"),
  "rules: compositionMatches ловит лишний атом H"
);
ok(
  compositionMatches([{ symbol: "Al", count: 2 }, { symbol: "O", count: 3 }], { Al: 2, O: 3 }),
  "rules: compositionMatches принимает объект состава"
);

ok(typeof phasePlayer === "function", "rules: нет phasePlayer");
ok(phasePlayer(0, 3) === 0 && phasePlayer(1, 3) === 1, "rules: phasePlayer отдаёт фазу активному игроку");
ok(phasePlayer(3, 3) === 0 && phasePlayer(4, 3) === 1, "rules: phasePlayer раздаёт фазы по кругу партии");
ok(phasePlayer(2, 0) === 0, "rules: phasePlayer не делит на ноль");
ok(typeof nextActive === "function", "rules: нет nextActive");
ok(nextActive(0, 3) === 1 && nextActive(2, 3) === 0, "rules: nextActive передаёт ход по кругу");
ok(nextActive(0, 1) === 0, "rules: nextActive с одним игроком остаётся на нём");

ok(typeof renderPartyBar === "function", "party.js: нет renderPartyBar");
const partySource = read("js/engine/party.js");
ok(partySource.includes("is-active"), "party.js: активный игрок не подсвечивается");
ok(partySource.includes("party-help"), "party.js: нет кнопки «Помочь»");
ok(partySource.includes("жетоны"), "party.js: не показываются жетоны помощи");

/* ---------- маркеры логики ---------- */

const markers = {
  "js/engine/scene.js": ["sceneData", "hotspots", "is-found", "aria-pressed", "required"],
  "js/engine/dialogue.js": ["lines", "dialogueDone", "onComplete", "К задаче"],
  "js/engine/save.js": ["localStorage", "version", "migrate", "reset"],
  "js/engine/rules.js": [
    "massFraction",
    "isMassCorrect",
    "orderMatches",
    "nextFoam",
    "starsFor",
    "sameSet",
    "phasePlayer",
    "nextActive",
    "compositionMatches",
    "formatFormula",
    "parseFormula"
  ],
  "js/engine/content.js": [
    "loadActIndex",
    "loadAct",
    "loadNodes",
    "loadDialogues",
    "loadCodex",
    "validateContent",
    "validateBalanceTask",
    "validateEquationItem",
    "M10",
    "M11",
    "validateApparatusTask"
  ],
  "js/engine/map.js": ["isNodeUnlocked", "map-stars", "renderHub"],
  "js/engine/codex.js": ["codex-card", "is-locked", "is-open"],
  "js/engine/boss.js": ["nextFoam", "foam-fill", "comic", "orderMatches", "createAshBoss", "ash", "phaseWord"],
  "js/engine/tasks/m9-signs.js": ["createSignsTask", "createM9Task", "testsPerJar", "getTests", "runTest", "observations", "evidenceCells"],
  "js/engine/tasks/m10-balance.js": ["createBalanceTask", "equationSides", "coefficientOf", "createEquations"],
  "js/engine/tasks/m1-sort.js": ["applyLabel", "renderReport", "answer", "conclusion-wrong"],
  "js/engine/tasks/m1-classify.js": ["card-grid", "trap", "is-placed"],
  "js/engine/tasks/m0-compose.js": ["sameSet", "compose-item", "Проверить"],
  "js/engine/tasks/quiz.js": ["quiz-option", "correct", "is-ok"],
  "js/engine/tasks/m2-lens.js": ["×1000", "particles", "lens-stage", "classify"],
  "js/engine/tasks/m3-mass.js": ["isMassCorrect", "mass-slider", "massFraction"],
  "js/engine/tasks/m4-pipeline.js": ["station-chain", "station-btn", "orderMatches", "components"],
  "js/engine/tasks/m1-match.js": ["match-grid", "match-card", "match-slot", "aria-pressed"],
  "js/engine/tasks/m0-spot.js": ["spot-grid", "spot-cell", "is-found", "target"],
  "js/engine/tasks/formula-builder.js": [
    "compositionMatches",
    "compositionDelta",
    "formula-palette",
    "formula-target",
    "parseFormula"
  ],
  "js/engine/tasks/m5-formula.js": ["createBuildChallenge", "createReadChallenge", "partsFromFormula"],
  "js/engine/tasks/m6-atoms.js": ["atom-pool", "atom-chain", "pair-list", "ar"],
  "js/engine/tasks/m7-mr.js": ["mr-input", "atom-pool", "atom-chain", "parseFormula"],
  "js/engine/tasks/m8-valency.js": ["valency-btn", "romanValency"],
  "js/engine/tasks/m11-apparatus.js": [
    "createApparatusTask",
    "station-pool",
    "station-chain",
    "orderMatches",
    "sameSet",
    "Инструкция Риты"
  ],
  "js/engine/boss-void.js": ["createVoidBoss", "is-void", "nextFoam", "comic"],
  "js/engine/party.js": ["renderPartyBar", "party-chip", "is-active", "onHelp"],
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
    "renderCodex",
    "loadActIndex",
    "createVoidBoss",
    "renderPartyBar",
    "phasePlayer",
    "nextActive",
    "createM9Task",
    "createBalanceTask",
    "createChaosBoss",
    "createApparatusTask",
    "createAshBoss",
    "createAudioEngine"
  ]
};

for (const [name, list] of Object.entries(markers)) {
  const source = read(name);
  for (const marker of list) {
    ok(source.includes(marker), `${name}: не найден маркер «${marker}»`);
  }
}

/* ---------- результат узла: активность акта и финал ---------- */

const mainSource = read("js/main.js");
ok(mainSource.includes("nextStepLabel"), "main.js: результат узла не считает следующий шаг динамически");
ok(mainSource.includes("анонс откроется на карте"), "main.js: нет текста анонса будущего акта");
ok(mainSource.includes("уже на карте"), "main.js: нет текста для уже загруженного следующего акта");
ok(mainSource.includes("Кампания пройдена"), "main.js: после финала нет завершения кампании");
ok(
  !mainSource.includes("Акт II — анонс откроется на карте"),
  "main.js: результат всё ещё зашивает анонс Акта II"
);
ok(
  mainSource.includes("actIndex.upcoming") && mainSource.includes("afterNode"),
  "main.js: анонс акта не опирается на upcoming/afterNode"
);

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
ok(read("js/engine/save.js").includes("SAVE_VERSION = 4"), "save.js: версия сейва должна быть 4");
ok(SAVE_VERSION === 4, "save.js: SAVE_VERSION должен быть 4");
ok(js.includes("save.load"), "main.js: сейв не загружается при старте");
ok(js.includes("save.reset"), "main.js: нет сброса сейва");
ok(js.includes("state.codex") && js.includes("state.inventory"), "main.js: сейв не хранит Кодекс/инвентарь");
ok(js.includes("state.sparks"), "main.js: сейв не хранит искры");

/* ---------- PWA: манифест, иконки, service worker, установка ---------- */

const manifest = parseJSON("manifest.webmanifest");
ok(Boolean(manifest), "manifest.webmanifest: файл не читается как JSON");

if (manifest) {
  ok(typeof manifest.name === "string" && manifest.name.length > 3, "manifest: нет name");
  ok(
    typeof manifest.short_name === "string" && manifest.short_name.length > 0 && manifest.short_name.length <= 12,
    "manifest: short_name пустой или длиннее 12 символов"
  );
  ok(manifest.lang === "ru", "manifest: lang должен быть ru");
  ok(manifest.start_url === "./", "manifest: start_url должен быть \"./\"");
  ok(manifest.scope === "./", "manifest: scope должен быть \"./\"");
  ok(manifest.display === "standalone", "manifest: display должен быть standalone");
  ok(/^#[0-9a-f]{6}$/i.test(manifest.theme_color || ""), "manifest: theme_color должен быть hex");
  ok(/^#[0-9a-f]{6}$/i.test(manifest.background_color || ""), "manifest: background_color должен быть hex");
  ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, "manifest: меньше 3 иконок");

  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  const purposeOf = (icon) => String(icon.purpose || "any").split(/\s+/);

  function findIcon(size, purpose) {
    return icons.find(
      (icon) => icon.sizes === `${size}x${size}` && purposeOf(icon).includes(purpose)
    );
  }

  for (const size of [192, 512]) {
    const icon = findIcon(size, "any");
    ok(Boolean(icon), `manifest: нет иконки ${size}×${size} с purpose=any`);
    if (icon) {
      ok(icon.type === "image/png", `manifest: иконка ${size} должна быть image/png`);
    }
  }
  const maskable = findIcon(512, "maskable");
  ok(Boolean(maskable), "manifest: нет maskable-иконки 512×512");

  for (const icon of icons) {
    ok(typeof icon.src === "string" && icon.src.length > 0, "manifest: иконка без src");
    if (typeof icon.src !== "string") continue;
    ok(has(icon.src), `manifest: нет файла иконки ${icon.src}`);
    const dims = pngSize(icon.src);
    ok(Boolean(dims), `manifest: ${icon.src} не является PNG`);
    const declared = /^(\d+)x(\d+)$/.exec(icon.sizes || "");
    if (dims && declared) {
      ok(
        dims.width === Number(declared[1]) && dims.height === Number(declared[2]),
        `manifest: ${icon.src} — ${dims.width}×${dims.height}, а заявлено ${icon.sizes}`
      );
    }
  }

  const appleTouch = pngSize("assets/icons/apple-touch-icon-180.png");
  ok(Boolean(appleTouch), "нет apple-touch-icon-180.png");
  ok(
    appleTouch && appleTouch.width === 180 && appleTouch.height === 180,
    "apple-touch-icon-180.png должен быть 180×180"
  );
}

ok(html.includes('rel="manifest" href="manifest.webmanifest"'), "index.html: нет ссылки на manifest");
ok(/<meta name="theme-color" content="#[0-9a-f]{6}">/i.test(html), "index.html: нет theme-color");
ok(html.includes('rel="apple-touch-icon"'), "index.html: нет apple-touch-icon");
ok(html.includes("viewport-fit=cover"), "index.html: viewport без viewport-fit=cover (safe-area)");
ok(/<script type="module" src="js\/pwa\.js">/.test(html), "index.html: не подключён js/pwa.js");
for (const id of ["pwaInstall", "pwaUpdate", "netStatus", "btnPwaInstall", "btnPwaUpdate"]) {
  ok(html.includes(`id="${id}"`), `index.html: нет id="${id}"`);
}

const sw = read("sw.js");
ok(/const VERSION = "[^"]+"/.test(sw), "sw.js: нет версии кэша");
ok(sw.includes("-shell-${VERSION}") && sw.includes("-content-${VERSION}"), "sw.js: нет версионированных кэшей оболочки/контента");
ok(sw.includes("skipWaiting"), "sw.js: нет skipWaiting для обновления");
ok(sw.includes("clients.claim"), "sw.js: нет clientsClaim");
ok(sw.includes("SKIP_WAITING"), "sw.js: нет сообщения SKIP_WAITING");
ok(sw.includes("caches.delete"), "sw.js: старые кэши не удаляются");
ok(sw.includes("addAll"), "sw.js: нет precache через cache.addAll");
ok(/cacheFirst/.test(sw), "sw.js: нет cache-first для оболочки");
ok(/staleWhileRevalidate/.test(sw), "sw.js: нет stale-while-revalidate для контента");
ok(/request\.mode === "navigate"/.test(sw), "sw.js: навигация не обрабатывается отдельно");

function parsePrecache(name) {
  const match = sw.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  if (!match) return [];
  return [...match[1].matchAll(/"([^"]+)"/g)].map((entry) => entry[1]);
}

const precacheShell = parsePrecache("PRECACHE_SHELL");
const precacheContent = parsePrecache("PRECACHE_CONTENT");
const allPrecache = [...precacheShell, ...precacheContent];
const normalizeEntry = (entry) => (entry === "./" ? "index.html" : entry.replace(/^\.\//, ""));
const precached = new Set(allPrecache.map(normalizeEntry));

ok(precacheShell.length >= 30, "sw.js: оболочка в precache меньше 30 файлов");
ok(precacheContent.length >= 25, "sw.js: контент в precache меньше 25 файлов");
ok(precached.has("index.html"), "sw.js: в precache нет index.html");
ok(precached.has("manifest.webmanifest"), "sw.js: в precache нет manifest.webmanifest");
ok(precached.has("css/base.css"), "sw.js: в precache нет css/base.css");
ok(precached.has("content/codex.json"), "sw.js: в precache нет content/codex.json");
for (const actFile of ["prologue", "act1", "act2", "act3", "act4", "act5", "finale"]) {
  ok(precached.has(`content/acts/${actFile}.json`), `sw.js: в precache нет content/acts/${actFile}.json`);
}
for (const path of files.filter((name) => name.endsWith(".js") && name !== "sw.js")) {
  ok(precached.has(path), `sw.js: в precache нет ${path}`);
}
for (const id of [...nodeIds, ...actNodeIds, ...act2NodeIds, ...act3NodeIds, ...act4NodeIds, ...act5NodeIds, ...finaleNodeIds]) {
  ok(precached.has(`content/nodes/${id}.json`), `sw.js: в precache нет узла ${id}`);
  ok(precached.has(`content/dialogues/${id}.json`), `sw.js: в precache нет диалога ${id}`);
}
for (const icon of ["icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon-180.png"]) {
  ok(precached.has(`assets/icons/${icon}`), `sw.js: в precache нет иконки ${icon}`);
}
for (const entry of allPrecache) {
  ok(has(normalizeEntry(entry)), `sw.js: precache ссылается на отсутствующий файл ${entry}`);
}

const pwa = read("js/pwa.js");
for (const marker of [
  "serviceWorker",
  "beforeinstallprompt",
  "btnPwaInstall",
  "btnPwaUpdate",
  "SKIP_WAITING",
  "controllerchange",
  "navigator.onLine",
  "addEventListener(\"offline\"",
  "addEventListener(\"online\""
]) {
  ok(pwa.includes(marker), `js/pwa.js: не найден маркер «${marker}»`);
}
ok(/catch \(error\)/.test(pwa), "js/pwa.js: ошибки SW не перехватываются");

ok(css.includes(".pwa-banner"), "css/base.css: нет стилей install-баннера");
ok(css.includes(".net-status"), "css/base.css: нет стилей офлайн-плашки");
ok(css.includes("env(safe-area-inset"), "css/base.css: не учтён safe-area-inset");
ok(/\.pwa-banner \.btn\{[^}]*min-height:48px/.test(css), "css/base.css: у кнопок баннера нет тач-цели 48px");

/* баннер центрируется автоотступами: animation fade-in заканчивается transform:none
   и перезаписывает любой translateX(-50%), из-за чего баннер уезжал за правый край */
const bannerRules = [...css.matchAll(/\.pwa-banner\{([^}]*)\}/g)].map((match) => match[1]);
ok(bannerRules.length > 0, "css/base.css: нет правила .pwa-banner");
const bannerBase = bannerRules[0] || "";
const bannerNarrow = bannerRules.find((rule) => /100% - 16px/.test(rule)) || bannerBase;

ok(!/transform\s*:/.test(bannerBase), "css/base.css: .pwa-banner центрируется через transform — его перезаписывает анимация fade-in");
ok(!/translateX/.test(bannerBase), "css/base.css: .pwa-banner использует translateX — анимация fade-in его сбрасывает");
ok(
  /left\s*:\s*0/.test(bannerBase) && /right\s*:\s*0/.test(bannerBase),
  "css/base.css: .pwa-banner не растянут на left:0/right:0"
);
ok(
  /margin\s*:[^;]*auto/.test(bannerBase) || /margin-inline\s*:[^;]*auto/.test(bannerBase),
  "css/base.css: .pwa-banner не центрируется auto-отступами"
);
ok(/flex-wrap\s*:\s*wrap/.test(bannerBase), "css/base.css: .pwa-banner без flex-wrap — кнопки не перенесутся");
ok(/animation\s*:\s*fade-in/.test(bannerBase), "css/base.css: у .pwa-banner пропала анимация появления");

function bannerWidth(rule, viewport) {
  const capped = /width\s*:\s*min\(\s*(\d+)px\s*,\s*calc\(100%\s*-\s*(\d+)px\)\s*\)/.exec(rule);
  if (capped) return Math.min(Number(capped[1]), viewport - Number(capped[2]));
  const fluid = /width\s*:\s*calc\(100%\s*-\s*(\d+)px\)/.exec(rule);
  if (fluid) return viewport - Number(fluid[1]);
  return NaN;
}

for (const viewport of [390, 1280]) {
  const rule = viewport <= 520 ? bannerNarrow : bannerBase;
  const width = bannerWidth(rule, viewport);
  ok(
    Number.isFinite(width) && width > 0 && width <= viewport - 16,
    `css/base.css: баннер не влезает в ${viewport}px (ширина ${width})`
  );
  const side = (viewport - width) / 2;
  ok(side >= 8, `css/base.css: баннер ${width}px на ${viewport}px — поля по краям ${side}px < 8px`);
}

for (const id of ["btnPwaInstall", "btnPwaLater", "btnPwaUpdate", "btnPwaDismiss"]) {
  const button = new RegExp(`<button id="${id}" class="[^"]*btn[^"]*"`).test(html);
  ok(button, `index.html: кнопка ${id} без класса btn (тач-цель 48px)`);
}

/* ---------- звуковые cue: table, scales, steam, almost + safety-заметка шапки ---------- */

ok(
  mainSource.includes('playSfx("table")'),
  "main.js: реплика Периодика в диалоге не зовёт cue table"
);
ok(
  mainSource.includes("renderSafetyNote"),
  "main.js: нет renderSafetyNote для node.safety в шапке урока/босса"
);
const m10BalanceSource = read("js/engine/tasks/m10-balance.js");
ok(
  m10BalanceSource.includes('sfx("scales")'),
  "m10-balance: верный ответ режима weigh не зовёт cue scales"
);
const m12TitrationSource = read("js/engine/tasks/m12-titration.js");
ok(
  m12TitrationSource.includes('sfx("steam")'),
  "m12-titration: сброс раствора не зовёт cue steam"
);
ok(
  m12TitrationSource.includes('sfx("almost")'),
  "m12-titration: перелёт не зовёт cue almost"
);
const audioSource = read("js/engine/audio.js");
for (const cue of ["scales:", "steam:", "table:", "almost:"]) {
  ok(audioSource.includes(cue), `audio.js: нет реализации cue ${cue}`);
}

/* ---------- боссы: sfx-хук и проброс cue из m12 ---------- */

const bossSource = read("js/engine/boss.js");
ok(
  bossSource.includes("cue: options.cue"),
  "boss.js: обёртки handleError не пробрасывают cue (almost в боссе глохнет)"
);
ok(
  bossSource.includes("sfx = noop"),
  "boss.js: фабрики боссов не принимают sfx-хук"
);
const bossVoidSource = read("js/engine/boss-void.js");
ok(
  bossVoidSource.includes("cue: options.cue"),
  "boss-void.js: обёртка handleError не пробрасывает cue"
);
ok(
  bossVoidSource.includes("sfx = noop"),
  "boss-void.js: фабрика createVoidBoss не принимает sfx-хук"
);
const initBossSource = mainSource.slice(
  mainSource.indexOf("function initBoss"),
  mainSource.indexOf("function handleBossPhase")
);
ok(
  initBossSource.includes("sfx: (name) => audio.playSfx(name)"),
  "main.js: initBoss не передаёт sfx-хук в фабрики боссов"
);

/* ---------- снята дев-рамка интерфейса ---------- */

ok(html.includes("Обучающая RPG · химия, 7 класс"), "index.html: бровь титульника не обновлена");
ok(!html.includes("P0–I7"), "index.html: остался устаревший диапазон P0–I7");
ok(html.includes("Обследование сцены") && !html.includes("M0 · Обследование"), "index.html: в шапке сцены остался код механики");
ok(!html.includes("M9 + M1"), "index.html: в шапке расследования остались коды механик");
ok(!html.includes("P4 · босс · M2 + M4"), "index.html: в шапке босса остались коды механик");
ok(html.includes("P4 · Испытание"), "index.html: бровь босса не обновлена");
ok(html.includes("Обучающая игра по химии · 7 класс"), "index.html: футер не обновлён");
ok(!html.includes("движок M0–M9") && !html.includes("контент из JSON"), "index.html: остался служебный футер");
ok(!mainSource.includes("· босс ·"), "main.js: бровь босса всё ещё показывает служебные коды");
ok(mainSource.includes("${node.id} · Испытание"), "main.js: бровь босса не переведена на «Испытание»");

ok(html.includes('id="partyHeading"') && html.includes("Новый герой"), "index.html: нет заголовка «Новый герой»");
ok(/<details id="partyMore"[^>]*>/.test(html) && !/<details id="partyMore"[^>]*\bopen\b/.test(html), "index.html: блок партии не свёрнут по умолчанию");
ok(html.includes("Начать приключение"), "index.html: кнопка старта не обновлена");
ok(mainSource.includes("Как зовут героя?"), "main.js: вопрос об имени героя не обновлён");
ok(mainSource.includes('count > 1 ? "Отряд героев" : "Новый герой"'), "main.js: динамический заголовок партии не подключён");

ok(mainSource.includes("themeTitle"), "main.js: чип музыки не использует человеческое название темы");
ok(mainSource.includes('replaceAll("{{hero}}", heroName)'), "main.js: подстановка имени героя в диалогах не подключена");
ok(audioSource.includes("export function themeTitle"), "audio.js: нет экспорта themeTitle");
ok(audioSource.includes("title:"), "audio.js: у тем нет человеческих названий");
for (const title of ["Ворота Академии", "Зал элементов", "Полигон", "Кузницы", "Копи", "Храм", "Финал"]) {
  ok(audioSource.includes(`title: "${title}"`), `audio.js: у темы нет названия «${title}»`);
}
ok(sw.includes('const VERSION = "2026-12-15.1"'), "sw.js: версия кэша не поднята до 2026-12-15.1");

const p0Dialogue = dialogues.P0;
const p0Lines = p0Dialogue && Array.isArray(p0Dialogue.lines) ? p0Dialogue.lines : [];
const heroLineIndex = p0Lines.findIndex(
  (line) => line.speaker === "hero" && String(line.text).includes("{{hero}}")
);
const questionIndex = p0Lines.findIndex(
  (line) => line.speaker === "master" && String(line.text).includes("как вас?")
);
const forgotIndex = p0Lines.findIndex(
  (line) => line.speaker === "cat" && String(line.text).includes("Он забыл имя")
);
ok(heroLineIndex >= 0, "P0-диалог: нет реплики героя с {{hero}}");
ok(
  questionIndex >= 0 && heroLineIndex === questionIndex + 1 && forgotIndex === heroLineIndex + 1,
  "P0-диалог: реплика героя должна стоять между вопросом Магистра и репликой кота"
);

/* ---------- итог ---------- */

if (failures.length) {
  console.error(`FAIL: ${failures.length} из ${checks} проверок`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`OK: ${checks} проверок пройдено`);
process.exit(0);

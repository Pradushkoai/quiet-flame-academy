// Точка входа: состояние, карта Пролога, сцены, диалоги, задачи и босс.
// P0 использует расследование (M9 + M1); P1–P3 — уроки; P4 — босс.

import {
  loadAct,
  loadNodes,
  loadDialogues,
  loadCodex,
  validateContent
} from "./engine/content.js";
import { createScene } from "./engine/scene.js";
import { createDialogue } from "./engine/dialogue.js";
import { createSave, SAVE_VERSION } from "./engine/save.js";
import { createSignsTask } from "./engine/tasks/m9-signs.js";
import { createLabelsTask, renderReport } from "./engine/tasks/m1-sort.js";
import { createClassifyTask } from "./engine/tasks/m1-classify.js";
import { createComposeTask } from "./engine/tasks/m0-compose.js";
import { createQuizTask } from "./engine/tasks/quiz.js";
import { createLensTask } from "./engine/tasks/m2-lens.js";
import { createMassTask } from "./engine/tasks/m3-mass.js";
import { createPipelineTask } from "./engine/tasks/m4-pipeline.js";
import { createBoss } from "./engine/boss.js";
import { renderMap, renderHub } from "./engine/map.js";
import { renderCodex } from "./engine/codex.js";
import { starsFor, clamp } from "./engine/rules.js";

const $ = (selector, root = document) => root.querySelector(selector);

const STORAGE_KEY = "quiet-flame-academy";
const SCREEN_NAMES = [
  "title",
  "map",
  "hub",
  "scene",
  "dialogue",
  "task",
  "report",
  "lesson",
  "boss",
  "result",
  "codex"
];

const ui = { selectedJar: null, selectedTool: null };
const save = createSave({ key: STORAGE_KEY, version: SAVE_VERSION });
const state = normalizeState(save.load());

let act = null;
let nodes = [];
let nodeById = new Map();
let dialogues = new Map();
let codexData = null;

let currentNode = null;
let nodeProgress = null;
let scene = null;
let dialogue = null;
let signs = null;
let labels = null;
let boss = null;
let taskModules = [];
let signedCount = 0;
let toastTimer = 0;
let saveWarned = false;
let codexReturn = null;
let hubApi = null;

/* ---------- состояние ---------- */

function emptyNodeProgress() {
  return {
    hotspots: [],
    dialogueDone: false,
    dialogueIndex: 0,
    tasks: {},
    completed: false,
    stars: 0,
    errors: 0,
    tests: {},
    labels: {}
  };
}

function emptyState() {
  return {
    version: SAVE_VERSION,
    profile: "party_1",
    mode: "solo",
    party: [],
    partySize: 1,
    activePlayer: 0,
    tokens: [],
    progress: {},
    codex: [],
    inventory: [],
    sparks: 0,
    rank: "Новичок",
    settings: { text: 1, motion: true, music: 0, sfx: 0 },
    updated: null
  };
}

function normalizeNodeProgress(raw) {
  const base = emptyNodeProgress();
  if (!raw || typeof raw !== "object") return base;

  const progress = { ...base, ...raw };
  progress.hotspots = Array.isArray(raw.hotspots)
    ? raw.hotspots.filter((id) => typeof id === "string")
    : [];
  progress.tasks = raw.tasks && typeof raw.tasks === "object" ? raw.tasks : {};
  progress.tests = raw.tests && typeof raw.tests === "object" ? raw.tests : {};
  progress.labels = raw.labels && typeof raw.labels === "object" ? raw.labels : {};
  progress.dialogueIndex = Number.isInteger(raw.dialogueIndex) ? Math.max(raw.dialogueIndex, 0) : 0;
  progress.dialogueDone = Boolean(raw.dialogueDone);
  progress.completed = Boolean(raw.completed);
  progress.stars = clamp(Number(raw.stars) || 0, 0, 3);
  progress.errors = Math.max(0, Number(raw.errors) || 0);
  return progress;
}

function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;

  const normalized = { ...base, ...raw };
  const rawProgress = raw.progress && typeof raw.progress === "object" ? raw.progress : {};
  normalized.progress = {};
  for (const [id, value] of Object.entries(rawProgress)) {
    normalized.progress[id] = normalizeNodeProgress(value);
  }

  normalized.party = Array.isArray(raw.party)
    ? raw.party.filter((member) => member && typeof member.name === "string")
    : [];
  normalized.partySize = clamp(Number(normalized.partySize) || 1, 1, 6);
  normalized.activePlayer = clamp(
    Number(normalized.activePlayer) || 0,
    0,
    Math.max(normalized.party.length - 1, 0)
  );
  normalized.tokens = Array.isArray(normalized.tokens) ? normalized.tokens : [];
  normalized.codex = Array.isArray(raw.codex)
    ? raw.codex.filter((id) => typeof id === "string")
    : [];
  normalized.inventory = Array.isArray(raw.inventory)
    ? raw.inventory.filter((id) => typeof id === "string")
    : [];
  normalized.sparks = Number.isFinite(raw.sparks) ? raw.sparks : 0;
  normalized.rank = typeof raw.rank === "string" && raw.rank ? raw.rank : "Новичок";
  return normalized;
}

function ensureNode(id) {
  if (!state.progress[id]) state.progress[id] = emptyNodeProgress();
  return state.progress[id];
}

function ensureTaskState(progress, id) {
  if (!progress.tasks[id] || typeof progress.tasks[id] !== "object") progress.tasks[id] = {};
  return progress.tasks[id];
}

function p0Node() {
  return nodeById.get("P0") || null;
}

/* ---------- сервисные ---------- */

function persist() {
  const saved = save.save(state);
  if (!saved && !saveWarned) {
    saveWarned = true;
    notify("Прогресс не сохраняется: localStorage недоступен. Игра продолжится без сейва.");
  }
  renderHud();
}

function notify(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3400);
}

function renderHud() {
  const sparks = $("#sparkCount");
  if (sparks) sparks.textContent = `искры: ${state.sparks}`;
  const music = $("#musicTag");
  if (music && act) {
    music.textContent = `♪ ${act.music}`;
    music.title = `Музыка: ${act.music} (плейсхолдер)`;
  }
}

function starsText(stars) {
  const filled = clamp(Number(stars) || 0, 0, 3);
  return "★".repeat(filled) + "☆".repeat(3 - filled);
}

function articleTerm(id) {
  if (!codexData) return "";
  const article = codexData.articles.find((item) => item.id === id);
  return article ? article.term : "";
}

/* ---------- экраны ---------- */

function showScreen(name) {
  for (const screenName of SCREEN_NAMES) {
    const section = $(`#screen-${screenName}`);
    if (section) section.hidden = screenName !== name;
  }
  document.body.dataset.screen = name;
  window.scrollTo(0, 0);
}

function showTitle() {
  renderContinue();
  showScreen("title");
}

function showMap() {
  renderMap({
    root: $("#mapBody"),
    act,
    nodes,
    progress: state.progress,
    onOpen: enterNode
  });
  const stats = $("#mapStats");
  if (stats) {
    const done = nodes.filter((node) => state.progress[node.id] && state.progress[node.id].completed).length;
    stats.textContent = `искры: ${state.sparks} · узлов: ${done} / ${nodes.length} · статей Кодекса: ${state.codex.length} · ранг: ${state.rank}`;
  }
  showScreen("map");
}

function showHub() {
  hubApi = renderHub({
    root: $("#hubBody"),
    state,
    onCodex: () => openCodex(showHub),
    onMap: showMap,
    onSave: manualSave,
    onReset: resetAll,
    onInventory: () => {
      if (hubApi) hubApi.showInventory();
    }
  });
  showScreen("hub");
}

function manualSave() {
  const saved = save.save(state);
  notify(saved ? "Сохранено." : "Сохранение недоступно: localStorage выключен.");
  renderHud();
}

function openCodex(returnFn) {
  codexReturn = typeof returnFn === "function" ? returnFn : showMap;
  renderCodex({
    root: $("#codexBody"),
    articles: codexData.articles,
    unlocked: state.codex,
    onBack: closeCodex
  });
  showScreen("codex");
}

function closeCodex() {
  const next = codexReturn || showMap;
  codexReturn = null;
  next();
}

/* ---------- вход в узел ---------- */

function allRequiredFound() {
  if (!currentNode || !nodeProgress) return false;
  const required = currentNode.sceneData.hotspots.filter((hotspot) => hotspot.required);
  return required.every((hotspot) => nodeProgress.hotspots.includes(hotspot.id));
}

function enterNode(node) {
  currentNode = node;
  nodeProgress = ensureNode(node.id);
  buildNodeUi(node);
  persist();

  if (nodeProgress.completed) {
    showNodeResult();
    return;
  }
  if (!allRequiredFound()) {
    showScene();
    return;
  }
  if (!nodeProgress.dialogueDone) {
    showDialogue();
    return;
  }
  showTasks();
}

function buildNodeUi(node) {
  $("#hotspots").replaceChildren();
  $("#sceneText").textContent = "Нажми на объект на сцене.";
  $("#sceneHeading").textContent = node.sceneData.title;
  scene = createScene({
    root: $("#hotspots"),
    countEl: $("#hotspotCount"),
    textEl: $("#sceneText"),
    goalEl: $("#sceneGoal"),
    button: $("#btnToDialogue"),
    node,
    state: nodeProgress,
    onChange: () => persist()
  });

  resetDialogueButtons();
  dialogue = createDialogue({
    els: {
      portrait: $("#portrait"),
      speaker: $("#speaker"),
      line: $("#line"),
      progress: $("#dialogueProgress"),
      next: $("#btnNext"),
      skip: $("#btnSkipDialogue")
    },
    data: dialogues.get(node.dialogue),
    state: nodeProgress,
    onChange: () => persist(),
    onComplete: onDialogueComplete
  });
  $("#dialogueEyebrow").textContent = `${node.id} · Диалог`;

  ui.selectedJar = null;
  ui.selectedTool = null;
  signedCount = node.id === "P0" ? Object.keys(nodeProgress.labels).length : 0;

  $("#taskBody").replaceChildren();
  $("#bossBody").replaceChildren();

  if (node.id === "P0") initP0Tasks();
  else if (node.type === "boss") initBoss(node);
  else initGenericTasks(node);
}

function resetDialogueButtons() {
  for (const id of ["btnNext", "btnSkipDialogue"]) {
    const old = document.getElementById(id);
    if (!old) continue;
    const clone = old.cloneNode(true);
    old.replaceWith(clone);
  }
}

function updateSceneArt() {
  if (!currentNode) return;
  const isP0 = currentNode.id === "P0";
  const art = $("#sceneArt");
  const placeholder = $("#sceneArtPlaceholder");
  if (art) art.hidden = !isP0;
  if (placeholder) placeholder.hidden = isP0;
  if (isP0) return;
  const icons = { P1: "🏫", P2: "🍲", P3: "⚗", P4: "🍽" };
  $("#scenePlaceholderIcon").textContent = icons[currentNode.id] || "⚗";
  $("#scenePlaceholderTitle").textContent = currentNode.sceneData.title;
}

function showScene() {
  if (scene) scene.refresh();
  updateSceneArt();
  showScreen("scene");
}

function showDialogue() {
  if (dialogue) dialogue.render();
  showScreen("dialogue");
}

function showTasks() {
  if (!currentNode) return;
  if (currentNode.id === "P0") showTask();
  else if (currentNode.type === "boss") showBoss();
  else showLesson();
}

function onDialogueComplete() {
  persist();
  showTasks();
}

/* ---------- P0: расследование ---------- */

function taskT1() {
  return p0Node().taskData["P0-T1"];
}

function taskT2() {
  return p0Node().taskData["P0-T2"];
}

function taskT3() {
  return p0Node().taskData["P0-T3"];
}

function allLabelsCorrect() {
  const answer = taskT3().answer;
  return taskT2().jars.every((jar) => nodeProgress.labels[jar.id] === answer[jar.id]);
}

function countTests() {
  return taskT2().jars.reduce((sum, jar) => {
    const tests = nodeProgress.tests[jar.id];
    return sum + (Array.isArray(tests) ? tests.length : 0);
  }, 0);
}

function initP0Tasks() {
  const t2 = taskT2();
  const t3 = taskT3();

  signs = createSignsTask({
    jarsEl: $("#jars"),
    toolsEl: $("#tools"),
    evidenceBody: $("#evidenceBody"),
    task: t2,
    state: nodeProgress,
    ui,
    substances: t3.substances,
    answer: t3.answer,
    notify,
    onChange: handleP0Change,
    onSelect: () => {
      if (labels) labels.render();
    }
  });

  labels = createLabelsTask({
    root: $("#labels"),
    targetEl: $("#labelTarget"),
    task: t3,
    jars: t2.jars,
    testsPerJar: t2.testsPerJar,
    state: nodeProgress,
    ui,
    notify,
    onChange: handleP0Change
  });
}

function showTask() {
  if (signs) signs.refresh();
  if (labels) labels.render();
  updateP0Progress();
  showScreen("task");
}

function updateP0Progress() {
  const t2 = taskT2();
  const jars = t2.jars;
  const labelsCount = Object.keys(nodeProgress.labels).length;
  const tests = countTests();
  $("#progressText").textContent = `тесты ${tests}/${jars.length * t2.testsPerJar} · ярлыки ${labelsCount}/${jars.length}`;
  $("#btnOpenReport").hidden = labelsCount < jars.length;
}

function handleP0Change(change) {
  if (change && change.type === "label" && change.correct === false) {
    nodeProgress.errors += 1;
  }
  const total = taskT2().jars.length;
  if (signs) signs.refresh();
  if (labels) labels.render();
  updateP0Progress();
  persist();

  const now = Object.keys(nodeProgress.labels).length;
  const justSignedLast = now >= total && signedCount < total;
  signedCount = now;
  if (justSignedLast) showReport();
}

function showReport() {
  const t2 = taskT2();
  const t3 = taskT3();
  const mismatches = renderReport({
    container: $("#reportTable"),
    jars: t2.jars,
    tools: t2.tools,
    task: t3,
    state: nodeProgress
  });

  const status = $("#reportStatus");
  const done = $("#btnDone");
  if (mismatches.length) {
    status.textContent = `Есть расхождения: ${mismatches.map((jar) => jar.label).join(", ")}. Сверь таблицу улик и подпиши снова — ошибка не блокирует.`;
    status.classList.remove("is-ok");
    status.classList.add("is-warn");
    done.hidden = true;
  } else {
    status.textContent = "Все банки подписаны по данным. Дело можно закрывать.";
    status.classList.remove("is-warn");
    status.classList.add("is-ok");
    done.hidden = false;
  }

  showScreen("report");
}

function showP0Hint() {
  const t2 = taskT2();
  const hints = t2.hints || {};
  const tests = countTests();

  if (tests === 0) {
    notify(hints.nudge || "Выбери банку, затем инструмент.");
    return;
  }

  const waterTool = t2.tools.find((tool) => tool.field === "water");
  const dissolved = waterTool
    ? t2.jars.filter((jar) => {
        const used = Array.isArray(nodeProgress.tests[jar.id]) ? nodeProgress.tests[jar.id] : [];
        return used.includes(waterTool.id) && jar.observations.water === "растворяется";
      })
    : [];

  if (dissolved.length >= 2 && hints.solution) {
    notify(hints.solution);
    return;
  }
  notify(hints.rule || "Сверь таблицу улик: двух признаков достаточно для вывода.");
}

function resetP0Task() {
  nodeProgress.tests = {};
  nodeProgress.labels = {};
  nodeProgress.completed = false;
  ui.selectedJar = null;
  signedCount = 0;

  if (signs) signs.refresh();
  if (labels) labels.render();
  updateP0Progress();
  persist();
  notify("Задача сброшена: тесты и ярлыки очищены.");
}

function completeP0() {
  if (!allLabelsCorrect()) {
    showReport();
    return;
  }
  completeNode();
}

/* ---------- P1–P3: уроки ---------- */

function initGenericTasks(node) {
  const body = $("#taskBody");
  body.replaceChildren();
  taskModules = [];

  for (const taskId of node.tasks) {
    const task = node.taskData[taskId];
    if (!task) continue;
    const taskState = ensureTaskState(nodeProgress, taskId);
    const section = document.createElement("section");
    section.className = "panel task-panel";
    section.id = `task-${taskId}`;
    body.append(section);
    const module = createTaskModule(task, taskState, section);
    taskModules.push({ taskId, module });
  }

  updateLessonProgress();
}

function createTaskModule(task, taskState, root) {
  const common = {
    root,
    task,
    state: taskState,
    notify,
    onChange: handleGenericChange,
    onError: handleError
  };

  switch (task.mechanic) {
    case "M1":
      return createClassifyTask(common);
    case "M0":
      return createComposeTask(common);
    case "quiz":
      return createQuizTask(common);
    case "M2":
      return createLensTask(common);
    case "M3":
      return createMassTask(common);
    case "M4":
      return createPipelineTask(common);
    default:
      throw new Error(`неизвестная механика задачи ${task.id}: ${task.mechanic}`);
  }
}

function showLesson() {
  const node = currentNode;
  $("#lessonEyebrow").textContent = `${node.id} · ${node.section || ""}`.trim();
  $("#lessonTitle").textContent = node.title;
  updateLessonProgress();
  showScreen("lesson");
}

function updateLessonProgress() {
  const total = taskModules.length;
  const solved = taskModules.filter((entry) => entry.module.isSolved()).length;
  const line = $("#lessonProgress");
  if (line) line.textContent = `заданий ${solved} / ${total}`;
}

function handleGenericChange() {
  persist();
  updateLessonProgress();
  checkLessonComplete();
}

function checkLessonComplete() {
  if (!nodeProgress || nodeProgress.completed) return;
  if (!taskModules.length) return;
  if (taskModules.every((entry) => entry.module.isSolved())) completeNode();
}

function handleError(message) {
  if (!nodeProgress) return;
  nodeProgress.errors += 1;
  notify(message);
  persist();
}

/* ---------- P4: босс ---------- */

function initBoss(node) {
  boss = createBoss({
    root: $("#bossBody"),
    data: node.bossData,
    state: ensureTaskState(nodeProgress, "boss"),
    notify,
    onChange: () => persist(),
    onError: handleError,
    onVictory: () => completeNode()
  });
}

function showBoss() {
  if (boss) boss.refresh();
  showScreen("boss");
}

/* ---------- завершение узла ---------- */

function completeNode() {
  if (!nodeProgress || nodeProgress.completed) return;
  const node = currentNode;
  const rewards = node.rewards || {};
  const stars = starsFor(nodeProgress.errors);

  nodeProgress.completed = true;
  nodeProgress.stars = Math.max(Number(nodeProgress.stars) || 0, stars);

  state.sparks += Number(rewards.sparks) || 1;
  for (const id of node.codex || []) {
    if (!state.codex.includes(id)) state.codex.push(id);
  }
  if (rewards.item && !state.inventory.includes(rewards.item)) {
    state.inventory.push(rewards.item);
  }
  for (const tool of rewards.tools || []) {
    if (!state.inventory.includes(tool)) state.inventory.push(tool);
  }
  if (rewards.rank) state.rank = rewards.rank;

  persist();
  showNodeResult();
}

function showNodeResult() {
  if (!currentNode || !nodeProgress) return;
  const node = currentNode;
  const isBoss = node.type === "boss";
  const hero = state.party[0] || { name: "Стажёр" };
  const rewards = node.rewards || {};

  $("#resultEyebrow").textContent = `${node.id} · ${isBoss ? "победа" : "пройдено"}`;
  $("#resultHeading").textContent = isBoss ? "Обед спасён" : "Узел пройден";
  $("#resultText").textContent = isBoss
    ? `Пена оседает. ${hero.name}, обед спасён, страница Кодекса получена.`
    : `${hero.name}, узел «${node.title}» пройден.`;
  $("#resultStars").textContent = starsText(nodeProgress.stars);

  const codexNames = (node.codex || []).map((id) => articleTerm(id)).filter(Boolean);
  const stats = [
    ["Звёзды", `${nodeProgress.stars} / 3`],
    ["Ошибки", String(nodeProgress.errors)],
    ["Искры", `+${rewards.sparks || 1}`],
    ["Кодекс", codexNames.length ? codexNames.join(", ") : "—"],
    ["Ранг", state.rank]
  ];
  if (rewards.item) stats.push(["Предмет", rewards.item]);

  $("#resultStats").replaceChildren(
    ...stats.map(([label, value]) => {
      const item = document.createElement("li");
      const left = document.createElement("span");
      left.textContent = label;
      const right = document.createElement("span");
      right.textContent = value;
      item.append(left, right);
      return item;
    })
  );

  showScreen("result");
}

/* ---------- стартовый экран ---------- */

function buildPartyForm() {
  const node = p0Node();
  if (!node) return;
  const t1 = node.taskData["P0-T1"];
  const hero = state.party[0] || null;

  const nameInput = $("#heroName");
  if (nameInput) nameInput.value = hero ? hero.name : t1.defaultName || nameInput.value;

  const styleRoot = $("#styleOptions");
  if (styleRoot) {
    styleRoot.replaceChildren(
      ...(t1.styles || []).map((style, index) => {
        const label = document.createElement("label");
        label.className = "chip-option";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "style";
        input.value = style.id;
        input.checked = hero ? hero.style === style.id : index === 0;
        const span = document.createElement("span");
        span.textContent = style.name;
        label.append(input, span);
        return label;
      })
    );
  }

  const colorRoot = $("#colorOptions");
  if (colorRoot) {
    colorRoot.replaceChildren(
      ...(t1.colors || []).map((color, index) => {
        const label = document.createElement("label");
        label.className = "swatch-option";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "color";
        input.value = color.id;
        input.checked = hero ? hero.color === color.id : index === 0;
        const span = document.createElement("span");
        span.className = `swatch swatch--${color.id}`;
        span.textContent = color.name;
        label.append(input, span);
        return label;
      })
    );
  }

  const players = $("#players");
  if (players) {
    const min = t1.players && Number.isInteger(t1.players.min) ? t1.players.min : 1;
    const max = t1.players && Number.isInteger(t1.players.max) ? t1.players.max : 6;
    const options = [];
    for (let count = min; count <= max; count += 1) {
      const option = document.createElement("option");
      option.value = String(count);
      option.textContent = String(count);
      option.selected = count === state.partySize;
      options.push(option);
    }
    players.replaceChildren(...options);
  }
}

function renderContinue() {
  const box = $("#continueBox");
  if (!box) return;
  if (!state.party.length) {
    box.hidden = true;
    return;
  }
  const hero = state.party[0];
  const done = Object.values(state.progress).filter((entry) => entry.completed).length;
  $("#continueText").textContent = `${hero.name} · узлов пройдено ${done} из ${nodes.length || 5} · искры: ${state.sparks}`;
  box.hidden = false;
}

function handleStart(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const t1 = taskT1();

  const rawName = String(data.get("heroName") || "").trim();
  const name = rawName || t1.defaultName || "Стажёр";
  const style = String(data.get("style") || (t1.styles[0] && t1.styles[0].id) || "alchemist");
  const color = String(data.get("color") || (t1.colors[0] && t1.colors[0].id) || "amber");
  const players = clamp(Number(data.get("players")) || 1, 1, 6);

  state.party = [{ id: "p1", name, style, color }];
  state.partySize = players;
  state.mode = players > 1 ? "party" : "solo";
  state.activePlayer = 0;
  state.tokens = Array.from({ length: players }, () => 1);
  state.progress = {};
  state.codex = [];
  state.inventory = [];
  state.sparks = 0;
  state.rank = "Новичок";

  currentNode = null;
  nodeProgress = null;
  scene = null;
  dialogue = null;
  signs = null;
  labels = null;
  boss = null;
  taskModules = [];
  signedCount = 0;
  saveWarned = false;

  persist();
  showMap();
  notify("Пролог открыт: начни с P0.");
}

/* ---------- сброс ---------- */

function resetAll() {
  const confirmed = window.confirm("Сбросить сохранение и начать заново?");
  if (!confirmed) return;

  save.reset();
  Object.assign(state, emptyState());

  currentNode = null;
  nodeProgress = null;
  scene = null;
  dialogue = null;
  signs = null;
  labels = null;
  boss = null;
  taskModules = [];
  hubApi = null;
  codexReturn = null;
  signedCount = 0;
  saveWarned = false;

  $("#hotspots").replaceChildren();
  $("#taskBody").replaceChildren();
  $("#bossBody").replaceChildren();

  buildPartyForm();
  renderHud();
  showTitle();
  notify("Сохранение сброшено.");
}

/* ---------- сцена ---------- */

function toggleSceneHint() {
  const list = $("#hotspots");
  const button = $("#btnShowHint");
  if (!list || !button) return;
  const on = list.classList.toggle("show-hints");
  button.setAttribute("aria-pressed", String(on));
  button.textContent = on ? "Скрыть подсветку" : "Показать объекты";
  notify(on ? "Подсвечены обязательные объекты." : "Подсветка выключена.");
}

/* ---------- инициализация ---------- */

function wireControls() {
  $("#partyForm").addEventListener("submit", handleStart);
  $("#btnContinue").addEventListener("click", () => {
    if (state.party.length) showMap();
    else notify("Сначала создай героя.");
  });
  $("#btnReset").addEventListener("click", resetAll);
  $("#btnMapReset").addEventListener("click", resetAll);
  $("#btnShowHint").addEventListener("click", toggleSceneHint);
  $("#btnToDialogue").addEventListener("click", () => {
    if (!$("#btnToDialogue").disabled) showDialogue();
  });

  $("#btnTaskHint").addEventListener("click", showP0Hint);
  $("#btnTaskReset").addEventListener("click", resetP0Task);
  $("#btnOpenReport").addEventListener("click", showReport);
  $("#btnFixLabels").addEventListener("click", () => {
    showTask();
    notify("Выбери банку и исправь вывод.");
  });
  $("#btnDone").addEventListener("click", completeP0);

  $("#btnMapCodex").addEventListener("click", () => openCodex(showMap));
  $("#btnMapHub").addEventListener("click", showHub);
  $("#btnLessonCodex").addEventListener("click", () => openCodex(showLesson));
  $("#btnLessonMap").addEventListener("click", showMap);
  $("#btnBossCodex").addEventListener("click", () => openCodex(showBoss));
  $("#btnToHub").addEventListener("click", showHub);
  $("#btnToMap").addEventListener("click", showMap);
  $("#btnResultCodex").addEventListener("click", () => openCodex(() => showNodeResult()));
}

function showBootError(error) {
  const box = $("#bootError");
  if (!box) return;
  box.hidden = false;
  const reason = error && error.message ? error.message : "неизвестная ошибка";
  box.textContent = `Контент не загрузился: ${reason}. Запусти игру через локальный сервер: python -m http.server 8141 — и открой http://127.0.0.1:8141/game/.`;
}

async function boot() {
  try {
    act = await loadAct("prologue");
    nodes = await loadNodes(act.nodes);
    const dialogueList = await loadDialogues(act.nodes);
    codexData = await loadCodex();
    nodeById = new Map(nodes.map((node) => [node.id, node]));
    dialogues = new Map(dialogueList.map((item) => [item.id, item]));
    validateContent({ act, nodes, dialogues: dialogueList, codex: codexData });
  } catch (error) {
    showBootError(error);
    return;
  }

  buildPartyForm();
  wireControls();
  renderHud();
  showTitle();
}

boot();

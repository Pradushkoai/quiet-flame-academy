// Точка входа: состояние, карта актов, сцены, диалоги, задачи, партия и боссы.
// Пролог P0–P4, Акт I I1–I7 и Акт II II1–II5 загружаются из content/acts/index.json.
// P0 — расследование (M9 + M1), P1–P3, I1–I6 и II1–II4 — уроки, P4 — босс «пена»,
// I7 — босс «пустота», II5 — босс «хаос», III6 — босс «копоть».

import {
  loadActIndex,
  loadAct,
  loadNodes,
  loadDialogues,
  loadCodex,
  validateActs
} from "./engine/content.js";
import { createScene } from "./engine/scene.js";
import { createDialogue } from "./engine/dialogue.js";
import { createSave, SAVE_VERSION } from "./engine/save.js";
import { createAudioEngine } from "./engine/audio.js";
import { createSignsTask, createM9Task } from "./engine/tasks/m9-signs.js";
import { createLabelsTask, renderReport } from "./engine/tasks/m1-sort.js";
import { createClassifyTask } from "./engine/tasks/m1-classify.js";
import { createMatchTask } from "./engine/tasks/m1-match.js";
import { createComposeTask } from "./engine/tasks/m0-compose.js";
import { createSpotTask } from "./engine/tasks/m0-spot.js";
import { createQuizTask } from "./engine/tasks/quiz.js";
import { createLensTask } from "./engine/tasks/m2-lens.js";
import { createMassTask } from "./engine/tasks/m3-mass.js";
import { createPipelineTask } from "./engine/tasks/m4-pipeline.js";
import { createFormulaTask } from "./engine/tasks/m5-formula.js";
import { createAtomsTask } from "./engine/tasks/m6-atoms.js";
import { createMrTask } from "./engine/tasks/m7-mr.js";
import { createValencyTask } from "./engine/tasks/m8-valency.js";
import { createBalanceTask } from "./engine/tasks/m10-balance.js";
import { createApparatusTask } from "./engine/tasks/m11-apparatus.js";
import { createTitrationTask } from "./engine/tasks/m12-titration.js";
import { createPurificationTask } from "./engine/tasks/m13-purification.js";
import { createBoss, createChaosBoss, createAshBoss, createSaltBoss, createFogBoss, createBalanceBoss } from "./engine/boss.js";
import { createVoidBoss } from "./engine/boss-void.js";
import { renderMap, renderHub } from "./engine/map.js";
import { renderPartyBar } from "./engine/party.js";
import { renderCodex } from "./engine/codex.js";
import { starsFor, clamp, phasePlayer, nextActive } from "./engine/rules.js";
import { syncInstallBanner } from "./pwa.js";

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
const SCENE_ICONS = {
  P1: "🏫",
  P2: "🍲",
  P3: "⚗",
  P4: "🍽",
  I1: "🏛",
  I2: "⚖",
  I3: "🧩",
  I4: "🔒",
  I5: "⚗",
  I6: "🧲",
  I7: "🌀"
};
// Экраны, на которых уместен шелест страницы (новая порция текста/задания).
const PAGE_SCREENS = new Set(["scene", "lesson", "task", "report", "codex"]);

const ui = { selectedJar: null, selectedTool: null };
const save = createSave({ key: STORAGE_KEY, version: SAVE_VERSION });
const state = normalizeState(save.load());
const audio = createAudioEngine({ getSettings: () => state.settings });

let actIndex = null;
let acts = [];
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

function emptyPlayer(index) {
  return {
    id: `p${index + 1}`,
    name: index === 0 ? "Стажёр" : `Игрок ${index + 1}`,
    style: "alchemist",
    color: ["amber", "teal", "copper", "violet"][index % 4],
    stars: 0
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
    settings: { text: 1, motion: true, music: 1, sfx: 1 },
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

function normalizeParty(rawParty) {
  const list = Array.isArray(rawParty) ? rawParty : [];
  const party = [];
  for (const [index, member] of list.entries()) {
    if (!member || typeof member.name !== "string") continue;
    const base = emptyPlayer(index);
    party.push({
      id: typeof member.id === "string" && member.id ? member.id : base.id,
      name: member.name,
      style: typeof member.style === "string" && member.style ? member.style : base.style,
      color: typeof member.color === "string" && member.color ? member.color : base.color,
      stars: Math.max(0, Number(member.stars) || 0)
    });
    if (party.length >= 6) break;
  }
  return party;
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

  normalized.party = normalizeParty(raw.party);
  const rawSize = clamp(Number(raw.partySize) || 1, 1, 6);
  normalized.partySize = normalized.party.length ? normalized.party.length : rawSize;
  normalized.activePlayer = clamp(
    Number(normalized.activePlayer) || 0,
    0,
    Math.max(normalized.party.length - 1, 0)
  );

  const rawTokens = Array.isArray(raw.tokens) ? raw.tokens : [];
  normalized.tokens = Array.from({ length: normalized.party.length }, (_, index) => {
    const value = Number(rawTokens[index]);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 1;
  });

  normalized.codex = Array.isArray(raw.codex)
    ? raw.codex.filter((id) => typeof id === "string")
    : [];
  normalized.inventory = Array.isArray(raw.inventory)
    ? raw.inventory.filter((id) => typeof id === "string")
    : [];
  normalized.sparks = Number.isFinite(raw.sparks) ? raw.sparks : 0;
  normalized.rank = typeof raw.rank === "string" && raw.rank ? raw.rank : "Новичок";
  const rawSettings = normalized.settings && typeof normalized.settings === "object" ? normalized.settings : {};
  normalized.settings = { ...base.settings, ...rawSettings };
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

function currentAct() {
  if (currentNode) {
    const found = acts.find((entry) => entry.act.id === currentNode.act);
    if (found) return found;
  }
  return acts[0] || null;
}

/* ---------- сервисные ---------- */

function persist() {
  const saved = save.save(state);
  if (!saved && !saveWarned) {
    saveWarned = true;
    notify("Прогресс не сохраняется: localStorage недоступен. Игра продолжится без сейва.");
  }
  renderHud();
  renderParty();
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
  const entry = currentAct();
  const music = $("#musicTag");
  if (music) {
    const on = soundOn(state.settings && state.settings.music);
    music.textContent = on && entry ? `♪ ${audio.themeTitle(entry.act.music)}` : "♪ выкл";
    music.title = `Музыка: ${on ? "вкл" : "выкл"}`;
    music.classList.toggle("is-off", !on);
    music.setAttribute("aria-pressed", String(on));
  }
  const sfx = $("#sfxTag");
  if (sfx) {
    const on = soundOn(state.settings && state.settings.sfx);
    sfx.textContent = on ? "🔊" : "🔇";
    sfx.title = `Звуки: ${on ? "вкл" : "выкл"}`;
    sfx.classList.toggle("is-off", !on);
    sfx.setAttribute("aria-pressed", String(on));
  }
}

function soundOn(value) {
  if (value === undefined || value === null) return true;
  if (value === false) return false;
  const num = Number(value);
  return Number.isFinite(num) ? num !== 0 : Boolean(value);
}

function applySoundSettings() {
  audio.setMusic(soundOn(state.settings && state.settings.music));
  audio.setSfx(soundOn(state.settings && state.settings.sfx));
}

function toggleSound(key) {
  state.settings[key] = soundOn(state.settings[key]) ? 0 : 1;
  audio.playSfx("tap");
  applySoundSettings();
  persist();
  const on = soundOn(state.settings[key]);
  notify(`${key === "music" ? "Музыка" : "Звуки"}: ${on ? "вкл" : "выкл"}.`);
}

function syncTheme(boss = false) {
  const entry = currentAct();
  if (!entry || !entry.act.music) return;
  audio.setTheme(entry.act.music, { boss });
}

function renderParty() {
  renderPartyBar({
    root: $("#partyBar"),
    party: state.party,
    activeIndex: state.activePlayer,
    tokens: state.tokens,
    onHelp: useHelpToken
  });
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

function activeMember() {
  return state.party[state.activePlayer] || state.party[0] || { name: "Стажёр" };
}

function hintForCurrent() {
  if (boss && currentNode && currentNode.type === "boss") {
    const data = currentNode.bossData || {};
    if (data.comic && data.comic.hint) return data.comic.hint;
  }
  if (Array.isArray(taskModules) && taskModules.length) {
    const entry = taskModules.find((item) => !item.module.isSolved());
    const task = (entry && currentNode && currentNode.taskData[entry.taskId]) || {};
    const hints = task.hints || {};
    const hint = hints.nudge || hints.rule || hints.solution;
    if (hint) return hint;
  }
  return (currentNode && currentNode.sceneData && currentNode.sceneData.goal) || "Перечитай правило задачи.";
}

function useHelpToken(index) {
  const member = state.party[index];
  if (!member) return;
  if (index === state.activePlayer) {
    notify("Жетон тратит другой игрок: сейчас твой ход.");
    return;
  }
  const left = Number(state.tokens[index]) || 0;
  if (left <= 0) {
    notify(`${member.name}: жетоны помощи на этот узел закончились.`);
    return;
  }
  state.tokens[index] = left - 1;
  notify(`Подсказка от ${member.name}: ${hintForCurrent()}`);
  persist();
}

/* ---------- экраны ---------- */

function showScreen(name) {
  for (const screenName of SCREEN_NAMES) {
    const section = $(`#screen-${screenName}`);
    if (section) section.hidden = screenName !== name;
  }
  document.body.dataset.screen = name;
  // Баннер установки/обновления прописан только на title: иначе он висит
  // поверх кнопок хаба, карты и урока.
  syncInstallBanner(name);
  audio.setDuck(name === "dialogue");
  if (PAGE_SCREENS.has(name)) audio.playSfx("page");
  window.scrollTo(0, 0);
}

function showTitle() {
  renderContinue();
  showScreen("title");
}

function allNodes() {
  return acts.flatMap((entry) => entry.nodes);
}

function showMap() {
  syncTheme(false);
  renderMap({
    root: $("#mapBody"),
    acts,
    progress: state.progress,
    onOpen: enterNode,
    upcoming: (actIndex && actIndex.upcoming) || []
  });
  const stats = $("#mapStats");
  if (stats) {
    const list = allNodes();
    const done = list.filter((node) => state.progress[node.id] && state.progress[node.id].completed).length;
    stats.textContent = `искры: ${state.sparks} · узлов: ${done} / ${list.length} · статей Кодекса: ${state.codex.length} · ранг: ${state.rank}`;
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
    },
    onActivate: (index) => {
      state.activePlayer = clamp(index, 0, Math.max(state.party.length - 1, 0));
      persist();
      showHub();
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
  const switched = !currentNode || currentNode.id !== node.id;
  currentNode = node;
  nodeProgress = ensureNode(node.id);
  if (switched) {
    state.activePlayer = 0;
    state.tokens = Array.from({ length: state.party.length || 1 }, () => 1);
  }
  syncTheme(node.type === "boss");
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
    onChange: handleSceneChange
  });

  resetDialogueButtons();
  const heroName = (state.party[0] && state.party[0].name) || "Герой";
  const src = dialogues.get(node.dialogue);
  const dialogueData = {
    ...src,
    speakers: { ...src.speakers, hero: { ...(src.speakers && src.speakers.hero), name: heroName } },
    lines: src.lines.map((l) => ({
      ...l,
      text: String(l.text).replaceAll("{{hero}}", heroName)
    }))
  };
  dialogue = createDialogue({
    els: {
      portrait: $("#portrait"),
      speaker: $("#speaker"),
      line: $("#line"),
      progress: $("#dialogueProgress"),
      next: $("#btnNext"),
      skip: $("#btnSkipDialogue")
    },
    data: dialogueData,
    state: nodeProgress,
    onChange: (change) => {
      if (change && change.type === "dialogue-line") playDialogueLineCue();
      persist();
    },
    onComplete: onDialogueComplete
  });
  $("#dialogueEyebrow").textContent = `${node.id} · Диалог`;

  ui.selectedJar = null;
  ui.selectedTool = null;
  signedCount = node.id === "P0" ? Object.keys(nodeProgress.labels).length : 0;

  $("#taskBody").replaceChildren();
  $("#bossBody").replaceChildren();
  boss = null;
  taskModules = [];

  if (node.id === "P0") initP0Tasks();
  else if (node.type === "boss") initBoss(node);
  else initGenericTasks(node);
}

function handleSceneChange(change) {
  if (change && change.type === "hotspot") playHotspotCue(change.id);
  persist();
}

// Кот Лакмус отвечает голосом: осмотр его хотспота даёт «мяу».
function playHotspotCue(id) {
  const hotspots = (currentNode && currentNode.sceneData && currentNode.sceneData.hotspots) || [];
  const hotspot = hotspots.find((item) => item.id === id);
  if (hotspot && hotspot.speaker === "cat") audio.playSfx("meow");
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
  $("#scenePlaceholderIcon").textContent = SCENE_ICONS[currentNode.id] || "⚗";
  $("#scenePlaceholderTitle").textContent = currentNode.sceneData.title;
}

function showScene() {
  if (scene) scene.refresh();
  updateSceneArt();
  showScreen("scene");
}

// У Периодика нет хотспотов: его «Гр-р-р» звучит гудением в диалогах.
function playDialogueLineCue() {
  if (!dialogue || !currentNode) return;
  const data = dialogues.get(currentNode.dialogue);
  const lines = data && Array.isArray(data.lines) ? data.lines : [];
  const line = lines[dialogue.index];
  if (line && line.speaker === "periodic") audio.playSfx("table");
}

function showDialogue() {
  if (dialogue) {
    dialogue.render();
    playDialogueLineCue();
  }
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
    passTurn();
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

/* ---------- P1–P3, I1–I6: уроки ---------- */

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
    taskModules.push({ taskId, module, solvedOnce: module.isSolved() });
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
    onError: handleError,
    sfx: (name) => audio.playSfx(name)
  };

  switch (task.mechanic) {
    case "M1":
      return task.mode === "match" ? createMatchTask(common) : createClassifyTask(common);
    case "M0":
      return task.mode === "spot" ? createSpotTask(common) : createComposeTask(common);
    case "M2":
      return createLensTask(common);
    case "M3":
      return createMassTask(common);
    case "M4":
      return createPipelineTask(common);
    case "M5":
      return createFormulaTask(common);
    case "M6":
      return createAtomsTask(common);
    case "M7":
      return createMrTask(common);
    case "M8":
      return createValencyTask(common);
    case "M9":
      return createM9Task(common);
    case "M10":
      return createBalanceTask(common);
    case "M11":
      return createApparatusTask(common);
    case "M12":
      return createTitrationTask(common);
    case "M13":
      return createPurificationTask(common);
    case "quiz":
      return createQuizTask(common);
    default:
      throw new Error(`неизвестная механика задачи ${task.id}: ${task.mechanic}`);
  }
}

// Задача сама рисует safety-заметку по полю task.safety — тогда шапку не дублируем.
// Зашитая генерическая строка M12 (safety/titration) дублем НЕ считается: специфичный
// протокол узла показываем в шапке. Заметка apparatus.safety у боссов появляется только
// ПОСЛЕ решения фазы (boss.js reveal) — во время сборки её на экране нет, поэтому шапку
// она не перекрывает: предупреждение узла остаётся видимым весь бой; тексты
// взаимодополняющие, не дословный дубль.
function taskRendersSafetyNote(task) {
  if (!task) return false;
  return typeof task.safety === "string" && task.safety.length > 0;
}

function nodeRendersSafetyNote(node) {
  for (const task of Object.values(node.taskData || {})) {
    if (taskRendersSafetyNote(task)) return true;
  }
  const phases = (node.bossData && node.bossData.phases) || [];
  for (const phase of phases) {
    if (taskRendersSafetyNote(phase && phase.task)) return true;
  }
  return false;
}

function renderSafetyNote(node) {
  const anchor = node && node.type === "boss" ? $("#bossHeading") : $("#lessonTitle");
  const head = anchor && anchor.parentNode;
  if (!head) return;
  for (const stale of head.querySelectorAll(".safety-note")) stale.remove();
  const text = node && typeof node.safety === "string" ? node.safety.trim() : "";
  if (!text || !node || nodeRendersSafetyNote(node)) return;
  const note = document.createElement("p");
  note.className = "note safety-note";
  note.textContent = text;
  head.append(note);
}

function showLesson() {
  const node = currentNode;
  $("#lessonEyebrow").textContent = `${node.id} · ${node.section || ""}`.trim();
  $("#lessonTitle").textContent = node.title;
  renderSafetyNote(node);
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
  const justSolved = markNewlySolved();
  const nodeDone = checkLessonComplete();
  // «Дзынь» за решённую задачу; при завершении узла играет victory — дубль не нужен.
  if (justSolved && !nodeDone) audio.playSfx("correct");
}

// Первый переход задачи в solved даёт cue; уже решённые задачи из сейва молчат.
function markNewlySolved() {
  let transitioned = false;
  for (const entry of taskModules) {
    if (entry.solvedOnce) continue;
    if (!entry.module.isSolved()) continue;
    entry.solvedOnce = true;
    transitioned = true;
  }
  return transitioned;
}

function checkLessonComplete() {
  if (!nodeProgress || nodeProgress.completed) return false;
  if (!taskModules.length) return false;
  if (!taskModules.every((entry) => entry.module.isSolved())) return false;
  completeNode();
  return true;
}

function passTurn() {
  if (state.party.length < 2) return null;
  state.activePlayer = nextActive(state.activePlayer, state.party.length);
  renderParty();
  return activeMember().name;
}

function handleError(message, options = {}) {
  if (!nodeProgress) return;
  nodeProgress.errors += 1;

  let text = message;
  let passed = null;
  if (options.passTurn !== false) passed = passTurn();
  if (!options.quiet) {
    if (passed) text = `${message} Ход переходит к ${passed}.`;
    notify(text);
  }
  if (options.cue !== false) audio.playSfx(options.cue || "error");
  persist();
}

/* ---------- боссы ---------- */

function initBoss(node) {
  const common = {
    root: $("#bossBody"),
    data: node.bossData,
    state: ensureTaskState(nodeProgress, "boss"),
    notify,
    onChange: () => persist(),
    onError: handleError,
    sfx: (name) => audio.playSfx(name),
    onVictory: () => completeNode()
  };

  if (node.bossData && node.bossData.kind === "void") {
    boss = createVoidBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else if (node.bossData && node.bossData.kind === "chaos") {
    boss = createChaosBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else if (node.bossData && node.bossData.kind === "ash") {
    boss = createAshBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else if (node.bossData && node.bossData.kind === "salt") {
    boss = createSaltBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else if (node.bossData && node.bossData.kind === "fog") {
    boss = createFogBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else if (node.bossData && node.bossData.kind === "balance") {
    boss = createBalanceBoss({
      ...common,
      onPhase: handleBossPhase
    });
  } else {
    boss = createBoss(common);
  }
}

function handleBossPhase(phaseIndex) {
  if (state.party.length < 2) return;
  state.activePlayer = phasePlayer(phaseIndex, state.party.length);
  renderParty();
}

function showBoss() {
  const node = currentNode;
  const eyebrow = $("#bossEyebrow");
  if (eyebrow) {
    eyebrow.textContent = `${node.id} · Испытание`;
  }
  const heading = $("#bossHeading");
  if (heading) heading.textContent = (node.bossData && node.bossData.title) || node.title;
  renderSafetyNote(node);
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

  // Финал: коллективное решение — звёзды получает вся партия, а не только активный игрок.
  const collective = Boolean(
    node.bossData && node.bossData.choice && node.bossData.choice.collectiveNote
  );
  if (collective) {
    for (const participant of state.party) {
      participant.stars = (Number(participant.stars) || 0) + stars;
    }
  } else {
    const member = state.party[state.activePlayer];
    if (member) member.stars = (Number(member.stars) || 0) + stars;
  }

  audio.playSfx("victory");
  persist();
  showNodeResult();
}

function actShortTitle(act) {
  const match = /^Акт\s+[IVXLC]+/i.exec(act.title || "");
  return match ? match[0] : act.title || "Следующий акт";
}

function nextStepLabel(node) {
  const index = acts.findIndex((entry) => entry.act.id === node.act);
  const next = index >= 0 ? acts[index + 1] : null;
  if (next) return `${actShortTitle(next.act)} — уже на карте`;

  const registered = new Set(acts.map((entry) => entry.act.id));
  const upcoming = ((actIndex && actIndex.upcoming) || []).find(
    (entry) => !registered.has(entry.id) && entry.afterNode === node.id
  );
  if (upcoming) return `${actShortTitle(upcoming)} — анонс откроется на карте`;
  return "Кампания пройдена — спасибо за игру!";
}

function showNodeResult() {
  if (!currentNode || !nodeProgress) return;
  const node = currentNode;
  const isBoss = node.type === "boss";
  const hero = activeMember();
  const rewards = node.rewards || {};
  const victory =
    isBoss && node.bossData && typeof node.bossData.victory === "string" ? node.bossData.victory : "";

  $("#resultEyebrow").textContent = `${node.id} · ${isBoss ? "победа" : "пройдено"}`;
  $("#resultHeading").textContent = isBoss ? "Победа" : "Узел пройден";
  $("#resultText").textContent = isBoss
    ? victory || `${hero.name}, «${node.title}» повержен.`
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
  if (!node.next) stats.push(["Дальше", nextStepLabel(node)]);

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

  // Эпилог финала (F1): вариант последней страницы, строка об озере и посттитры.
  const staleEpilogue = $("#resultEpilogue");
  if (staleEpilogue) staleEpilogue.remove();
  if (node.bossData && node.bossData.epilogue) {
    const board = $("#resultStats");
    if (board && board.parentNode) board.parentNode.insertBefore(buildEpilogue(node), board.nextSibling);
  }

  showScreen("result");
}

function epilogueLine(className, text) {
  const line = document.createElement("p");
  line.className = className;
  line.textContent = text;
  return line;
}

function buildEpilogue(node) {
  const data = node.bossData || {};
  const epilogue = data.epilogue || {};
  const choiceData = data.choice || {};
  const options = Array.isArray(choiceData.options) ? choiceData.options : [];
  const bossProgress = (nodeProgress && nodeProgress.tasks && nodeProgress.tasks.boss) || {};
  const chosen = options.find((option) => option.id === bossProgress.choice) || null;

  const box = document.createElement("div");
  box.id = "resultEpilogue";

  if (chosen) {
    const heading = document.createElement("h3");
    heading.textContent = "Что остаётся";
    box.append(heading);
    if (chosen.epilogue) box.append(epilogueLine("task-feedback is-ok", chosen.epilogue));
    if (chosen.finalLine) box.append(epilogueLine("note", chosen.finalLine));
  }

  // Строка об озере зависит от метода обеззараживания в V5-B3 (озон, хлор, УФ).
  const lake = epilogue.lake && typeof epilogue.lake === "object" ? epilogue.lake : {};
  const v5 = state.progress && state.progress.V5;
  const v5Boss = v5 && v5.tasks && v5.tasks.boss;
  const v5Phase = v5Boss && v5Boss.tasks && v5Boss.tasks["V5-B3"];
  const method = v5Phase && v5Phase.method && v5Phase.method.choiceId;
  if (method && lake[method]) box.append(epilogueLine("note", lake[method]));

  const credits = Array.isArray(epilogue.postCredits) ? epilogue.postCredits : [];
  const speakers = ((node.dialogue && dialogues.get(node.dialogue)) || {}).speakers || {};
  for (const line of credits) {
    const person = speakers[line.speaker];
    const name = (person && person.name) || line.speaker || "";
    box.append(epilogueLine("note", `${name}: ${line.text}`));
  }

  return box;
}

/* ---------- стартовый экран: партия 1–6 ---------- */

function partyDefaults(t1) {
  const styles = Array.isArray(t1.styles) ? t1.styles : [];
  const colors = Array.isArray(t1.colors) ? t1.colors : [];
  return Array.from({ length: 6 }, (_, index) => {
    const member = state.party[index];
    return {
      name: member
        ? member.name
        : index === 0
          ? t1.defaultName || "Стажёр"
          : `Игрок ${index + 1}`,
      style: member ? member.style : (styles[index % Math.max(styles.length, 1)] || {}).id || "alchemist",
      color: member ? member.color : (colors[index % Math.max(colors.length, 1)] || {}).id || "amber"
    };
  });
}

function collectPartyFields() {
  const root = $("#partyFields");
  if (!root) return [];
  const stored = [];
  for (const row of root.querySelectorAll("[data-player]")) {
    const index = Number(row.dataset.player);
    stored[index] = {
      name: row.querySelector(".player-name").value,
      style: row.querySelector(".player-style").value,
      color: row.querySelector(".player-color").value
    };
  }
  return stored;
}

function buildSelect(options, value, className, name) {
  const select = document.createElement("select");
  select.className = className;
  select.name = name;
  for (const option of options) {
    const item = document.createElement("option");
    item.value = option.id;
    item.textContent = option.name;
    item.selected = option.id === value;
    select.append(item);
  }
  return select;
}

function renderPartyFields() {
  const node = p0Node();
  const root = $("#partyFields");
  const players = $("#players");
  if (!node || !root || !players) return;

  const t1 = node.taskData["P0-T1"];
  const count = clamp(Number(players.value) || state.partySize || 1, 1, 6);
  const heading = $("#partyHeading");
  if (heading) heading.textContent = count > 1 ? "Отряд героев" : "Новый герой";
  const defaults = partyDefaults(t1);
  const previous = collectPartyFields();
  const rows = [];

  for (let index = 0; index < count; index += 1) {
    const values = previous[index] || defaults[index];
    const fieldset = document.createElement("fieldset");
    fieldset.className = "player-row";
    fieldset.dataset.player = String(index);
    const legend = document.createElement("legend");
    legend.textContent = `Игрок ${index + 1}`;
    fieldset.append(legend);

    const nameLabel = document.createElement("label");
    nameLabel.className = "field";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = index === 0 ? "Как зовут героя?" : "Имя";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.maxLength = 20;
    nameInput.required = true;
    nameInput.className = "player-name";
    nameInput.name = `player${index + 1}.name`;
    nameInput.value = values.name;
    if (index === 0) nameInput.id = "heroName";
    nameLabel.append(nameSpan, nameInput);

    const styleLabel = document.createElement("label");
    styleLabel.className = "field";
    const styleSpan = document.createElement("span");
    styleSpan.textContent = "Стиль";
    const styleSelect = buildSelect(
      t1.styles || [],
      values.style,
      "player-style",
      `player${index + 1}.style`
    );
    styleLabel.append(styleSpan, styleSelect);

    const colorLabel = document.createElement("label");
    colorLabel.className = "field";
    const colorSpan = document.createElement("span");
    colorSpan.textContent = "Цвет";
    const colorSelect = buildSelect(
      t1.colors || [],
      values.color,
      "player-color",
      `player${index + 1}.color`
    );
    colorLabel.append(colorSpan, colorSelect);

    fieldset.append(nameLabel, styleLabel, colorLabel);
    rows.push(fieldset);
  }

  root.replaceChildren(...rows);
}

function buildPartyForm() {
  const node = p0Node();
  if (!node) return;
  const t1 = node.taskData["P0-T1"];

  const players = $("#players");
  if (players) {
    const min = t1.players && Number.isInteger(t1.players.min) ? t1.players.min : 1;
    const max = t1.players && Number.isInteger(t1.players.max) ? t1.players.max : 6;
    const current = clamp(state.partySize || 1, min, max);
    const options = [];
    for (let count = min; count <= max; count += 1) {
      const option = document.createElement("option");
      option.value = String(count);
      option.textContent = String(count);
      option.selected = count === current;
      options.push(option);
    }
    players.replaceChildren(...options);
    players.onchange = renderPartyFields;
  }

  renderPartyFields();
}

function renderContinue() {
  const box = $("#continueBox");
  if (!box) return;
  if (!state.party.length) {
    box.hidden = true;
    return;
  }
  const hero = state.party[0];
  const list = allNodes();
  const done = Object.values(state.progress).filter((entry) => entry.completed).length;
  $("#continueText").textContent = `${hero.name} · узлов пройдено ${done} из ${list.length || 5} · искры: ${state.sparks}`;
  box.hidden = false;
}

function handleStart(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const t1 = taskT1();

  const count = clamp(Number(data.get("players")) || 1, 1, 6);
  const party = [];
  for (let index = 1; index <= count; index += 1) {
    const rawName = String(data.get(`player${index}.name`) || "").trim();
    const name =
      rawName || (index === 1 ? t1.defaultName || "Стажёр" : `Игрок ${index}`);
    const style = String(data.get(`player${index}.style`) || (t1.styles[0] && t1.styles[0].id) || "alchemist");
    const color = String(data.get(`player${index}.color`) || (t1.colors[0] && t1.colors[0].id) || "amber");
    party.push({ id: `p${index}`, name, style, color, stars: 0 });
  }

  state.party = party;
  state.partySize = count;
  state.mode = count > 1 ? "party" : "solo";
  state.activePlayer = 0;
  state.tokens = Array.from({ length: count }, () => 1);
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
  renderParty();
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

function wireAudio() {
  // Один делегированный «тап» на все кнопки интерфейса.
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== "function") return;
    const button = target.closest("button");
    if (!button || button.disabled) return;
    audio.playSfx("tap");
  });

  for (const [id, key] of [["musicTag", "music"], ["sfxTag", "sfx"]]) {
    const chip = document.getElementById(id);
    if (!chip) continue;
    chip.addEventListener("click", () => toggleSound(key));
    chip.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggleSound(key);
    });
  }

  applySoundSettings();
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
    actIndex = await loadActIndex();
    acts = [];
    for (const id of actIndex.acts) {
      const actData = await loadAct(id);
      const actNodes = await loadNodes(actData.nodes);
      const actDialogues = await loadDialogues(actData.nodes);
      acts.push({ act: actData, nodes: actNodes, dialogues: actDialogues });
    }
    codexData = await loadCodex();
    nodes = acts.flatMap((entry) => entry.nodes);
    nodeById = new Map(nodes.map((node) => [node.id, node]));
    dialogues = new Map(
      acts.flatMap((entry) => entry.dialogues).map((item) => [item.id, item])
    );
    validateActs({ acts, codex: codexData });
  } catch (error) {
    showBootError(error);
    return;
  }

  // Кодекс-бэкфилл: в сейвах до связывания статей с узлами статьи завершённых
  // узлов могли не открыться — добираем их идемпотентно.
  let codexBackfilled = false;
  for (const node of nodes) {
    if (state.progress[node.id] && state.progress[node.id].completed) {
      for (const id of node.codex || []) {
        if (!state.codex.includes(id)) { state.codex.push(id); codexBackfilled = true; }
      }
    }
  }
  if (codexBackfilled) persist();

  buildPartyForm();
  wireControls();
  wireAudio();
  renderHud();
  renderParty();
  showTitle();
}

boot();

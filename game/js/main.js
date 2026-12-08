// Точка входа: состояние, экраны и связка движка с контентом P0.

import { loadAct, loadNode, loadDialogue, validateContent } from "./engine/content.js";
import { createScene } from "./engine/scene.js";
import { createDialogue } from "./engine/dialogue.js";
import { createSave, SAVE_VERSION } from "./engine/save.js";
import { createSignsTask } from "./engine/tasks/m9-signs.js";
import { createLabelsTask, renderReport } from "./engine/tasks/m1-sort.js";

const $ = (selector, root = document) => root.querySelector(selector);

const STORAGE_KEY = "quiet-flame-academy";
const SCREEN_NAMES = ["title", "scene", "dialogue", "task", "report", "result"];

const ui = { selectedJar: null, selectedTool: null };
const save = createSave({ key: STORAGE_KEY, version: SAVE_VERSION });
const state = normalizeState(save.load());

let act = null;
let node = null;
let dialogueData = null;
let scene = null;
let dialogue = null;
let signs = null;
let labels = null;
let signedCount = 0;
let toastTimer = 0;
let saveWarned = false;

/* ---------- состояние ---------- */

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function emptyP0() {
  return {
    hotspots: [],
    dialogueDone: false,
    dialogueIndex: 0,
    tests: {},
    labels: {},
    completed: false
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
    progress: { P0: emptyP0() },
    codex: [],
    inventory: [],
    sparks: 0,
    settings: { text: 1, motion: true, music: 0, sfx: 0 },
    updated: null
  };
}

function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;

  const normalized = { ...base, ...raw };
  const rawProgress = raw.progress && typeof raw.progress === "object" ? raw.progress : {};
  normalized.progress = { ...base.progress, ...rawProgress };

  const rawP0 = rawProgress.P0 && typeof rawProgress.P0 === "object" ? rawProgress.P0 : {};
  const p0 = { ...emptyP0(), ...rawP0 };
  p0.hotspots = Array.isArray(rawP0.hotspots)
    ? rawP0.hotspots.filter((id) => typeof id === "string")
    : [];
  p0.tests = rawP0.tests && typeof rawP0.tests === "object" ? rawP0.tests : {};
  for (const key of Object.keys(p0.tests)) {
    if (!Array.isArray(p0.tests[key])) delete p0.tests[key];
  }
  p0.labels = rawP0.labels && typeof rawP0.labels === "object" ? rawP0.labels : {};
  p0.dialogueIndex = Number.isInteger(rawP0.dialogueIndex) ? Math.max(rawP0.dialogueIndex, 0) : 0;
  p0.dialogueDone = Boolean(rawP0.dialogueDone);
  p0.completed = Boolean(rawP0.completed);
  normalized.progress.P0 = p0;

  normalized.party = Array.isArray(raw.party)
    ? raw.party.filter((member) => member && typeof member.name === "string")
    : [];
  normalized.partySize = clamp(Number(normalized.partySize) || 1, 1, 6);
  normalized.activePlayer = clamp(Number(normalized.activePlayer) || 0, 0, Math.max(normalized.party.length - 1, 0));
  normalized.tokens = Array.isArray(normalized.tokens) ? normalized.tokens : [];
  normalized.sparks = Number.isFinite(normalized.sparks) ? normalized.sparks : 0;
  return normalized;
}

function p0State() {
  return state.progress.P0;
}

function resetP0() {
  Object.assign(p0State(), emptyP0());
}

function taskT1() {
  return node.taskData["P0-T1"];
}

function taskT2() {
  return node.taskData["P0-T2"];
}

function taskT3() {
  return node.taskData["P0-T3"];
}

function allLabelsCorrect() {
  const answer = taskT3().answer;
  return taskT2().jars.every((jar) => p0State().labels[jar.id] === answer[jar.id]);
}

function countTests() {
  const t2 = taskT2();
  return t2.jars.reduce((sum, jar) => {
    const tests = p0State().tests[jar.id];
    return sum + (Array.isArray(tests) ? tests.length : 0);
  }, 0);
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

function showScene() {
  if (scene) scene.refresh();
  showScreen("scene");
}

function showDialogue() {
  if (dialogue) dialogue.render();
  showScreen("dialogue");
}

function showTask() {
  if (signs) signs.refresh();
  if (labels) labels.render();
  updateProgress();
  showScreen("task");
}

function showReport() {
  const t2 = taskT2();
  const t3 = taskT3();

  const mismatches = renderReport({
    container: $("#reportTable"),
    jars: t2.jars,
    tools: t2.tools,
    task: t3,
    state: p0State()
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

function showResult() {
  const t1 = taskT1();
  const t2 = taskT2();
  const t3 = taskT3();
  const hero = state.party[0] || { name: "Стажёр", style: "" };
  const style = (t1.styles || []).find((item) => item.id === hero.style);
  const names = (t3.substances || []).map((substance) => substance.name).join(", ");

  $("#resultText").textContent = `${hero.name}, подписаны все банки: ${names}.`;

  const stats = [
    ["Тесты", `${countTests()}/${t2.jars.length * t2.testsPerJar}`],
    ["Ярлыки", `${Object.keys(p0State().labels).length}/${t2.jars.length}`],
    ["Стиль", style ? style.name : "—"],
    ["Игроков", String(state.partySize)],
    ["Искры", `+${state.sparks}`]
  ];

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
  const t1 = taskT1();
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

function stageLabel() {
  const p0 = p0State();
  const t2 = taskT2();
  if (p0.completed) return "P0 пройден";
  if (Object.keys(p0.labels).length >= t2.jars.length) return "итоговый отчёт";
  if (p0.dialogueDone) return "расследование";
  const required = node.sceneData.hotspots.filter((hotspot) => hotspot.required);
  const found = required.filter((hotspot) => p0.hotspots.includes(hotspot.id)).length;
  if (found >= required.length) return "диалог";
  return "сцена у ворот";
}

function renderContinue() {
  const box = $("#continueBox");
  if (!box) return;
  if (!state.party.length) {
    box.hidden = true;
    return;
  }
  const hero = state.party[0];
  $("#continueText").textContent = `${hero.name} · ${stageLabel()} · искры: ${state.sparks}`;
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
  state.sparks = 0;

  resetP0();
  ui.selectedJar = null;
  signedCount = 0;
  saveWarned = false;

  persist();
  showScene();
  notify(node.sceneData.goal);
}

function resume() {
  const p0 = p0State();
  signedCount = Object.keys(p0.labels).length;

  if (p0.completed) {
    showResult();
    return;
  }
  if (signedCount >= taskT2().jars.length) {
    showReport();
    return;
  }
  if (p0.dialogueDone) {
    showTask();
    return;
  }

  const required = node.sceneData.hotspots.filter((hotspot) => hotspot.required);
  const found = required.filter((hotspot) => p0.hotspots.includes(hotspot.id)).length;
  if (found >= required.length) {
    showDialogue();
    return;
  }
  showScene();
}

function resetAll() {
  const confirmed = window.confirm("Сбросить сохранение и начать заново?");
  if (!confirmed) return;

  save.reset();

  state.party = [];
  state.partySize = 1;
  state.mode = "solo";
  state.activePlayer = 0;
  state.tokens = [];
  state.sparks = 0;
  state.settings = { text: 1, motion: true, music: 0, sfx: 0 };
  state.updated = null;

  resetP0();
  ui.selectedJar = null;
  ui.selectedTool = null;
  signedCount = 0;
  saveWarned = false;

  if (signs) signs.resetSelection();
  if (labels) labels.render();
  if (scene) scene.refresh();
  if (dialogue) dialogue.render();
  buildPartyForm();
  renderHud();
  showTitle();
  notify("Сохранение сброшено.");
}

/* ---------- задачи ---------- */

function updateProgress() {
  const t2 = taskT2();
  const jars = t2.jars;
  const labelsCount = Object.keys(p0State().labels).length;
  const tests = countTests();

  $("#progressText").textContent = `тесты ${tests}/${jars.length * t2.testsPerJar} · ярлыки ${labelsCount}/${jars.length}`;
  $("#btnOpenReport").hidden = labelsCount < jars.length;
}

function handleTaskChange(change) {
  const jars = taskT2().jars;
  if (signs) signs.refresh();
  if (labels) labels.render();
  updateProgress();
  persist();

  const total = jars.length;
  const now = Object.keys(p0State().labels).length;
  const justSignedLast = now >= total && signedCount < total;
  signedCount = now;

  if (justSignedLast) showReport();
  return change;
}

function showHint() {
  const t2 = taskT2();
  const hints = t2.hints || {};
  const p0 = p0State();
  const tests = countTests();

  if (tests === 0) {
    notify(hints.nudge || "Выбери банку, затем инструмент.");
    return;
  }

  const waterTool = t2.tools.find((tool) => tool.field === "water");
  const dissolved = waterTool
    ? t2.jars.filter((jar) => {
        const used = Array.isArray(p0.tests[jar.id]) ? p0.tests[jar.id] : [];
        return used.includes(waterTool.id) && jar.observations.water === "растворяется";
      })
    : [];

  if (dissolved.length >= 2 && hints.solution) {
    notify(hints.solution);
    return;
  }
  notify(hints.rule || "Сверь таблицу улик: двух признаков достаточно для вывода.");
}

function resetTask() {
  const p0 = p0State();
  p0.tests = {};
  p0.labels = {};
  p0.completed = false;
  ui.selectedJar = null;
  signedCount = 0;

  if (signs) signs.refresh();
  if (labels) labels.render();
  updateProgress();
  persist();
  notify("Задача сброшена: тесты и ярлыки очищены.");
}

function completeNode() {
  if (!allLabelsCorrect()) {
    showReport();
    return;
  }

  const p0 = p0State();
  p0.completed = true;
  const reward = node.rewards && Number.isFinite(node.rewards.sparks) ? node.rewards.sparks : 1;
  state.sparks = Math.max(state.sparks, reward);
  persist();
  showResult();
}

function playAgain() {
  resetP0();
  ui.selectedJar = null;
  signedCount = 0;

  if (signs) signs.resetSelection();
  if (labels) labels.render();
  updateProgress();
  persist();
  showScene();
  notify(node.sceneData.goal);
}

/* ---------- инициализация ---------- */

function initTasks() {
  const t2 = taskT2();
  const t3 = taskT3();

  signs = createSignsTask({
    jarsEl: $("#jars"),
    toolsEl: $("#tools"),
    evidenceBody: $("#evidenceBody"),
    task: t2,
    state: p0State(),
    ui,
    substances: t3.substances,
    answer: t3.answer,
    notify,
    onChange: handleTaskChange,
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
    state: p0State(),
    ui,
    notify,
    onChange: handleTaskChange
  });
}

function initScene() {
  scene = createScene({
    root: $("#hotspots"),
    countEl: $("#hotspotCount"),
    textEl: $("#sceneText"),
    goalEl: $("#sceneGoal"),
    button: $("#btnToDialogue"),
    node,
    state: p0State(),
    onChange: () => persist()
  });
}

function initDialogue() {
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
    state: p0State(),
    onChange: () => persist(),
    onComplete: () => showTask()
  });
}

function toggleHint() {
  const list = $("#hotspots");
  const button = $("#btnShowHint");
  if (!list || !button) return;
  const on = list.classList.toggle("show-hints");
  button.setAttribute("aria-pressed", String(on));
  button.textContent = on ? "Скрыть подсветку" : "Показать объекты";
  notify(on ? "Подсвечены обязательные объекты." : "Подсветка выключена.");
}

function wireControls() {
  $("#partyForm").addEventListener("submit", handleStart);
  $("#btnContinue").addEventListener("click", resume);
  $("#btnReset").addEventListener("click", resetAll);
  $("#btnResultReset").addEventListener("click", resetAll);
  $("#btnPlayAgain").addEventListener("click", playAgain);
  $("#btnShowHint").addEventListener("click", toggleHint);
  $("#btnToDialogue").addEventListener("click", () => {
    if (!$("#btnToDialogue").disabled) showDialogue();
  });
  $("#btnTaskHint").addEventListener("click", showHint);
  $("#btnTaskReset").addEventListener("click", resetTask);
  $("#btnOpenReport").addEventListener("click", showReport);
  $("#btnFixLabels").addEventListener("click", () => {
    showTask();
    notify("Выбери банку и исправь вывод.");
  });
  $("#btnDone").addEventListener("click", completeNode);
}

function showBootError(error) {
  const box = $("#bootError");
  if (!box) return;
  box.hidden = false;
  const reason = error && error.message ? error.message : "неизвестная ошибка";
  box.textContent = `Контент не загрузился: ${reason}. Запусти игру через локальный сервер: python -m http.server 8141 — и открой http://127.0.0.1:8141/.`;
}

async function boot() {
  try {
    [act, node, dialogueData] = await Promise.all([
      loadAct("prologue"),
      loadNode("P0"),
      loadDialogue("P0")
    ]);
    validateContent({ act, node, dialogue: dialogueData });
  } catch (error) {
    showBootError(error);
    return;
  }

  signedCount = Object.keys(p0State().labels).length;
  buildPartyForm();
  initTasks();
  initScene();
  initDialogue();
  wireControls();
  renderHud();
  showTitle();
}

boot();

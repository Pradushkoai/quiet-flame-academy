// M11: сборка прибора и газ. Режимы из taskData.mode:
// assemble — выстроить детали по порядку и достроить инструкцию;
// collect — выбрать способ собирания газа; test — выбрать пробу;
// safety — найти действие, которое нарушает правила.
// Ошибка объясняет, что не так, и не блокирует правку.

import { el, actionButton } from "../dom.js";
import { formatFormula, orderMatches, sameSet } from "../rules.js";

export function createApparatusTask({ root, task, state, notify, onChange, onError, sfx = noop }) {
  const mode = task.mode || "collect";
  if (mode === "assemble") return createAssemble({ root, task, state, notify, onChange, onError });
  return createChoice({ root, task, state, notify, onChange, onError, mode, sfx });
}

function noop() {}

/* ---------- выбор способа собирания, пробы и безопасного действия ---------- */

function gasLine(task) {
  const gas = task.gas;
  if (!gas) return null;
  const name = gas.name || "газ";
  const formula = gas.formula ? ` (${formatFormula(gas.formula)})` : "";
  return el("p", "progress-line", `Газ: ${name}${formula}`);
}

function testLine(task) {
  const test = task.test;
  if (!test) return null;
  return el("p", "note", `Проба: ${test.name}.`);
}

function createChoice({ root, task, state, notify, onChange, onError, mode, sfx = noop }) {
  const options = Array.isArray(task.options) ? task.options : [];
  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (typeof state.chosen !== "string") state.chosen = null;
  if (typeof state.solved !== "boolean") state.solved = false;

  const hints = task.hints || {};

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    if (mode === "collect" || mode === "test") {
      const line = gasLine(task);
      if (line) root.append(line);
    }
    if (mode === "test") {
      const line = testLine(task);
      if (line) root.append(line);
    }
    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const list = el("div", "quiz-options");
    for (const option of options) {
      const btn = actionButton(option.text, () => choose(option), "quiz-option");
      if (state.chosen === option.id) btn.classList.add("is-ok");
      if (state.wrong.includes(option.id) && state.chosen !== option.id) btn.classList.add("is-wrong");
      btn.setAttribute("aria-pressed", String(state.chosen === option.id));
      if (state.solved) btn.disabled = true;
      list.append(btn);
    }
    root.append(list);

    if (mode === "safety") root.append(el("p", "note safety-note", "В игре опыт симулируется. В классе — только с учителем."));

    if (state.solved) {
      const chosen = options.find((option) => option.id === state.chosen);
      root.append(el("p", "task-feedback is-ok", chosen ? chosen.why : ""));
      if (mode === "test" && task.test) {
        root.append(el("p", "task-feedback is-ok", `${task.test.name}: ${task.test.result}. ${task.test.why || ""}`.trim()));
      }
      if (hints.solution) root.append(el("p", "note", hints.solution));
    }
  }

  function choose(option) {
    if (state.solved) return;
    if (option.correct) {
      if (mode === "test") sfx("gas");
      state.chosen = option.id;
      state.solved = true;
      notify(`${option.why || ""} ${hints.solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }
    if (!state.wrong.includes(option.id)) state.wrong.push(option.id);
    render();
    if (typeof onError === "function") onError(option.why || hints.nudge || "Не подходит: проверь прибор.");
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

/* ---------- сборка прибора и достройка инструкции ---------- */

function createAssemble({ root, task, state, notify, onChange, onError }) {
  const parts = Array.isArray(task.parts) ? task.parts : [];
  const order = Array.isArray(task.correct_order) ? task.correct_order : [];
  const missing = Array.isArray(task.missing) ? task.missing : [];

  if (!Array.isArray(state.sequence)) state.sequence = [];
  if (!Array.isArray(state.missingPicked)) state.missingPicked = [];
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.feedback !== "string") state.feedback = "";

  const partById = new Map(parts.map((part) => [part.id, part]));
  const hints = task.hints || {};

  function name(id) {
    return partById.has(id) ? partById.get(id).name : id;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `деталей в приборе ${state.sequence.length} / ${parts.length}`));
    root.replaceChildren(head);

    if (hints.nudge) root.append(el("p", "note", hints.nudge));

    if (task.instruction) root.append(el("p", "note", `Инструкция Риты: ${task.instruction}`));

    const pool = el("div", "station-pool");
    for (const part of parts) {
      const used = state.sequence.includes(part.id);
      const btn = actionButton(part.name, () => addPart(part), "station-btn");
      btn.disabled = used || state.solved;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    root.append(pool);

    const chain = el("ol", "station-chain");
    if (!state.sequence.length) {
      chain.append(el("li", "chain-empty", "Пока пусто: выбери первую деталь прибора."));
    }
    for (const id of state.sequence) {
      chain.append(el("li", "", name(id)));
    }
    root.append(chain);

    root.append(el("p", "note", "Дострой инструкцию: отметь шаги, которых в ней не хватает."));
    const patch = el("div", "atom-pool");
    for (const part of parts) {
      const picked = state.missingPicked.includes(part.id);
      const btn = actionButton(part.name, () => toggleMissing(part), "chip-btn");
      btn.classList.toggle("is-current", picked);
      btn.setAttribute("aria-pressed", String(picked));
      btn.disabled = state.solved;
      patch.append(btn);
    }
    root.append(patch);

    const actions = el("div", "actions");
    const run = actionButton("Собрать прибор", verify, "btn btn-small btn-primary");
    run.disabled = state.solved || state.sequence.length !== parts.length;
    const undo = actionButton("Убрать последнюю", undoLast, "btn btn-small btn-ghost");
    undo.disabled = state.solved || !state.sequence.length;
    const reset = actionButton("Сбросить порядок", resetOrder, "btn btn-small btn-ghost");
    reset.disabled = state.solved || !state.sequence.length;
    actions.append(run, undo, reset);
    root.append(actions);

    if (state.feedback === "retry") root.append(el("p", "task-feedback is-warn", hints.rule || ""));
    if (state.solved) {
      if (task.why) root.append(el("p", "note", task.why));
      if (hints.solution) root.append(el("p", "task-feedback is-ok", hints.solution));
    }
  }

  function addPart(part) {
    if (state.solved || state.sequence.includes(part.id)) return;
    state.sequence.push(part.id);
    state.feedback = "";
    render();
  }

  function undoLast() {
    if (state.solved) return;
    state.sequence.pop();
    state.feedback = "";
    render();
  }

  function resetOrder() {
    if (state.solved) return;
    state.sequence = [];
    state.feedback = "";
    render();
  }

  function toggleMissing(part) {
    if (state.solved) return;
    const index = state.missingPicked.indexOf(part.id);
    if (index >= 0) state.missingPicked.splice(index, 1);
    else state.missingPicked.push(part.id);
    state.feedback = "";
    render();
  }

  function explainOrder() {
    const index = order.findIndex((id, position) => state.sequence[position] !== id);
    if (index < 0) return "";
    const expected = order[index];
    const actual = state.sequence[index];
    return `Шаг ${index + 1}: сейчас «${name(actual)}», а нужен «${name(expected)}». ${hints.nudge || ""}`.trim();
  }

  function explainMissing() {
    const extra = state.missingPicked.find((id) => !missing.includes(id));
    if (extra) return `«${name(extra)}» в инструкции есть — этот шаг не пропущен. ${hints.nudge || ""}`.trim();
    const absent = missing.filter((id) => !state.missingPicked.includes(id));
    if (absent.length) {
      return `В инструкции не хватает: ${absent.map(name).join(", ")}. ${hints.nudge || ""}`.trim();
    }
    return "";
  }

  function verify() {
    if (state.solved || state.sequence.length !== parts.length) return;
    if (!orderMatches(order, state.sequence)) {
      state.feedback = "retry";
      const message = explainOrder();
      render();
      if (typeof onError === "function") onError(message);
      return;
    }
    if (!sameSet(state.missingPicked, missing)) {
      state.feedback = "retry";
      const message = explainMissing();
      render();
      if (typeof onError === "function") onError(message);
      return;
    }
    state.feedback = "ok";
    state.solved = true;
    notify(`Прибор собран. ${hints.solution || ""}`.trim());
    render();
    if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

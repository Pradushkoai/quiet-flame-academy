// M4: pipeline разделения. Три режима из taskData.mode:
// components — выбрать компоненты; methods — выбрать методы; order — выстроить станции.
// Ошибка даёт данные и подсказку, не блокирует.

import { el, actionButton } from "../dom.js";
import { sameSet, orderMatches } from "../rules.js";

export function createPipelineTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || "order";

  if (mode === "order") return createOrderTask({ root, task, state, notify, onChange, onError });
  return createSelectTask({ root, task, state, notify, onChange, onError, mode });
}

function createSelectTask({ root, task, state, notify, onChange, onError, mode }) {
  const options = Array.isArray(task.options) ? task.options : [];
  if (!Array.isArray(state.selected)) state.selected = [];
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.feedback !== "string") state.feedback = "";

  const correctIds = options.filter((option) => option.correct).map((option) => option.id);

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    if (mode === "components" && task.mixture) {
      head.append(el("p", "progress-line", `смесь: ${task.mixture.label}`));
    }
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const list = el("div", "select-list");
    for (const option of options) {
      const active = state.selected.includes(option.id);
      const btn = actionButton("", () => toggle(option), "select-option");
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("is-current", active);
      btn.disabled = state.solved;
      btn.append(el("span", "select-name", option.name));
      if (option.property) btn.append(el("span", "select-note", option.property));
      list.append(btn);
    }
    root.append(list);

    const actions = el("div", "actions");
    const check = actionButton("Проверить", checkSelection, "btn btn-small btn-primary");
    check.disabled = state.solved;
    actions.append(check);
    root.append(actions);

    if (state.feedback === "retry") root.append(el("p", "task-feedback is-warn", hints.rule || ""));
    if (state.solved) root.append(el("p", "task-feedback is-ok", (task.hints || {}).solution || ""));
  }

  function toggle(option) {
    if (state.solved) return;
    const index = state.selected.indexOf(option.id);
    if (index >= 0) state.selected.splice(index, 1);
    else state.selected.push(option.id);
    state.feedback = "";
    render();
  }

  function checkSelection() {
    if (state.solved) return;
    if (sameSet(state.selected, correctIds)) {
      state.solved = true;
      state.feedback = "ok";
      notify(`Верно. ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      state.feedback = "retry";
      const extra = state.selected.find((id) => !correctIds.includes(id));
      const extraOption = options.find((option) => option.id === extra);
      const message = extraOption && extraOption.why
        ? extraOption.why
        : `Не всё верно. ${(task.hints || {}).nudge || ""}`.trim();
      render();
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

function createOrderTask({ root, task, state, notify, onChange, onError }) {
  const stations = Array.isArray(task.stations) ? task.stations : [];
  const answer = Array.isArray(task.answer) ? task.answer : [];
  if (!Array.isArray(state.sequence)) state.sequence = [];
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.feedback !== "string") state.feedback = "";

  const stationById = new Map(stations.map((station) => [station.id, station]));

  function name(id) {
    return stationById.has(id) ? stationById.get(id).name : id;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `станций в цепочке ${state.sequence.length} / ${stations.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const pool = el("div", "station-pool");
    for (const station of stations) {
      const used = state.sequence.includes(station.id);
      const btn = actionButton(station.name, () => add(station), "station-btn");
      btn.disabled = used || state.solved;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    root.append(pool);

    const chain = el("ol", "station-chain");
    if (!state.sequence.length) {
      chain.append(el("li", "chain-empty", "Пока пусто: выбери первую станцию."));
    }
    for (const id of state.sequence) {
      const item = el("li", "", name(id));
      if (stationById.has(id) && stationById.get(id).why) {
        item.append(el("span", "chain-why", stationById.get(id).why));
      }
      chain.append(item);
    }
    root.append(chain);

    const actions = el("div", "actions");
    const run = actionButton("Запустить поток", runPipeline, "btn btn-small btn-primary");
    run.disabled = state.solved || state.sequence.length !== stations.length;
    const undo = actionButton("Убрать последнюю", undoLast, "btn btn-small btn-ghost");
    undo.disabled = state.solved || !state.sequence.length;
    const reset = actionButton("Сбросить порядок", resetOrder, "btn btn-small btn-ghost");
    reset.disabled = state.solved || !state.sequence.length;
    actions.append(run, undo, reset);
    root.append(actions);

    if (task.safety) root.append(el("p", "note safety-note", `Безопасность: ${task.safety}`));
    if (state.feedback === "retry") root.append(el("p", "task-feedback is-warn", hints.rule || ""));
    if (state.solved) root.append(el("p", "task-feedback is-ok", (task.hints || {}).solution || ""));
  }

  function add(station) {
    if (state.solved || state.sequence.includes(station.id)) return;
    state.sequence.push(station.id);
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

  function explainMismatch() {
    const index = answer.findIndex((id, position) => state.sequence[position] !== id);
    if (index < 0) return "";
    const expected = answer[index];
    const actual = state.sequence[index];
    const errors = task.errors || {};
    const key = `${actual}-before-${expected}`;
    if (errors[key]) return errors[key];
    return `Станция «${name(actual)}» стоит не на своём месте. ${(task.hints || {}).nudge || ""}`.trim();
  }

  function runPipeline() {
    if (state.solved || state.sequence.length !== stations.length) return;
    if (orderMatches(answer, state.sequence)) {
      state.solved = true;
      state.feedback = "ok";
      notify(`Порядок верный. ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      state.feedback = "retry";
      const message = explainMismatch();
      render();
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

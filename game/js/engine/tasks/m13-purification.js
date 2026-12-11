// M13: очистка воды. Режимы из task.mode:
// order — выстроить этапы очистки в цепочку: отстаивание → фильтрование → обеззараживание;
// choice — выбрать способ обеззараживания или обращение с отходами.
// Ошибка объясняет, что не так, и не блокирует: порядок можно собрать заново,
// а отклонённый вариант — заменить другим.

import { el, actionButton } from "../dom.js";
import { orderMatches } from "../rules.js";

export function createPurificationTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || (Array.isArray(task.stages) && task.stages.length ? "order" : "choice");
  const common = { root, task, state, notify, onChange, onError };
  if (mode === "order") return createOrder(common);
  return createChoice(common);
}

function safetyNote(task) {
  if (typeof task.safety !== "string" || !task.safety.length) return null;
  return el("p", "note safety-note", task.safety);
}

/* ---------- порядок этапов очистки ---------- */

function createOrder({ root, task, state, notify, onChange, onError }) {
  const stages = Array.isArray(task.stages) ? task.stages : [];
  const order = Array.isArray(task.correct_order) ? task.correct_order : [];
  const hints = task.hints || {};
  const stageById = new Map(stages.map((stage) => [stage.id, stage]));

  if (!Array.isArray(state.order)) state.order = [];
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.feedback !== "string") state.feedback = "";

  function name(id) {
    return stageById.has(id) ? stageById.get(id).name : id;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `этапов в цепочке ${state.order.length} / ${stages.length}`));
    root.replaceChildren(head);

    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const pool = el("div", "station-pool");
    for (const stage of stages) {
      const used = state.order.includes(stage.id);
      const btn = actionButton(stage.name, () => addStage(stage), "station-btn");
      btn.disabled = used || state.solved;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    root.append(pool);

    const chain = el("ol", "station-chain");
    if (!state.order.length) {
      chain.append(el("li", "chain-empty", "Пока пусто: выбери первый этап очистки."));
    }
    for (const id of state.order) {
      chain.append(el("li", "", name(id)));
    }
    root.append(chain);

    const actions = el("div", "actions");
    const run = actionButton("Запустить очистку", verify, "btn btn-small btn-primary");
    run.disabled = state.solved || !state.order.length;
    const undo = actionButton("Убрать последний", undoLast, "btn btn-small btn-ghost");
    undo.disabled = state.solved || !state.order.length;
    const reset = actionButton("Сбросить порядок", resetOrder, "btn btn-small btn-ghost");
    reset.disabled = state.solved || !state.order.length;
    actions.append(run, undo, reset);
    root.append(actions);

    const safety = safetyNote(task);
    if (safety) root.append(safety);

    if (state.feedback === "retry") root.append(el("p", "task-feedback is-warn", hints.nudge || ""));
    if (state.solved) {
      if (task.why) root.append(el("p", "note", task.why));
      if (hints.solution) root.append(el("p", "task-feedback is-ok", hints.solution));
    }
  }

  function addStage(stage) {
    if (state.solved || state.order.includes(stage.id)) return;
    state.order.push(stage.id);
    state.feedback = "";
    render();
  }

  function undoLast() {
    if (state.solved) return;
    state.order.pop();
    state.feedback = "";
    render();
  }

  function resetOrder() {
    if (state.solved) return;
    state.order = [];
    state.feedback = "";
    render();
  }

  function explainOrder() {
    const missing = order.filter((id) => !state.order.includes(id));
    if (missing.length) {
      const list = missing.map((id) => `«${name(id)}»`).join(", ");
      return `Этап пропущен: в цепочке нет ${list}. ${hints.nudge || ""}`.trim();
    }
    const index = order.findIndex((id, position) => state.order[position] !== id);
    if (index >= 0) {
      return `Сейчас шаг ${index + 1}: «${name(state.order[index])}», а нужен «${name(order[index])}». ${hints.nudge || ""}`.trim();
    }
    const extra = state.order.find((id) => !order.includes(id));
    if (extra) return `«${name(extra)}» — лишний этап, в очистке его нет. ${hints.nudge || ""}`.trim();
    return "";
  }

  function verify() {
    if (state.solved || !state.order.length) return;
    if (!orderMatches(order, state.order)) {
      state.feedback = "retry";
      const message = explainOrder();
      render();
      if (typeof onError === "function") onError(message);
      return;
    }
    state.feedback = "ok";
    state.solved = true;
    notify(`Очистка запущена. ${hints.solution || ""}`.trim());
    render();
    if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

/* ---------- выбор способа обеззараживания и обращения с отходами ---------- */

function createChoice({ root, task, state, notify, onChange, onError }) {
  const options = Array.isArray(task.options) ? task.options : [];
  const hints = task.hints || {};

  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (typeof state.choiceId !== "string") state.choiceId = null;
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const list = el("div", "quiz-options");
    for (const option of options) {
      const btn = actionButton(option.text, () => choose(option), "quiz-option");
      if (state.choiceId === option.id) btn.classList.add("is-ok");
      if (state.wrong.includes(option.id) && state.choiceId !== option.id) btn.classList.add("is-wrong");
      btn.setAttribute("aria-pressed", String(state.choiceId === option.id));
      if (state.solved) btn.disabled = true;
      list.append(btn);
    }
    root.append(list);

    const safety = safetyNote(task);
    if (safety) root.append(safety);

    if (state.solved) {
      const chosen = options.find((option) => option.id === state.choiceId);
      root.append(el("p", "task-feedback is-ok", chosen ? chosen.why : ""));
      if (hints.solution) root.append(el("p", "note", hints.solution));
    }
  }

  function choose(option) {
    if (state.solved) return;
    if (option.acceptable) {
      state.choiceId = option.id;
      state.solved = true;
      notify(`${option.why || ""} ${hints.solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }
    if (!state.wrong.includes(option.id)) state.wrong.push(option.id);
    render();
    if (typeof onError === "function") onError(option.why || hints.nudge || "Не подходит: выбери другой вариант.");
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

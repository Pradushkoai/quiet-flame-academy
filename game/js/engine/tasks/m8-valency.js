// M8: крючки валентности. Сборка формул по валентностям, определение
// валентностей элементов и обратная задача «по формуле — валентность».

import { el, actionButton } from "../dom.js";
import { formatFormula } from "../rules.js";
import { createBuildChallenge, romanValency } from "./formula-builder.js";

const DEFAULT_OPTIONS = [1, 2, 3];

export function createValencyTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || "build";
  if (mode === "quiz") return createQuiz({ root, task, state, notify, onChange, onError });
  if (mode === "reverse") return createReverse({ root, task, state, notify, onChange, onError });
  return createBuildChallenge({
    root,
    task,
    state,
    notify,
    onChange,
    onError,
    showValency: true
  });
}

function createQuiz({ root, task, state, notify, onChange, onError }) {
  const elements = Array.isArray(task.elements) ? task.elements : [];
  if (!state.answers || typeof state.answers !== "object") state.answers = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = elements.filter((element) => Number.isFinite(state.answers[element.symbol])).length;
    head.append(el("p", "progress-line", `определено ${done} / ${elements.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const list = el("div", "valency-list");
    for (const element of elements) {
      const row = el("div", "valency-row");
      row.append(el("span", "valency-symbol", element.symbol));
      row.append(el("span", "valency-name", element.name || ""));

      const options = Array.isArray(element.options) && element.options.length
        ? element.options
        : DEFAULT_OPTIONS;
      const buttons = el("div", "valency-options");
      const answered = Number.isFinite(state.answers[element.symbol]);
      for (const value of options) {
        const btn = actionButton(romanValency(value), () => answer(element, value), "valency-btn");
        btn.setAttribute("aria-label", `${element.symbol}: валентность ${romanValency(value)}`);
        if (answered) btn.disabled = true;
        if (answered && Number(state.answers[element.symbol]) === Number(value)) btn.classList.add("is-ok");
        buttons.append(btn);
      }
      row.append(buttons);
      if (answered) row.append(el("p", "task-feedback is-ok", element.why || ""));
      list.append(row);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function answer(element, value) {
    if (state.solved || Number.isFinite(state.answers[element.symbol])) return;
    if (Number(value) === Number(element.answer)) {
      state.answers[element.symbol] = Number(value);
      const all = elements.every((item) => Number.isFinite(state.answers[item.symbol]));
      if (all) {
        state.solved = true;
        notify(`Все валентности определены. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${element.symbol}: валентность ${romanValency(element.answer)}. ${element.why || ""}`.trim());
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message = `${element.symbol}: пока не ${romanValency(value)}. ${element.why || ""}`.trim();
      if (typeof onError === "function") onError(message);
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

function createReverse({ root, task, state, notify, onChange, onError }) {
  const items = Array.isArray(task.items) ? task.items : [];
  if (!state.answers || typeof state.answers !== "object") state.answers = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = items.filter((item) => Number.isFinite(state.answers[item.id])).length;
    head.append(el("p", "progress-line", `разобрано ${done} / ${items.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const list = el("div", "valency-list");
    for (const item of items) {
      const row = el("div", "valency-row valency-reverse");
      const title = el("p", "valency-formula");
      title.append(el("span", "formula-display-inline", formatFormula(item.formula)));
      title.append(el("span", "valency-ask", ` · валентность ${item.ask}`));
      row.append(title);

      const options = Array.isArray(item.options) && item.options.length
        ? item.options
        : DEFAULT_OPTIONS;
      const buttons = el("div", "valency-options");
      const answered = Number.isFinite(state.answers[item.id]);
      for (const value of options) {
        const btn = actionButton(romanValency(value), () => answer(item, value), "valency-btn");
        if (answered) btn.disabled = true;
        if (answered && Number(state.answers[item.id]) === Number(value)) btn.classList.add("is-ok");
        buttons.append(btn);
      }
      row.append(buttons);
      if (answered) row.append(el("p", "task-feedback is-ok", item.why || ""));
      list.append(row);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function answer(item, value) {
    if (state.solved || Number.isFinite(state.answers[item.id])) return;
    if (Number(value) === Number(item.answer)) {
      state.answers[item.id] = Number(value);
      const all = items.every((entry) => Number.isFinite(state.answers[entry.id]));
      if (all) {
        state.solved = true;
        notify(`Обратная задача решена. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${item.ask} в ${formatFormula(item.formula)}: ${romanValency(item.answer)}. ${item.why || ""}`.trim());
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message = `${formatFormula(item.formula)}: пока не ${romanValency(value)}. ${item.why || ""}`.trim();
      if (typeof onError === "function") onError(message);
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

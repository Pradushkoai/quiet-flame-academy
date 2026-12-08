// Краткий вопрос: один верный вариант, объяснение после выбора.

import { el, actionButton } from "../dom.js";

export function createQuizTask({ root, task, state, notify, onChange, onError }) {
  const options = Array.isArray(task.options) ? task.options : [];
  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (typeof state.chosen !== "string") state.chosen = null;
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.nudge) root.append(el("p", "note", hints.nudge));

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

    if (state.solved) {
      const chosen = options.find((option) => option.id === state.chosen);
      root.append(el("p", "task-feedback is-ok", chosen ? chosen.why : ""));
    }
  }

  function choose(option) {
    if (state.solved) return;
    if (option.correct) {
      state.chosen = option.id;
      state.solved = true;
      notify(option.why);
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      if (!state.wrong.includes(option.id)) state.wrong.push(option.id);
      render();
      if (typeof onError === "function") onError(option.why);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

// M0 (spot): обследование сетки клеток. Есть цель — метка; остальные клетки
// дают наблюдения. Ошибок нет: тапать можно всё.

import { el } from "../dom.js";

export function createSpotTask({ root, task, state, notify, onChange }) {
  const cells = Array.isArray(task.cells) ? task.cells : [];
  const targets = cells.filter((cell) => cell.target);
  if (!Array.isArray(state.found)) state.found = [];
  if (typeof state.solved !== "boolean") state.solved = false;
  let reply = task.startText || "Осмотри клетки: одна из них помечена.";

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const found = targets.filter((cell) => state.found.includes(cell.id)).length;
    head.append(el("p", "progress-line", `меток найдено ${found} / ${targets.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const grid = el("div", "spot-grid");
    for (const cell of cells) {
      const foundCell = state.found.includes(cell.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `spot-cell${foundCell ? " is-found" : ""}`;
      btn.textContent = cell.label;
      btn.setAttribute("aria-pressed", String(foundCell));
      btn.setAttribute("aria-label", `${cell.label}: осмотреть`);
      btn.addEventListener("click", () => inspect(cell));
      grid.append(btn);
    }
    root.append(grid);

    root.append(el("p", "scene-text", reply));
    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || task.solvedText || ""));
  }

  function inspect(cell) {
    const firstLook = !state.found.includes(cell.id);
    if (firstLook) state.found.push(cell.id);
    reply = cell.text || `${cell.label}: ничего особенного.`;
    const justSolved = Boolean(cell.target) && !state.solved;
    if (justSolved) {
      state.solved = true;
      if (typeof notify === "function") notify(task.solvedText || cell.text || "Метка найдена.");
    }
    render();
    if ((firstLook || justSolved) && typeof onChange === "function") {
      onChange({ type: "task", taskId: task.id });
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

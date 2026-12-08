// M1: сортировка карточек по корзинам. Ошибка объясняется и не блокирует.
// Данные — из taskData: cards[{id,label,bin,trap,why}], bins[{id,name}].

import { el, actionButton } from "../dom.js";

export function createClassifyTask({ root, task, state, notify, onChange, onError }) {
  const cards = Array.isArray(task.cards) ? task.cards : [];
  const bins = Array.isArray(task.bins) ? task.bins : [];
  if (!state.placed || typeof state.placed !== "object") state.placed = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  const binById = new Map(bins.map((bin) => [bin.id, bin]));

  function binName(id) {
    return binById.has(id) ? binById.get(id).name : id;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `разложено ${Object.keys(state.placed).length} / ${cards.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const grid = el("div", "card-grid");
    for (const card of cards) {
      const row = el("div", "card-row");
      const placed = state.placed[card.id];
      if (placed) {
        row.classList.add("is-placed");
        row.append(el("span", "card-label", card.label));
        row.append(el("span", "card-bin", binName(placed)));
        row.append(el("span", "card-check", "✓"));
      } else {
        row.append(el("span", "card-label", card.label));
        const actions = el("div", "card-actions");
        for (const bin of bins) {
          actions.append(actionButton(bin.name, () => place(card, bin)));
        }
        row.append(actions);
      }
      grid.append(row);
    }
    root.append(grid);
  }

  function place(card, bin) {
    if (state.solved || state.placed[card.id]) return;
    if (bin.id === card.bin) {
      state.placed[card.id] = bin.id;
      const done = Object.keys(state.placed).length >= cards.length;
      if (done) {
        state.solved = true;
        const solution = (task.hints || {}).solution || "";
        notify(`Все карточки разложены. ${solution}`.trim());
      } else {
        notify(`${card.label}: ${bin.name.toLowerCase()} — верно. ${card.why}`);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      if (typeof onError === "function") {
        onError(`«${card.label}» — это не ${bin.name.toLowerCase()}. ${card.why}`);
      }
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

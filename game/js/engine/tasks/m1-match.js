// M1 (match): карта символов. Слева — карточки с названиями/описаниями,
// справа — клетки с символами. Выбери карточку, затем клетку. Ошибка объясняется.

import { el, actionButton } from "../dom.js";

export function createMatchTask({ root, task, state, notify, onChange, onError }) {
  const cards = Array.isArray(task.cards) ? task.cards : [];
  const slots = Array.isArray(task.slots) ? task.slots : [];
  if (!state.assigned || typeof state.assigned !== "object") state.assigned = {};
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.selected !== "string") state.selected = null;

  const cardById = new Map(cards.map((card) => [card.id, card]));
  const usedCards = () => new Set(Object.values(state.assigned));

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(
      el("p", "progress-line", `заполнено ${Object.keys(state.assigned).length} / ${slots.length}`)
    );
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const grid = el("div", "match-grid");
    for (const slot of slots) {
      const cardId = state.assigned[slot.id];
      const card = cardId ? cardById.get(cardId) : null;
      const btn = actionButton("", () => place(slot), `match-slot${card ? " is-done" : ""}`);
      btn.append(el("span", "match-symbol", slot.label));
      btn.append(el("span", "match-label", card ? card.label : "?"));
      btn.setAttribute(
        "aria-label",
        card ? `${slot.label}: ${card.label}` : `Клетка ${slot.label}, пока пусто`
      );
      if (state.solved) btn.disabled = true;
      grid.append(btn);
    }
    root.append(grid);

    const selected = state.selected ? cardById.get(state.selected) : null;
    root.append(
      el(
        "p",
        "target-line",
        selected ? `Выбрано: ${selected.label}. Теперь нажми клетку с символом.` : "Выбери карточку, затем клетку."
      )
    );

    const used = usedCards();
    const list = el("div", "match-cards");
    for (const card of cards) {
      if (used.has(card.id)) continue;
      const btn = actionButton(card.label, () => select(card), "match-card");
      btn.setAttribute("aria-pressed", String(state.selected === card.id));
      if (state.selected === card.id) btn.classList.add("is-current");
      if (state.solved) btn.disabled = true;
      list.append(btn);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function select(card) {
    if (state.solved) return;
    state.selected = card.id;
    render();
  }

  function place(slot) {
    if (state.solved) return;
    const assignedTo = state.assigned[slot.id];
    if (assignedTo) {
      if (typeof notify === "function") notify(`Клетка ${slot.label} уже занята.`);
      return;
    }
    const card = state.selected ? cardById.get(state.selected) : null;
    if (!card) {
      if (typeof notify === "function") notify("Сначала выбери карточку.");
      return;
    }
    if (card.slot === slot.id) {
      state.assigned[slot.id] = card.id;
      state.selected = null;
      const all = slots.every((item) => state.assigned[item.id]);
      if (all) {
        state.solved = true;
        notify(`Карта собрана. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${slot.label}: ${card.label} — верно.`);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message = `${card.label} — не ${slot.label}. ${card.why || (task.hints || {}).nudge || ""}`.trim();
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

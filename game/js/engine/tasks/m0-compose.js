// M0 (состав предмета): выбери вещества, из которых сделан предмет.
// Проверка — множество; ошибка объясняется, предмет можно исправить.

import { el, actionButton } from "../dom.js";
import { sameSet } from "../rules.js";

export function createComposeTask({ root, task, state, notify, onChange, onError }) {
  const options = Array.isArray(task.options) ? task.options : [];
  const items = Array.isArray(task.items) ? task.items : [];
  if (!state.selected || typeof state.selected !== "object") state.selected = {};
  if (!state.feedback || typeof state.feedback !== "object") state.feedback = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  const optionById = new Map(options.map((option) => [option.id, option]));

  function selectedFor(itemId) {
    if (!Array.isArray(state.selected[itemId])) state.selected[itemId] = [];
    return state.selected[itemId];
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = items.filter((item) => state.feedback[item.id] === "ok").length;
    head.append(el("p", "progress-line", `составлено ${done} / ${items.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const list = el("div", "compose-list");
    for (const item of items) {
      const panel = el("div", "compose-item");
      const isOk = state.feedback[item.id] === "ok";
      if (isOk) panel.classList.add("is-ok");

      const title = el("p", "compose-title", item.name);
      if (isOk) title.append(el("span", "card-check", " ✓"));
      panel.append(title);

      const chips = el("div", "chips");
      for (const option of options) {
        const active = selectedFor(item.id).includes(option.id);
        const chip = actionButton(option.name, () => toggle(item, option), "chip-btn");
        chip.setAttribute("aria-pressed", String(active));
        chip.classList.toggle("is-current", active);
        if (isOk) chip.disabled = true;
        chips.append(chip);
      }
      panel.append(chips);

      const actions = el("div", "actions");
      const checkBtn = actionButton("Проверить", () => check(item), "btn btn-small btn-primary");
      checkBtn.disabled = isOk;
      actions.append(checkBtn);
      if (state.feedback[item.id] === "retry") {
        actions.append(el("span", "task-feedback is-warn", "Сверь состав и попробуй снова."));
      }
      if (isOk) actions.append(el("span", "task-feedback is-ok", item.why));
      panel.append(actions);
      list.append(panel);
    }
    root.append(list);
  }

  function toggle(item, option) {
    if (state.solved || state.feedback[item.id] === "ok") return;
    const selected = selectedFor(item.id);
    const index = selected.indexOf(option.id);
    if (index >= 0) selected.splice(index, 1);
    else selected.push(option.id);
    state.feedback[item.id] = "";
    render();
  }

  function check(item) {
    if (state.solved || state.feedback[item.id] === "ok") return;
    const selected = selectedFor(item.id);
    if (sameSet(selected, item.answer)) {
      state.feedback[item.id] = "ok";
      const done = items.every((entry) => state.feedback[entry.id] === "ok");
      if (done) {
        state.solved = true;
        notify(`Состав показан. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${item.name}: ${item.why}`);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      state.feedback[item.id] = "retry";
      const extra = selected.find((id) => !item.answer.includes(id));
      const extraName = extra && optionById.has(extra) ? optionById.get(extra).name : "";
      const message = extraName
        ? `В ${item.name} нет «${extraName}». ${(task.hints || {}).nudge || ""}`.trim()
        : `${item.name}: не хватает вещества. ${(task.hints || {}).nudge || ""}`.trim();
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

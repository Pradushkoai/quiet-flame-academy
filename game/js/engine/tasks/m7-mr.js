// M7: весы Mr. Относительная молекулярная масса — сумма Ar всех атомов.
// Ошибка показывает пропущенный или лишний атом.

import { el, actionButton } from "../dom.js";
import { formatFormula, orderMatches, parseFormula } from "../rules.js";

function mrOf(formula, ar) {
  const counts = parseFormula(formula);
  return Object.entries(counts).reduce(
    (sum, [symbol, count]) => sum + (Number(ar[symbol]) || 0) * count,
    0
  );
}

export function createMrTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || "compute";
  if (mode === "order") return createOrder({ root, task, state, notify, onChange, onError });
  if (mode === "explain") return createExplain({ root, task, state, notify, onChange, onError });
  return createCompute({ root, task, state, notify, onChange, onError });
}

function renderArTable(task) {
  const ar = task.ar || {};
  const entries = Object.entries(ar);
  if (!entries.length) return null;
  const wrap = el("div", "ar-table");
  wrap.append(el("p", "ar-title", "Относительные атомные массы:"));
  const chips = el("div", "ar-chips");
  for (const [symbol, value] of entries) {
    chips.append(el("span", "ar-chip", `${symbol} — ${value}`));
  }
  wrap.append(chips);
  return wrap;
}

function createCompute({ root, task, state, notify, onChange, onError }) {
  const formulas = Array.isArray(task.formulas) ? task.formulas : [];
  const ar = task.ar || {};
  if (!state.values || typeof state.values !== "object") state.values = {};
  if (!state.done || typeof state.done !== "object") state.done = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = formulas.filter((item) => state.done[item.id]).length;
    head.append(el("p", "progress-line", `посчитано ${done} / ${formulas.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const table = renderArTable(task);
    if (table) root.append(table);

    const list = el("div", "mr-list");
    for (const item of formulas) {
      const isDone = Boolean(state.done[item.id]);
      const row = el("div", `mr-row${isDone ? " is-done" : ""}`);
      const title = el("p", "mr-formula");
      title.append(el("span", "formula-display-inline", formatFormula(item.formula)));
      title.append(el("span", "mr-name", item.name ? ` · ${item.name}` : ""));
      row.append(title);

      if (isDone) {
        row.append(el("p", "task-feedback is-ok", `Mr = ${item.expected}. ${item.why || ""}`.trim()));
      } else {
        const controls = el("div", "mr-controls");
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.step = "1";
        input.className = "mr-input";
        input.value = Number.isFinite(state.values[item.id]) ? String(state.values[item.id]) : "";
        input.setAttribute("aria-label", `Mr для формулы ${formatFormula(item.formula)}`);
        input.addEventListener("input", () => {
          const value = Number(input.value);
          state.values[item.id] = Number.isFinite(value) ? value : 0;
        });
        controls.append(input);
        controls.append(actionButton("Проверить", () => check(item), "btn btn-small btn-primary"));
        row.append(controls);
      }
      list.append(row);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function check(item) {
    if (state.solved || state.done[item.id]) return;
    const value = Number(state.values[item.id]);
    if (value === Number(item.expected)) {
      state.done[item.id] = true;
      const done = formulas.every((entry) => state.done[entry.id]);
      if (done) {
        state.solved = true;
        notify(`Все Mr посчитаны. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${formatFormula(item.formula)}: Mr = ${item.expected}. ${item.why || ""}`.trim());
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const expected = item.expected;
      const hint = mrOf(item.formula, ar) === Number(value)
        ? "Сумма верна, но проверь значение атомной массы в таблице."
        : `Сверь сумму Ar по каждому атому. ${(task.hints || {}).nudge || ""}`.trim();
      const message = `${formatFormula(item.formula)}: пока не ${expected}. ${hint}`;
      if (typeof onError === "function") onError(message);
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

function createOrder({ root, task, state, notify, onChange, onError }) {
  const items = Array.isArray(task.items) ? task.items : [];
  const answer = Array.isArray(task.answer) ? task.answer : [];
  const byId = new Map(items.map((item) => [item.id, item]));
  if (!Array.isArray(state.sequence)) state.sequence = [];
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `в цепочке ${state.sequence.length} / ${items.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const pool = el("div", "atom-pool");
    for (const item of items) {
      const used = state.sequence.includes(item.id);
      const btn = actionButton(
        `${formatFormula(item.formula)} · Mr ${item.mr}`,
        () => add(item),
        "atom-chip"
      );
      btn.disabled = used || state.solved;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    root.append(pool);

    const chain = el("ol", "atom-chain");
    if (!state.sequence.length) chain.append(el("li", "chain-empty", "Пока пусто: начни с самой тяжёлой формулы."));
    for (const id of state.sequence) {
      const item = byId.get(id);
      chain.append(el("li", "", item ? `${formatFormula(item.formula)} — Mr ${item.mr}` : id));
    }
    root.append(chain);

    const actions = el("div", "actions");
    const check = actionButton("Проверить порядок", checkOrder, "btn btn-small btn-primary");
    check.disabled = state.solved || state.sequence.length !== items.length;
    actions.append(check);
    const undo = actionButton(
      "Убрать последнюю",
      () => {
        if (state.solved) return;
        state.sequence.pop();
        render();
      },
      "btn btn-small btn-ghost"
    );
    undo.disabled = state.solved || !state.sequence.length;
    actions.append(undo);
    root.append(actions);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function add(item) {
    if (state.solved || state.sequence.includes(item.id)) return;
    state.sequence.push(item.id);
    render();
  }

  function checkOrder() {
    if (state.solved || state.sequence.length !== items.length) return;
    if (orderMatches(answer, state.sequence)) {
      state.solved = true;
      notify(`Порядок верный: чем больше Mr, тем тяжелее формула. ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const index = answer.findIndex((id, position) => state.sequence[position] !== id);
      const expected = byId.get(answer[index]);
      const actual = byId.get(state.sequence[index]);
      const message =
        expected && actual
          ? `На месте ${index + 1}: ${formatFormula(actual.formula)} (Mr ${actual.mr}), а должен ${formatFormula(expected.formula)} (Mr ${expected.mr}).`
          : `Порядок неверный. ${(task.hints || {}).nudge || ""}`;
      if (typeof onError === "function") onError(message);
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

function createExplain({ root, task, state, notify, onChange, onError }) {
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
  return { refresh: render, isSolved: () => state.solved };
}

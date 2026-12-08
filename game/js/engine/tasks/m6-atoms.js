// M6: весы Ar. Три режима — порядок атомов, сравнение пар и объяснение
// относительности атомной массы. Эталон — атом углерода C = 12.

import { el, actionButton } from "../dom.js";
import { orderMatches } from "../rules.js";

function atomIndex(atoms) {
  return new Map(atoms.map((atom) => [atom.id, atom]));
}

export function createAtomsTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || "order";
  if (mode === "compare") return createCompare({ root, task, state, notify, onChange, onError });
  if (mode === "explain") return createExplain({ root, task, state, notify, onChange, onError });
  return createOrder({ root, task, state, notify, onChange, onError });
}

function createOrder({ root, task, state, notify, onChange, onError }) {
  const atoms = Array.isArray(task.atoms) ? task.atoms : [];
  const answer = Array.isArray(task.answer) ? task.answer : [];
  const byId = atomIndex(atoms);
  if (!Array.isArray(state.sequence)) state.sequence = [];
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `в цепочке ${state.sequence.length} / ${atoms.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const pool = el("div", "atom-pool");
    for (const atom of atoms) {
      const used = state.sequence.includes(atom.id);
      const btn = actionButton(`${atom.symbol} · Ar ${atom.ar}`, () => add(atom), "atom-chip");
      btn.disabled = used || state.solved;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    root.append(pool);

    const chain = el("ol", "atom-chain");
    if (!state.sequence.length) chain.append(el("li", "chain-empty", "Пока пусто: начни с самого лёгкого."));
    for (const id of state.sequence) {
      const atom = byId.get(id);
      chain.append(el("li", "", atom ? `${atom.symbol} — Ar ${atom.ar} (${atom.name})` : id));
    }
    root.append(chain);

    const actions = el("div", "actions");
    const checkBtn = actionButton("Проверить порядок", () => check(), "btn btn-small btn-primary");
    checkBtn.disabled = state.solved || state.sequence.length !== atoms.length;
    actions.append(checkBtn);
    const undo = actionButton(
      "Убрать последний",
      () => {
        if (state.solved) return;
        state.sequence.pop();
        render();
      },
      "btn btn-small btn-ghost"
    );
    undo.disabled = state.solved || !state.sequence.length;
    actions.append(undo);
    const reset = actionButton(
      "Сбросить",
      () => {
        if (state.solved) return;
        state.sequence = [];
        render();
      },
      "btn btn-small btn-ghost"
    );
    reset.disabled = state.solved || !state.sequence.length;
    actions.append(reset);
    root.append(actions);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function add(atom) {
    if (state.solved || state.sequence.includes(atom.id)) return;
    state.sequence.push(atom.id);
    render();
  }

  function check() {
    if (state.solved || state.sequence.length !== atoms.length) return;
    if (orderMatches(answer, state.sequence)) {
      state.solved = true;
      notify(`Порядок верный. ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const index = answer.findIndex((id, position) => state.sequence[position] !== id);
      const expected = byId.get(answer[index]);
      const actual = byId.get(state.sequence[index]);
      const message =
        expected && actual
          ? `На месте ${index + 1} стоит ${actual.symbol} (Ar ${actual.ar}), а должен ${expected.symbol} (Ar ${expected.ar}). Чем больше Ar, тем тяжелее атом.`
          : `Порядок неверный. ${(task.hints || {}).nudge || ""}`;
      if (typeof onError === "function") onError(message);
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

function createCompare({ root, task, state, notify, onChange, onError }) {
  const atoms = Array.isArray(task.atoms) ? task.atoms : [];
  const pairs = Array.isArray(task.pairs) ? task.pairs : [];
  const byId = atomIndex(atoms);
  if (!state.answers || typeof state.answers !== "object") state.answers = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = pairs.filter((pair) => state.answers[pair.id]).length;
    head.append(el("p", "progress-line", `сравнено ${done} / ${pairs.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const list = el("div", "pair-list");
    for (const pair of pairs) {
      const left = byId.get(pair.left);
      const right = byId.get(pair.right);
      const row = el("div", "pair-row");
      const title = el("p", "pair-title");
      title.append(
        el("span", "pair-atom", `${left ? left.symbol : pair.left} (Ar ${left ? left.ar : "?"})`),
        el("span", "pair-question", "?"),
        el("span", "pair-atom", `${right ? right.symbol : pair.right} (Ar ${right ? right.ar : "?"})`)
      );
      row.append(title);

      const buttons = el("div", "pair-buttons");
      const answered = state.answers[pair.id];
      for (const option of [
        { id: "lt", label: "меньше" },
        { id: "gt", label: "больше" }
      ]) {
        const btn = actionButton(option.label, () => answer(pair, option.id), "btn btn-small");
        if (answered) btn.disabled = true;
        if (answered === option.id) btn.classList.add("is-ok");
        buttons.append(btn);
      }
      row.append(buttons);

      if (answered) row.append(el("p", "task-feedback is-ok", pair.why || ""));
      list.append(row);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function answer(pair, choice) {
    if (state.solved || state.answers[pair.id]) return;
    if (choice === pair.answer) {
      state.answers[pair.id] = choice;
      const all = pairs.every((item) => state.answers[item.id]);
      if (all) {
        state.solved = true;
        notify(`Все пары сравнены. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${pair.why || "Верно."}`);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message = `${pair.left} и ${pair.right}: ${pair.why || (task.hints || {}).rule || ""}`.trim();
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

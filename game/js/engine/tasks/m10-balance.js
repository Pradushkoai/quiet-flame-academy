// M10: весы уравнений. Масса сохраняется, атомы уравниваются коэффициентами.
// Ошибка объясняет, какой элемент перевешивает, и не блокирует правку.

import { el, actionButton } from "../dom.js";
import { formatFormula, parseFormula } from "../rules.js";

const DEFAULT_PALETTE = [1, 2, 3, 4];

export function createBalanceTask({ root, task, state, notify, onChange, onError, sfx = noop }) {
  const mode = task.mode || "balance";
  if (mode === "weigh") return createWeigh({ root, task, state, notify, onChange, onError, sfx });
  if (mode === "fix") {
    return createEquations({ root, task, state, notify, onChange, onError, fix: true });
  }
  if (Array.isArray(task.equations)) {
    return createEquations({ root, task, state, notify, onChange, onError, fix: false });
  }
  return createPans({ root, task, state, notify, onChange, onError, sfx });
}

function noop() {}

/* ---------- разбор уравнения ---------- */

function equationSides(equation) {
  const [left = "", right = ""] = String(equation || "").split("=");
  const side = (text) =>
    text
      .split("+")
      .map((term) => term.trim())
      .filter(Boolean);
  return { left: side(left), right: side(right) };
}

function atomsOf(terms, coefficients) {
  const totals = {};
  for (const term of terms) {
    const factor = Number(coefficients[term]) || 1;
    for (const [symbol, count] of Object.entries(parseFormula(term))) {
      totals[symbol] = (totals[symbol] || 0) + count * factor;
    }
  }
  return totals;
}

function gcd(a, b) {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right) {
    const rest = left % right;
    left = right;
    right = rest;
  }
  return left;
}

function gcdOf(values) {
  return values.reduce((acc, value) => gcd(acc, value), 0);
}

function countsFor(equation, coefficients) {
  const sides = equationSides(equation);
  return {
    sides,
    left: atomsOf(sides.left, coefficients),
    right: atomsOf(sides.right, coefficients)
  };
}

/* ---------- выбор верного утверждения (весы, восстановление равенства) ---------- */

function createChoice({ root, task, state, notify, onChange, onError, header, sfx = noop }) {
  const options = Array.isArray(task.options) ? task.options : [];
  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (typeof state.chosen !== "string") state.chosen = null;
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    if (header) root.append(header());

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
      if (task.mode === "weigh") sfx("scales");
      state.chosen = option.id;
      state.solved = true;
      notify(`${option.why || ""} ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      if (!state.wrong.includes(option.id)) state.wrong.push(option.id);
      render();
      if (typeof onError === "function") onError(option.why || "Масса не сходится: проверь, все ли вещества учтены.");
    }
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

function readout(label, mass) {
  const value = Number(mass);
  const text = Number.isFinite(value) ? `${value} г` : "—";
  return el("p", "", `${label}: ${text}`);
}

function weighHeader(task) {
  return () => {
    const box = el("div", "mass-readout");
    const vessel = task.vessel || {};
    if (vessel.label) box.append(el("p", "", `${vessel.label}. ${vessel.note || ""}`.trim()));
    for (const weighing of Array.isArray(task.weighings) ? task.weighings : []) {
      box.append(readout(weighing.label, weighing.mass));
    }
    return box;
  };
}

function createWeigh({ root, task, state, notify, onChange, onError, sfx = noop }) {
  return createChoice({ root, task, state, notify, onChange, onError, header: weighHeader(task), sfx });
}

function pansHeader(task) {
  return () => {
    const box = el("div", "mass-readout");
    const pans = task.pans || {};
    if (pans.left) box.append(readout(pans.left.label || "Слева", pans.left.mass));
    if (pans.right) box.append(readout(pans.right.label || "Справа", pans.right.mass));
    const missing = task.missing || {};
    if (missing.label) box.append(el("p", "", `${missing.label}: ${missing.mass} г`));
    return box;
  };
}

function createPans({ root, task, state, notify, onChange, onError, sfx = noop }) {
  return createChoice({ root, task, state, notify, onChange, onError, header: pansHeader(task), sfx });
}

/* ---------- coefficients ---------- */

function createEquations({ root, task, state, notify, onChange, onError, fix }) {
  const equations = Array.isArray(task.equations) ? task.equations : [];
  const palette = Array.isArray(task.palette) && task.palette.length ? task.palette : DEFAULT_PALETTE;

  if (!state.coefs || typeof state.coefs !== "object") state.coefs = {};
  if (!state.done || typeof state.done !== "object") state.done = {};
  if (typeof state.solved !== "boolean") state.solved = false;
  if (!palette.includes(state.selected)) state.selected = palette[0];

  for (const equation of equations) {
    const sides = equationSides(equation.equation);
    if (state.coefs[equation.id] && typeof state.coefs[equation.id] === "object") continue;
    const given = fix && equation.given && typeof equation.given === "object" ? equation.given : {};
    const initial = {};
    for (const term of [...sides.left, ...sides.right]) {
      const value = Number(given[term]);
      initial[term] = Number.isInteger(value) && value > 0 ? value : 1;
    }
    state.coefs[equation.id] = initial;
  }

  function coefficientOf(equation, term) {
    const value = Number((state.coefs[equation.id] || {})[term]);
    return Number.isInteger(value) && value > 0 ? value : 1;
  }

  function slotButton(equation, term) {
    const value = coefficientOf(equation, term);
    const btn = actionButton(String(value), () => place(equation, term), "chip-btn");
    btn.setAttribute("aria-label", `Коэффициент перед ${formatFormula(term)}: ${value}`);
    btn.disabled = state.solved || Boolean(state.done[equation.id]);
    return btn;
  }

  function equationLine(equation) {
    const line = el("p", "mr-formula");
    const sides = equationSides(equation.equation);
    sides.left.forEach((term, index) => {
      if (index > 0) line.append(el("span", "", "+"));
      line.append(slotButton(equation, term));
      line.append(el("span", "formula-display-inline", formatFormula(term)));
    });
    line.append(el("span", "", "="));
    sides.right.forEach((term, index) => {
      if (index > 0) line.append(el("span", "", "+"));
      line.append(slotButton(equation, term));
      line.append(el("span", "formula-display-inline", formatFormula(term)));
    });
    return line;
  }

  function atomChips(equation) {
    const coefficients = {};
    const all = [...equationSides(equation.equation).left, ...equationSides(equation.equation).right];
    for (const term of all) coefficients[term] = coefficientOf(equation, term);
    const counts = countsFor(equation.equation, coefficients);
    const elements = Array.isArray(equation.elements) && equation.elements.length
      ? equation.elements
      : [...new Set([...Object.keys(counts.left), ...Object.keys(counts.right)])];
    const box = el("div", "ar-chips");
    for (const symbol of elements) {
      const left = counts.left[symbol] || 0;
      const right = counts.right[symbol] || 0;
      box.append(el("span", "ar-chip", `${symbol}: ${left} ${left === right ? "=" : "≠"} ${right}`));
    }
    return box;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const done = equations.filter((equation) => state.done[equation.id]).length;
    head.append(el("p", "progress-line", `уравнено ${done} / ${equations.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const paletteBox = el("div", "atom-pool");
    paletteBox.append(el("span", "note", "Коэффициенты:"));
    for (const value of palette) {
      const btn = actionButton(`×${value}`, () => select(value), "chip-btn");
      btn.classList.toggle("is-current", state.selected === value);
      btn.setAttribute("aria-pressed", String(state.selected === value));
      btn.disabled = state.solved;
      paletteBox.append(btn);
    }
    root.append(paletteBox);

    const list = el("div", "mr-list");
    for (const equation of equations) {
      const isDone = Boolean(state.done[equation.id]);
      const row = el("div", `mr-row${isDone ? " is-done" : ""}`);

      const title = el("p", "mr-formula");
      title.append(el("span", "formula-display-inline", equation.name || "уравнение"));
      if (fix && equation.mistake) title.append(el("span", "mr-name", ` · ${equation.mistake}`));
      row.append(title);

      row.append(equationLine(equation));
      row.append(atomChips(equation));

      if (isDone) {
        row.append(el("p", "task-feedback is-ok", equation.why || ""));
      } else {
        const actions = el("div", "mr-controls");
        const check = actionButton("Проверить", () => verify(equation), "btn btn-small btn-primary");
        check.disabled = state.solved;
        actions.append(check);
        row.append(actions);
      }

      list.append(row);
    }
    root.append(list);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function select(value) {
    if (state.solved) return;
    state.selected = value;
    render();
  }

  function place(equation, term) {
    if (state.solved || state.done[equation.id]) return;
    const value = Number(state.selected) || 1;
    state.coefs[equation.id][term] = value;
    render();
  }

  function verify(equation) {
    if (state.solved || state.done[equation.id]) return;
    const sides = equationSides(equation.equation);
    const coefficients = {};
    for (const term of [...sides.left, ...sides.right]) coefficients[term] = coefficientOf(equation, term);
    const counts = countsFor(equation.equation, coefficients);
    const elements = Array.isArray(equation.elements) && equation.elements.length
      ? equation.elements
      : [...new Set([...Object.keys(counts.left), ...Object.keys(counts.right)])];
    const hints = task.hints || {};

    const wrong = elements.filter(
      (symbol) => (counts.left[symbol] || 0) !== (counts.right[symbol] || 0)
    );
    if (wrong.length) {
      const symbol = wrong[0];
      const left = counts.left[symbol] || 0;
      const right = counts.right[symbol] || 0;
      if (typeof onError === "function") {
        onError(
          `Элемент ${symbol} перевешивает: слева ${left}, справа ${right}. ${hints.nudge || ""}`.trim()
        );
      }
      return;
    }

    const values = Object.values(coefficients);
    const common = gcdOf(values);
    if (common > 1) {
      if (typeof onError === "function") {
        onError(
          `Атомы сошлись, но коэффициенты не минимальные: все делятся на ${common}. ${hints.rule || "Оставь наименьшие целые."}`.trim()
        );
      }
      return;
    }

    state.done[equation.id] = true;
    const all = equations.every((entry) => state.done[entry.id]);
    if (all) {
      state.solved = true;
      notify(`Все уравнения уравнены. ${hints.solution || ""}`.trim());
    } else {
      notify(`${equation.name || "Уравнение"}: ${equation.why || "атомы сходятся"}`);
    }
    render();
    if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

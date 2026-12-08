// Общий конструктор формул (M5 и M8): палитра символов, поле со степперами индексов,
// проверка по составу. Ошибка показывает лишний или недостающий атом, не блокирует.

import { el, actionButton } from "../dom.js";
import {
  compositionDelta,
  compositionMatches,
  formatFormula,
  parseFormula
} from "../rules.js";

const ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV" };

export function romanValency(value) {
  return ROMAN[Number(value)] || String(value);
}

export function partsFromFormula(formula) {
  return Object.entries(parseFormula(formula)).map(([symbol, count]) => ({ symbol, count }));
}

export function targetComposition(target) {
  if (target && target.composition && typeof target.composition === "object") return target.composition;
  return parseFormula(target && target.formula);
}

function ensureState(state, targets, initial) {
  if (!state.parts || typeof state.parts !== "object") state.parts = {};
  if (!state.done || typeof state.done !== "object") state.done = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  for (const target of targets) {
    if (!Array.isArray(state.parts[target.id])) {
      const seed = initial && Array.isArray(initial[target.id]) ? initial[target.id] : [];
      state.parts[target.id] = seed.map((part) => ({ symbol: part.symbol, count: part.count }));
    }
  }

  const currentValid =
    state.current && targets.some((target) => target.id === state.current) && !state.done[state.current];
  if (!currentValid) {
    const next = targets.find((target) => !state.done[target.id]);
    state.current = next ? next.id : targets[0] ? targets[0].id : null;
  }
}

function describeDelta(delta) {
  if (delta.extra.length) {
    const extra = delta.extra[0];
    return `Лишний атом: ${extra.symbol}${extra.count > 1 ? ` × ${extra.count}` : ""}.`;
  }
  if (delta.missing.length) {
    const missing = delta.missing[0];
    return `Не хватает: ${missing.symbol}${missing.count > 1 ? ` × ${missing.count}` : ""}.`;
  }
  return "Состав пока не совпадает.";
}

export function createBuildChallenge({
  root,
  task,
  state,
  notify,
  onChange,
  onError,
  showValency = false,
  initial = null
}) {
  const targets = Array.isArray(task.targets) ? task.targets : [];
  const palette = Array.isArray(task.palette) ? task.palette : [];
  const valencies = task.valencies || {};
  ensureState(state, targets, initial);

  const targetById = new Map(targets.map((target) => [target.id, target]));

  function currentTarget() {
    return targetById.get(state.current) || null;
  }

  function parts() {
    const target = currentTarget();
    if (!target) return [];
    if (!Array.isArray(state.parts[target.id])) state.parts[target.id] = [];
    return state.parts[target.id];
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    const doneCount = targets.filter((target) => state.done[target.id]).length;
    head.append(el("p", "progress-line", `собрано ${doneCount} / ${targets.length}`));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));
    if (showValency && Object.keys(valencies).length) {
      root.append(
        el(
          "p",
          "note valency-note",
          `Валентности: ${Object.entries(valencies)
            .map(([symbol, value]) => `${symbol} ${romanValency(value)}`)
            .join(", ")}.`
        )
      );
    }

    const targetList = el("div", "formula-targets");
    for (const target of targets) {
      const active = target.id === state.current;
      const done = Boolean(state.done[target.id]);
      const chip = actionButton(
        done ? `${target.name} ✓` : target.name,
        () => {
          if (done) return;
          state.current = target.id;
          render();
        },
        `formula-target${active ? " is-current" : ""}${done ? " is-done" : ""}`
      );
      chip.setAttribute("aria-pressed", String(active));
      if (done) chip.disabled = true;
      targetList.append(chip);
    }
    root.append(targetList);

    const target = currentTarget();
    if (!target) return;

    const panel = el("div", "formula-panel");
    panel.append(el("p", "formula-name", `Собери: ${target.name}`));

    const field = el("div", "formula-field");
    const currentParts = parts();
    if (!currentParts.length) {
      field.append(el("span", "formula-empty", "Поле пусто: добавь символ из палитры."));
    }
    currentParts.forEach((part, index) => {
      const row = el("span", "formula-part");
      row.append(el("span", "formula-symbol-text", part.symbol));
      row.append(
        actionButton(
          "−",
          () => changeCount(index, -1),
          "formula-step"
        )
      );
      row.append(el("span", "formula-count", String(part.count)));
      row.append(actionButton("+", () => changeCount(index, 1), "formula-step"));
      row.append(actionButton("×", () => removePart(index), "formula-step formula-remove"));
      field.append(row);
    });
    panel.append(field);

    const paletteRow = el("div", "formula-palette");
    for (const symbol of palette) {
      const label = showValency && valencies[symbol]
        ? `${symbol} (${romanValency(valencies[symbol])})`
        : symbol;
      paletteRow.append(actionButton(label, () => addSymbol(symbol), "formula-symbol"));
    }
    panel.append(paletteRow);

    const actions = el("div", "actions");
    const check = actionButton("Проверить формулу", checkFormula, "btn btn-small btn-primary");
    check.disabled = Boolean(state.solved);
    actions.append(check);
    actions.append(
      actionButton(
        "Очистить поле",
        () => {
          if (state.solved) return;
          state.parts[target.id] = [];
          render();
        },
        "btn btn-small btn-ghost"
      )
    );
    panel.append(actions);

    if (state.done[target.id]) {
      panel.append(el("p", "task-feedback is-ok", `${target.name}: ${formatFormula(target.formula)} — верно.`));
    }
    root.append(panel);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function addSymbol(symbol) {
    if (state.solved) return;
    const target = currentTarget();
    if (!target) return;
    const list = parts();
    const existing = list.find((part) => part.symbol === symbol);
    if (existing) existing.count += 1;
    else list.push({ symbol, count: 1 });
    render();
  }

  function changeCount(index, delta) {
    if (state.solved) return;
    const list = parts();
    const part = list[index];
    if (!part) return;
    part.count += delta;
    if (part.count <= 0) list.splice(index, 1);
    render();
  }

  function removePart(index) {
    if (state.solved) return;
    parts().splice(index, 1);
    render();
  }

  function advance(target) {
    const next = targets.find((item) => !state.done[item.id]);
    if (next) state.current = next.id;
  }

  function checkFormula() {
    if (state.solved) return;
    const target = currentTarget();
    if (!target) return;
    const expected = targetComposition(target);
    if (compositionMatches(parts(), expected)) {
      state.done[target.id] = true;
      const allDone = targets.every((item) => state.done[item.id]);
      if (allDone) {
        state.solved = true;
        notify(`Все формулы собраны. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${target.name}: ${formatFormula(target.formula)} — верно. ${target.why || ""}`.trim());
        advance(target);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const delta = compositionDelta(parts(), expected);
      const message = `${target.name}: ${describeDelta(delta)} ${(task.hints || {}).nudge || ""}`.trim();
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

export function createReadChallenge({ root, task, state, notify, onChange, onError }) {
  const formula = String(task.formula || "");
  const counts = task.counts && typeof task.counts === "object" ? task.counts : parseFormula(formula);
  const symbols = Array.isArray(task.parts) ? task.parts : Object.keys(counts);

  if (!state.counts || typeof state.counts !== "object") state.counts = {};
  if (typeof state.solved !== "boolean") state.solved = false;
  for (const symbol of symbols) {
    if (!Number.isFinite(state.counts[symbol])) state.counts[symbol] = 0;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", "прочитай индексы"));
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    root.append(el("p", "formula-display", formatFormula(formula)));

    const rows = el("div", "read-rows");
    for (const symbol of symbols) {
      const row = el("div", "read-row");
      row.append(el("span", "formula-symbol-text", symbol));
      row.append(actionButton("−", () => change(symbol, -1), "formula-step"));
      row.append(el("span", "formula-count", String(state.counts[symbol])));
      row.append(actionButton("+", () => change(symbol, 1), "formula-step"));
      rows.append(row);
    }
    root.append(rows);

    const actions = el("div", "actions");
    const check = actionButton("Проверить чтение", checkCounts, "btn btn-small btn-primary");
    check.disabled = state.solved;
    actions.append(check);
    root.append(actions);

    if (state.solved) root.append(el("p", "task-feedback is-ok", hints.solution || ""));
  }

  function change(symbol, delta) {
    if (state.solved) return;
    state.counts[symbol] = Math.max(0, (Number(state.counts[symbol]) || 0) + delta);
    render();
  }

  function checkCounts() {
    if (state.solved) return;
    const correct = symbols.every((symbol) => Number(state.counts[symbol]) === Number(counts[symbol]));
    if (correct) {
      state.solved = true;
      notify(`Формула прочитана: ${formatFormula(formula)}. ${(task.hints || {}).solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message = `${formatFormula(formula)}: сверь индексы. ${(task.hints || {}).nudge || ""}`.trim();
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

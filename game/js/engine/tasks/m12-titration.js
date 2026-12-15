// M12: кислотно-щелочная дуэль. Режимы из task.mode:
// medium — определить среду растворов по цвету индикатора;
// safety — найти действие, которое нарушает правила;
// titration — добавлять раствор по капле до нейтральной зоны.
// Ошибка объясняет, что не так, и не блокирует: раствор можно проверить снова.

import { el, actionButton } from "../dom.js";

const PH_MAX = 14;
const MEDIUM_NAMES = { acid: "кислая", base: "щелочная", neutral: "нейтральная" };
const DEFAULT_MEDIA = [
  { id: "acid", name: "кислая" },
  { id: "neutral", name: "нейтральная" },
  { id: "base", name: "щелочная" }
];
const PH_GRADIENT = "linear-gradient(90deg, #d8372f, #d98a52 30%, #8b5fb0 50%, #5b8bd0 70%, #2f5fbf)";

export function mediumOf(ph) {
  const value = Number(ph);
  if (!Number.isFinite(value) || value === 7) return "neutral";
  return value < 7 ? "acid" : "base";
}

export function mediumName(id) {
  return MEDIUM_NAMES[id] || String(id || "");
}

export function createTitrationTask({ root, task, state, notify, onChange, onError, sfx = noop }) {
  const mode = task.mode || (nonEmptyDrops(task) ? "titration" : "medium");
  const common = { root, task, state, notify, onChange, onError, sfx };
  if (mode === "safety") return createChoice({ ...common, safety: true });
  if (mode === "titration") return createTitration(common);
  if (Array.isArray(task.solutions) && task.solutions.length) return createMediumGrid(common);
  return createChoice({ ...common, safety: false });
}

export function createM12Task(common) {
  return createTitrationTask(common);
}

function noop() {}

function nonEmptyDrops(task) {
  return Array.isArray(task.drops) && task.drops.length > 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatPh(ph) {
  const value = Number(ph);
  if (!Number.isFinite(value)) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function normalizeTarget(target) {
  const min = Number(target && target.min);
  const max = Number(target && target.max);
  if (Number.isFinite(min) && Number.isFinite(max) && min <= max) return { min, max };
  return { min: 6, max: 8 };
}

function safetyNote() {
  return el("p", "note safety-note", "В игре опыт симулируется. В классе — только с учителем.");
}

/* ---------- полоса среды ---------- */

function phBar(ph, target) {
  const value = clamp(Number(ph) || 0, 0, PH_MAX);
  const bar = el("div", "foam-bar");
  bar.style.position = "relative";
  bar.style.background = PH_GRADIENT;
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", phLabel(value, target));

  if (target) {
    const from = clamp(Number(target.min), 0, PH_MAX);
    const to = clamp(Number(target.max), 0, PH_MAX);
    const zone = el("span");
    zone.style.position = "absolute";
    zone.style.top = "0";
    zone.style.bottom = "0";
    zone.style.left = `${(from / PH_MAX) * 100}%`;
    zone.style.width = `${((to - from) / PH_MAX) * 100}%`;
    zone.style.background = "rgba(255, 255, 255, .32)";
    zone.style.borderLeft = "1px solid rgba(4, 19, 24, .55)";
    zone.style.borderRight = "1px solid rgba(4, 19, 24, .55)";
    bar.append(zone);
  }

  const marker = el("span");
  marker.style.position = "absolute";
  marker.style.top = "-3px";
  marker.style.bottom = "-3px";
  marker.style.width = "4px";
  marker.style.marginLeft = "-2px";
  marker.style.background = "#040e11";
  marker.style.border = "1px solid #ffd79a";
  marker.style.left = `${(value / PH_MAX) * 100}%`;
  bar.append(marker);
  return bar;
}

function phLabel(ph, target) {
  const medium = mediumName(mediumOf(ph));
  if (!target) return `Полоса среды: pH ${formatPh(ph)}, среда ${medium}`;
  return `Полоса среды: pH ${formatPh(ph)}, среда ${medium}, зона ${target.min}–${target.max}`;
}

/* ---------- среда растворов по цвету индикатора ---------- */

function createMediumGrid({ root, task, state, notify, onChange, onError, sfx = noop }) {
  const media = Array.isArray(task.media) && task.media.length ? task.media : DEFAULT_MEDIA;
  const solutions = Array.isArray(task.solutions) ? task.solutions : [];
  const indicator = task.indicator || {};
  const hints = task.hints || {};

  if (!state.answers || typeof state.answers !== "object") state.answers = {};
  if (!state.wrong || typeof state.wrong !== "object") state.wrong = {};
  if (typeof state.solved !== "boolean") state.solved = false;

  function solvedCount() {
    return solutions.filter((solution) => state.answers[solution.id] === solution.answer).length;
  }

  function choicesOf(solution) {
    return Array.isArray(state.wrong[solution.id]) ? state.wrong[solution.id] : [];
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `среда определена у ${solvedCount()} / ${solutions.length}`));
    root.replaceChildren(head);

    if (indicator.name) root.append(el("p", "note", `Индикатор: ${indicator.name}.`));
    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const list = el("div", "mr-list");
    for (const solution of solutions) {
      const chosen = state.answers[solution.id];
      const done = chosen === solution.answer;
      const row = el("div", `mr-row${done ? " is-done" : ""}`);

      const title = el("p", "mr-formula");
      title.append(el("span", "formula-display-inline", solution.label || "раствор"));
      if (solution.substance) title.append(el("span", "mr-name", ` · ${solution.substance}`));
      row.append(title);

      const line = el("p", "mr-formula");
      const dot = el("span", "party-dot");
      if (solution.swatch) dot.style.background = solution.swatch;
      line.append(dot);
      line.append(el("span", "mr-name", `цвет индикатора: ${solution.colour || "—"}`));
      row.append(line);

      const buttons = el("div", "pair-buttons");
      for (const medium of media) {
        const btn = actionButton(medium.name, () => choose(solution, medium), "chip-btn");
        const mine = chosen === medium.id;
        btn.classList.toggle("is-current", mine && !done);
        btn.classList.toggle("is-ok", mine && done);
        if (!mine && choicesOf(solution).includes(medium.id)) btn.classList.add("is-wrong");
        btn.setAttribute("aria-pressed", String(mine));
        btn.disabled = state.solved || done;
        buttons.append(btn);
      }
      row.append(buttons);

      if (done && solution.why) row.append(el("p", "task-feedback is-ok", solution.why));
      list.append(row);
    }
    root.append(list);

    if (state.solved && hints.solution) root.append(el("p", "note", hints.solution));
  }

  function choose(solution, medium) {
    if (state.solved || state.answers[solution.id] === solution.answer) return;
    if (medium.id === solution.answer) {
      sfx("bubbles");
      state.answers[solution.id] = medium.id;
      const all = solutions.every((entry) => state.answers[entry.id] === entry.answer);
      if (all) {
        state.solved = true;
        notify(`Среда всех растворов определена. ${hints.solution || ""}`.trim());
      } else {
        notify(`${solution.label || "Раствор"}: ${solution.why || mediumName(medium.id)}`);
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }

    const wrong = choicesOf(solution);
    if (!wrong.includes(medium.id)) wrong.push(medium.id);
    state.wrong[solution.id] = wrong;
    render();
    if (typeof onError === "function") onError(explainMedium(solution, medium, hints));
  }

  function explainMedium(solution, medium, hints) {
    const colour = solution.colour || "другой";
    const answer = mediumName(solution.answer);
    return `«${solution.label}»: индикатор здесь ${colour}. ${colour} — это ${answer} среда, а не ${mediumName(medium.id)}. ${hints.nudge || ""}`.trim();
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

/* ---------- выбор способа проверки среды и правила безопасности ---------- */

function createChoice({ root, task, state, notify, onChange, onError, safety }) {
  const options = Array.isArray(task.options) ? task.options : [];
  const indicator = task.indicator || {};
  const hints = task.hints || {};
  const target = task.target ? normalizeTarget(task.target) : null;
  const startPh = Number(task.start_ph);

  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (typeof state.chosen !== "string") state.chosen = null;
  if (typeof state.solved !== "boolean") state.solved = false;

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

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

    if (safety) root.append(safetyNote());

    if (state.solved) {
      const chosen = options.find((option) => option.id === state.chosen);
      root.append(el("p", "task-feedback is-ok", chosen ? chosen.why : ""));
      if (indicator.result) {
        root.append(
          el("p", "note", `${indicator.name || "Индикатор"}: ${indicator.result}. ${indicator.why || ""}`.trim())
        );
      }
      if (Number.isFinite(startPh)) root.append(phBar(startPh, target));
      if (hints.solution) root.append(el("p", "note", hints.solution));
    }
  }

  function choose(option) {
    if (state.solved) return;
    if (option.correct) {
      state.chosen = option.id;
      state.solved = true;
      notify(`${option.why || ""} ${hints.solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }
    if (!state.wrong.includes(option.id)) state.wrong.push(option.id);
    render();
    if (typeof onError === "function") onError(option.why || hints.nudge || "Не подходит: среду показывает индикатор.");
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

/* ---------- титрование по капле ---------- */

function createTitration({ root, task, state, notify, onChange, onError, sfx = noop }) {
  const target = normalizeTarget(task.target);
  const drops = Array.isArray(task.drops) ? task.drops : [];
  const indicator = task.indicator || {};
  const hints = task.hints || {};
  const startPh = Number.isFinite(Number(task.start_ph)) ? Number(task.start_ph) : 2;

  if (!Number.isFinite(state.ph)) state.ph = startPh;
  if (!Number.isInteger(state.count)) state.count = 0;
  if (typeof state.solved !== "boolean") state.solved = false;
  if (typeof state.overshoot !== "boolean") state.overshoot = false;
  if (!state.count && !state.solved && distance(state.ph) === 0) state.solved = true;

  function distance(ph) {
    if (ph < target.min) return target.min - ph;
    if (ph > target.max) return ph - target.max;
    return 0;
  }

  function zoneName() {
    if (target.max < 7) return "кислая";
    if (target.min > 7) return "щелочная";
    return "нейтральная";
  }

  function deltaOf(drop, ph) {
    const raw = Number(drop.delta !== undefined ? drop.delta : drop.step);
    if (Number.isFinite(raw) && raw !== 0) return raw;
    return ph < 7 ? 1 : -1;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(el("p", "progress-line", `капель ${state.count} · pH ${formatPh(state.ph)}`));
    root.replaceChildren(head);

    if (hints.rule) root.append(el("p", "note", hints.rule));
    else if (hints.nudge) root.append(el("p", "note", hints.nudge));

    root.append(el("p", "note", `Нейтральная зона: pH ${target.min}–${target.max}.`));
    root.append(phBar(state.ph, target));

    if (state.solved) {
      root.append(el("p", "task-feedback is-ok", `pH ${formatPh(state.ph)} — среда ${zoneName()}, цель достигнута.`));
      if (indicator.result) {
        root.append(
          el("p", "note", `${indicator.name || "Индикатор"}: ${indicator.result}. ${indicator.why || ""}`.trim())
        );
      }
      if (hints.solution) root.append(el("p", "note", hints.solution));
      root.append(safetyNote());
      return;
    }

    if (state.overshoot) {
      root.append(
        el(
          "p",
          "task-feedback is-warn",
          `Перелёт: pH ${formatPh(state.ph)}, а зона ${target.min}–${target.max}. ${hints.nudge || "Добавляй по капле."}`.trim()
        )
      );
    }

    const pool = el("div", "atom-pool");
    for (const drop of drops) {
      const name = drop.name || drop.label || "капля";
      const btn = actionButton(`+ ${name}`, () => addDrop(drop), "chip-btn");
      btn.disabled = state.overshoot;
      pool.append(btn);
    }
    root.append(pool);

    const actions = el("div", "actions");
    const reset = actionButton("Сбросить раствор", resetSolution, "btn btn-small btn-ghost");
    reset.disabled = !state.count && !state.overshoot;
    actions.append(reset);
    root.append(actions);

    root.append(safetyNote());
  }

  function addDrop(drop) {
    if (state.solved || state.overshoot) return;
    sfx("drops");
    const name = drop.name || drop.label || "капля";
    const next = clamp(Math.round((state.ph + deltaOf(drop, state.ph)) * 10) / 10, 0, PH_MAX);
    const before = distance(state.ph);
    const after = distance(next);

    if (after === 0) {
      state.ph = next;
      state.count += 1;
      state.solved = true;
      notify(`${name}: pH ${formatPh(next)} — попали в зону ${target.min}–${target.max}. ${hints.solution || ""}`.trim());
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }

    const jumped = (state.ph < target.min && next > target.max) || (state.ph > target.max && next < target.min);
    if (jumped) {
      state.ph = next;
      state.count += 1;
      state.overshoot = true;
      render();
      sfx("almost");
      if (typeof onError === "function") {
        // cue: false — свой cue уже сыгран; main.js не дублирует error.
        onError(
          `Перелёт: pH ${formatPh(next)}, а зона ${target.min}–${target.max}. ${hints.nudge || "Добавляй по капле и следи за индикатором."}`.trim(),
          { cue: false }
        );
      }
      return;
    }

    if (after >= before) {
      render();
      if (typeof onError === "function") {
        onError(
          `«${name}» уводит от нейтральной зоны: pH ${formatPh(next)}, а зона ${target.min}–${target.max}. ${hints.nudge || "Выбери другую каплю."}`.trim()
        );
      }
      return;
    }

    state.ph = next;
    state.count += 1;
    render();
  }

  function resetSolution() {
    if (state.solved) return;
    sfx("steam");
    state.ph = startPh;
    state.count = 0;
    state.overshoot = false;
    render();
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

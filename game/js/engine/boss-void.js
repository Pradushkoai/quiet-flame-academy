// Босс Акта I: Пустотный элементаль.
// Метр «пустота» 100 → 0: верное действие −20, ошибка +10, cap 100.
// 100 — не проигрыш: комичная сцена и обязательная подсказка.
// Три фазы: M1 (символы), M5 (формулы), M8 (валентность). Фазы — по кругу партии.

import { el, actionButton } from "./dom.js";
import { nextFoam } from "./rules.js";
import { createMatchTask } from "./tasks/m1-match.js";
import { createFormulaTask } from "./tasks/m5-formula.js";
import { createValencyTask } from "./tasks/m8-valency.js";

function noop() {}

export function createVoidBoss({
  root,
  data,
  state,
  notify,
  onChange,
  onError,
  sfx = noop,
  onVictory,
  onPhase
}) {
  const meter = data.meter;
  const phases = data.phases;
  const cap = Number(meter.cap) || 100;
  const goal = Number.isFinite(meter.goal) ? meter.goal : 0;

  if (!Number.isFinite(state.void)) state.void = Number(meter.start);
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};
  if (typeof state.intro !== "boolean") state.intro = false;

  // Старт на cap (100): один раз показываем комичную сцену с подсказкой.
  if (!state.intro && !state.completed && Number(state.void) >= cap) {
    state.intro = true;
    state.comic = true;
  }

  let victoryFired = state.completed;
  const entries = new Map();

  function phaseState(phase) {
    if (!state.tasks[phase.id] || typeof state.tasks[phase.id] !== "object") {
      state.tasks[phase.id] = {};
    }
    return state.tasks[phase.id];
  }

  function commit() {
    if (typeof onChange === "function") onChange({ type: "boss", phase: state.phase });
  }

  function entryFor(phase) {
    if (entries.has(phase.id)) return entries.get(phase.id);

    const entry = {
      container: el("div", `boss-phase boss-task boss-task-${phase.mechanic}`),
      body: el("div", "boss-task-body"),
      module: null
    };
    entry.container.append(el("p", "boss-phase-title", phase.title), entry.body);

    const common = {
      root: entry.body,
      task: phase.task,
      state: phaseState(phase),
      notify,
      sfx,
      onChange: () => {
        state.void = nextFoam(state.void, meter, "good");
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    if (phase.mechanic === "M1") entry.module = createMatchTask(common);
    else if (phase.mechanic === "M8") entry.module = createValencyTask(common);
    else entry.module = createFormulaTask(common);

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.void;
    state.void = nextFoam(state.void, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    const reachedCap = state.void >= cap && before < cap;
    if (reachedCap) {
      state.comic = true;
      notify(data.comic.hint);
    } else {
      notify(message);
    }
    commit();
    render();
  }

  function handleSolved(phase) {
    if (state.phaseDone[phase.id]) return;
    state.phaseDone[phase.id] = true;
    state.phase += 1;

    if (state.phase >= phases.length) {
      if (state.void > goal) {
        // Фазы пройдены, но пустота ещё выше цели: сначала успокоить остаток.
        if (typeof onPhase === "function") onPhase(phases.length - 1);
        commit();
        render();
        return;
      }
      if (win()) return;
    } else if (typeof onPhase === "function") {
      onPhase(state.phase);
    }

    commit();
    render();
  }

  function win() {
    state.completed = true;
    if (typeof onPhase === "function") onPhase(phases.length - 1);
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
      return true;
    }
    return false;
  }

  function calmDown() {
    if (state.completed) return;
    state.void = nextFoam(state.void, meter, "good");
    if (state.void <= goal && win()) return;
    commit();
    render();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter is-void");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.void)} → ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", String(goal));
    bar.setAttribute("aria-valuemax", String(cap));
    bar.setAttribute("aria-valuenow", String(Math.round(state.void)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}: цель ${goal}`);

    const fill = el("div", "foam-fill");
    const span = Math.max(cap - goal, 1);
    const width = Math.round(((state.void - goal) / span) * 100);
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.void >= cap * 0.67) fill.classList.add("is-high");
    else if (state.void >= cap * 0.34) fill.classList.add("is-mid");
    else fill.classList.add("is-low");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el("p", "note", "Верное действие снижает пустоту на 20, ошибка добавляет 10. На 100 — комичная сцена и подсказка, не проигрыш.")
    );
    return wrap;
  }

  function renderComic() {
    const panel = el("div", "boss-comic");
    panel.append(el("p", "boss-comic-text", data.comic.text));
    panel.append(el("p", "note", `Подсказка: ${data.comic.hint}`));
    panel.append(
      actionButton(
        "Продолжить",
        () => {
          state.comic = false;
          commit();
          render();
        },
        "btn btn-small"
      )
    );
    return panel;
  }

  function renderBalance() {
    const block = el("div", "boss-phase boss-balance");
    block.append(el("p", "boss-phase-title", "Успокоить остаток"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.void)}. Каждый верный шаг снижает на 20 — доведи до нуля.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Успокоить", calmDown, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(el("p", "note", "Три фазы. Пустота должна дойти до нуля; ошибка не отнимает победу."));
    root.append(head, renderMeter());

    if (state.comic) root.append(renderComic());

    if (state.completed) {
      const win = el("div", "boss-win");
      win.append(el("p", "boss-phase-title", "Победа!"));
      win.append(el("p", "", data.victory));
      root.append(win);
      return;
    }

    if (state.phase >= phases.length) {
      root.append(renderBalance());
    } else {
      const phase = phases[state.phase];
      if (phase) {
        const entry = entryFor(phase);
        const caption = el("p", "progress-line", `фаза ${state.phase + 1} / ${phases.length}`);
        root.append(caption, entry.container);
      }
    }
    root.append(el("p", "note", `Фаз закрыто: ${Math.min(state.phase, phases.length)} / ${phases.length}`));
  }

  if (!state.completed && typeof onPhase === "function") {
    onPhase(Math.min(state.phase, phases.length - 1));
  }
  render();

  return {
    refresh: render,
    isSolved: () => state.completed
  };
}

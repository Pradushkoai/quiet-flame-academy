// M14: босс «Буря в колбе». Фазы M2 + M4, метр пены 0→100.
// Пена растёт от ошибок (+10) и оседает от верных решений (−20).
// 100 — не проигрыш: комичная сцена + обязательная подсказка, сброс к start допустим.

import { el, actionButton } from "./dom.js";
import { nextFoam, orderMatches } from "./rules.js";

export function createBoss({ root, data, state, notify, onChange, onError, onVictory }) {
  const meter = data.meter;
  const phases = data.phases;
  const phaseOne = phases[0];
  const phaseTwo = phases[1];
  const phaseThree = phases[2];

  if (!Number.isFinite(state.foam)) state.foam = meter.start;
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (!Number.isInteger(state.round)) state.round = 0;
  if (!Number.isInteger(state.layer)) state.layer = 0;
  if (!Array.isArray(state.sequence)) state.sequence = [];
  if (typeof state.completed !== "boolean") state.completed = false;
  if (typeof state.comic !== "boolean") state.comic = false;

  let victoryFired = state.completed;

  const stationNames = new Map(
    (phaseThree.stations || []).map((station) => [station.id, station.name])
  );
  const typeNames = new Map((phaseOne.types || []).map((type) => [type.id, type.name]));

  function methodName(id) {
    return stationNames.has(id) ? stationNames.get(id) : id;
  }

  function commit() {
    if (typeof onChange === "function") onChange({ type: "boss", phase: state.phase });
  }

  function apply(kind) {
    const goal = Number.isFinite(meter.goal) ? meter.goal : meter.cap;
    state.foam = nextFoam(state.foam, meter, kind);
    if (state.foam >= goal) {
      state.comic = true;
      state.foam = meter.start;
      notify(data.comic.hint);
    }
  }

  function good(message) {
    apply("good");
    notify(message);
    commit();
  }

  function bad(message) {
    apply("bad");
    if (typeof onError === "function") onError(message);
    commit();
  }

  function renderMeter() {
    const goal = Number.isFinite(meter.goal) ? meter.goal : meter.cap;
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.foam)} / ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(goal));
    bar.setAttribute("aria-valuenow", String(Math.round(state.foam)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}`);
    const fill = el("div", "foam-fill");
    fill.style.width = `${Math.round((state.foam / goal) * 100)}%`;
    if (state.foam >= goal * 0.67) fill.classList.add("is-high");
    else if (state.foam >= goal * 0.34) fill.classList.add("is-mid");
    bar.append(fill);
    wrap.append(top, bar);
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
          render();
        },
        "btn btn-small"
      )
    );
    return panel;
  }

  function renderPhaseOne() {
    const block = el("div", "boss-phase");
    const round = phaseOne.rounds[state.round];
    block.append(el("p", "boss-phase-title", phaseOne.title));
    block.append(el("p", "progress-line", `раунд ${state.round + 1} / ${phaseOne.rounds.length}`));
    if (!round) return block;
    block.append(el("p", "boss-sample", round.label));
    const actions = el("div", "actions");
    for (const type of phaseOne.types) {
      actions.append(
        actionButton(type.name, () => answerRound(round, type.id), "btn btn-small")
      );
    }
    block.append(actions);
    return block;
  }

  function answerRound(round, typeId) {
    if (state.completed || state.phase !== 0) return;
    if (typeId === round.answer) {
      state.round += 1;
      const moved = state.round >= phaseOne.rounds.length;
      if (moved) {
        state.phase = 1;
        state.round = 0;
      }
      good(`${round.label}: ${round.why}`);
    } else {
      const chosen = typeNames.get(typeId) || typeId;
      bad(`${round.label}: не «${chosen}». ${round.why}`);
    }
    render();
  }

  function renderPhaseTwo() {
    const block = el("div", "boss-phase");
    block.append(el("p", "boss-phase-title", phaseTwo.title));
    block.append(el("p", "progress-line", `слой ${state.layer + 1} / ${phaseTwo.layers.length}`));
    const layer = phaseTwo.layers[state.layer];
    if (!layer) return block;
    block.append(el("p", "boss-sample", layer.label));
    const actions = el("div", "actions");
    for (const option of layer.options) {
      actions.append(
        actionButton(methodName(option), () => answerLayer(layer, option), "btn btn-small")
      );
    }
    block.append(actions);
    return block;
  }

  function answerLayer(layer, methodId) {
    if (state.completed || state.phase !== 1) return;
    if (methodId === layer.answer) {
      state.layer += 1;
      if (state.layer >= phaseTwo.layers.length) {
        state.phase = 2;
        state.layer = 0;
      }
      good(`${layer.label}: ${layer.why}`);
    } else {
      bad(`${layer.label}: «${methodName(methodId)}» не подходит. ${layer.why}`);
    }
    render();
  }

  function renderPhaseThree() {
    const block = el("div", "boss-phase");
    block.append(el("p", "boss-phase-title", phaseThree.title));
    block.append(el("p", "note", "Выстрой станции по порядку и запусти поток."));

    const pool = el("div", "station-pool");
    for (const station of phaseThree.stations) {
      const used = state.sequence.includes(station.id);
      const btn = actionButton(station.name, () => addStation(station), "station-btn");
      btn.disabled = used;
      if (used) btn.classList.add("is-used");
      pool.append(btn);
    }
    block.append(pool);

    const chain = el("ol", "station-chain");
    if (!state.sequence.length) {
      chain.append(el("li", "chain-empty", "Пока пусто: выбери первую станцию."));
    }
    for (const id of state.sequence) chain.append(el("li", "", methodName(id)));
    block.append(chain);

    const actions = el("div", "actions");
    const run = actionButton("Запустить поток", runPipeline, "btn btn-small btn-primary");
    run.disabled = state.sequence.length !== phaseThree.stations.length;
    const undo = actionButton(
      "Убрать последнюю",
      () => {
        if (state.completed) return;
        state.sequence.pop();
        render();
      },
      "btn btn-small btn-ghost"
    );
    undo.disabled = !state.sequence.length;
    const reset = actionButton(
      "Сбросить порядок",
      () => {
        if (state.completed) return;
        state.sequence = [];
        render();
      },
      "btn btn-small btn-ghost"
    );
    reset.disabled = !state.sequence.length;
    actions.append(run, undo, reset);
    block.append(actions);
    return block;
  }

  function addStation(station) {
    if (state.completed || state.sequence.includes(station.id)) return;
    state.sequence.push(station.id);
    render();
  }

  function explainOrder() {
    const index = phaseThree.answer.findIndex((id, position) => state.sequence[position] !== id);
    if (index < 0) return "";
    const expected = phaseThree.answer[index];
    const actual = state.sequence[index];
    if (expected === "distillation" && actual === "evaporation") {
      return "Если сначала выпарить, перегонять будет нечего. Сначала частичная перегонка.";
    }
    if (expected === "settling" && actual === "filtering") {
      return "Сначала песок должен осесть — так фильтр не забьётся.";
    }
    if (expected === "filtering" && actual === "distillation") {
      return "Песок забьёт фильтр, если не отфильтровать раньше.";
    }
    return `Станция «${methodName(actual)}» стоит не на своём месте. ${data.comic.hint}`;
  }

  function runPipeline() {
    if (state.completed || state.sequence.length !== phaseThree.stations.length) return;
    if (orderMatches(phaseThree.answer, state.sequence)) {
      state.phase = 3;
      state.completed = true;
      good(data.victory);
      render();
      if (!victoryFired) {
        victoryFired = true;
        if (typeof onVictory === "function") onVictory();
      }
    } else {
      bad(explainOrder());
      render();
    }
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(el("p", "note", "Три фазы. Пена растёт от ошибок и оседает от верных решений. На 100 — комичная сцена и подсказка, не проигрыш."));
    root.replaceChildren(head, renderMeter());

    if (state.comic) root.append(renderComic());

    if (state.completed) {
      const win = el("div", "boss-win");
      win.append(el("p", "boss-phase-title", "Победа!"));
      win.append(el("p", "", data.victory));
      root.append(win);
      return;
    }

    if (state.phase === 0) root.append(renderPhaseOne());
    else if (state.phase === 1) root.append(renderPhaseTwo());
    else root.append(renderPhaseThree());

    const progress = el("p", "note");
    progress.textContent = `Фазы пройдено: ${Math.min(state.phase, 3)} / 3`;
    root.append(progress);
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.completed
  };
}

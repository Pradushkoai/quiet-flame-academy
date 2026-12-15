// M14: босс «Буря в колбе». Фазы M2 + M4, метр пены 0→100.
// Пена растёт от ошибок (+10) и оседает от верных решений (−20).
// 100 — не проигрыш: комичная сцена + обязательная подсказка, сброс к start допустим.

import { el, actionButton } from "./dom.js";
import { nextFoam, orderMatches, formatFormula } from "./rules.js";
import { createBalanceTask } from "./tasks/m10-balance.js";
import { createClassifyTask } from "./tasks/m1-classify.js";
import { createFormulaTask } from "./tasks/m5-formula.js";
import { createApparatusTask } from "./tasks/m11-apparatus.js";
import { createTitrationTask } from "./tasks/m12-titration.js";
import { createPurificationTask } from "./tasks/m13-purification.js";
import { createPipelineTask } from "./tasks/m4-pipeline.js";

function noop() {}

// Форма слова для шапки босса: 1 фаза / 2–4 фазы / 5–20 фаз
function phaseWord(n) {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return "фаза";
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return "фазы";
  return "фаз";
}

export function createBoss({ root, data, state, notify, onChange, onError, onVictory, sfx = noop }) {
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

/* ---------- босс «Хаос Несбалансированных Реакций» (M9 + M10) ---------- */

// Фаза 1 — наблюдение признаков (M9 observe), фазы 2–3 — весы уравнений (M10 balance/fix).
function createObservePhase({ root, task, state, notify, onChange, onError }) {
  const experiments = Array.isArray(task.experiments) ? task.experiments : [];
  const signs = Array.isArray(task.signs) ? task.signs : [];
  const classify = task.classify && typeof task.classify === "object" ? task.classify : {};
  const types = Array.isArray(classify.types) ? classify.types : [];
  const answer = task.answer && typeof task.answer === "object" ? task.answer : {};
  const errors = task.errors || {};
  const hints = task.hints || {};

  if (!state.signs || typeof state.signs !== "object") state.signs = {};
  if (typeof state.checked !== "boolean") state.checked = false;
  if (typeof state.solved !== "boolean") state.solved = false;

  function chosen(experimentId) {
    if (!Array.isArray(state.signs[experimentId])) state.signs[experimentId] = [];
    return state.signs[experimentId];
  }

  function toggleSign(experimentId, signId) {
    if (state.solved || state.checked) return;
    const list = chosen(experimentId);
    const index = list.indexOf(signId);
    if (index >= 0) list.splice(index, 1);
    else list.push(signId);
    render();
  }

  function checkSigns() {
    if (state.solved || state.checked) return;
    const extra = [];
    const missing = [];
    for (const experiment of experiments) {
      const correct = Array.isArray(answer[experiment.id]) ? answer[experiment.id] : [];
      const list = chosen(experiment.id);
      for (const id of list) if (!correct.includes(id)) extra.push(id);
      for (const id of correct) if (!list.includes(id)) missing.push(id);
    }
    if (extra.length) {
      if (typeof onError === "function") {
        onError(errors.extra || "Отмечен признак, которого в опыте не было: отмечай только видимое.");
      }
      render();
      return;
    }
    if (missing.length) {
      if (typeof onError === "function") {
        onError(errors.missing || "В опыте может быть больше одного признака — проверь все.");
      }
      render();
      return;
    }
    state.checked = true;
    if (typeof notify === "function") notify(hints.rule || "Признаки отмечены верно. Определи явление.");
    render();
  }

  function chooseType(type) {
    if (state.solved || !state.checked) return;
    if (type.id === classify.answer) {
      state.solved = true;
      if (typeof notify === "function") {
        notify(`${type.name}. ${classify.why || ""} ${hints.solution || ""}`.trim());
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
      return;
    }
    if (typeof onError === "function") onError(`${type.name}: нет. ${classify.why || ""}`.trim());
    render();
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    root.replaceChildren(head);

    if (hints.nudge) root.append(el("p", "note", hints.nudge));

    const list = el("div", "mr-list");
    for (const experiment of experiments) {
      const row = el("div", "mr-row");
      row.append(el("p", "mr-formula", experiment.label));
      row.append(el("p", "boss-sample", experiment.observation));

      const pool = el("div", "atom-pool");
      for (const sign of signs) {
        const used = chosen(experiment.id).includes(sign.id);
        const btn = actionButton(sign.name, () => toggleSign(experiment.id, sign.id), "chip-btn");
        btn.classList.toggle("is-current", used);
        btn.setAttribute("aria-pressed", String(used));
        btn.disabled = state.solved || state.checked;
        pool.append(btn);
      }
      row.append(pool);
      list.append(row);
    }
    root.append(list);

    if (!state.checked) {
      const actions = el("div", "mr-controls");
      const check = actionButton("Проверить признаки", checkSigns, "btn btn-small btn-primary");
      check.disabled = state.solved;
      actions.append(check);
      root.append(actions);
    } else {
      root.append(el("p", "note", "Какое это явление?"));
      const options = el("div", "quiz-options");
      for (const type of types) {
        const btn = actionButton(type.name, () => chooseType(type), "quiz-option");
        if (state.solved && type.id === classify.answer) btn.classList.add("is-ok");
        btn.disabled = state.solved;
        options.append(btn);
      }
      root.append(options);
    }

    if (state.solved) {
      root.append(el("p", "task-feedback is-ok", `${classify.why || ""} ${hints.solution || ""}`.trim()));
    }
    if (task.safety) root.append(el("p", "note", task.safety));
  }

  render();
  return { refresh: render, isSolved: () => state.solved };
}

export function createChaosBoss({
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

  if (!Number.isFinite(state.chaos)) state.chaos = Number(meter.start);
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};
  if (typeof state.intro !== "boolean") state.intro = false;

  // Старт на cap (100): один раз показываем комичную сцену с подсказкой.
  if (!state.intro && !state.completed && Number(state.chaos) >= cap) {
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
        state.chaos = nextFoam(state.chaos, meter, "good");
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    entry.module = phase.mechanic === "M9"
      ? createObservePhase(common)
      : createBalanceTask(common);

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.chaos;
    state.chaos = nextFoam(state.chaos, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    const reachedCap = state.chaos >= cap && before < cap;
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
      if (state.chaos > goal) {
        // Фазы пройдены, но хаос ещё выше цели: сначала сбалансировать остаток.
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
    commit();
    render();
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
      return true;
    }
    return false;
  }

  function calmDown() {
    if (state.completed) return;
    state.chaos = nextFoam(state.chaos, meter, "good");
    if (state.chaos <= goal && win()) return;
    commit();
    render();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.chaos)} → ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", String(goal));
    bar.setAttribute("aria-valuemax", String(cap));
    bar.setAttribute("aria-valuenow", String(Math.round(state.chaos)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}: цель ${goal}`);

    const fill = el("div", "foam-fill");
    const span = Math.max(cap - goal, 1);
    const width = Math.round(((state.chaos - goal) / span) * 100);
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.chaos >= cap * 0.67) fill.classList.add("is-high");
    else if (state.chaos >= cap * 0.34) fill.classList.add("is-mid");
    else fill.classList.add("is-low");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el(
        "p",
        "note",
        "Верное действие снижает хаос на 20, ошибка добавляет 10. На 100 — комичная сцена и подсказка, не проигрыш."
      )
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
    block.append(el("p", "boss-phase-title", "Сбалансировать остаток"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.chaos)}. Каждый верный шаг снижает на 20 — доведи до нуля.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Сбалансировать", calmDown, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(el("p", "note", "Три фазы. Хаос должен дойти до нуля; ошибка не отнимает победу."));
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

/* ---------- босс «Пепельный голем» (M1 + M10 + M5/M11) ---------- */

// Фаза 1 — состав воздуха (M1 classify), фаза 2 — цепочка горения (M10 balance),
// фаза 3 — оксиды (M5 build) и вложенный прибор (M11 assemble).

// Фаза с двумя шагами: сначала формулы (M5), затем прибор (M11 из task.apparatus).
function createApparatusPhase({ root, container, task, state, notify, onChange, onError }) {
  const apparatus = task.apparatus && typeof task.apparatus === "object" ? task.apparatus : {};
  const parts = Array.isArray(apparatus.parts) ? apparatus.parts : [];
  const order = Array.isArray(apparatus.correct_order) ? apparatus.correct_order : [];

  if (!state.formula || typeof state.formula !== "object") state.formula = {};
  if (!state.apparatus || typeof state.apparatus !== "object") state.apparatus = {};

  const apparatusRoot = el("div", "boss-task-body");
  const gasRoot = el("div", "boss-task-body");
  container.append(apparatusRoot, gasRoot);

  const formula = createFormulaTask({
    root,
    task,
    state: state.formula,
    notify,
    onChange,
    onError
  });

  const apparatusModule = createApparatusTask({
    root: apparatusRoot,
    task: {
      id: `${task.id}-apparatus`,
      mechanic: "M11",
      mode: "assemble",
      prompt: apparatus.title || "Собери прибор",
      parts,
      correct_order: order,
      missing: Array.isArray(apparatus.missing) ? apparatus.missing : [],
      why: apparatus.why || "",
      safety: apparatus.safety || "",
      hints: {
        rule: apparatus.why || "",
        solution: apparatus.why || ""
      }
    },
    state: state.apparatus,
    notify,
    onChange,
    onError
  });

  function renderGas() {
    const gas = apparatus.gas || {};
    const test = apparatus.test || {};
    if (gas.name) {
      const suffix = gas.formula ? ` (${formatFormula(gas.formula)})` : "";
      gasRoot.append(el("p", "progress-line", `Газ: ${gas.name}${suffix}`));
    }
    if (test.name) {
      const result = test.expected ? ` — ${test.expected}` : "";
      gasRoot.append(el("p", "note", `Проба: ${test.name}${result}. ${test.why || ""}`.trim()));
    }
    if (apparatus.why) gasRoot.append(el("p", "note", apparatus.why));
    if (apparatus.safety) gasRoot.append(el("p", "note safety-note", apparatus.safety));
  }

  function reveal() {
    apparatusRoot.hidden = !formula.isSolved();
    gasRoot.hidden = !(formula.isSolved() && apparatusModule.isSolved());
  }

  renderGas();
  reveal();

  return {
    refresh: () => {
      formula.refresh();
      apparatusModule.refresh();
      reveal();
    },
    isSolved: () => formula.isSolved() && apparatusModule.isSolved()
  };
}

export function createAshBoss({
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

  if (!Number.isFinite(state.ash)) state.ash = Number(meter.start);
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};
  if (typeof state.intro !== "boolean") state.intro = false;

  // Старт на cap (100): один раз показываем комичную сцену с подсказкой.
  if (!state.intro && !state.completed && Number(state.ash) >= cap) {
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
        // Вложенные шаги (M5 → M11) не перерисовываются сами: обновляем модуль,
        // чтобы после решения формул раскрылись сборка прибора и газ.
        if (entry.module) entry.module.refresh();
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    if (phase.task && phase.task.apparatus) {
      entry.module = createApparatusPhase({ ...common, container: entry.container });
    } else if (phase.mechanic === "M1") {
      entry.module = createClassifyTask(common);
    } else if (phase.mechanic === "M11") {
      entry.module = createApparatusTask(common);
    } else if (phase.mechanic === "M5") {
      entry.module = createFormulaTask(common);
    } else {
      entry.module = createBalanceTask(common);
    }

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.ash;
    state.ash = nextFoam(state.ash, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    const reachedCap = state.ash >= cap && before < cap;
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
    // Одна фаза — одно верное решение: копоть оседает на 20.
    state.ash = nextFoam(state.ash, meter, "good");

    if (state.phase >= phases.length) {
      if (state.ash > goal) {
        // Фазы пройдены, но копоть ещё выше цели: сначала сдуть остаток.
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
    commit();
    render();
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
      return true;
    }
    return false;
  }

  function clearSoot() {
    if (state.completed) return;
    state.ash = nextFoam(state.ash, meter, "good");
    if (state.ash <= goal && win()) return;
    commit();
    render();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.ash)} → ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", String(goal));
    bar.setAttribute("aria-valuemax", String(cap));
    bar.setAttribute("aria-valuenow", String(Math.round(state.ash)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}: цель ${goal}`);

    const fill = el("div", "foam-fill");
    const span = Math.max(cap - goal, 1);
    const width = Math.round(((state.ash - goal) / span) * 100);
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.ash >= cap * 0.67) fill.classList.add("is-high");
    else if (state.ash >= cap * 0.34) fill.classList.add("is-mid");
    else fill.classList.add("is-low");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el(
        "p",
        "note",
        "Верное действие снижает копоть на 20, ошибка добавляет 10. На 100 — комичная сцена и подсказка, не проигрыш."
      )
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
    block.append(el("p", "boss-phase-title", "Сдуть остаток копоти"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.ash)}. Каждый верный шаг снижает на 20 — доведи до нуля.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Проветрить", clearSoot, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(el("p", "note", "Три фазы. Копоть должна дойти до нуля; ошибка не отнимает победу."));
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

/* ---------- босс «Соляной страж» (M11 + M10+M12 + M5+M12) ---------- */

// Фаза 1 — проба газа (M11 test); фазы 2–3 — основная механика (M10 balance / M5 build)
// и вложенная проверка среды (M12 из task.medium).

// Фаза с двумя шагами: сначала основная механика (M10 или M5), затем M12 из task.medium.
function createSaltPhase({ root, container, task, state, notify, onChange, onError, sfx = noop }) {
  const mediumTask = task.medium && typeof task.medium === "object" ? task.medium : null;

  if (!state.main || typeof state.main !== "object") state.main = {};
  if (!state.medium || typeof state.medium !== "object") state.medium = {};

  const mainRoot = el("div", "boss-task-body");
  const mediumRoot = el("div", "boss-task-body");
  container.append(mainRoot, mediumRoot);

  const mainCommon = {
    root: mainRoot,
    task,
    state: state.main,
    notify,
    onChange,
    onError,
    sfx
  };
  const main = task.mechanic === "M5" ? createFormulaTask(mainCommon) : createBalanceTask(mainCommon);

  const medium = mediumTask
    ? createTitrationTask({
        root: mediumRoot,
        task: mediumTask,
        state: state.medium,
        notify,
        onChange,
        onError,
        sfx
      })
    : null;

  function reveal() {
    mediumRoot.hidden = !main.isSolved();
  }

  reveal();

  return {
    refresh: () => {
      main.refresh();
      if (medium) medium.refresh();
      reveal();
    },
    isSolved: () => main.isSolved() && (!medium || medium.isSolved())
  };
}

export function createSaltBoss({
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
  const step = Math.abs(Number(meter.good) || 20);
  const penalty = Number(meter.bad) || 10;

  if (!Number.isFinite(state.salt)) state.salt = Number(meter.start);
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};
  if (typeof state.intro !== "boolean") state.intro = false;

  // Старт на cap (100): один раз показываем комичную сцену с подсказкой.
  if (!state.intro && !state.completed && Number(state.salt) >= cap) {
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
        // Вложенные шаги (M10/M5 → M12) не перерисовываются сами: обновляем модуль,
        // чтобы после решения основной части раскрылась проверка среды.
        if (entry.module) entry.module.refresh();
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    if (phase.task && phase.task.medium) {
      entry.module = createSaltPhase({ ...common, container: entry.container });
    } else if (phase.mechanic === "M11") {
      entry.module = createApparatusTask(common);
    } else if (phase.mechanic === "M5") {
      entry.module = createFormulaTask(common);
    } else {
      entry.module = createBalanceTask(common);
    }

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.salt;
    state.salt = nextFoam(state.salt, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    const reachedCap = state.salt >= cap && before < cap;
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
    // Одна фаза — одно верное решение: кислотность падает на 20.
    state.salt = nextFoam(state.salt, meter, "good");

    if (state.phase >= phases.length) {
      if (state.salt > goal) {
        // Фазы пройдены, но метр ещё выше цели: сначала нейтрализовать остаток.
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
    commit();
    render();
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
      return true;
    }
    return false;
  }

  function neutralize() {
    if (state.completed) return;
    state.salt = nextFoam(state.salt, meter, "good");
    if (state.salt <= goal && win()) return;
    commit();
    render();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.salt)} → ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", String(goal));
    bar.setAttribute("aria-valuemax", String(cap));
    bar.setAttribute("aria-valuenow", String(Math.round(state.salt)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}: цель ${goal}`);

    const fill = el("div", "foam-fill");
    const span = Math.max(cap - goal, 1);
    const width = Math.round(((state.salt - goal) / span) * 100);
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.salt >= cap * 0.67) fill.classList.add("is-high");
    else if (state.salt >= cap * 0.34) fill.classList.add("is-mid");
    else fill.classList.add("is-low");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el(
        "p",
        "note",
        `Верное действие снижает ${meter.name} на ${step}, ошибка добавляет ${penalty}. На ${cap} — комичная сцена и подсказка, не проигрыш.`
      )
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
    block.append(el("p", "boss-phase-title", "Нейтрализовать остаток"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.salt)}. Каждый верный шаг снижает на ${step} — доведи до нуля.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Нейтрализовать остаток", neutralize, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(
      el(
        "p",
        "note",
        `${phases.length} ${phaseWord(phases.length)}. Метр «${meter.name}» идёт от ${meter.start} к ${goal}; ошибка не отнимает победу.`
      )
    );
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

/* ---------- босс «Кислотный туман» (M12 + M12 + M13+M13) ---------- */

// Фазы 1–2 — M12 (среда проб и титрование по капле); фаза 3 — основная механика
// M13 (порядок очистки) и вложенный выбор метода обеззараживания (M13 choice из task.method).
// Выбранный метод движок пишет в state.method.choiceId — это данные для финальной сцены.

// Фаза с двумя шагами: сначала порядок очистки (M13 order), затем выбор метода (M13 choice).
function createFogPhase({ root, container, task, state, notify, onChange, onError }) {
  const methodTask = task.method && typeof task.method === "object" ? task.method : null;

  if (!state.main || typeof state.main !== "object") state.main = {};
  if (!state.method || typeof state.method !== "object") state.method = {};

  const mainRoot = el("div", "boss-task-body");
  const methodRoot = el("div", "boss-task-body");
  container.append(mainRoot, methodRoot);

  const main = createPurificationTask({
    root: mainRoot,
    task,
    state: state.main,
    notify,
    onChange,
    onError
  });

  const method = methodTask
    ? createPurificationTask({
        root: methodRoot,
        task: methodTask,
        state: state.method,
        notify,
        onChange,
        onError
      })
    : null;

  function reveal() {
    methodRoot.hidden = !main.isSolved();
  }

  reveal();

  return {
    refresh: () => {
      main.refresh();
      if (method) method.refresh();
      reveal();
    },
    isSolved: () => main.isSolved() && (!method || method.isSolved())
  };
}

export function createFogBoss({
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
  const step = Math.abs(Number(meter.good) || 20);
  const penalty = Number(meter.bad) || 10;

  if (!Number.isFinite(state.fog)) state.fog = Number(meter.start);
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};
  if (typeof state.intro !== "boolean") state.intro = false;

  // Старт на cap (100): один раз показываем комичную сцену с подсказкой.
  if (!state.intro && !state.completed && Number(state.fog) >= cap) {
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
        // Вложенный выбор метода не перерисовывается сам: обновляем модуль,
        // чтобы после решения порядка очистки раскрылся выбор обеззараживания.
        if (entry.module) entry.module.refresh();
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    if (phase.task && phase.task.method) {
      entry.module = createFogPhase({ ...common, container: entry.container });
    } else if (phase.mechanic === "M12") {
      entry.module = createTitrationTask(common);
    } else if (phase.mechanic === "M13") {
      entry.module = createPurificationTask(common);
    } else {
      throw new Error("неизвестная механика фазы " + phase.id);
    }

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.fog;
    state.fog = nextFoam(state.fog, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    const reachedCap = state.fog >= cap && before < cap;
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
    // Одна фаза — одно верное решение: кислотность падает на 20.
    state.fog = nextFoam(state.fog, meter, "good");

    if (state.phase >= phases.length) {
      if (state.fog > goal) {
        // Фазы пройдены, но метр ещё выше цели: сначала рассеять остаток.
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
    commit();
    render();
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
      return true;
    }
    return false;
  }

  function disperse() {
    if (state.completed) return;
    state.fog = nextFoam(state.fog, meter, "good");
    if (state.fog <= goal && win()) return;
    commit();
    render();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.fog)} → ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", String(goal));
    bar.setAttribute("aria-valuemax", String(cap));
    bar.setAttribute("aria-valuenow", String(Math.round(state.fog)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}: цель ${goal}`);

    const fill = el("div", "foam-fill");
    const span = Math.max(cap - goal, 1);
    const width = Math.round(((state.fog - goal) / span) * 100);
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.fog >= cap * 0.67) fill.classList.add("is-high");
    else if (state.fog >= cap * 0.34) fill.classList.add("is-mid");
    else fill.classList.add("is-low");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el(
        "p",
        "note",
        `Верное действие снижает ${meter.name} на ${step}, ошибка добавляет ${penalty}. На ${cap} — комичная сцена и подсказка, не проигрыш.`
      )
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
    block.append(el("p", "boss-phase-title", "Нейтрализовать остаток"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.fog)}. Каждый верный шаг снижает на ${step} — доведи до нуля.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Рассеять остаток", disperse, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(
      el(
        "p",
        "note",
        `${phases.length} ${phaseWord(phases.length)}. Метр «${meter.name}» идёт от ${meter.start} к ${goal}; ошибка не отнимает победу.`
      )
    );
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

/* ---------- финальный босс «Разрыв Равновесия» (M5 + M10 + M11 + M12 + M4) ---------- */

// Метр «равновесие» инвертирован: старт 0, цель 100. Закрытая фаза поднимает на 20
// (один раз — phaseDone), ошибка роняет на 10; на нуле — комичная сцена и подсказка,
// не проигрыш. После цели — финальный выбор: все варианты валидны, это коллективный
// момент партии, поэтому вращение хода (onPhase) сюда не вызывается.

export function createBalanceBoss({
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
  const goal = Number.isFinite(meter.goal) ? meter.goal : 100;
  const step = Math.abs(Number(meter.good) || 20);
  const penalty = Math.abs(Number(meter.bad) || 10);
  const choice = data.choice && typeof data.choice === "object" ? data.choice : {};
  const options = Array.isArray(choice.options) ? choice.options : [];

  if (!Number.isFinite(state.balance)) state.balance = Number(meter.start) || 0;
  if (!Number.isInteger(state.phase)) state.phase = 0;
  if (typeof state.comic !== "boolean") state.comic = false;
  if (typeof state.completed !== "boolean") state.completed = false;
  if (typeof state.choosing !== "boolean") state.choosing = false;
  if (typeof state.choice !== "string") state.choice = null;
  if (!state.tasks || typeof state.tasks !== "object") state.tasks = {};
  if (!state.phaseDone || typeof state.phaseDone !== "object") state.phaseDone = {};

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
        // Модуль не перерисовывает сам себя после onChange: обновляем его явно,
        // иначе закрытая фаза останется на экране в старом виде.
        if (entry.module) entry.module.refresh();
        if (entry.module && entry.module.isSolved()) handleSolved(phase);
        commit();
        render();
      },
      onError: handleError
    };

    if (phase.mechanic === "M5") entry.module = createFormulaTask(common);
    else if (phase.mechanic === "M10") entry.module = createBalanceTask(common);
    else if (phase.mechanic === "M11") entry.module = createApparatusTask(common);
    else if (phase.mechanic === "M12") entry.module = createTitrationTask(common);
    else if (phase.mechanic === "M4") entry.module = createPipelineTask(common);
    else throw new Error("неизвестная механика фазы " + phase.id);

    entries.set(phase.id, entry);
    return entry;
  }

  function handleError(message, options = {}) {
    const before = state.balance;
    state.balance = nextFoam(state.balance, meter, "bad");
    if (typeof onError === "function") onError(message, { quiet: true, passTurn: false, cue: options.cue });

    // Ноль — не проигрыш: один раз показываем комичную сцену с подсказкой.
    const reachedZero = before > 0 && state.balance <= 0;
    if (reachedZero) {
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
    // Одна фаза — одно верное решение: равновесие поднимается на 20.
    state.balance = nextFoam(state.balance, meter, "good");
    state.phase += 1;

    if (state.phase >= phases.length) {
      // Фазы пройдены: недобор равновесия добираем вручную, иначе — финальный выбор.
      if (state.balance >= goal) state.choosing = true;
      commit();
      render();
      return;
    }

    if (typeof onPhase === "function") onPhase(state.phase);
    commit();
    render();
  }

  function win() {
    state.completed = true;
    commit();
    render();
    if (typeof onVictory === "function" && !victoryFired) {
      victoryFired = true;
      onVictory();
    }
  }

  function boost() {
    if (state.completed || state.balance >= goal) return;
    state.balance = nextFoam(state.balance, meter, "good");
    if (state.balance >= goal) state.choosing = true;
    commit();
    render();
  }

  function pick(option) {
    if (state.completed) return;
    state.choice = option.id;
    state.choosing = false;
    win();
  }

  function renderMeter() {
    const wrap = el("div", "foam-meter");
    const top = el("div", "foam-top");
    top.append(el("span", "foam-name", `Метр: ${meter.name}`));
    top.append(el("span", "foam-value", `${Math.round(state.balance)} / ${goal}`));
    const bar = el("div", "foam-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(goal));
    bar.setAttribute("aria-valuenow", String(Math.round(state.balance)));
    bar.setAttribute("aria-label", `Уровень ${meter.name}`);

    const fill = el("div", "foam-fill");
    const width = goal > 0 ? Math.round((state.balance / goal) * 100) : 0;
    fill.style.width = `${Math.max(0, Math.min(100, width))}%`;
    if (state.balance >= goal * 0.67) fill.classList.add("is-high");
    else if (state.balance >= goal * 0.34) fill.classList.add("is-mid");
    bar.append(fill);
    wrap.append(top, bar);
    wrap.append(
      el("p", "note", `Верное +${step}, ошибка −${penalty}. Ноль — не проигрыш: подсказка.`)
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

  function renderChoice() {
    const block = el("div", "boss-phase");
    if (choice.prompt) block.append(el("p", "boss-phase-title", choice.prompt));
    if (choice.intro) block.append(el("p", "boss-comic-text", choice.intro));
    if (choice.collectiveNote) block.append(el("p", "note", choice.collectiveNote));

    const list = el("div", "quiz-options");
    for (const option of options) {
      const btn = actionButton(option.text, () => pick(option), "quiz-option");
      btn.disabled = state.completed;
      list.append(btn);
    }
    block.append(list);
    return block;
  }

  function renderBoost() {
    const block = el("div", "boss-phase boss-balance");
    block.append(el("p", "boss-phase-title", "Достроить равновесие"));
    block.append(
      el(
        "p",
        "note",
        `Фазы пройдены, но ${meter.name} ещё ${Math.round(state.balance)} из ${goal}. Каждая верная фаза добавляет ${step} — доведи до цели.`
      )
    );
    block.append(el("p", "note", data.comic.hint));
    const actions = el("div", "actions");
    actions.append(actionButton("Достроить равновесие", boost, "btn btn-small btn-primary"));
    block.append(actions);
    return block;
  }

  function render() {
    root.replaceChildren();
    const head = el("div", "task-head");
    head.append(el("h3", "", data.title));
    head.append(
      el(
        "p",
        "note",
        `${phases.length} ${phaseWord(phases.length)}. Метр «${meter.name}» идёт от ${meter.start} к ${goal}; ошибка не отнимает победу.`
      )
    );
    root.append(head, renderMeter());

    if (state.comic) root.append(renderComic());

    if (state.completed) {
      const win = el("div", "boss-win");
      win.append(el("p", "boss-phase-title", "Победа!"));
      win.append(el("p", "", data.victory));
      root.append(win);
      return;
    }

    if (state.choosing) {
      root.append(renderChoice());
      return;
    }

    if (state.phase >= phases.length) {
      root.append(renderBoost());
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

  if (!state.completed && !state.choosing && typeof onPhase === "function") {
    onPhase(Math.min(state.phase, phases.length - 1));
  }
  render();

  return {
    refresh: render,
    isSolved: () => state.completed
  };
}

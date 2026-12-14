// Загрузчик контента: весь текст, сцена, задачи и диалоги живут в JSON.
// Схемы — design/full-spec/09-tech-qa-production.md.

import { parseFormula, sameSet } from "./rules.js";

const CACHE = new Map();

function contentUrl(relativePath) {
  return new URL(`../../content/${relativePath}`, import.meta.url);
}

export async function loadJSON(relativePath) {
  if (CACHE.has(relativePath)) return CACHE.get(relativePath);

  const url = contentUrl(relativePath);
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`не удалось загрузить ${relativePath} (HTTP ${response.status})`);
  }

  const data = await response.json();
  CACHE.set(relativePath, data);
  return data;
}

export function loadActIndex() {
  return loadJSON("acts/index.json");
}

export function loadAct(id) {
  return loadJSON(`acts/${id}.json`);
}

export function loadNode(id) {
  return loadJSON(`nodes/${id}.json`);
}

export function loadNodes(ids) {
  return Promise.all(ids.map((id) => loadNode(id)));
}

export function loadDialogue(id) {
  return loadJSON(`dialogues/${id}.json`);
}

export function loadDialogues(ids) {
  return Promise.all(ids.map((id) => loadDialogue(id)));
}

export function loadCodex() {
  return loadJSON("codex.json");
}

function assert(condition, message) {
  if (!condition) throw new Error(`контент: ${message}`);
}

const MECHANICS = new Set(["M0", "M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12", "M13", "quiz", "system"]);

function validateScene(node) {
  const scene = node.sceneData;
  assert(scene && Array.isArray(scene.hotspots), `${node.id}: у сцены нет hotspots`);
  assert(scene.hotspots.length >= 3, `${node.id}: в сцене меньше 3 объектов`);
  assert(
    scene.hotspots.filter((hotspot) => hotspot.required).length >= 3,
    `${node.id}: меньше 3 обязательных объектов`
  );
  for (const hotspot of scene.hotspots) {
    assert(hotspot.id && hotspot.label, `${node.id}: hotspot без id/label`);
    assert(typeof hotspot.text === "string" && hotspot.text.length > 0, `${node.id}: у объекта ${hotspot.id} нет реплики`);
    assert(
      hotspot.rect && ["x", "y", "w", "h"].every((key) => Number.isFinite(hotspot.rect[key])),
      `${node.id}: у объекта ${hotspot.id} нет rect`
    );
  }
}

function validateP0(node) {
  const signs = node.taskData["P0-T2"];
  assert(signs && Array.isArray(signs.tools) && signs.tools.length === 3, "M9: нужно 3 инструмента");
  assert(Array.isArray(signs.jars) && signs.jars.length === 4, "M9: нужно 4 банки");
  assert(signs.testsPerJar === 2, "M9: нужно 2 теста на банку");
  for (const jar of signs.jars) {
    for (const tool of signs.tools) {
      assert(typeof jar.observations[tool.field] === "string", `M9: у банки ${jar.id} нет наблюдения ${tool.field}`);
    }
  }

  const labels = node.taskData["P0-T3"];
  assert(labels && Array.isArray(labels.substances), "M1: нет списка веществ");
  assert(labels.answer && Object.keys(labels.answer).length === signs.jars.length, "M1: ответ не покрывает все банки");
}

function validateMatch(task) {
  assert(Array.isArray(task.slots) && task.slots.length >= 3, `${task.id}: match без клеток`);
  assert(Array.isArray(task.cards) && task.cards.length >= 3, `${task.id}: match без карточек`);
  const slots = new Set(task.slots.map((slot) => slot.id));
  for (const card of task.cards) {
    assert(slots.has(card.slot), `${task.id}: карточка ${card.id} ссылается на неизвестную клетку`);
  }
}

function validateSpot(task) {
  assert(Array.isArray(task.cells) && task.cells.length >= 3, `${task.id}: spot без клеток`);
  assert(task.cells.some((cell) => cell.target), `${task.id}: spot без цели`);
}

function validateFormulaTask(task) {
  const mode = task.mode || "build";
  if (mode === "read") {
    assert(typeof task.formula === "string" && task.formula.length > 0, `${task.id}: read без формулы`);
    assert(task.counts && typeof task.counts === "object", `${task.id}: read без состава`);
    return;
  }
  assert(Array.isArray(task.targets) && task.targets.length >= 1, `${task.id}: ${mode} без целей`);
  for (const target of task.targets) {
    assert(target.id && typeof target.formula === "string", `${task.id}: цель без формулы`);
  }
}

function validateAtomsTask(task) {
  const mode = task.mode || "order";
  if (mode === "order") {
    assert(Array.isArray(task.atoms) && task.atoms.length >= 3, `${task.id}: order без атомов`);
    assert(Array.isArray(task.answer) && task.answer.length === task.atoms.length, `${task.id}: order без ответа`);
    return;
  }
  if (mode === "compare") {
    assert(Array.isArray(task.pairs) && task.pairs.length >= 2, `${task.id}: compare без пар`);
    return;
  }
  assert(Array.isArray(task.options) && task.options.length >= 2, `${task.id}: explain без вариантов`);
}

function validateMrTask(task) {
  const mode = task.mode || "compute";
  if (mode === "compute") {
    assert(Array.isArray(task.formulas) && task.formulas.length >= 1, `${task.id}: compute без формул`);
    for (const item of task.formulas) {
      assert(typeof item.formula === "string" && Number.isFinite(item.expected), `${task.id}: формула без Mr`);
    }
    return;
  }
  if (mode === "order") {
    assert(Array.isArray(task.items) && Array.isArray(task.answer), `${task.id}: order без ответа`);
    return;
  }
  assert(Array.isArray(task.options) && task.options.length >= 2, `${task.id}: explain без вариантов`);
}

function validateValencyTask(task) {
  const mode = task.mode || "build";
  if (mode === "build") {
    validateFormulaTask(task);
    assert(task.valencies && typeof task.valencies === "object", `${task.id}: build без валентностей`);
    return;
  }
  if (mode === "quiz") {
    assert(Array.isArray(task.elements) && task.elements.length >= 3, `${task.id}: quiz без элементов`);
    return;
  }
  assert(Array.isArray(task.items) && task.items.length >= 1, `${task.id}: reverse без формул`);
}

/* ---------- M10: весы уравнений ---------- */

function equationSides(equation) {
  const [left = "", right = ""] = String(equation || "").split("=");
  const side = (text) =>
    text
      .split("+")
      .map((term) => term.trim())
      .filter(Boolean);
  return { left: side(left), right: side(right) };
}

function atomTotals(terms, coefficients) {
  const totals = {};
  for (const term of terms) {
    const factor = Number(coefficients[term]);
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

function validateChoice(task) {
  assert(Array.isArray(task.options) && task.options.length >= 2, `${task.id}: меньше двух вариантов`);
  for (const option of task.options) {
    assert(option.id && typeof option.text === "string" && option.text.length > 0, `${task.id}: вариант без текста`);
    assert(
      typeof option.why === "string" && option.why.length > 0,
      `${task.id}: вариант ${option.id} без объяснения`
    );
  }
  const correct = task.options.filter((option) => option.correct);
  assert(correct.length === 1, `${task.id}: должен быть ровно один верный вариант`);
  assert(task.answer === correct[0].id, `${task.id}: answer не совпадает с верным вариантом`);
}

function validateEquationItem(task, item, palette, fix) {
  assert(item.id && typeof item.equation === "string" && item.equation.includes("="), `${task.id}: уравнение без формулы со знаком «=»`);
  const sides = equationSides(item.equation);
  const terms = [...sides.left, ...sides.right];
  assert(terms.length >= 2, `${task.id}: в уравнении ${item.id} меньше двух веществ`);

  const coefficients = item.coefficients;
  assert(coefficients && typeof coefficients === "object", `${task.id}: у ${item.id} нет коэффициентов`);
  assert(
    Object.keys(coefficients).every((term) => terms.includes(term)),
    `${task.id}: у ${item.id} коэффициент для вещества вне уравнения`
  );
  for (const term of terms) {
    const value = Number(coefficients[term]);
    assert(Number.isInteger(value) && value > 0, `${task.id}: у ${item.id} нет целого коэффициента для ${term}`);
    assert(palette.includes(value), `${task.id}: коэффициент ${value} для ${term} не входит в палитру`);
  }

  assert(Array.isArray(item.elements) && item.elements.length >= 1, `${task.id}: у ${item.id} нет элементов`);
  const left = atomTotals(sides.left, coefficients);
  const right = atomTotals(sides.right, coefficients);
  for (const symbol of new Set([...Object.keys(left), ...Object.keys(right)])) {
    assert(
      (left[symbol] || 0) === (right[symbol] || 0),
      `${task.id}: эталон ${item.id} не уравнен по ${symbol}`
    );
  }
  for (const symbol of item.elements) {
    assert(
      left[symbol] !== undefined || right[symbol] !== undefined,
      `${task.id}: у ${item.id} элемент ${symbol} не входит в уравнение`
    );
  }

  const values = terms.map((term) => Number(coefficients[term]));
  assert(values.reduce((acc, value) => gcd(acc, value), 0) === 1, `${task.id}: коэффициенты ${item.id} не минимальные`);

  if (!fix) return;
  assert(item.given && typeof item.given === "object", `${task.id}: испорченное ${item.id} без given`);
  for (const term of terms) {
    const given = Number(item.given[term]);
    assert(Number.isInteger(given) && given > 0, `${task.id}: в given ${item.id} нет целого коэффициента для ${term}`);
  }
  assert(
    terms.some((term) => Number(item.given[term]) !== Number(coefficients[term])),
    `${task.id}: given ${item.id} совпадает с ответом — исправлять нечего`
  );
}

function validateBalanceTask(task) {
  const mode = task.mode || "balance";
  const equations = Array.isArray(task.equations) ? task.equations : [];

  if (equations.length) {
    const palette = Array.isArray(task.palette) ? task.palette : [];
    assert(palette.length >= 2, `${task.id}: нет палитры коэффициентов`);
    for (const value of palette) {
      assert(Number.isInteger(value) && value > 0, `${task.id}: в палитре не целый коэффициент`);
    }
    for (const item of equations) validateEquationItem(task, item, palette, mode === "fix");
    return;
  }

  if (mode === "weigh") {
    assert(Array.isArray(task.weighings) && task.weighings.length >= 2, `${task.id}: weigh без двух взвешиваний`);
    for (const weighing of task.weighings) {
      assert(weighing.id && Number.isFinite(weighing.mass), `${task.id}: взвешивание без id/массы`);
    }
  } else {
    const pans = task.pans || {};
    assert(
      pans.left && Number.isFinite(pans.left.mass) && pans.right && Number.isFinite(pans.right.mass),
      `${task.id}: balance без масс на чашах`
    );
  }
  validateChoice(task);
}

/* ---------- M11: сборка прибора и газ ---------- */

function validateApparatusParts(task, parts) {
  assert(parts.length >= 3, `${task.id}: assemble без деталей прибора`);
  for (const part of parts) {
    assert(
      part.id && typeof part.name === "string" && part.name.length > 0,
      `${task.id}: деталь прибора без id/названия`
    );
  }
  const partIds = parts.map((part) => part.id);
  const order = Array.isArray(task.correct_order) ? task.correct_order : [];
  assert(order.length === partIds.length, `${task.id}: порядок сборки не совпадает с числом деталей`);
  assert(new Set(order).size === order.length, `${task.id}: в порядке сборки повторяется деталь`);
  for (const id of order) {
    assert(partIds.includes(id), `${task.id}: в порядке сборки неизвестная деталь ${id}`);
  }

  const missing = Array.isArray(task.missing) ? task.missing : [];
  assert(missing.length >= 1, `${task.id}: assemble без пропущенных шагов инструкции`);
  for (const id of missing) {
    assert(partIds.includes(id), `${task.id}: пропущенный шаг ${id} не входит в детали прибора`);
  }
  assert(
    typeof task.instruction === "string" && task.instruction.length > 0,
    `${task.id}: assemble без инструкции`
  );
}

function validateApparatusTask(task) {
  const mode = task.mode || "collect";
  const hints = task.hints || {};

  if (mode === "assemble") {
    const parts = Array.isArray(task.parts) ? task.parts : [];
    validateApparatusParts(task, parts);
    assert(
      typeof hints.solution === "string" && hints.solution.length > 0,
      `${task.id}: M11 без решения в подсказках`
    );
    return;
  }

  if (mode === "collect" || mode === "test") {
    const gas = task.gas;
    assert(
      gas && typeof gas.name === "string" && gas.name.length > 0 && typeof gas.formula === "string",
      `${task.id}: ${mode} без газа`
    );
    if (mode === "test") {
      const test = task.test;
      assert(
        test && typeof test.name === "string" && test.name.length > 0 && typeof test.result === "string",
        `${task.id}: test без пробы газа`
      );
      assert(
        typeof test.why === "string" && test.why.length > 0,
        `${task.id}: проба газа без объяснения`
      );
    }
  }

  validateChoice(task);
  assert(
    typeof hints.solution === "string" && hints.solution.length > 0,
    `${task.id}: M11 без решения в подсказках`
  );
  if (mode === "safety") {
    assert(
      typeof hints.rule === "string" && hints.rule.length > 0,
      `${task.id}: safety без правил безопасности`
    );
  }
}

/* ---------- M12: кислотно-щелочная дуэль ---------- */

const PH_MEDIA = ["acid", "base", "neutral"];

function phMedium(ph) {
  const value = Number(ph);
  if (!Number.isFinite(value) || value === 7) return "neutral";
  return value < 7 ? "acid" : "base";
}

function validateTarget(task) {
  const target = task.target;
  assert(
    target && Number.isFinite(target.min) && Number.isFinite(target.max) && target.min <= target.max,
    `${task.id}: зона среды без min/max`
  );
}

function validateTitrationTask(task) {
  const mode = task.mode || (Array.isArray(task.drops) && task.drops.length ? "titration" : "medium");
  const hints = task.hints || {};

  if (mode === "safety") {
    validateChoice(task);
    assert(typeof hints.rule === "string" && hints.rule.length > 0, `${task.id}: safety без правил безопасности`);
    assert(
      typeof hints.solution === "string" && hints.solution.length > 0,
      `${task.id}: M12 без решения в подсказках`
    );
    return;
  }

  const indicator = task.indicator;
  assert(
    indicator && typeof indicator.name === "string" && indicator.name.length > 0,
    `${task.id}: M12 без индикатора`
  );
  const solutions = Array.isArray(task.solutions) ? task.solutions : [];
  if (!solutions.length) assert(Number.isFinite(Number(task.start_ph)), `${task.id}: M12 без start_ph`);

  if (mode === "titration") {
    const drops = Array.isArray(task.drops) ? task.drops : [];
    assert(drops.length >= 1, `${task.id}: titration без капель`);
    for (const drop of drops) {
      assert(
        drop.id && (typeof drop.name === "string" || typeof drop.label === "string"),
        `${task.id}: капля без id/названия`
      );
      if (drop.delta !== undefined || drop.step !== undefined) {
        const delta = Number(drop.delta !== undefined ? drop.delta : drop.step);
        assert(Number.isFinite(delta) && delta !== 0, `${task.id}: у капли ${drop.id} нет шага pH`);
      }
    }
    validateTarget(task);
  } else {
    const solutions = Array.isArray(task.solutions) ? task.solutions : [];
    if (solutions.length) {
      const media = Array.isArray(task.media) ? task.media : [];
      assert(media.length >= 2, `${task.id}: M12 без вариантов среды`);
      for (const medium of media) {
        assert(
          medium.id && typeof medium.name === "string" && medium.name.length > 0,
          `${task.id}: вариант среды без id/названия`
        );
      }
      const mediaIds = media.map((medium) => medium.id);
      for (const solution of solutions) {
        assert(
          solution.id && typeof solution.label === "string" && typeof solution.substance === "string",
          `${task.id}: раствор без id/названия/вещества`
        );
        assert(Number.isFinite(Number(solution.start_ph)), `${task.id}: у раствора ${solution.id} нет start_ph`);
        assert(mediaIds.includes(solution.answer), `${task.id}: у раствора ${solution.id} неизвестная среда`);
        if (PH_MEDIA.includes(solution.answer)) {
          assert(
            phMedium(solution.start_ph) === solution.answer,
            `${task.id}: у раствора ${solution.id} pH не сходится со средой`
          );
        }
        assert(
          typeof solution.colour === "string" && solution.colour.length > 0,
          `${task.id}: у раствора ${solution.id} нет цвета индикатора`
        );
        assert(
          typeof solution.why === "string" && solution.why.length > 0,
          `${task.id}: у раствора ${solution.id} нет объяснения`
        );
      }
    } else {
      validateChoice(task);
      if (task.target) validateTarget(task);
    }
  }

  assert(
    typeof hints.solution === "string" && hints.solution.length > 0,
    `${task.id}: M12 без решения в подсказках`
  );
}

/* ---------- M13: очистка воды ---------- */

function validatePurificationTask(task) {
  const mode = task.mode || "order";
  const hints = task.hints || {};

  if (mode === "order") {
    const stages = Array.isArray(task.stages) ? task.stages : [];
    assert(stages.length >= 2, `${task.id}: order без этапов очистки`);
    for (const stage of stages) {
      assert(
        stage.id && typeof stage.name === "string" && stage.name.length > 0,
        `${task.id}: этап очистки без id/названия`
      );
    }
    const order = Array.isArray(task.correct_order) ? task.correct_order : [];
    assert(
      sameSet(order, stages.map((stage) => stage.id)),
      `${task.id}: порядок очистки не совпадает с этапами`
    );
    assert(
      typeof hints.solution === "string" && hints.solution.length > 0,
      `${task.id}: M13 без решения в подсказках`
    );
    return;
  }

  if (mode === "choice") {
    const options = Array.isArray(task.options) ? task.options : [];
    assert(options.length >= 2, `${task.id}: choice без вариантов`);
    for (const option of options) {
      assert(
        option.id && typeof option.text === "string" && option.text.length > 0,
        `${task.id}: вариант без текста`
      );
      assert(
        typeof option.why === "string" && option.why.length > 0,
        `${task.id}: вариант ${option.id} без объяснения`
      );
    }
    assert(options.some((option) => option.acceptable === true), `${task.id}: нет допустимого варианта`);
    assert(options.some((option) => option.acceptable === false), `${task.id}: нет отклоняемого варианта`);
    assert(
      typeof hints.solution === "string" && hints.solution.length > 0,
      `${task.id}: M13 без решения в подсказках`
    );
    return;
  }

  assert(false, `${task.id}: неизвестный режим M13 ${mode}`);
}

function validateTask(task) {
  assert(task && typeof task.id === "string", `задача без id`);
  assert(MECHANICS.has(task.mechanic), `${task.id}: неизвестная механика ${task.mechanic}`);
  if (task.mechanic === "M1" && task.mode === "match") validateMatch(task);
  if (task.mechanic === "M0" && task.mode === "spot") validateSpot(task);
  if (task.mechanic === "M5") validateFormulaTask(task);
  if (task.mechanic === "M6") validateAtomsTask(task);
  if (task.mechanic === "M7") validateMrTask(task);
  if (task.mechanic === "M8") validateValencyTask(task);
  if (task.mechanic === "M10") validateBalanceTask(task);
  if (task.mechanic === "M11") validateApparatusTask(task);
  if (task.mechanic === "M12") validateTitrationTask(task);
  if (task.mechanic === "M13") validatePurificationTask(task);
  if (task.medium) {
    assert(task.medium.mechanic === "M12", `${task.id}: вложенная задача среды не M12`);
    validateTitrationTask(task.medium);
  }
  if (task.method) {
    assert(task.method.mechanic === "M13", `${task.id}: вложенная задача очистки не M13`);
    validatePurificationTask(task.method);
  }
}

function validateLessonNode(node) {
  assert(node.taskData && typeof node.taskData === "object", `${node.id}: у узла нет taskData`);
  for (const taskId of node.tasks) {
    assert(node.taskData[taskId], `${node.id}: нет данных задачи ${taskId}`);
    validateTask(node.taskData[taskId]);
  }
  if (node.id === "P0") validateP0(node);
}

function validateBossNode(node) {
  const boss = node.bossData;
  assert(
    boss && Array.isArray(boss.phases) && (boss.phases.length === 3 || boss.phases.length === 5),
    `${node.id}: у босса должно быть 3 или 5 фаз`
  );
  assert(boss.meter && Number.isFinite(boss.meter.start) && Number.isFinite(boss.meter.cap), `${node.id}: нет метра`);
  assert(Number.isFinite(boss.meter.goal), `${node.id}: у метра нет цели`);
  const ids = boss.phases.map((phase) => phase.id);
  assert(node.tasks.length === ids.length, `${node.id}: задачи босса не совпадают с фазами`);
  for (const id of ids) assert(node.tasks.includes(id), `${node.id}: в tasks нет фазы ${id}`);
  assert(boss.comic && boss.comic.text && boss.comic.hint, `${node.id}: нет комичной сцены/подсказки`);
  if (boss.kind === "void") {
    assert(boss.meter.start === boss.meter.cap, `${node.id}: пустота стартует со 100`);
    assert(boss.meter.goal === 0, `${node.id}: цель пустоты — 0`);
    for (const phase of boss.phases) {
      assert(phase.task && phase.task.mechanic === phase.mechanic, `${node.id}: у фазы ${phase.id} нет задачи`);
      validateTask(phase.task);
    }
  }
  if (boss.kind === "balance") {
    assert(boss.phases.length === 5, `${node.id}: у финального босса должно быть 5 фаз`);
    assert(Number(boss.meter.start) === 0, `${node.id}: равновесие стартует с нуля`);
    assert(Number(boss.meter.goal) === Number(boss.meter.cap), `${node.id}: цель равновесия — cap`);
    const choice = boss.choice;
    assert(choice && typeof choice === "object", `${node.id}: у финального босса нет выбора`);
    assert(typeof choice.prompt === "string" && choice.prompt.length > 0, `${node.id}: у выбора нет вопроса`);
    assert(
      typeof choice.collectiveNote === "string" && choice.collectiveNote.length > 0,
      `${node.id}: у выбора нет коллективной пометки`
    );
    const options = Array.isArray(choice.options) ? choice.options : [];
    assert(options.length >= 2, `${node.id}: у финального выбора меньше двух вариантов`);
    for (const option of options) {
      assert(typeof option.id === "string" && option.id.length > 0, `${node.id}: вариант финала без id`);
      assert(typeof option.text === "string" && option.text.length > 0, `${node.id}: вариант ${option.id} без текста`);
      assert(
        typeof option.epilogue === "string" && option.epilogue.length > 0,
        `${node.id}: вариант ${option.id} без эпилога`
      );
      assert(
        typeof option.finalLine === "string" && option.finalLine.length > 0,
        `${node.id}: вариант ${option.id} без финальной реплики`
      );
    }
    assert(boss.epilogue, `${node.id}: у финального босса нет эпилога`);
    const lake = boss.epilogue.lake;
    if (lake) {
      assert(
        typeof lake === "object" && !Array.isArray(lake),
        `${node.id}: эпилог озера должен быть объектом`
      );
      for (const key of Object.keys(lake)) {
        assert(
          typeof lake[key] === "string" && lake[key].length > 0,
          `${node.id}: в эпилоге озера пустая строка «${key}»`
        );
      }
    }
    const postCredits = boss.epilogue.postCredits;
    assert(Array.isArray(postCredits) && postCredits.length >= 1, `${node.id}: нет посттитров`);
    for (const record of postCredits) {
      assert(
        typeof record.speaker === "string" && record.speaker.length > 0,
        `${node.id}: посттитры без говорящего`
      );
      assert(typeof record.text === "string" && record.text.length > 0, `${node.id}: посттитры без реплики`);
    }
  }
}

export function validateContent({ act, nodes, dialogues, codex }) {
  assert(act && act.id && Array.isArray(act.nodes), "акт без id/nodes");
  assert(Array.isArray(nodes) && nodes.length === act.nodes.length, "не загружены все узлы акта");
  assert(Array.isArray(dialogues) && dialogues.length === act.nodes.length, "не загружены все диалоги акта");

  const nodeIds = new Set(nodes.map((node) => node.id));
  for (const id of act.nodes) assert(nodeIds.has(id), `акт ${act.id} не содержит узел ${id}`);

  const articleIds = new Set(
    codex && Array.isArray(codex.articles) ? codex.articles.map((article) => article.id) : []
  );

  for (const node of nodes) {
    assert(node.act === act.id, `${node.id}: act должен ссылаться на ${act.id}`);
    assert(typeof node.title === "string" && node.title.length > 0, `${node.id}: нет title`);
    assert(typeof node.dialogue === "string", `${node.id}: нет dialogue`);
    assert(Array.isArray(node.tasks) && node.tasks.length > 0, `${node.id}: у узла нет задач`);
    assert(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${node.id}: нет механик`);
    assert(Array.isArray(node.codex), `${node.id}: нет codex`);
    for (const id of node.codex) assert(articleIds.has(id), `${node.id}: статья ${id} отсутствует в Кодексе`);
    assert(node.rewards && node.rewards.sparks >= 1, `${node.id}: нет награды sparks`);
    validateScene(node);
    if (node.type === "boss") validateBossNode(node);
    else validateLessonNode(node);
  }

  for (const dialogue of dialogues) {
    assert(dialogue && Array.isArray(dialogue.lines) && dialogue.lines.length > 0, `диалог ${dialogue.id} пуст`);
    assert(dialogue.speakers && typeof dialogue.speakers === "object", `диалог ${dialogue.id}: нет speakers`);
    for (const line of dialogue.lines) {
      assert(dialogue.speakers[line.speaker], `диалог ${dialogue.id}: неизвестный говорящий ${line.speaker}`);
      assert(typeof line.text === "string" && line.text.length > 0, `диалог ${dialogue.id}: пустая реплика`);
    }
  }

  assert(codex && Array.isArray(codex.articles) && codex.articles.length >= 6, "Кодекс: меньше 6 статей");
  const ids = new Set();
  for (const article of codex.articles) {
    assert(article.id && !ids.has(article.id), `Кодекс: повтор статьи ${article.id}`);
    ids.add(article.id);
    assert(article.term && article.short, `Кодекс: статья ${article.id} без term/short`);
  }
  return true;
}

export function validateActs({ acts, codex }) {
  assert(Array.isArray(acts) && acts.length > 0, "нет загруженных актов");
  const seen = new Set();
  for (const entry of acts) {
    validateContent({ act: entry.act, nodes: entry.nodes, dialogues: entry.dialogues, codex });
    for (const node of entry.nodes) {
      assert(!seen.has(node.id), `узел ${node.id} повторяется в актах`);
      seen.add(node.id);
    }
  }
  return true;
}

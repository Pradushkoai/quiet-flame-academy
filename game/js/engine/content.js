// Загрузчик контента: весь текст, сцена, задачи и диалоги живут в JSON.
// Схемы — design/full-spec/09-tech-qa-production.md.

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

const MECHANICS = new Set(["M0", "M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "quiz", "system"]);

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

function validateTask(task) {
  assert(task && typeof task.id === "string", `задача без id`);
  assert(MECHANICS.has(task.mechanic), `${task.id}: неизвестная механика ${task.mechanic}`);
  if (task.mechanic === "M1" && task.mode === "match") validateMatch(task);
  if (task.mechanic === "M0" && task.mode === "spot") validateSpot(task);
  if (task.mechanic === "M5") validateFormulaTask(task);
  if (task.mechanic === "M6") validateAtomsTask(task);
  if (task.mechanic === "M7") validateMrTask(task);
  if (task.mechanic === "M8") validateValencyTask(task);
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
  assert(boss && Array.isArray(boss.phases) && boss.phases.length === 3, `${node.id}: у босса должно быть 3 фазы`);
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

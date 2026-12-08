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

function validateLessonNode(node) {
  assert(node.taskData && typeof node.taskData === "object", `${node.id}: у узла нет taskData`);
  for (const taskId of node.tasks) {
    assert(node.taskData[taskId], `${node.id}: нет данных задачи ${taskId}`);
  }
  if (node.id === "P0") validateP0(node);
}

function validateBossNode(node) {
  const boss = node.bossData;
  assert(boss && Array.isArray(boss.phases) && boss.phases.length === 3, `${node.id}: у босса должно быть 3 фазы`);
  assert(boss.meter && Number.isFinite(boss.meter.start) && Number.isFinite(boss.meter.cap), `${node.id}: нет метра пены`);
  const ids = boss.phases.map((phase) => phase.id);
  assert(node.tasks.length === ids.length, `${node.id}: задачи босса не совпадают с фазами`);
  for (const id of ids) assert(node.tasks.includes(id), `${node.id}: в tasks нет фазы ${id}`);
  assert(boss.comic && boss.comic.text && boss.comic.hint, `${node.id}: нет комичной сцены/подсказки`);
}

export function validateContent({ act, nodes, dialogues, codex }) {
  assert(act && act.id && Array.isArray(act.nodes), "акт без id/nodes");
  assert(Array.isArray(nodes) && nodes.length === act.nodes.length, "не загружены все узлы акта");
  assert(Array.isArray(dialogues) && dialogues.length === act.nodes.length, "не загружены все диалоги акта");

  const nodeIds = new Set(nodes.map((node) => node.id));
  for (const id of act.nodes) assert(nodeIds.has(id), `акт ${act.id} не содержит узел ${id}`);

  for (const node of nodes) {
    assert(node.act === act.id, `${node.id}: act должен ссылаться на ${act.id}`);
    assert(typeof node.title === "string" && node.title.length > 0, `${node.id}: нет title`);
    assert(typeof node.dialogue === "string", `${node.id}: нет dialogue`);
    assert(Array.isArray(node.tasks) && node.tasks.length > 0, `${node.id}: у узла нет задач`);
    assert(Array.isArray(node.mechanics) && node.mechanics.length > 0, `${node.id}: нет механик`);
    assert(Array.isArray(node.codex), `${node.id}: нет codex`);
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
  const articleIds = new Set();
  for (const article of codex.articles) {
    assert(article.id && !articleIds.has(article.id), `Кодекс: повтор статьи ${article.id}`);
    articleIds.add(article.id);
    assert(article.term && article.short, `Кодекс: статья ${article.id} без term/short`);
  }
  return true;
}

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

export function loadDialogue(id) {
  return loadJSON(`dialogues/${id}.json`);
}

function assert(condition, message) {
  if (!condition) throw new Error(`контент: ${message}`);
}

export function validateContent({ act, node, dialogue }) {
  assert(act && act.id && Array.isArray(act.nodes), "акт без id/nodes");
  assert(act.nodes.includes(node.id), `акт ${act.id} не содержит узел ${node.id}`);
  assert(Array.isArray(node.tasks) && node.tasks.length > 0, "у узла нет задач");
  assert(node.taskData && typeof node.taskData === "object", "у узла нет taskData");
  for (const taskId of node.tasks) {
    assert(node.taskData[taskId], `нет данных задачи ${taskId}`);
  }

  const scene = node.sceneData;
  assert(scene && Array.isArray(scene.hotspots), "у сцены нет hotspots");
  assert(scene.hotspots.length >= 3, "в сцене меньше 3 объектов");
  assert(scene.hotspots.filter((hotspot) => hotspot.required).length >= 3, "меньше 3 обязательных объектов");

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

  assert(dialogue && Array.isArray(dialogue.lines) && dialogue.lines.length > 0, "диалог пуст");
  return true;
}

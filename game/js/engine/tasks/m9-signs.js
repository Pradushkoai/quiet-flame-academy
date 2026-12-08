// M9: наблюдение признаков. Тест даёт данные, а не «верно/неверно».
// На каждую банку — 2 теста; третий блокируется с объяснением.

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createSignsTask({
  jarsEl,
  toolsEl,
  evidenceBody,
  task,
  state,
  ui,
  substances = [],
  answer = {},
  notify,
  onChange,
  onSelect
}) {
  const jars = Array.isArray(task.jars) ? task.jars : [];
  const tools = Array.isArray(task.tools) ? task.tools : [];
  const testsPerJar = task.testsPerJar;
  const substanceById = new Map(substances.map((substance) => [substance.id, substance]));
  const fieldClass = { water: "is-wet", magnifier: "is-magnified", heat: "is-heated" };

  const jarRefs = new Map();
  const toolRefs = new Map();
  const evidenceCells = new Map();

  if (!ui.selectedTool && tools.length) ui.selectedTool = tools[0].id;

  function getTests(jarId) {
    if (!Array.isArray(state.tests[jarId])) state.tests[jarId] = [];
    return state.tests[jarId];
  }

  function jarById(id) {
    return jars.find((jar) => jar.id === id) || null;
  }

  function toolById(id) {
    return tools.find((tool) => tool.id === id) || null;
  }

  function buildJars() {
    const buttons = jars.map((jar) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jar";
      btn.dataset.jar = jar.id;
      btn.setAttribute("aria-pressed", "false");

      const id = el("span", "jar-id", jar.id);
      const art = el("span", "jar-art");
      art.setAttribute("aria-hidden", "true");

      const info = el("span", "jar-info");
      const title = el("span", "jar-title", jar.label);
      const samples = el("span", "jar-samples", `${testsPerJar}/${testsPerJar} теста`);
      const states = el("span", "jar-states");
      info.append(title, samples, states);

      const seal = el("span", "jar-seal", "?");

      btn.append(id, art, info, seal);
      btn.addEventListener("click", () => chooseJar(jar.id));

      jarRefs.set(jar.id, { btn, samples, states, seal });
      return btn;
    });

    jarsEl.replaceChildren(...buttons);
  }

  function buildTools() {
    const buttons = tools.map((tool) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tool";
      btn.dataset.tool = tool.id;
      btn.setAttribute("aria-pressed", "false");

      const icon = el("span", "tool-icon", tool.icon || "•");
      icon.setAttribute("aria-hidden", "true");

      const body = el("span", "tool-body");
      body.append(el("span", "tool-name", tool.name));
      body.append(el("span", "tool-hint", tool.hint || ""));

      btn.append(icon, body);
      btn.addEventListener("click", () => chooseTool(tool.id));

      toolRefs.set(tool.id, btn);
      return btn;
    });

    toolsEl.replaceChildren(...buttons);
  }

  function buildEvidence() {
    const rows = jars.map((jar) => {
      const tr = document.createElement("tr");
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = jar.label;
      tr.append(head);

      const cells = { conclusion: null };
      for (const tool of tools) {
        const td = document.createElement("td");
        td.id = `ev-${jar.id}-${tool.field}`;
        td.className = "is-empty";
        td.textContent = "—";
        cells[tool.field] = td;
        tr.append(td);
      }

      const conclusion = document.createElement("td");
      conclusion.id = `ev-${jar.id}-conclusion`;
      conclusion.className = "is-empty";
      conclusion.textContent = "—";
      cells.conclusion = conclusion;
      tr.append(conclusion);

      evidenceCells.set(jar.id, cells);
      return tr;
    });

    evidenceBody.replaceChildren(...rows);
  }

  function chooseJar(jarId) {
    ui.selectedJar = jarId;
    refreshJars();
    if (typeof onSelect === "function") onSelect({ type: "select-jar", jarId });
  }

  function chooseTool(toolId) {
    ui.selectedTool = toolId;
    refreshTools();
    if (!ui.selectedJar) {
      if (typeof notify === "function") notify("Выбери банку.");
      return;
    }
    runTest(toolId);
  }

  function runTest(toolId) {
    const jar = jarById(ui.selectedJar);
    const tool = toolById(toolId);
    if (!jar || !tool) return false;

    const used = getTests(jar.id);
    if (used.includes(toolId)) {
      if (typeof notify === "function") notify("Этот тест уже сделан. Повтор не тратит образец.");
      return false;
    }
    if (used.length >= testsPerJar) {
      if (typeof notify === "function") {
        notify("Образец закончился: на каждую банку — 2 теста, третий не нужен. Образец берегут.");
      }
      return false;
    }

    used.push(toolId);
    const value = jar.observations[tool.field];
    if (typeof notify === "function") notify(`${jar.label} · ${tool.name}: ${value}.`);
    refresh();
    if (typeof onChange === "function") onChange({ type: "test", jarId: jar.id, toolId });
    return true;
  }

  function refreshJars() {
    for (const jar of jars) {
      const ref = jarRefs.get(jar.id);
      if (!ref) continue;
      const used = getTests(jar.id);
      const left = Math.max(testsPerJar - used.length, 0);

      ref.btn.setAttribute("aria-pressed", String(ui.selectedJar === jar.id));
      ref.samples.textContent = `${left}/${testsPerJar} теста`;
      ref.states.replaceChildren(
        ...used.map((toolId) => el("span", "state", toolById(toolId) ? toolById(toolId).name : toolId))
      );

      for (const tool of tools) {
        const className = fieldClass[tool.field];
        if (className) ref.btn.classList.toggle(className, used.includes(tool.id));
      }
      ref.btn.classList.toggle("is-empty", left === 0);

      const labelId = state.labels[jar.id];
      const correct = labelId ? answer[jar.id] === labelId : false;
      ref.seal.textContent = labelId ? (correct ? "✓" : "≠") : "?";
      ref.btn.classList.toggle("is-signed", Boolean(labelId && correct));
      ref.btn.classList.toggle("is-mismatch", Boolean(labelId && !correct));

      const substance = labelId ? substanceById.get(labelId) : null;
      const labelText = substance ? `, вывод: ${substance.name}` : "";
      ref.btn.setAttribute(
        "aria-label",
        `${jar.label}, тестов ${used.length} из ${testsPerJar}${labelText}`
      );
    }
  }

  function refreshTools() {
    for (const tool of tools) {
      const btn = toolRefs.get(tool.id);
      if (!btn) continue;
      btn.setAttribute("aria-pressed", String(ui.selectedTool === tool.id));
    }
  }

  function refreshEvidence() {
    for (const jar of jars) {
      const cells = evidenceCells.get(jar.id);
      if (!cells) continue;
      const used = getTests(jar.id);

      for (const tool of tools) {
        const cell = cells[tool.field];
        const tested = used.includes(tool.id);
        cell.textContent = tested ? jar.observations[tool.field] : "—";
        cell.classList.toggle("is-empty", !tested);
      }

      const labelId = state.labels[jar.id];
      const substance = labelId ? substanceById.get(labelId) : null;
      cells.conclusion.textContent = substance ? substance.name : "—";
      cells.conclusion.classList.toggle("is-empty", !substance);
      cells.conclusion.classList.toggle(
        "conclusion-wrong",
        Boolean(substance && answer[jar.id] !== labelId)
      );
    }
  }

  function refresh() {
    refreshJars();
    refreshTools();
    refreshEvidence();
  }

  function resetSelection() {
    ui.selectedJar = null;
    refresh();
  }

  buildJars();
  buildTools();
  buildEvidence();
  refresh();

  return {
    refresh,
    resetSelection,
    selectJar: chooseJar,
    get testsPerJar() {
      return testsPerJar;
    }
  };
}

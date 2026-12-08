// M1: сортировка и классификация. В P0 — ярлыки банок и проверка выводов.
// Ошибка не блокирует: ярлык можно заменить, данные остаются в таблице улик.

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export function createLabelsTask({ root, targetEl, task, jars, testsPerJar, state, ui, notify, onChange }) {
  const substances = Array.isArray(task.substances) ? task.substances : [];
  const answer = task.answer || {};
  const refs = new Map();

  function jarById(id) {
    return jars.find((jar) => jar.id === id) || null;
  }

  function build() {
    const buttons = substances.map((substance) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "label-btn";
      btn.dataset.label = substance.id;
      btn.setAttribute("aria-pressed", "false");

      const stamp = el("span", "label-stamp", initials(substance.name));
      stamp.setAttribute("aria-hidden", "true");
      btn.append(stamp, el("span", "label-name", substance.name));

      btn.addEventListener("click", () => applyLabel(substance.id));
      refs.set(substance.id, btn);
      return btn;
    });

    root.replaceChildren(...buttons);
  }

  function render() {
    const jar = ui.selectedJar ? jarById(ui.selectedJar) : null;
    const current = jar ? state.labels[jar.id] : null;

    for (const substance of substances) {
      const btn = refs.get(substance.id);
      if (!btn) continue;
      const active = current === substance.id;
      btn.classList.toggle("is-current", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    if (!targetEl) return;
    if (jar) {
      const tests = Array.isArray(state.tests[jar.id]) ? state.tests[jar.id].length : 0;
      targetEl.textContent = `Подписываем: ${jar.label} · тестов ${tests} из ${testsPerJar}`;
    } else {
      targetEl.textContent = "Сначала выбери банку в списке банок.";
    }
  }

  function applyLabel(substanceId) {
    const jar = ui.selectedJar ? jarById(ui.selectedJar) : null;
    if (!jar) {
      if (typeof notify === "function") notify("Выбери банку.");
      return false;
    }

    const tests = Array.isArray(state.tests[jar.id]) ? state.tests[jar.id] : [];
    if (tests.length < testsPerJar) {
      if (typeof notify === "function") notify("Сначала сделай 2 теста для этой банки.");
      return false;
    }

    const substance = substances.find((item) => item.id === substanceId);
    if (!substance) return false;

    const previous = state.labels[jar.id];
    state.labels[jar.id] = substanceId;
    const correct = answer[jar.id] === substanceId;

    if (typeof notify === "function") {
      notify(
        correct
          ? `${jar.label}: вывод — ${substance.name}.`
          : `${jar.label}: вывод — ${substance.name}. Сверь таблицу улик и подпиши снова, если нужно.`
      );
    }

    render();
    if (typeof onChange === "function") {
      onChange({ type: "label", jarId: jar.id, substanceId, previous, correct });
    }
    return true;
  }

  build();
  render();

  return { render, applyLabel };
}

export function renderReport({ container, jars, tools, task, state }) {
  const substanceById = new Map(
    (Array.isArray(task.substances) ? task.substances : []).map((substance) => [substance.id, substance])
  );
  const columns = Array.isArray(tools) ? tools : [];
  const answer = task.answer || {};

  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");

  for (const title of ["Банка", ...columns.map((tool) => tool.name), "Вывод"]) {
    const th = el("th", "", title);
    th.scope = "col";
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");
  const mismatches = [];

  for (const jar of jars) {
    const tr = document.createElement("tr");
    const head = el("th", "", jar.label);
    head.scope = "row";
    tr.append(head);

    const tests = Array.isArray(state.tests[jar.id]) ? state.tests[jar.id] : [];
    for (const tool of columns) {
      const tested = tests.includes(tool.id);
      tr.append(el("td", tested ? "" : "is-empty", tested ? jar.observations[tool.field] : "—"));
    }

    const labelId = state.labels[jar.id];
    const substance = labelId ? substanceById.get(labelId) : null;
    const correct = labelId ? answer[jar.id] === labelId : false;
    const conclusion = el("td", correct ? "" : "conclusion-wrong", substance ? substance.name : "—");
    if (!correct) {
      conclusion.title = "Сверь с наблюдениями";
      mismatches.push(jar);
    }
    tr.append(conclusion);
    tbody.append(tr);
  }

  table.append(tbody);
  container.replaceChildren(table);
  return mismatches;
}

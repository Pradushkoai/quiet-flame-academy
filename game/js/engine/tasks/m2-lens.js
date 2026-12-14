// M2: линза «взгляд / ×1000». В ×1000 видны частицы — по ним классифицируем смесь.
// Данные: samples[{id,label,type,particles}], types[{id,name}], lens{normal,zoom}.

import { el, actionButton } from "../dom.js";

export function createLensTask({ root, task, state, notify, onChange, onError }) {
  const samples = Array.isArray(task.samples) ? task.samples : [];
  const types = Array.isArray(task.types) ? task.types : [];
  if (!state.classified || typeof state.classified !== "object") state.classified = {};
  if (typeof state.lens !== "boolean") state.lens = false;
  if (typeof state.solved !== "boolean") state.solved = false;

  const sampleById = new Map(samples.map((sample) => [sample.id, sample]));
  const typeById = new Map(types.map((type) => [type.id, type]));

  if (!state.sampleId || !sampleById.has(state.sampleId)) {
    const firstOpen = samples.find((sample) => !state.classified[sample.id]) || samples[0];
    state.sampleId = firstOpen ? firstOpen.id : null;
  }

  function current() {
    return sampleById.get(state.sampleId) || null;
  }

  function render() {
    const head = el("div", "task-head");
    head.append(el("h3", "", task.prompt));
    head.append(
      el("p", "progress-line", `разобрано ${Object.keys(state.classified).length} / ${samples.length}`)
    );
    root.replaceChildren(head);

    const hints = task.hints || {};
    if (hints.rule) root.append(el("p", "note", hints.rule));

    const lens = task.lens || { normal: "взгляд", zoom: "×1000" };
    const lensButton = actionButton(
      state.lens ? `Увеличение: ${lens.zoom}` : `Увеличение: ${lens.normal}`,
      () => {
        state.lens = !state.lens;
        render();
      },
      "btn btn-small lens-toggle"
    );
    lensButton.setAttribute("aria-pressed", String(state.lens));
    root.append(lensButton);

    const list = el("div", "sample-list");
    for (const sample of samples) {
      const btn = actionButton(sample.label, () => {
        state.sampleId = sample.id;
        render();
      }, "sample-btn");
      btn.classList.toggle("is-current", state.sampleId === sample.id);
      btn.classList.toggle("is-done", Boolean(state.classified[sample.id]));
      if (state.classified[sample.id]) {
        const type = typeById.get(state.classified[sample.id]);
        btn.append(el("span", "sample-mark", ` ✓ ${type ? type.name : ""}`));
      }
      list.append(btn);
    }
    root.append(list);

    const sample = current();
    if (!sample) return;

    const stage = el("div", `lens-stage${state.lens ? " is-zoom" : ""}`);
    stage.append(el("p", "lens-sample", sample.label));
    stage.append(
      el(
        "p",
        "lens-view",
        state.lens ? sample.particles : "При обычном взгляде частицы не различить. Включи ×1000."
      )
    );
    root.append(stage);

    const actions = el("div", "actions");
    for (const type of types) {
      const btn = actionButton(type.name, () => classify(sample, type), "btn btn-small");
      btn.classList.toggle("is-current", state.classified[sample.id] === type.id);
      btn.disabled = Boolean(state.classified[sample.id]);
      actions.append(btn);
    }
    root.append(actions);
  }

  function classify(sample, type) {
    if (state.solved || state.classified[sample.id]) return;
    if (sample.type === type.id) {
      state.classified[sample.id] = type.id;
      const done = samples.every((entry) => state.classified[entry.id]);
      if (done) {
        state.solved = true;
        notify(`Все смеси разобраны. ${(task.hints || {}).solution || ""}`.trim());
      } else {
        notify(`${sample.label}: ${type.name.toLowerCase()} — верно.`);
        const next = samples.find((entry) => !state.classified[entry.id]);
        if (next) state.sampleId = next.id;
      }
      render();
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message =
        sample.type === "compound"
          ? "Одинаковые молекулы, атомы связаны — это сложное вещество (соединение), а не смесь. Посмотри на частицы под увеличением."
          : sample.type === "heterogeneous"
            ? `В «${sample.label}» при ×1000 видны ${sample.particles} — это неоднородная смесь.`
            : `В «${sample.label}» частиц не видно даже при ×1000 — это однородная смесь.`;
      if (typeof onError === "function") onError(message);
    }
  }

  render();

  return {
    refresh: render,
    isSolved: () => state.solved
  };
}

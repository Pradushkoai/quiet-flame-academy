// M3: массовая доля. Масса раствора — сумма воды и соли.
// Данные: solvent_mass, target_percent, answer, tolerance, min, max, step.

import { el, actionButton } from "../dom.js";
import { clamp, isMassCorrect, massFraction } from "../rules.js";

export function createMassTask({ root, task, state, notify, onChange, onError }) {
  const min = Number.isFinite(task.min) ? task.min : 0;
  const max = Number.isFinite(task.max) ? task.max : 40;
  const step = Number.isFinite(task.step) ? task.step : 0.1;
  const solvent = Number(task.solvent_mass) || 200;

  if (!Number.isFinite(state.value)) state.value = 0;
  if (typeof state.solved !== "boolean") state.solved = false;
  state.value = clamp(state.value, min, max);

  const head = el("div", "task-head");
  head.append(el("h3", "", task.prompt));
  root.replaceChildren(head);

  const hints = task.hints || {};
  if (hints.rule) root.append(el("p", "note", hints.rule));
  if (task.formula) root.append(el("p", "formula-line", task.formula));

  const controls = el("div", "mass-controls");

  const slider = document.createElement("input");
  slider.type = "range";
  slider.className = "mass-slider";
  slider.min = String(min);
  slider.max = String(max);
  slider.step = String(step);
  slider.value = String(state.value);
  slider.id = "massSlider";
  slider.setAttribute("aria-label", "Масса соли в граммах");

  const number = document.createElement("input");
  number.type = "number";
  number.className = "mass-number";
  number.min = String(min);
  number.max = String(max);
  number.step = String(step);
  number.value = String(state.value);
  number.id = "massNumber";
  number.setAttribute("aria-label", "Масса соли в граммах, ввод числом");

  const readout = el("div", "mass-readout");
  const totalLine = el("p", "", "");
  const fractionLine = el("p", "", "");
  readout.append(totalLine, fractionLine);

  function updateReadout() {
    const total = state.value + solvent;
    const fraction = massFraction(state.value, solvent) * 100;
    totalLine.textContent = `масса раствора: ${solvent} + ${state.value.toFixed(1)} = ${total.toFixed(1)} г`;
    fractionLine.textContent = `w = ${fraction.toFixed(1)} %`;
  }

  function setValue(raw) {
    if (state.solved) return;
    const parsed = Number(raw);
    state.value = clamp(Number.isFinite(parsed) ? parsed : 0, min, max);
    slider.value = String(state.value);
    number.value = String(state.value);
    updateReadout();
  }

  slider.addEventListener("input", () => setValue(slider.value));
  number.addEventListener("input", () => setValue(number.value));

  const check = actionButton("Проверить рассол", () => {
    if (state.solved) return;
    if (isMassCorrect(task, state.value)) {
      state.solved = true;
      check.disabled = true;
      slider.disabled = true;
      number.disabled = true;
      notify(`5 %-й рассол готов. ${(task.hints || {}).solution || ""}`.trim());
      if (typeof onChange === "function") onChange({ type: "task", taskId: task.id });
    } else {
      const message =
        state.value <= 0
          ? "Соли нет — это просто вода, а не рассол."
          : `Пока не 5 %. ${hints.nudge || "Масса раствора — сумма."}`;
      if (typeof onError === "function") onError(message);
    }
  }, "btn btn-small btn-primary");

  controls.append(slider, number, readout, check);
  root.append(controls);
  updateReadout();

  return {
    refresh: () => {
      updateReadout();
    },
    isSolved: () => state.solved
  };
}

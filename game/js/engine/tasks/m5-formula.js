// M5: конструктор формул по названию, чтение формулы и исправление модели.
// Проверка — по составу (символ × индекс). Ошибка подсвечивает атом, не блокирует.

import {
  createBuildChallenge,
  createReadChallenge,
  partsFromFormula
} from "./formula-builder.js";

export function createFormulaTask({ root, task, state, notify, onChange, onError }) {
  const mode = task.mode || "build";

  if (mode === "read") {
    return createReadChallenge({ root, task, state, notify, onChange, onError });
  }

  if (mode === "fix") {
    const targets = Array.isArray(task.targets) ? task.targets : [];
    const broken = partsFromFormula(task.broken || "");
    const initial = {};
    for (const target of targets) initial[target.id] = broken;
    return createBuildChallenge({
      root,
      task,
      state,
      notify,
      onChange,
      onError,
      initial
    });
  }

  return createBuildChallenge({ root, task, state, notify, onChange, onError });
}

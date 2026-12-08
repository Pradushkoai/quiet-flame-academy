// Чистые правила проверки ответов. Без DOM: их используют задачи и smoke-тест.

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function sameSet(a, b) {
  const left = Array.isArray(a) ? a : [];
  const right = Array.isArray(b) ? b : [];
  if (left.length !== right.length) return false;
  const set = new Set(right);
  if (set.size !== right.length) return false;
  return left.every((item) => set.has(item)) && new Set(left).size === left.length;
}

export function massFraction(salt, solvent) {
  const m = Number(salt);
  const w = Number(solvent);
  if (!Number.isFinite(m) || !Number.isFinite(w) || m + w <= 0) return 0;
  return m / (m + w);
}

export function isMassCorrect(task, value) {
  const mass = Number(value);
  if (!Number.isFinite(mass)) return false;
  const answer = Number(task.answer);
  const tolerance = Number(task.tolerance);
  return Math.abs(mass - answer) <= tolerance;
}

export function orderMatches(answer, sequence) {
  const expected = Array.isArray(answer) ? answer : [];
  const actual = Array.isArray(sequence) ? sequence : [];
  if (expected.length !== actual.length) return false;
  return expected.every((item, index) => actual[index] === item);
}

export function nextFoam(current, meter, kind) {
  const base = Number(current);
  const value = Number.isFinite(base) ? base : 0;
  const delta = kind === "good" ? Number(meter.good) : Number(meter.bad);
  return clamp(value + delta, 0, Number(meter.cap) || 100);
}

export function starsFor(errors) {
  const count = Number(errors) || 0;
  if (count <= 0) return 3;
  if (count <= 2) return 2;
  return 1;
}

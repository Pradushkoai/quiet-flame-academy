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

/* ---------- партия (M15) ---------- */

export function phasePlayer(phase, count) {
  const size = Math.max(1, Number(count) || 1);
  const index = Number.isFinite(phase) ? Math.max(0, Math.floor(phase)) : 0;
  return index % size;
}

export function nextActive(active, count) {
  const size = Math.max(1, Number(count) || 1);
  const index = Number.isFinite(active) ? Math.max(0, Math.floor(active)) : 0;
  return (index + 1) % size;
}

/* ---------- формулы и состав ---------- */

const SUBSCRIPT = {
  0: "₀",
  1: "₁",
  2: "₂",
  3: "₃",
  4: "₄",
  5: "₅",
  6: "₆",
  7: "₇",
  8: "₈",
  9: "₉"
};

export function toSubscript(number) {
  return String(number)
    .split("")
    .map((digit) => SUBSCRIPT[digit] || digit)
    .join("");
}

export function formatFormula(formula) {
  if (typeof formula !== "string") return "";
  return formula.replace(/\d+/g, (digits) => toSubscript(digits));
}

export function parseFormula(formula) {
  const counts = {};
  if (typeof formula !== "string") return counts;
  const regexp = /([A-Z][a-z]?)(\d*)/g;
  let match = regexp.exec(formula);
  while (match) {
    const symbol = match[1];
    const count = match[2] ? Number(match[2]) : 1;
    counts[symbol] = (counts[symbol] || 0) + count;
    match = regexp.exec(formula);
  }
  return counts;
}

export function compositionOf(parts) {
  const counts = {};
  for (const part of Array.isArray(parts) ? parts : []) {
    const symbol = part && part.symbol;
    const count = Number(part && part.count) || 0;
    if (!symbol || count <= 0) continue;
    counts[symbol] = (counts[symbol] || 0) + count;
  }
  return counts;
}

function sameCounts(left, right) {
  const keys = new Set([...Object.keys(left || {}), ...Object.keys(right || {})]);
  for (const key of keys) {
    if ((Number(left[key]) || 0) !== (Number(right[key]) || 0)) return false;
  }
  return true;
}

export function compositionMatches(parts, target) {
  const expected = target && typeof target === "object" ? target : parseFormula(target);
  return sameCounts(compositionOf(parts), expected);
}

export function compositionDelta(parts, target) {
  const actual = compositionOf(parts);
  const expected = target && typeof target === "object" ? target : parseFormula(target);
  const symbols = new Set([...Object.keys(actual), ...Object.keys(expected)]);
  const missing = [];
  const extra = [];
  for (const symbol of symbols) {
    const have = Number(actual[symbol]) || 0;
    const need = Number(expected[symbol]) || 0;
    if (have < need) missing.push({ symbol, count: need - have });
    if (have > need) extra.push({ symbol, count: have - need });
  }
  return { missing, extra };
}

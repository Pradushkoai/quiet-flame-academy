// Минимальная smoke-проверка прототипа: разметка задачи и логика расследования.
// Только Node built-in, без зависимостей. Запуск: node tests/smoke.mjs
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");

const failures = [];
let checks = 0;

function ok(condition, message) {
  checks++;
  if (!condition) failures.push(message);
}

const html = read("index.html");
const js = read("script.js");

// --- обязательные id ---
const requiredIds = [
  "task",
  "tools",
  "jars",
  "evidence",
  "labels",
  "report",
  "reportTable",
  "btnTaskHint",
  "btnTaskReset",
  "btnTaskCodex",
  "btnDone"
];
for (const id of requiredIds) {
  ok(new RegExp(`id="${id}"`).test(html), `index.html: не найден id="${id}"`);
}

// --- инструменты и банки ---
for (const tool of ["water", "magnifier", "heat"]) {
  ok(html.includes(`data-tool="${tool}"`), `index.html: нет инструмента data-tool="${tool}"`);
}
for (const jar of ["salt", "sugar", "sand", "shavings"]) {
  ok(html.includes(`data-jar="${jar}"`), `index.html: нет банки data-jar="${jar}"`);
  ok(html.includes(`id="ev-${jar}-`), `index.html: нет ячеек улик для банки "${jar}"`);
}
for (const field of ["form", "water", "heat", "conclusion"]) {
  ok(html.includes(`ev-${field}`) || new RegExp(`ev-[a-z]+-${field}"`).test(html),
    `index.html: нет ячейки ev-*-${field}`);
}

// --- временный инлайн-скрипт удалён: остался только <script src> ---
const inlineScripts = (html.match(/<script(?![^>]*\bsrc=)[^>]*>/g) || []).length;
ok(inlineScripts === 0, "index.html: остался инлайн-<script> без src");

// --- логика тестов и выводов в script.js ---
const jsMarkers = [
  ["SUBSTANCES", "данные веществ"],
  ["jarState", "состояние банок"],
  ["runTest", "проведение теста"],
  ["applyLabel", "запись вывода"],
  ["resetTask", "сброс задачи"],
  ["renderReport", "итоговый отчёт"],
  ["no-samples", "исчерпанный образец"],
  ["conclusion", "ячейка вывода"],
  ["reportTable", "таблица отчёта"],
  ["progressText", "прогресс"]
];
for (const [marker, label] of jsMarkers) {
  ok(js.includes(marker), `script.js: не найдена логика «${label}» (${marker})`);
}

// --- рабочие сообщения (без старых шуточных массивов) ---
for (const phrase of [
  "Этот тест уже сделан",
  "Образец закончился",
  "Сначала сделай 2 теста",
  "Выбери банку",
  "Выбери инструмент"
]) {
  ok(js.includes(phrase), `script.js: нет рабочего сообщения «${phrase}»`);
}
for (const legacy of ["catReplies", "wrongLines", "hintLines"]) {
  ok(!js.includes(legacy), `script.js: остался старый блок «${legacy}»`);
}

// --- итог ---
if (failures.length) {
  console.error(`FAIL: ${failures.length} из ${checks} проверок`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log(`OK: ${checks} проверок пройдено`);
process.exit(0);

// Карта Пролога: узлы P0–P4, звёзды, замки. Следующий узел открывается после прохождения.

import { el, actionButton } from "./dom.js";

export function isNodeUnlocked(nodes, progress, index) {
  if (index <= 0) return true;
  const previous = nodes[index - 1];
  const state = progress[previous.id];
  return Boolean(state && state.completed);
}

function starsText(stars) {
  const filled = Math.max(0, Math.min(3, Number(stars) || 0));
  return "★".repeat(filled) + "☆".repeat(3 - filled);
}

export function renderMap({ root, act, nodes, progress, onOpen }) {
  root.replaceChildren();

  const head = el("div", "screen-head");
  head.append(el("p", "eyebrow", `${act.title} · карта`));
  head.append(el("h2", "", "Путь Пролога"));
  head.append(el("p", "lead", "Пройди узлы по порядку: каждый следующий открывается после предыдущего."));
  root.append(head);

  const list = el("div", "map-list");
  nodes.forEach((node, index) => {
    const nodeProgress = progress[node.id] || {};
    const unlocked = isNodeUnlocked(nodes, progress, index);
    const done = Boolean(nodeProgress.completed);
    const stars = Number(nodeProgress.stars) || 0;

    const card = document.createElement("button");
    card.type = "button";
    card.className = "map-node";
    card.disabled = !unlocked;
    if (done) card.classList.add("is-done");
    if (!unlocked) card.classList.add("is-locked");
    if (node.type === "boss") card.classList.add("is-boss");

    const badge = el("span", "map-badge", node.type === "boss" ? "босс" : node.section || "");
    const body = el("span", "map-body");
    body.append(el("span", "map-title", `${node.id}. ${node.title}`));
    body.append(el("span", "map-meta", `${node.type === "boss" ? "испытание" : "урок"} · ${node.duration_min} мин`));
    if (!unlocked) body.append(el("span", "map-lock", "закрыто: пройди предыдущий узел"));

    const side = el("span", "map-side");
    side.append(el("span", "map-stars", starsText(stars)));
    side.append(el("span", "map-status", done ? "пройдено" : unlocked ? "открыто" : "—"));

    card.append(badge, body, side);
    card.setAttribute(
      "aria-label",
      `${node.id} ${node.title}, ${done ? `пройдено, звёзд ${stars}` : unlocked ? "открыто" : "закрыто"}`
    );
    card.addEventListener("click", () => {
      if (unlocked && typeof onOpen === "function") onOpen(node);
    });
    list.append(card);
  });
  root.append(list);
}

export function renderHub({ root, state, onCodex, onMap, onSave, onReset, onInventory }) {
  root.replaceChildren();

  const head = el("div", "screen-head");
  head.append(el("p", "eyebrow", "Хаб"));
  head.append(el("h2", "", "Между узлами"));
  head.append(el("p", "lead", "Кодекс, инвентарь и сохранение — без спешки и таймера."));
  root.append(head);

  const stats = el("div", "hub-stats");
  stats.append(el("span", "hud-chip", `искры: ${state.sparks}`));
  stats.append(el("span", "hud-chip", `статей Кодекса: ${state.codex.length}`));
  stats.append(el("span", "hud-chip", `ранг: ${state.rank}`));
  root.append(stats);

  const actions = el("div", "actions");
  actions.append(actionButton("Кодекс", onCodex, "btn btn-primary"));
  actions.append(actionButton("Инвентарь", onInventory, "btn"));
  actions.append(actionButton("Сохранить сейчас", onSave, "btn"));
  actions.append(actionButton("На карту", onMap, "btn"));
  root.append(actions);

  const inventory = el("div", "panel panel-quiet");
  inventory.append(el("h3", "", "Инвентарь"));
  if (!state.inventory.length) {
    inventory.append(el("p", "note", "Пока пусто. Награды появятся после узлов."));
  } else {
    const list = el("ul", "inventory-list");
    for (const item of state.inventory) list.append(el("li", "", item));
    inventory.append(list);
  }
  inventory.hidden = true;
  inventory.id = "hubInventory";
  root.append(inventory);

  const resetActions = el("div", "actions");
  resetActions.append(actionButton("Сбросить сохранение", onReset, "btn btn-ghost"));
  root.append(resetActions);

  return {
    showInventory() {
      inventory.hidden = false;
    }
  };
}

// Карта Академии: акты Пролог, Акт I и Акт II, звёзды, замки.
// Следующий узел открывается после прохождения; после II5 открывается анонс Акта III.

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

function flatNodes(acts) {
  const list = [];
  for (const entry of acts) {
    for (const node of entry.nodes) list.push({ node, act: entry.act });
  }
  return list;
}

function unlockMap(acts, progress) {
  const flat = flatNodes(acts);
  const unlocked = new Map();
  flat.forEach((entry, index) => {
    if (index === 0) {
      unlocked.set(entry.node.id, true);
      return;
    }
    const previous = flat[index - 1].node;
    const state = progress[previous.id];
    unlocked.set(entry.node.id, Boolean(state && state.completed));
  });
  return unlocked;
}

function nodeCard({ node, progress, unlocked, onOpen }) {
  const nodeProgress = progress[node.id] || {};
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
  return card;
}

const ACT_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

function actBadge(entry) {
  const fromTitle = /^Акт\s+([IVXLC]+)/i.exec(entry.title || "");
  if (fromTitle) return `акт ${fromTitle[1].toUpperCase()}`;
  if (/^finale$/i.test(entry.id || "")) return "финал";
  const fromId = /^act(\d+)$/i.exec(entry.id || "");
  const number = fromId ? Number(fromId[1]) : 0;
  return number >= 1 && number <= ACT_ROMAN.length ? `акт ${ACT_ROMAN[number - 1]}` : "скоро";
}

function upcomingCard({ entry, progress }) {
  const unlocked = Boolean(entry.afterNode && progress[entry.afterNode] && progress[entry.afterNode].completed);
  const card = el("div", `map-node map-upcoming${unlocked ? " is-open" : " is-locked"}`);
  card.setAttribute("role", "note");
  card.append(el("span", "map-badge", actBadge(entry)));
  const body = el("span", "map-body");
  body.append(el("span", "map-title", entry.title));
  body.append(el("span", "map-meta", entry.description || "Продолжение — в следующем обновлении."));
  const side = el("span", "map-side");
  side.append(el("span", "map-stars", unlocked ? "открыт" : "закрыт"));
  side.append(el("span", "map-status", unlocked ? "скоро" : `после ${entry.afterNode}`));
  card.append(body, side);
  return card;
}

export function renderMap({ root, acts, progress, onOpen, upcoming = [] }) {
  root.replaceChildren();

  const head = el("div", "screen-head");
  head.append(el("p", "eyebrow", "Академия · карта"));
  head.append(el("h2", "", "Путь Академии"));
  head.append(el("p", "lead", "Пройди узлы по порядку: каждый следующий открывается после предыдущего. После босса акта открывается продолжение."));
  root.append(head);

  const unlockedMap = unlockMap(acts, progress);

  for (const entry of acts) {
    const section = el("section", "map-act");
    const actHead = el("div", "map-act-head");
    actHead.append(el("p", "eyebrow", entry.act.title));
    actHead.append(el("p", "map-meta", entry.act.description || ""));
    section.append(actHead);

    const list = el("div", "map-list");
    for (const node of entry.nodes) {
      list.append(
        nodeCard({
          node,
          progress,
          unlocked: Boolean(unlockedMap.get(node.id)),
          onOpen
        })
      );
    }
    section.append(list);
    root.append(section);
  }

  const registered = new Set(acts.map((entry) => entry.act.id));
  const nextActs = upcoming.filter((entry) => !registered.has(entry.id));
  if (nextActs.length) {
    const section = el("section", "map-act map-act-upcoming");
    const actHead = el("div", "map-act-head");
    actHead.append(el("p", "eyebrow", "Дальше"));
    section.append(actHead);
    const list = el("div", "map-list");
    for (const entry of nextActs) list.append(upcomingCard({ entry, progress }));
    section.append(list);
    root.append(section);
  }
}

export function renderHub({ root, state, onCodex, onMap, onSave, onReset, onInventory, onActivate }) {
  root.replaceChildren();

  const head = el("div", "screen-head");
  head.append(el("p", "eyebrow", "Хаб"));
  head.append(el("h2", "", "Между узлами"));
  head.append(el("p", "lead", "Кодекс, инвентарь, партия и сохранение — без спешки и таймера."));
  root.append(head);

  const stats = el("div", "hub-stats");
  stats.append(el("span", "hud-chip", `искры: ${state.sparks}`));
  stats.append(el("span", "hud-chip", `статей Кодекса: ${state.codex.length}`));
  stats.append(el("span", "hud-chip", `ранг: ${state.rank}`));
  stats.append(el("span", "hud-chip", `игроков: ${state.party.length}`));
  root.append(stats);

  const actions = el("div", "actions");
  actions.append(actionButton("Кодекс", onCodex, "btn btn-primary"));
  actions.append(actionButton("Инвентарь", onInventory, "btn"));
  actions.append(actionButton("Сохранить сейчас", onSave, "btn"));
  actions.append(actionButton("На карту", onMap, "btn"));
  root.append(actions);

  const party = el("section", "panel party-panel");
  party.append(el("h3", "", "Партия"));
  if (!state.party.length) {
    party.append(el("p", "note", "Героев пока нет. Создай партию на стартовом экране."));
  } else {
    const list = el("ul", "party-list");
    state.party.forEach((member, index) => {
      const item = el("li", `party-list-item${index === state.activePlayer ? " is-active" : ""}`);
      const dot = el("span", `party-dot swatch--${member.color || "amber"}`);
      dot.setAttribute("aria-hidden", "true");
      const name = el("span", "party-list-name", member.name);
      if (index === state.activePlayer) name.append(el("span", "party-list-mark", " · ход"));
      const stars = el("span", "party-list-stars", `★ ${Number(member.stars) || 0}`);
      item.append(dot, name, stars);
      if (index !== state.activePlayer && typeof onActivate === "function") {
        item.append(actionButton("Сделать активным", () => onActivate(index), "btn btn-small btn-ghost"));
      }
      list.append(item);
    });
    party.append(list);
  }
  root.append(party);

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

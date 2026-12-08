// M15: партия 1–6 на одном экране. Активный игрок подсвечен,
// у каждого — свой запас жетонов помощи на узел.

import { el, actionButton } from "./dom.js";

export function renderPartyBar({ root, party, activeIndex, tokens, onHelp }) {
  if (!root) return;
  if (!Array.isArray(party) || party.length < 2) {
    root.hidden = true;
    root.replaceChildren();
    return;
  }

  root.hidden = false;
  const cards = party.map((member, index) => {
    const card = el("div", `party-chip${index === activeIndex ? " is-active" : ""}`);
    card.setAttribute("data-color", member.color || "amber");

    const dot = el("span", `party-dot swatch--${member.color || "amber"}`);
    dot.setAttribute("aria-hidden", "true");

    const body = el("span", "party-chip-body");
    const name = el("span", "party-chip-name", member.name);
    if (index === activeIndex) name.append(el("span", "party-chip-mark", " · ход"));
    body.append(name);
    body.append(
      el(
        "span",
        "party-chip-meta",
        `★ ${Number(member.stars) || 0} · жетоны: ${Number(tokens && tokens[index]) || 0}`
      )
    );

    card.append(dot, body);

    if (typeof onHelp === "function") {
      const left = Number(tokens && tokens[index]) || 0;
      const help = actionButton(
        "Помочь",
        () => onHelp(index),
        "btn btn-small btn-ghost party-help"
      );
      help.disabled = left <= 0;
      help.setAttribute("aria-label", `Подсказать активному игроку за ${member.name}`);
      help.title = left > 0 ? "Потратить жетон помощи" : "Жетоны на этот узел закончились";
      card.append(help);
    }

    return card;
  });

  root.replaceChildren(...cards);
}

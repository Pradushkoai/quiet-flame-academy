// Кодекс: открытые статьи видны полностью, закрытые — только название.

import { el, actionButton } from "./dom.js";

export function renderCodex({ root, articles, unlocked, onBack }) {
  root.replaceChildren();

  const head = el("div", "screen-head");
  head.append(el("p", "eyebrow", "Кодекс Веществ"));
  head.append(el("h2", "", "Статьи Пролога"));
  head.append(el("p", "lead", "Новые статьи открываются по мере прохождения. Старые доступны всегда."));
  root.append(head);

  const openSet = new Set(Array.isArray(unlocked) ? unlocked : []);
  const list = el("div", "codex-list");

  for (const article of articles) {
    const open = openSet.has(article.id);
    const card = el("article", `codex-card${open ? " is-open" : " is-locked"}`);
    card.append(el("h3", "", open ? article.term : "Закрытая статья"));
    if (open) {
      card.append(el("p", "codex-short", article.short));
      if (article.example) card.append(el("p", "codex-line", `Пример: ${article.example}`));
      if (article.mistake) card.append(el("p", "codex-line", `Типичная ошибка: ${article.mistake}`));
      const meta = [article.section, article.pages && article.pages.join("–")].filter(Boolean).join(" · ");
      if (meta) card.append(el("p", "codex-meta", meta));
    } else {
      card.append(el("p", "note", "Откроется после прохождения узла."));
    }
    list.append(card);
  }
  root.append(list);

  const actions = el("div", "actions");
  actions.append(actionButton("Назад", onBack, "btn btn-primary"));
  root.append(actions);
}

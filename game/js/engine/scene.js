// M0: обследование сцены. Объекты, их подписи и реплики приходят из node.sceneData.

export function createScene({ root, countEl, textEl, goalEl, button, node, state, onChange }) {
  const scene = node.sceneData || {};
  const hotspots = Array.isArray(scene.hotspots) ? scene.hotspots : [];
  const required = hotspots.filter((hotspot) => hotspot.required);
  const refs = new Map();

  if (goalEl && scene.goal) goalEl.textContent = scene.goal;

  function foundList() {
    if (!Array.isArray(state.hotspots)) state.hotspots = [];
    return state.hotspots;
  }

  function isFound(id) {
    return foundList().includes(id);
  }

  function renderReply(hotspot) {
    const speaker = document.createElement("strong");
    speaker.className = "scene-speaker";
    speaker.textContent = hotspot.speakerName || hotspot.speaker || "";
    textEl.replaceChildren(speaker, document.createTextNode(`: «${hotspot.text}»`));
  }

  function inspect(hotspot) {
    const found = foundList();
    if (!found.includes(hotspot.id)) {
      found.push(hotspot.id);
      if (typeof onChange === "function") onChange({ type: "hotspot", id: hotspot.id });
    }
    renderReply(hotspot);
    refresh();
  }

  function build() {
    const buttons = hotspots.map((hotspot) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hotspot${hotspot.required ? " is-required" : ""}`;
      btn.dataset.hotspot = hotspot.id;
      btn.style.left = `${hotspot.rect.x}%`;
      btn.style.top = `${hotspot.rect.y}%`;
      btn.style.width = `${hotspot.rect.w}%`;
      btn.style.height = `${hotspot.rect.h}%`;
      btn.setAttribute("aria-label", hotspot.label);
      btn.setAttribute("aria-pressed", "false");

      const name = document.createElement("span");
      name.className = "hotspot-name";
      name.textContent = hotspot.label;
      btn.append(name);

      btn.addEventListener("click", () => inspect(hotspot));
      refs.set(hotspot.id, btn);
      return btn;
    });

    root.replaceChildren(...buttons);
  }

  function refresh() {
    if (!root.childElementCount) build();

    for (const hotspot of hotspots) {
      const btn = refs.get(hotspot.id);
      if (!btn) continue;
      btn.classList.toggle("is-found", isFound(hotspot.id));
      btn.setAttribute("aria-pressed", String(isFound(hotspot.id)));
    }

    const foundRequired = required.filter((hotspot) => isFound(hotspot.id)).length;
    if (countEl) {
      countEl.textContent = `Найдено ${foundRequired} из ${required.length} обязательных объектов`;
    }
    if (button) {
      button.disabled = foundRequired < required.length;
      button.title = button.disabled ? "Сначала осмотри обязательные объекты" : "Перейти к диалогу";
    }
  }

  refresh();

  return {
    refresh,
    hotspots,
    required
  };
}

// Диалог: линейные реплики из dialogues/<id>.json, кнопки «Далее» и «К задаче».

export function createDialogue({ els, data, state, onChange, onComplete }) {
  const lines = Array.isArray(data.lines) ? data.lines : [];
  const speakers = data.speakers || {};
  let index = Number.isInteger(state.dialogueIndex) ? state.dialogueIndex : 0;
  index = Math.max(0, Math.min(index, Math.max(lines.length - 1, 0)));

  function renderPortrait(line) {
    const person = speakers[line.speaker] || { name: line.speaker, role: "" };
    els.portrait.dataset.who = line.speaker;
    els.portrait.textContent = (person.name || "?").charAt(0);
    return person;
  }

  function render() {
    if (!lines.length) return;
    const line = lines[index];
    const person = renderPortrait(line);

    els.speaker.replaceChildren(document.createTextNode(person.name || ""));
    if (person.role) {
      const role = document.createElement("span");
      role.textContent = ` ${person.role}`;
      els.speaker.append(role);
    }

    els.line.textContent = line.text;
    els.progress.textContent = `${index + 1} / ${lines.length}`;
    els.next.textContent = index === lines.length - 1 ? "К задаче" : "Далее";
  }

  function finish() {
    state.dialogueDone = true;
    state.dialogueIndex = Math.max(lines.length - 1, 0);
    if (typeof onChange === "function") onChange({ type: "dialogue-complete" });
    if (typeof onComplete === "function") onComplete();
  }

  function next() {
    if (!lines.length) {
      finish();
      return;
    }
    if (index >= lines.length - 1) {
      finish();
      return;
    }
    index += 1;
    state.dialogueIndex = index;
    if (typeof onChange === "function") onChange({ type: "dialogue-line", index });
    render();
  }

  els.next.addEventListener("click", next);
  els.skip.addEventListener("click", finish);

  render();

  return {
    render,
    next,
    finish,
    get index() {
      return index;
    }
  };
}

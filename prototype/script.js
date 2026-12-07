(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const stage = $("#stage");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- звёзды ---------- */
  (() => {
    const stars = $("#stars");
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 110; i++) {
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", (Math.random() * 1600).toFixed(1));
      c.setAttribute("cy", (Math.random() * 520).toFixed(1));
      c.setAttribute("r", (0.5 + Math.random() * 1.5).toFixed(2));
      c.setAttribute("fill", Math.random() > 0.82 ? "#9be0d0" : "#ffe9bd");
      c.setAttribute("opacity", (0.2 + Math.random() * 0.7).toFixed(2));
      c.style.animation = `twinkle ${(3 + Math.random() * 5).toFixed(1)}s ease-in-out ${(Math.random() * 4).toFixed(1)}s infinite`;
      stars.appendChild(c);
    }
  })();

  /* ---------- окна академии ---------- */
  (() => {
    const g = $("#windows");
    const ns = "http://www.w3.org/2000/svg";
    const cells = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 7; col++) {
        const x = 624 + col * 52;
        const y = 424 + row * 54;
        if (x > 748 && x < 852 && y > 500) continue; // ворота
        cells.push([x, y]);
      }
    }
    for (const [x, y] of cells) {
      if (Math.random() < 0.22) continue;
      const r = document.createElementNS(ns, "rect");
      r.setAttribute("x", x);
      r.setAttribute("y", y);
      r.setAttribute("width", 14);
      r.setAttribute("height", 24);
      r.setAttribute("rx", 3);
      r.setAttribute("fill", Math.random() > 0.15 ? "url(#win)" : "#7fb7b2");
      r.setAttribute("opacity", (0.55 + Math.random() * 0.45).toFixed(2));
      g.appendChild(r);
    }
  })();

  /* ---------- параллакс ---------- */
  const layers = $$("#scene g[data-depth]");
  const artImg = $("#artLayer img");
  if (!reduced) {
    stage.addEventListener("pointermove", (e) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      if (artImg) {
        artImg.style.transform = `scale(1.07) translate3d(${(dx * 10).toFixed(2)}px, ${(dy * 7).toFixed(2)}px, 0)`;
      }
      for (const layer of layers) {
        const d = parseFloat(layer.dataset.depth) || 0;
        layer.style.transform = `translate3d(${(-dx * d * 16).toFixed(2)}px, ${(-dy * d * 11).toFixed(2)}px, 0)`;
      }
    }, { passive: true });
  }

  /* ---------- арт / схема ---------- */
  const btnArt = $("#btnArt");
  function setArt(on) {
    stage.classList.toggle("art-mode", on);
    btnArt.setAttribute("aria-pressed", String(on));
    btnArt.title = on ? "Показать схему" : "Показать арт";
  }
  btnArt.addEventListener("click", () => {
    setArt(!stage.classList.contains("art-mode"));
    if (typeof sfx !== "undefined") sfx.click();
  });

  /* ---------- светлячки ---------- */
  (() => {
    if (reduced) return;
    const canvas = $("#fx");
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const parts = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.9,
      drift: 8 + Math.random() * 26,
      warm: Math.random() > 0.28
    }));

    let raf = 0;
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        const x = p.x * W + Math.sin(t * 0.00025 * p.speed + p.phase) * p.drift;
        const y = p.y * H - ((t * 0.006 * p.speed) % (H * 0.9));
        const yy = y < 0 ? y + H * 0.9 : y;
        const a = 0.15 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.0014 * p.speed + p.phase));
        ctx.beginPath();
        ctx.arc(x, yy, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.warm ? `rgba(255,197,105,${a})` : `rgba(139,224,208,${a * 0.8})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    });
  })();

  /* ---------- звук ---------- */
  let soundOn = false;
  let actx = null;
  const btnSound = $("#btnSound");
  function tone(freq, dur = 0.12, type = "sine", gain = 0.05, delay = 0) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator();
      const g = actx.createGain();
      const now = actx.currentTime + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g).connect(actx.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch (_) { /* без звука */ }
  }
  const sfx = {
    click: () => tone(420, 0.06, "triangle", 0.03),
    good: () => { tone(660, 0.12, "sine", 0.05); tone(990, 0.16, "sine", 0.04, 0.09); },
    bad: () => tone(150, 0.18, "sine", 0.05),
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "sine", 0.04, i * 0.09)); }
  };
  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.setAttribute("aria-pressed", String(soundOn));
    btnSound.title = soundOn ? "Звук включён" : "Звук выключен";
    if (soundOn) tone(660, 0.1, "sine", 0.04);
  });

  /* ---------- тост ---------- */
  const toastEl = $("#toast");
  let toastTimer = 0;
  function toast(text, ms = 2800) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  /* ---------- диалог ---------- */
  const lines = [
    { who: "cat", name: "Лакмус", role: "кот-индикатор",
      text: "Стой. Ты новенький? Поздравляю, место как раз освободилось. В прямом смысле: предыдущий стажёр ушёл в философию." },
    { who: "master", name: "Магистр", role: "директор",
      text: "Свежий ум! Обожаю свежие умы. Особенно с утра. Добро пожаловать в Академию Тихого Пламени!" },
    { who: "cat", name: "Лакмус", role: "кот-индикатор",
      text: "Он не это имел в виду. Надеюсь. Тележка перевернулась, ярлыки разлетелись. Помоги разобрать." },
    { who: "cat", name: "Лакмус", role: "кот-индикатор",
      text: "Нажми на банку, потом на ярлык. И не нюхай: это лаборатория, а не кухня." }
  ];
  let phase = "intro";
  let lineIndex = 0;

  const dialogue = $("#dialogue");
  const lineEl = $("#line");
  const speakerEl = $("#speaker");
  const portrait = $("#portrait");
  const btnNext = $("#btnNext");

  function renderLine() {
    const l = lines[lineIndex];
    portrait.dataset.who = l.who;
    speakerEl.innerHTML = `${l.name} <span>${l.role}</span>`;
    lineEl.textContent = l.text;
    btnNext.textContent = lineIndex === lines.length - 1 ? "К задаче" : "Далее";
  }

  function next() {
    sfx.click();
    if (phase === "intro") {
      if (lineIndex < lines.length - 1) {
        lineIndex++;
        renderLine();
      } else {
        startTask();
      }
    } else if (phase === "outro") {
      showEndcard();
    }
  }
  btnNext.addEventListener("click", next);

  /* ---------- задача: расследование ---------- */
  const task = $("#task");
  const questTitle = $("#questTitle");
  const progressText = $("#progressText");
  const barFill = $("#barFill");
  const report = $("#report");
  const reportTable = $("#reportTable");
  const btnDone = $("#btnDone");
  const jars = $$(".jar");
  const labels = $$(".label");
  const tools = $$("#tools .tool");

  const SUBSTANCES = {
    salt:     { name: "соль",           form: "белые кристаллы", water: "растворяется",    heat: "не плавится" },
    sugar:    { name: "сахарная пудра", form: "мелкий порошок",  water: "растворяется",    heat: "плавится и темнеет" },
    sand:     { name: "речной песок",   form: "жёлтые зёрна",    water: "не растворяется", heat: "не плавится" },
    shavings: { name: "опилки",         form: "щепки",           water: "не растворяется", heat: "тлеет, дымит" }
  };
  const JAR_IDS = ["salt", "sugar", "sand", "shavings"];
  const JAR_NAMES = { salt: "Банка 1", sugar: "Банка 2", sand: "Банка 3", shavings: "Банка 4" };
  const TOOL_FIELD = { water: "water", magnifier: "form", heat: "heat" };
  const TOOL_CLASS = { water: "wet", magnifier: "magnified", heat: "heated" };
  const TOOL_CHIP = { water: "вода", magnifier: "форма", heat: "нагрев" };
  const TOOL_PHRASE = { water: "в воде", magnifier: "форма частиц", heat: "при нагреве" };
  const TESTS_PER_JAR = 2;
  const TOTAL_TESTS = JAR_IDS.length * TESTS_PER_JAR;

  let selectedTool = "water";
  let selectedJarId = null;
  const jarState = {};

  const jarEl = (id) => jars.find((jar) => jar.dataset.jar === id);
  const evCell = (id, field) => $(`#ev-${id}-${field}`);
  const testsDone = (id) => jarState[id].tests.size;
  const totalTests = () => JAR_IDS.reduce((sum, id) => sum + testsDone(id), 0);
  const totalConclusions = () => JAR_IDS.filter((id) => jarState[id].conclusion).length;

  function setTool(tool, silent) {
    selectedTool = tool;
    tools.forEach((btn) => {
      const on = btn.dataset.tool === tool;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    if (!silent) sfx.click();
  }

  function setProgress() {
    progressText.textContent = `тесты ${totalTests()}/${TOTAL_TESTS} · выводы ${totalConclusions()}/${JAR_IDS.length}`;
    barFill.style.width = `${(totalConclusions() / JAR_IDS.length) * 100}%`;
  }

  function clearTaskView() {
    JAR_IDS.forEach((id) => {
      jarState[id] = { tests: new Set(), conclusion: "" };
      const el = jarEl(id);
      if (!el) return;
      el.classList.remove("selected", "wet", "magnified", "heated", "done", "no-samples", "hint", "shake");
      el.querySelector(".jar-samples").textContent = `${TESTS_PER_JAR}/${TESTS_PER_JAR} теста`;
      el.querySelector(".jar-states").textContent = "";
      el.querySelector(".seal").textContent = "?";
      ["form", "water", "heat", "conclusion"].forEach((field) => {
        const cell = evCell(id, field);
        if (cell) cell.textContent = "—";
      });
    });
    selectedJarId = null;
    setTool("water", true);
    report.hidden = true;
    reportTable.textContent = "";
    btnDone.hidden = true;
    setProgress();
  }

  function resetTask() {
    clearTaskView();
    questTitle.textContent = "Дело о перевёрнутой тележке";
  }

  function selectJar(id) {
    sfx.click();
    jars.forEach((jar) => jar.classList.toggle("selected", jar.dataset.jar === id));
    selectedJarId = id;
    toast("Выбери инструмент.");
  }

  function runTest() {
    if (!selectedJarId) {
      sfx.bad();
      toast("Выбери банку.");
      return;
    }
    const id = selectedJarId;
    const state = jarState[id];
    if (state.tests.has(selectedTool)) {
      sfx.bad();
      toast("Этот тест уже сделан.");
      return;
    }
    if (state.tests.size >= TESTS_PER_JAR) {
      sfx.bad();
      toast("Образец закончился. Выбери другую банку.");
      return;
    }

    state.tests.add(selectedTool);
    const rest = TESTS_PER_JAR - state.tests.size;
    const el = jarEl(id);
    el.querySelector(".jar-samples").textContent = `${rest}/${TESTS_PER_JAR} теста`;
    el.classList.add(TOOL_CLASS[selectedTool]);
    el.classList.toggle("no-samples", rest === 0);

    const chip = document.createElement("span");
    chip.className = "state";
    chip.dataset.tool = selectedTool;
    chip.textContent = TOOL_CHIP[selectedTool];
    el.querySelector(".jar-states").appendChild(chip);

    const field = TOOL_FIELD[selectedTool];
    const value = SUBSTANCES[id][field];
    const cell = evCell(id, field);
    if (cell) cell.textContent = value;

    sfx.click();
    toast(`${JAR_NAMES[id]}: ${TOOL_PHRASE[selectedTool]} — ${value}.`);
    setProgress();
  }

  function applyLabel(labelId) {
    if (!selectedJarId) {
      sfx.bad();
      toast("Выбери банку.");
      return;
    }
    const id = selectedJarId;
    if (testsDone(id) < TESTS_PER_JAR) {
      sfx.bad();
      toast("Сначала сделай 2 теста для этой банки.");
      return;
    }

    jarState[id].conclusion = labelId;
    const cell = evCell(id, "conclusion");
    if (cell) cell.textContent = SUBSTANCES[labelId].name;
    const el = jarEl(id);
    el.classList.add("done");
    el.querySelector(".seal").textContent = "✓";

    sfx.good();
    toast(`${JAR_NAMES[id]}: вывод — ${SUBSTANCES[labelId].name}.`);
    setProgress();
    maybeFinishInvestigation();
  }

  function renderReport() {
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Банка", "Вид частиц", "В воде", "Нагрев", "Вывод"].forEach((title) => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = title;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    JAR_IDS.forEach((id) => {
      const substance = SUBSTANCES[id];
      const conclusionId = jarState[id].conclusion;
      const values = [
        JAR_NAMES[id],
        substance.form,
        substance.water,
        substance.heat,
        conclusionId ? SUBSTANCES[conclusionId].name : "—"
      ];
      const tr = document.createElement("tr");
      values.forEach((value, index) => {
        const cell = document.createElement(index === 0 ? "th" : "td");
        if (index === 0) cell.scope = "row";
        cell.textContent = value;
        tr.appendChild(cell);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    reportTable.textContent = "";
    reportTable.appendChild(table);
  }

  function maybeFinishInvestigation() {
    if (totalConclusions() < JAR_IDS.length) {
      report.hidden = true;
      btnDone.hidden = true;
      return;
    }
    renderReport();
    report.hidden = false;
    btnDone.hidden = false;
    questTitle.textContent = "Готово";
    sfx.win();
  }

  function showTaskHint() {
    if (totalTests() === 0) {
      toast("Начни с лупы: посмотри на форму частиц.", 3600);
      return;
    }
    if (jarState.salt.tests.has("water") && jarState.sugar.tests.has("water")) {
      toast("Соль и сахар растворяются. Различить поможет нагрев.", 3600);
      return;
    }
    toast("Сверь таблицу улик: два признака уже достаточно для вывода.", 3600);
  }

  function startTask() {
    phase = "task";
    dialogue.hidden = true;
    task.hidden = false;
    resetTask();
    toast("Выбери банку, затем инструмент.");
  }

  tools.forEach((btn) => btn.addEventListener("click", () => {
    setTool(btn.dataset.tool, true);
    if (selectedJarId) runTest();
    else {
      sfx.click();
      toast("Выбери банку.");
    }
  }));
  jars.forEach((jar) => jar.addEventListener("click", () => selectJar(jar.dataset.jar)));
  labels.forEach((label) => label.addEventListener("click", () => applyLabel(label.dataset.label)));
  $("#btnHint").addEventListener("click", () => {
    if (phase === "task") showTaskHint();
    else toast("Подсказка: смотри на форму частиц и поведение в воде.");
  });
  $("#btnTaskHint").addEventListener("click", showTaskHint);
  $("#btnTaskReset").addEventListener("click", () => {
    resetTask();
    sfx.click();
    toast("Задача сброшена.");
  });
  btnDone.addEventListener("click", finishTask);

  function finishTask() {
    phase = "outro";
    task.hidden = true;
    dialogue.hidden = false;
    portrait.dataset.who = "cat";
    speakerEl.innerHTML = 'Лакмус <span>кот-индикатор</span>';
    lineEl.textContent = "Вот это другое дело. Соль — соль, опилки — опилки. Мир снова начинает иметь смысл. Пошли в Академию?";
    btnNext.textContent = "Дальше";
    sfx.win();
    toast("Все банки подписаны. +1 искра", 3200);
  }

  /* ---------- кодекс ---------- */
  const codexModal = $("#codexModal");
  function openCodex() { codexModal.hidden = false; sfx.click(); }
  function closeCodex() { codexModal.hidden = true; }
  $("#btnCodex").addEventListener("click", openCodex);
  $("#btnTaskCodex").addEventListener("click", openCodex);
  $("#btnCodexClose").addEventListener("click", closeCodex);
  codexModal.addEventListener("click", (e) => { if (e.target === codexModal) closeCodex(); });

  /* ---------- финал ---------- */
  const endcard = $("#endcard");
  function showEndcard() {
    phase = "end";
    endcard.hidden = false;
    sfx.click();
  }
  $("#btnRestart").addEventListener("click", () => location.reload());
  $("#btnCinema2").addEventListener("click", () => {
    endcard.hidden = true;
    enterCinema();
  });

  /* ---------- режим сцены ---------- */
  const cinemaExit = $("#cinemaExit");
  function enterCinema() {
    stage.classList.add("cinema");
    cinemaExit.hidden = false;
  }
  function exitCinema() {
    stage.classList.remove("cinema");
    cinemaExit.hidden = true;
  }
  $("#btnCinema").addEventListener("click", enterCinema);
  cinemaExit.addEventListener("click", exitCinema);

  /* ---------- клавиатура ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!codexModal.hidden) closeCodex();
      else if (stage.classList.contains("cinema")) exitCinema();
      else if (!endcard.hidden) endcard.hidden = true;
    }
    if (e.key === "Enter" && task.hidden && !dialogue.hidden) {
      e.preventDefault();
      next();
    }
  });

  /* ---------- старт ---------- */
  renderLine();
  clearTaskView();
})();

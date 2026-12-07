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

  /* ---------- задача ---------- */
  const task = $("#task");
  const questTitle = $("#questTitle");
  const progressText = $("#progressText");
  const barFill = $("#barFill");
  const jars = $$(".jar");
  const labels = $$(".label");
  let selectedJar = null;
  let matched = 0;
  let wrong = 0;

  const catReplies = {
    salt: "Соль. Белые кристаллы, растворяется. Кот одобряет.",
    sugar: "Сахарная пудра. Мелкий порошок. Не перепутай с солью — кот уже пробовал.",
    sand: "Песок. Жёлтые зёрна, не растворяется. Даже не пытайся.",
    shavings: "Опилки. Плавают. Дерево — оно такое."
  };
  const wrongLines = [
    "Это не соль. Это соль сомнений.",
    "Песок не растворяется. Он вообще не командный игрок.",
    "Банка не согласна. И кот тоже.",
    "Почти. Но химия не любит «почти»."
  ];
  const hintLines = {
    salt: "Белые кристаллы, растворяются в воде — это соль.",
    sugar: "Мелкий порошок, растворяется — сахарная пудра.",
    sand: "Жёлтые зёрна, не растворяются — речной песок.",
    shavings: "Щепки, плавают — древесные опилки."
  };

  function setProgress(n) {
    progressText.textContent = `${n} / 4`;
    barFill.style.width = `${(n / 4) * 100}%`;
  }

  function startTask() {
    phase = "task";
    dialogue.hidden = true;
    task.hidden = false;
    questTitle.textContent = "Подпиши банки";
    setProgress(0);
    toast("Нажми на банку, потом на ярлык.");
  }

  function selectJar(jar) {
    if (jar.classList.contains("matched")) return;
    sfx.click();
    jars.forEach(j => j.classList.remove("selected"));
    jar.classList.add("selected");
    selectedJar = jar;
    const id = jar.dataset.jar;
    const names = { salt: "белые кристаллы", sugar: "мелкий порошок", sand: "жёлтые зёрна", shavings: "щепки" };
    toast(`Что это? ${names[id]}…`);
  }

  function tryLabel(label) {
    if (!selectedJar) { toast("Сначала выбери банку."); sfx.bad(); return; }
    if (label.classList.contains("used")) return;
    const jarId = selectedJar.dataset.jar;
    const labelId = label.dataset.label;
    if (jarId === labelId) {
      selectedJar.classList.remove("selected");
      selectedJar.classList.add("matched");
      selectedJar.querySelector(".seal").textContent = "✓";
      label.classList.add("used");
      matched++;
      setProgress(matched);
      sfx.good();
      toast(catReplies[jarId]);
      selectedJar = null;
      if (matched === 4) {
        questTitle.textContent = "Готово";
        setTimeout(finishTask, 700);
      }
    } else {
      wrong++;
      sfx.bad();
      selectedJar.classList.add("shake");
      setTimeout(() => selectedJar && selectedJar.classList.remove("shake"), 420);
      toast(wrongLines[wrong % wrongLines.length]);
      if (wrong === 2) setTimeout(showHint, 900);
    }
  }

  function showHint() {
    const jar = jars.find(j => !j.classList.contains("matched"));
    if (!jar) return;
    jar.classList.add("hint");
    setTimeout(() => jar.classList.remove("hint"), 2200);
    toast(hintLines[jar.dataset.jar], 3600);
  }

  jars.forEach(jar => jar.addEventListener("click", () => selectJar(jar)));
  labels.forEach(label => label.addEventListener("click", () => tryLabel(label)));
  $("#btnHint").addEventListener("click", () => { if (phase === "task") showHint(); else toast("Подсказка: смотри на форму частиц и поведение в воде."); });
  $("#btnTaskHint").addEventListener("click", showHint);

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
  setProgress(0);
})();

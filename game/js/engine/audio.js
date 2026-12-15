// Звуковой слой: синтез WebAudio, без файлов и без сети.
// 13 SFX из cue sheet (design/full-spec/08-art-audio-assets.md §7) и генеративный
// эмбиент регионов по темам актов (gate_placeholder, hall_theme, polygon_theme,
// forges_theme, mines_theme, temple_theme, orchestra).
// Контекст создаётся лениво — первым жестом игрока (autoplay policy), поэтому
// до клика движок молчит. Без AudioContext публичный API тихо становится no-op;
// при доступном контексте ошибка проигрывания cue предупреждается в консоль
// (console.warn) и не прерывает остальные звуки.

const MAX_PEAK = 0.25;
const DUCK_FACTOR = 0.35;
const CROSSFADE_SEC = 1.2;

// Темы регионов: 2–3 мягких голоса (дрон + мелодия + текстура), как в §7.
const THEMES = {
  // Академия — челеста и колокольчики: уют, любопытство.
  gate_placeholder: {
    title: "Ворота Академии",
    gain: 0.07,
    root: 523.25,
    wave: "sine",
    melody: [0, 4, 7, 11, 7, 4, 2, 9],
    intervalMs: 1400,
    dur: 1.6,
    attack: 0.16,
    layerFilter: 3200,
    drone: { freq: 130.81, gain: 0.022 }
  },
  // Зал — арфа и хор без слов: тайна.
  hall_theme: {
    title: "Зал элементов",
    gain: 0.085,
    root: 174.61,
    wave: "triangle",
    melody: [0, 7, 12, 5, 0, 3, 10, 7],
    intervalMs: 2100,
    dur: 3.4,
    attack: 0.7,
    layerFilter: 1700,
    drone: { freq: 87.31, gain: 0.024 }
  },
  // Полигон — низкие струнные: напряжение с улыбкой.
  polygon_theme: {
    title: "Полигон",
    gain: 0.075,
    root: 110,
    wave: "sawtooth",
    melody: [0, 0, 3, 0, 5, 3, 0, -2],
    intervalMs: 1750,
    dur: 2.3,
    attack: 0.5,
    layerFilter: 520,
    drone: { freq: 55, gain: 0.028 }
  },
  // Кузницы — духовые и шипение: жар.
  forges_theme: {
    title: "Кузницы",
    gain: 0.07,
    root: 146.83,
    wave: "triangle",
    melody: [0, 5, 7, 3, 0, 7, 10, 5],
    intervalMs: 1500,
    dur: 1.9,
    attack: 0.38,
    layerFilter: 1100,
    drone: { freq: 73.42, gain: 0.026 },
    breath: true
  },
  // Копи — бас, эхо и капли: глубина.
  mines_theme: {
    title: "Копи",
    gain: 0.075,
    root: 98,
    wave: "sine",
    melody: [0, 12, 7, 0, -5, 7, 3, 0],
    intervalMs: 1900,
    dur: 2.5,
    attack: 0.34,
    layerFilter: 900,
    drone: { freq: 49, gain: 0.03 },
    drip: true
  },
  // Храм — флейта и вода: покой.
  temple_theme: {
    title: "Храм",
    gain: 0.075,
    root: 293.66,
    wave: "sine",
    melody: [0, 2, 5, 7, 9, 7, 5, 2],
    intervalMs: 2000,
    dur: 2.9,
    attack: 0.55,
    layerFilter: 1600,
    drone: { freq: 146.83, gain: 0.02 },
    water: true
  },
  // Финал — оркестр и хор: восторг.
  orchestra: {
    title: "Финал",
    gain: 0.085,
    root: 130.81,
    wave: "triangle",
    melody: [0, 4, 7, 12, 7, 4, 0, -5],
    intervalMs: 2400,
    dur: 3.6,
    attack: 0.85,
    layerFilter: 2200,
    drone: { freq: 65.41, gain: 0.03 },
    chord: true
  }
};

const FALLBACK_THEME = "gate_placeholder";

export function themeTitle(id) {
  return (THEMES[id] && THEMES[id].title) || id;
}

function flagOn(value, fallback = true) {
  if (value === undefined || value === null) return fallback;
  if (value === false) return false;
  const num = Number(value);
  return Number.isFinite(num) ? num !== 0 : Boolean(value);
}

export function createAudioEngine({ getSettings = () => ({}) } = {}) {
  const host = typeof window !== "undefined" ? window : null;
  const doc = typeof document !== "undefined" ? document : null;
  const later = (fn, ms) =>
    host && typeof host.setTimeout === "function" ? host.setTimeout(fn, ms) : setTimeout(fn, ms);

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let musicFilter = null;
  let noiseBuf = null;

  const layers = [];
  let loopTimer = 0;

  let themeId = "";
  let bossMode = false;
  let ducked = false;
  let musicEnabled = true;
  let sfxEnabled = true;
  let unlockBound = false;
  let unlockHandler = null;

  /* ---------- инициализация контекста ---------- */

  function settingsOf() {
    try {
      const value = getSettings();
      return value && typeof value === "object" ? value : {};
    } catch (error) {
      return {};
    }
  }

  function filterNode(type, hz, q = 0.7) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = Math.max(hz, 20);
    if (filter.Q) filter.Q.value = q;
    return filter;
  }

  function ensureContext() {
    if (ctx) return ctx;
    if (!host) return null;
    const Ctor = host.AudioContext || host.webkitAudioContext;
    if (typeof Ctor !== "function") return null;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = sfxEnabled ? 1 : 0;
      sfxBus.connect(master);

      musicFilter = filterNode("lowpass", bossMode ? 3600 : 2400, 0.5);
      musicFilter.connect(master);

      musicBus = ctx.createGain();
      musicBus.gain.value = musicEnabled ? (ducked ? DUCK_FACTOR : 1) : 0;
      musicBus.connect(musicFilter);
      return ctx;
    } catch (error) {
      ctx = null;
      master = null;
      sfxBus = null;
      musicBus = null;
      musicFilter = null;
      return null;
    }
  }

  function resumeContext() {
    if (!ctx || ctx.state !== "suspended" || typeof ctx.resume !== "function") return;
    try {
      const pending = ctx.resume();
      if (pending && typeof pending.catch === "function") pending.catch(() => {});
    } catch (error) {
      // Контекст не оживает — играем дальше без звука.
    }
  }

  function unlock() {
    if (!ensureContext()) return false;
    resumeContext();
    applySettings();
    return true;
  }

  function unbindUnlock() {
    if (!unlockBound || !doc || !unlockHandler) return;
    for (const name of ["pointerdown", "keydown", "touchstart"]) {
      doc.removeEventListener(name, unlockHandler);
    }
    unlockBound = false;
    unlockHandler = null;
  }

  function bindUnlock() {
    if (unlockBound || !doc) return;
    unlockBound = true;
    unlockHandler = () => {
      if (unlock()) unbindUnlock();
    };
    for (const name of ["pointerdown", "keydown", "touchstart"]) {
      doc.addEventListener(name, unlockHandler, { passive: true });
    }
  }

  /* ---------- шины и настройки ---------- */

  function rampParam(param, value, timeConstant = 0.22) {
    if (!param || !ctx) return;
    try {
      if (typeof param.setTargetAtTime === "function") {
        param.setTargetAtTime(value, ctx.currentTime, timeConstant);
      } else {
        param.value = value;
      }
    } catch (error) {
      try {
        param.value = value;
      } catch (ignored) {
        // param без value — молча пропускаем.
      }
    }
  }

  function applySettings() {
    const settings = settingsOf();
    musicEnabled = flagOn(settings.music);
    sfxEnabled = flagOn(settings.sfx);
    if (!ctx) return;
    rampParam(musicBus.gain, musicEnabled ? (ducked ? DUCK_FACTOR : 1) : 0);
    rampParam(sfxBus.gain, sfxEnabled ? 1 : 0);
    if (musicEnabled) applyTheme();
    else stopAllLayers();
  }

  function setMusic(on) {
    musicEnabled = typeof on === "boolean" ? on : flagOn(settingsOf().music);
    if (!ctx) return musicEnabled;
    rampParam(musicBus.gain, musicEnabled ? (ducked ? DUCK_FACTOR : 1) : 0);
    if (musicEnabled) applyTheme();
    else stopAllLayers();
    return musicEnabled;
  }

  function setSfx(on) {
    sfxEnabled = typeof on === "boolean" ? on : flagOn(settingsOf().sfx);
    if (ctx) rampParam(sfxBus.gain, sfxEnabled ? 1 : 0);
    return sfxEnabled;
  }

  function setDuck(on) {
    const next = Boolean(on);
    if (next === ducked) return;
    ducked = next;
    if (!ctx || !musicEnabled) return;
    rampParam(musicBus.gain, ducked ? DUCK_FACTOR : 1, 0.35);
  }

  /* ---------- голоса ---------- */

  function voice(options = {}) {
    if (!ctx) return null;
    const {
      freq = 440,
      midFreq = 0,
      endFreq = 0,
      type = "sine",
      at = 0,
      dur = 0.2,
      peak = 0.1,
      attack = 0.012,
      release = 0.14,
      waveFilter = 0,
      formants = null,
      bus = null
    } = options;

    const start = ctx.currentTime + Math.max(at, 0);
    const total = Math.max(dur, 0.05);
    const safeAttack = Math.min(Math.max(attack, 0.005), total * 0.5);
    const safePeak = Math.min(Math.max(peak, 0.001), MAX_PEAK);
    const releaseAt = start + Math.max(total - Math.max(release, 0.02), safeAttack + 0.005);

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(freq, 1), start);
    if (midFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(midFreq, 1), start + total * 0.4);
    }
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), start + total);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(safePeak, start + safeAttack);
    gain.gain.linearRampToValueAtTime(safePeak * 0.85, releaseAt);
    gain.gain.linearRampToValueAtTime(0.0001, start + total);

    const chain = [];
    if (Array.isArray(formants)) {
      for (const hz of formants) chain.push(filterNode("bandpass", hz, 1.4));
    }
    if (waveFilter) chain.push(filterNode("lowpass", waveFilter, 0.6));

    let tail = osc;
    for (const filter of chain) {
      tail.connect(filter);
      tail = filter;
    }
    tail.connect(gain);
    gain.connect(bus || sfxBus);

    osc.start(start);
    osc.stop(start + total + 0.03);
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch (error) {
        // узел уже отключён
      }
      for (const filter of chain) {
        try {
          filter.disconnect();
        } catch (error) {
          // узел уже отключён
        }
      }
      try {
        gain.disconnect();
      } catch (error) {
        // узел уже отключён
      }
    };
    return gain;
  }

  function noiseBuffer() {
    if (noiseBuf) return noiseBuf;
    const length = Math.max(1, Math.floor(ctx.sampleRate * 1.2));
    noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function noise(options = {}) {
    if (!ctx) return null;
    const {
      at = 0,
      dur = 0.4,
      peak = 0.08,
      attack = 0.06,
      release = 0.24,
      filterType = "lowpass",
      filterHz = 900,
      q = 0.7,
      bus = null
    } = options;

    const start = ctx.currentTime + Math.max(at, 0);
    const total = Math.max(dur, 0.08);
    const safeAttack = Math.min(Math.max(attack, 0.008), total * 0.5);
    const safePeak = Math.min(Math.max(peak, 0.001), MAX_PEAK);

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer();
    if ("loop" in source) source.loop = true;

    const filter = filterNode(filterType, filterHz, q);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(safePeak, start + safeAttack);
    gain.gain.linearRampToValueAtTime(0.0001, start + total);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus || sfxBus);
    source.start(start);
    source.stop(start + total + 0.05);
    source.onended = () => {
      try {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (error) {
        // узлы уже отключены
      }
    };
    return gain;
  }

  /* ---------- cue sheet ---------- */

  function cueScales() {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(196, start);
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 6.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 9;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = filterNode("lowpass", 1500, 1.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.06, start + 0.06);
    gain.gain.linearRampToValueAtTime(0.0001, start + 0.55);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);
    osc.start(start);
    osc.stop(start + 0.58);
    lfo.start(start);
    lfo.stop(start + 0.58);
    osc.onended = () => {
      try {
        osc.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (error) {
        // узлы уже отключены
      }
    };
    // звон весов следом
    voice({ freq: 1568, at: 0.3, dur: 0.5, peak: 0.04, attack: 0.01, release: 0.4 });
  }

  function cueMeow() {
    const variants = [
      { freq: 480, midFreq: 620, endFreq: 430, dur: 0.62 },
      { freq: 540, midFreq: 780, endFreq: 500, dur: 0.72 },
      { freq: 430, midFreq: 560, endFreq: 380, dur: 0.55 }
    ];
    const variant = variants[Math.floor(Math.random() * variants.length) % variants.length];
    voice({
      ...variant,
      type: "sine",
      peak: 0.065,
      attack: 0.09,
      release: 0.32,
      formants: [760, 1180]
    });
  }

  const CUES = {
    // Тап/выбор — мягкий короткий щелчок.
    tap: () => {
      voice({ freq: 620, endFreq: 520, dur: 0.08, peak: 0.06, attack: 0.006, release: 0.05, waveFilter: 2400 });
    },
    // Верно — «дзынь»: два синуса мажорной терции.
    correct: () => {
      voice({ freq: 880, dur: 0.5, peak: 0.09, attack: 0.012, release: 0.34 });
      voice({ freq: 1108.73, at: 0.05, dur: 0.5, peak: 0.07, attack: 0.014, release: 0.34 });
      voice({ freq: 1760, at: 0.1, dur: 0.34, peak: 0.025, attack: 0.02, release: 0.28 });
    },
    // Почти — «бонк» ниже.
    almost: () => {
      voice({ freq: 392, endFreq: 311, dur: 0.26, peak: 0.09, attack: 0.02, release: 0.18, waveFilter: 1200 });
    },
    // Ошибка — «бонк» и мягкий нисходящий «вздох».
    error: () => {
      voice({ freq: 300, endFreq: 190, dur: 0.22, peak: 0.1, attack: 0.02, release: 0.16, waveFilter: 900 });
      voice({
        freq: 330,
        endFreq: 200,
        type: "triangle",
        at: 0.12,
        dur: 0.55,
        peak: 0.06,
        attack: 0.1,
        release: 0.4,
        waveFilter: 800
      });
    },
    // Победа — аккорд и «искры» арпеджио вверх.
    victory: () => {
      const chord = [523.25, 659.25, 783.99];
      chord.forEach((freq, index) => {
        voice({
          freq,
          type: "triangle",
          at: index * 0.03,
          dur: 0.95,
          peak: 0.07,
          attack: 0.05,
          release: 0.6,
          waveFilter: 2600
        });
      });
      [1046.5, 1318.51, 1567.98, 2093].forEach((freq, index) => {
        voice({ freq, at: 0.26 + index * 0.09, dur: 0.4, peak: 0.04, attack: 0.012, release: 0.28 });
      });
    },
    // Страница — шелест: короткий фильтрованный шум.
    page: () => {
      noise({ dur: 0.3, peak: 0.06, attack: 0.05, release: 0.2, filterType: "bandpass", filterHz: 2400, q: 0.9 });
      noise({
        at: 0.09,
        dur: 0.22,
        peak: 0.04,
        attack: 0.04,
        release: 0.16,
        filterType: "bandpass",
        filterHz: 3200,
        q: 1.1
      });
    },
    // Пузырьки — «буль-буль»: 3–4 коротких синуса с наклоном вниз.
    bubbles: () => {
      [0, 0.11, 0.23, 0.36].forEach((at, index) => {
        voice({
          freq: 520 - index * 40,
          endFreq: 300 - index * 20,
          at,
          dur: 0.1,
          peak: 0.07,
          attack: 0.01,
          release: 0.07
        });
      });
    },
    // Пар — «пшш»: шум с highpass.
    steam: () => {
      noise({ dur: 0.95, peak: 0.08, attack: 0.16, release: 0.55, filterType: "highpass", filterHz: 1600 });
    },
    // Мяуканье — 3 варианта мягкого «мяу» с glissando и формантами.
    meow: cueMeow,
    // Газ — мягкий «пуф».
    gas: () => {
      noise({ dur: 0.5, peak: 0.075, attack: 0.1, release: 0.3, filterType: "lowpass", filterHz: 700 });
    },
    // Капли — два глухих клика.
    drops: () => {
      voice({ freq: 1200, endFreq: 620, dur: 0.09, peak: 0.085, attack: 0.008, release: 0.06, waveFilter: 800 });
      voice({
        freq: 1080,
        endFreq: 560,
        at: 0.24,
        dur: 0.1,
        peak: 0.075,
        attack: 0.008,
        release: 0.07,
        waveFilter: 760
      });
    },
    // Весы — короткий «скрип» пилы с вибрато и звон.
    scales: cueScales,
    // Таблица — низкий короткий гул.
    table: () => {
      voice({ freq: 110, dur: 0.75, peak: 0.08, attack: 0.09, release: 0.45, waveFilter: 520 });
      voice({ freq: 164.81, type: "triangle", dur: 0.7, peak: 0.05, attack: 0.11, release: 0.4, waveFilter: 700 });
    }
  };

  function playSfx(name) {
    const cue = CUES[name];
    if (typeof cue !== "function") return false;
    // Нет контекста (autoplay-политика или нет WebAudio) — штатная тишина.
    if (!ensureContext()) return false;
    if (!sfxEnabled) return false;
    resumeContext();
    try {
      cue();
      return true;
    } catch (error) {
      // Контекст есть, а голос не создался: молчать нельзя, но и топить
      // следующие вызовы playSfx этим исключением — тоже.
      console.warn(`sfx ${name}: ${(error && error.message) || error}`);
      return false;
    }
  }

  /* ---------- генеративный эмбиент ---------- */

  function startDrone(layer) {
    const drone = layer.spec.drone;
    if (!drone || !ctx) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = drone.freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(Math.min(drone.gain, MAX_PEAK), ctx.currentTime + 1.8);
    osc.connect(gain);
    gain.connect(layer.gain);
    osc.start();
    layer.drone = { osc, gain };
  }

  function startLayer(id) {
    if (!ctx) return null;
    const spec = THEMES[id] || THEMES[FALLBACK_THEME];
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + CROSSFADE_SEC);
    const filter = filterNode("lowpass", spec.layerFilter || 2000, 0.6);
    gain.connect(filter);
    filter.connect(musicBus);

    const layer = {
      id,
      spec,
      boss: bossMode,
      gain,
      filter,
      drone: null,
      stopped: false,
      step: 0,
      nextAt: ctx.currentTime + 0.25,
      pulseAt: ctx.currentTime + 0.6
    };
    startDrone(layer);
    layers.push(layer);
    startLoop();
    return layer;
  }

  function stopLayer(layer) {
    if (!layer || layer.stopped) return;
    layer.stopped = true;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      layer.gain.gain.cancelScheduledValues(now);
      layer.gain.gain.setValueAtTime(Math.max(layer.gain.gain.value, 0.0001), now);
      layer.gain.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE_SEC);
    } catch (error) {
      // параметр уже не планируется
    }
    if (layer.drone) {
      try {
        layer.drone.osc.stop(now + CROSSFADE_SEC * 0.9);
      } catch (error) {
        // осциллятор уже остановлен
      }
    }
    later(() => {
      try {
        layer.gain.disconnect();
        layer.filter.disconnect();
        if (layer.drone) layer.drone.osc.disconnect();
      } catch (error) {
        // узлы уже отключены
      }
      const index = layers.indexOf(layer);
      if (index >= 0) layers.splice(index, 1);
    }, CROSSFADE_SEC * 1000 + 200);
  }

  function stopAllLayers() {
    for (const layer of layers.slice()) stopLayer(layer);
  }

  function applyBossFilter() {
    if (!ctx || !musicFilter || typeof musicFilter.frequency.setTargetAtTime !== "function") return;
    try {
      musicFilter.frequency.setTargetAtTime(bossMode ? 3600 : 2400, ctx.currentTime, 0.4);
    } catch (error) {
      // фильтр недоступен — тема играет как есть
    }
  }

  function applyTheme() {
    if (!ctx || !musicEnabled || !themeId) return;
    const active = layers.filter((layer) => !layer.stopped);
    if (active.length === 1 && active[0].id === themeId && active[0].boss === bossMode) return;
    for (const layer of active) stopLayer(layer);
    startLayer(themeId);
  }

  function playPulse(at) {
    voice({
      freq: 84,
      endFreq: 52,
      at,
      dur: 0.3,
      peak: 0.045,
      attack: 0.02,
      release: 0.2,
      waveFilter: 320,
      bus: musicBus
    });
  }

  function playStep(layer, at) {
    const spec = layer.spec;
    const note = spec.melody[layer.step % spec.melody.length];
    const freq = spec.root * Math.pow(2, note / 12);
    const peak = Math.min(spec.gain, MAX_PEAK);
    const common = {
      at,
      dur: spec.dur,
      peak,
      attack: spec.attack,
      release: spec.dur * 0.6,
      waveFilter: spec.layerFilter,
      bus: layer.gain
    };
    voice({ ...common, freq, type: spec.wave });
    if (spec.chord) {
      voice({ ...common, freq: freq * Math.pow(2, 4 / 12), at: at + 0.06, peak: peak * 0.6, type: "triangle" });
      voice({ ...common, freq: freq * Math.pow(2, 7 / 12), at: at + 0.12, peak: peak * 0.5, type: "triangle" });
    }
    if (spec.breath && layer.step % 4 === 0) {
      noise({
        at,
        dur: 0.9,
        peak: peak * 0.4,
        attack: 0.2,
        release: 0.5,
        filterType: "highpass",
        filterHz: 1500,
        bus: layer.gain
      });
    }
    if (spec.drip && layer.step % 3 === 2) {
      voice({
        freq: 1180,
        endFreq: 720,
        at: at + 0.35,
        dur: 0.22,
        peak: peak * 0.45,
        attack: 0.02,
        release: 0.16,
        bus: layer.gain
      });
    }
    if (spec.water && layer.step % 2 === 1) {
      noise({
        at: at + 0.2,
        dur: 1.1,
        peak: peak * 0.35,
        attack: 0.3,
        release: 0.6,
        filterType: "bandpass",
        filterHz: 900,
        q: 1.4,
        bus: layer.gain
      });
    }
  }

  // Цикл — цепочка таймеров с запасом вперёд: ноты ставятся в очередь WebAudio
  // заранее, поэтому плавность не зависит от частоты таймера.
  function tick() {
    loopTimer = 0;
    if (!ctx) return;
    const now = ctx.currentTime;
    let alive = false;
    for (const layer of layers.slice()) {
      if (layer.stopped) continue;
      alive = true;
      if (now + 0.05 >= layer.nextAt) {
        playStep(layer, Math.max(layer.nextAt - now, 0.05));
        layer.step += 1;
        layer.nextAt = Math.max(layer.nextAt + layer.spec.intervalMs / 1000, now + 0.3);
      }
      if (layer.boss && now >= layer.pulseAt) {
        playPulse(Math.max(layer.pulseAt - now, 0.05));
        layer.pulseAt = Math.max(layer.pulseAt + 0.74, now + 0.3);
      }
    }
    if (alive) loopTimer = later(tick, 140);
  }

  function startLoop() {
    if (loopTimer) return;
    loopTimer = later(tick, 80);
  }

  /* ---------- публичный API ---------- */

  function setTheme(nextId, options = {}) {
    const id = typeof nextId === "string" ? nextId.trim() : "";
    if (!id) return;
    const boss = Boolean(options && options.boss);
    if (id === themeId && boss === bossMode) return;
    themeId = id;
    bossMode = boss;
    applyBossFilter();
    applyTheme();
  }

  bindUnlock();

  return {
    playSfx,
    setTheme,
    setDuck,
    setMusic,
    setSfx,
    themeTitle
  };
}

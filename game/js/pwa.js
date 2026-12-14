// PWA: регистрация service worker, установка, обновление и офлайн-индикатор.
// Любая ошибка здесь не должна ломать игру: всё обёрнуто в try/catch,
// а отсутствующие элементы интерфейса просто пропускаются.

const swUrl = new URL("../sw.js", import.meta.url);
const INDEX_HINT = "quiet-flame-academy.install-dismissed";
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
const UPDATE_CHECK_MS = 30 * 60 * 1000;

const state = {
  deferredPrompt: null,
  registration: null,
  reloading: false,
  hadController: false,
  lastUpdateCheck: 0,
  updateReady: false,
  // Баннер — fixed-полоса поверх контента, поэтому живёт только на title:
  // на хабе, карте и в уроке он перекрывал бы кнопки управления.
  screen: "title"
};

function byId(id) {
  return document.getElementById(id);
}

function isOpen(id) {
  const element = byId(id);
  return Boolean(element) && !element.hidden;
}

function setBanner(id, open) {
  const banner = byId(id);
  if (!banner) return;
  banner.hidden = !open;
  document.body.classList.toggle(
    "pwa-banner-open",
    isOpen("pwaInstall") || isOpen("pwaUpdate")
  );
}

function isStandalone() {
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  } catch (error) {
    return false;
  }
}

function installDismissed() {
  try {
    const raw = window.localStorage.getItem(INDEX_HINT);
    const at = Number(raw);
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_MS;
  } catch (error) {
    return false;
  }
}

function rememberDismiss() {
  try {
    window.localStorage.setItem(INDEX_HINT, String(Date.now()));
  } catch (error) {
    // localStorage недоступен — просто скрываем баннер до перезагрузки.
  }
}

/* ---------- установка ---------- */

function canInstall() {
  return Boolean(state.deferredPrompt) && !isStandalone() && !installDismissed();
}

function syncBanners() {
  const onTitle = state.screen === "title";
  setBanner("pwaInstall", onTitle && canInstall());
  setBanner("pwaUpdate", onTitle && state.updateReady);
}

// main.js зовёт при каждом переключении экрана: баннер уместен только на title.
export function syncInstallBanner(screenName) {
  if (typeof screenName === "string" && screenName) state.screen = screenName;
  syncBanners();
}

function showInstall() {
  syncBanners();
}

function hideInstall() {
  setBanner("pwaInstall", false);
}

async function runInstall() {
  const prompt = state.deferredPrompt;
  if (!prompt) return;
  state.deferredPrompt = null;
  hideInstall();
  try {
    prompt.prompt();
    await prompt.userChoice;
  } catch (error) {
    console.warn("PWA: установка недоступна в этом браузере", error);
  }
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  state.deferredPrompt = event;
  showInstall();
});

window.addEventListener("appinstalled", () => {
  state.deferredPrompt = null;
  hideInstall();
});

/* ---------- обновление ---------- */

function showUpdate() {
  state.updateReady = true;
  syncBanners();
}

function hideUpdate() {
  state.updateReady = false;
  setBanner("pwaUpdate", false);
}

function applyUpdate() {
  const registration = state.registration;
  const waiting = registration && registration.waiting;
  hideUpdate();
  if (waiting) {
    try {
      waiting.postMessage({ type: "SKIP_WAITING" });
      return;
    } catch (error) {
      console.warn("PWA: не удалось активировать новую версию", error);
    }
  }
  // Ждущего worker'а нет — просто перечитываем страницу из свежего кэша.
  if (!state.reloading) {
    state.reloading = true;
    window.location.reload();
  }
}

function watchWorker(registration) {
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        showUpdate();
      }
    });
  });
}

function checkForUpdate() {
  const registration = state.registration;
  if (!registration || !navigator.onLine) return;
  const now = Date.now();
  if (now - state.lastUpdateCheck < UPDATE_CHECK_MS) return;
  state.lastUpdateCheck = now;
  registration.update().catch(() => {});
}

/* ---------- офлайн-индикатор ---------- */

function syncNetwork() {
  const badge = byId("netStatus");
  if (!badge) return;
  const offline = !navigator.onLine;
  badge.hidden = !offline;
  badge.textContent = offline ? "Офлайн — играем из кэша" : "";
}

window.addEventListener("online", syncNetwork);
window.addEventListener("offline", syncNetwork);

/* ---------- регистрация ---------- */

async function registerWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (!/^https?:$/.test(window.location.protocol)) {
    // file:// не даёт service worker; игра работает как обычная страница.
    return;
  }
  try {
    state.hadController = Boolean(navigator.serviceWorker.controller);
    const registration = await navigator.serviceWorker.register(swUrl);
    state.registration = registration;
    watchWorker(registration);
    if (registration.waiting && navigator.serviceWorker.controller) showUpdate();
  } catch (error) {
    console.warn("PWA: service worker не зарегистрирован", error);
  }

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!state.hadController || state.reloading) return;
    // Новая версия взяла управление — перечитываем оболочку.
    state.reloading = true;
    window.location.reload();
  });
}

function wireControls() {
  const install = byId("btnPwaInstall");
  if (install) install.addEventListener("click", runInstall);

  const later = byId("btnPwaLater");
  if (later) {
    later.addEventListener("click", () => {
      rememberDismiss();
      hideInstall();
    });
  }

  const update = byId("btnPwaUpdate");
  if (update) update.addEventListener("click", applyUpdate);

  const dismiss = byId("btnPwaDismiss");
  if (dismiss) dismiss.addEventListener("click", hideUpdate);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForUpdate();
  });
}

function init() {
  try {
    syncNetwork();
    wireControls();
    if (isStandalone()) hideInstall();
    registerWorker();
  } catch (error) {
    console.warn("PWA: инициализация пропущена", error);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}

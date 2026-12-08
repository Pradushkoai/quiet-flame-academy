// Сейв в localStorage. Любая ошибка хранилища не должна ломать игру.

export const SAVE_VERSION = 1;

export function createSave({ key = "quiet-flame-academy", version = SAVE_VERSION } = {}) {
  let usable = probe();

  function probe() {
    try {
      const storage = window.localStorage;
      const probeKey = `${key}.probe`;
      storage.setItem(probeKey, "1");
      storage.removeItem(probeKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  function migrate(raw) {
    const next = { ...raw };
    if (!Number.isInteger(next.version)) next.version = 0;
    if (next.version < version) {
      // v0 → v1: прогресс P0 раньше не сохранялся; недостающие поля дополняет main.
      next.version = version;
    }
    return next;
  }

  function load() {
    if (!usable) return null;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return migrate(parsed);
    } catch (error) {
      return null;
    }
  }

  function save(data) {
    if (!usable) return false;
    try {
      data.updated = new Date().toISOString();
      window.localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      return false;
    }
  }

  function reset() {
    if (!usable) return false;
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    key,
    version,
    load,
    save,
    reset,
    migrate,
    get available() {
      return usable;
    }
  };
}

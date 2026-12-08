// Сейв в localStorage. Любая ошибка хранилища не должна ломать игру.

export const SAVE_VERSION = 3;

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
      // v1 → v2: добавлены прогресс P1–P4, Кодекс, звёзды, инвентарь и ранг.
      // v2 → v3: партия 1–6 с именами/стилями/цветами, звёзды игроков, жетоны.
      // Недостающие поля дополняет main: старый прогресс сохраняется.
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

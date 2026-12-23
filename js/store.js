// Everything is stored on this device only (localStorage). Nothing is sent anywhere.
const P = "upt:";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const VALID_KEY = /^[a-z0-9:_-]{1,64}$/i;

export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(P + key); return v === null ? structuredClone(fallback) : JSON.parse(v); } catch { return structuredClone(fallback); }
  },
  set(key, value) { try { localStorage.setItem(P + key, JSON.stringify(value)); } catch (e) { console.warn("Could not save", e); } },
  remove(key) { localStorage.removeItem(P + key); },
  exportAll() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(P)) {
        try { out[k.slice(P.length)] = JSON.parse(localStorage.getItem(k)); } catch {}
      }
    }
    return out;
  },
  importAll(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new TypeError("Backup file must be a JSON object");
    let imported = 0, skipped = 0;
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.has(k) || !VALID_KEY.test(k)) { skipped++; continue; }
      localStorage.setItem(P + k, JSON.stringify(v));
      imported++;
    }
    return { imported, skipped };
  },
};

// Everything is stored on this device only (localStorage). Nothing is sent anywhere.
const P = "upt:";
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(P + key); return v === null ? structuredClone(fallback) : JSON.parse(v); } catch { return structuredClone(fallback); }
  },
  set(key, value) { try { localStorage.setItem(P + key, JSON.stringify(value)); } catch (e) { console.warn("Could not save", e); } },
  remove(key) { localStorage.removeItem(P + key); },
  exportAll() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) out[k.slice(P.length)] = JSON.parse(localStorage.getItem(k)); }
    return out;
  },
  importAll(obj) { for (const [k, v] of Object.entries(obj || {})) localStorage.setItem(P + k, JSON.stringify(v)); },
};

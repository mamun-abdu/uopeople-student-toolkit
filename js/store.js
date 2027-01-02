// Everything is stored on this device only (localStorage), with an in-memory fallback when storage is blocked.
const P = "upt:";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const VALID_KEY = /^[a-z0-9:_-]{1,64}$/i;
const mem = new Map();

function getStorage() {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; }
}

export const store = {
  get(key, fallback) {
    try {
      const ls = getStorage();
      const v = ls ? ls.getItem(P + key) : null;
      if (v !== null) return JSON.parse(v);
    } catch {}
    if (mem.has(P + key)) {
      try { return JSON.parse(mem.get(P + key)); } catch {}
    }
    return structuredClone(fallback);
  },
  set(key, value) {
    const raw = JSON.stringify(value);
    mem.set(P + key, raw);
    try { const ls = getStorage(); if (ls) ls.setItem(P + key, raw); } catch {}
  },
  remove(key) {
    mem.delete(P + key);
    try { const ls = getStorage(); if (ls) ls.removeItem(P + key); } catch {}
  },
  exportAll() {
    const out = {};
    try {
      const ls = getStorage();
      if (ls) {
        for (let i = 0; i < ls.length; i++) {
          const k = ls.key(i);
          if (k && k.startsWith(P)) {
            try { out[k.slice(P.length)] = JSON.parse(ls.getItem(k)); } catch {}
          }
        }
      }
    } catch {}
    for (const [k, v] of mem.entries()) {
      const short = k.slice(P.length);
      if (!(short in out)) { try { out[short] = JSON.parse(v); } catch {} }
    }
    return out;
  },
  importAll(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new TypeError("Backup file must be a JSON object");
    let imported = 0, skipped = 0;
    const ls = getStorage();
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.has(k) || !VALID_KEY.test(k)) { skipped++; continue; }
      const raw = JSON.stringify(v);
      mem.set(P + k, raw);
      try { if (ls) ls.setItem(P + k, raw); } catch {}
      imported++;
    }
    return { imported, skipped };
  },
};

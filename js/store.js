// Small wrapper around localStorage. Everything degrades to memory if storage is blocked.
const PREFIX = "wb:";
const mem = new Map();

export const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return mem.has(key) ? mem.get(key) : fallback;
    }
  },
  set(key, value) {
    mem.set(key, value);
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* storage blocked */ }
  },
  remove(key) {
    mem.delete(key);
    try { localStorage.removeItem(PREFIX + key); } catch { /* storage blocked */ }
  },
  keys() {
    try {
      return Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length));
    } catch {
      return [...mem.keys()];
    }
  },
};

export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("on");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("on"), 1800);
}

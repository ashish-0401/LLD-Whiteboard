// Visual effects: aurora, cursor glow, card spotlight and tilt, bursts, count-ups, scroll reveal, streak.
import { store } from "./store.js";

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;

export function initFx() {
  const aurora = document.createElement("div");
  aurora.className = "aurora";
  aurora.setAttribute("aria-hidden", "true");
  aurora.innerHTML = "<i></i><i></i><i></i><b></b>";
  document.body.prepend(aurora);

  if (!fine() || reduce()) return;
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.append(glow);
  let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty;
  const loop = () => {
    x += (tx - x) * 0.12; y += (ty - y) * 0.12;
    glow.style.transform = `translate(${x - 260}px, ${y - 260}px)`;
    requestAnimationFrame(loop);
  };
  loop();

  addEventListener("pointermove", e => {
    tx = e.clientX; ty = e.clientY;
    const card = e.target.closest?.(".fx-card");
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
      if (card.classList.contains("tilt")) {
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`;
      }
    }
  }, { passive: true });
  document.addEventListener("pointerout", e => {
    const card = e.target.closest?.(".tilt");
    if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
  });
}

const PALETTE = ["#7B88FF", "#FFB84D", "#4FE0A0", "#FF7A95", "#9CE7FF"];
export function burst(x, y, n = 18) {
  if (reduce()) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i");
    p.className = "spark";
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const d = 40 + Math.random() * 70;
    p.style.cssText = `left:${x}px;top:${y}px;background:${PALETTE[i % PALETTE.length]};width:${5 + Math.random() * 5}px;height:${5 + Math.random() * 5}px`;
    document.body.append(p);
    const a2 = p.animate([
      { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 24}px)) scale(0)`, opacity: 0 },
    ], { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.2,.8,.3,1)" });
    a2.onfinish = () => p.remove();
  }
}
export function burstAt(el, n) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, n);
}

export function countUp(el, to, ms = 900) {
  if (reduce() || !to) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let io;
export function reveal(root) {
  const items = root.querySelectorAll(".rv");
  if (reduce() || !("IntersectionObserver" in window)) { items.forEach(i => i.classList.add("in")); return; }
  io ??= new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  items.forEach((el, i) => { el.style.setProperty("--d", (i % 6) * 55 + "ms"); io.observe(el); });
}

// Days in a row with at least one visit, ending today.
export function touchStreak() {
  const day = d => d.toISOString().slice(0, 10);
  const today = new Date();
  const days = new Set(store.get("days", []));
  days.add(day(today));
  store.set("days", [...days].sort().slice(-90));
  let n = 0;
  const d = new Date(today);
  while (days.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Progress ring used on cards and in the section list.
export function ringSvg(pct, size = 64, label = true) {
  const r = 26, c = 2 * Math.PI * r;
  return `<svg class="ringsvg" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${pct}% read" data-c="${c.toFixed(1)}" data-pct="${pct}">
    <circle class="bg" cx="32" cy="32" r="${r}"/>
    <circle class="fg" cx="32" cy="32" r="${r}" transform="rotate(-90 32 32)" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}"/>
    ${label ? `<text x="32" y="37" text-anchor="middle">${pct}</text>` : ""}</svg>`;
}
export function setRing(svg, pct) {
  const c = +svg.dataset.c;
  svg.dataset.pct = pct;
  svg.querySelector(".fg").style.strokeDashoffset = c * (1 - pct / 100);
  const t = svg.querySelector("text");
  if (t) t.textContent = pct;
}
export function paintRings(root) {
  root.querySelectorAll(".ringsvg").forEach(s => requestAnimationFrame(() => requestAnimationFrame(() => setRing(s, +s.dataset.pct))));
}

export const ART = {
  java: `<svg viewBox="0 0 300 124" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-width="2" opacity=".55"><path d="M54 24c-18 0-12 22-26 26 14 4 8 26 26 26M246 24c18 0 12 22 26 26-14 4-8 26-26 26" stroke-width="5" stroke-linecap="round"/><path d="M104 40h92M104 62h64M104 84h80" stroke-linecap="round" stroke-width="6" opacity=".7"/></svg>`,
  patterns: `<svg viewBox="0 0 300 124" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-width="2" opacity=".6"><path d="M60 62L150 24M60 62L150 100M150 24L240 62M150 100L240 62M150 24V100" /><g fill="#fff" stroke="none"><circle cx="60" cy="62" r="9"/><circle cx="150" cy="24" r="9"/><circle cx="150" cy="100" r="9"/><circle cx="240" cy="62" r="9"/></g></svg>`,
  interview: `<svg viewBox="0 0 300 124" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-width="2" opacity=".6"><rect x="64" y="22" width="172" height="80" rx="10" stroke-width="4"/><path d="M84 46h22M84 62h22M84 78h22" stroke-width="5" stroke-linecap="round"/><path d="M122 46h86M122 62h60M122 78h74" stroke-width="5" stroke-linecap="round" opacity=".6"/></svg>`,
};

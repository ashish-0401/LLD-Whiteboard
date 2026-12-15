import { getMeta, getGuide, esc } from "./content.js";
import { store } from "./store.js";
import { renderGuide, teardownGuide } from "./guide.js";
import { initSearch } from "./search.js";
import { mountPain } from "./pain.js";
import { mountTracker, trackerSummary } from "./tracker.js";
import { initFx, countUp, reveal, touchStreak, ringSvg, paintRings, ART } from "./fx.js";

const view = document.getElementById("view");
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- theme ----------
document.getElementById("theme-toggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  store.set("theme", next);
});

// ---------- shared pieces ----------
function loadError(el, err) {
  document.title = "Could not load | Whiteboard";
  el.innerHTML = `<div class="wrap page"><div class="empty">
    <h1>The notes did not load</h1>
    <p>The browser could not fetch a content file (${esc(err?.message || "network error")}). Check the connection and reload.</p>
    <details><summary>Technical details</summary><pre style="white-space:pre-wrap;font-size:12px;color:var(--muted)">${esc(`${location.href}\n${navigator.userAgent}\n${err?.stack || ""}`)}</pre></details>
    <p><a class="btn" href="#/">Back to home</a></p></div></div>`;
}

function notFound(el, message) {
  document.title = "Not found | Whiteboard";
  el.innerHTML = `<div class="wrap page"><div class="empty">
    <h1>That page does not exist</h1>
    <p>${esc(message || "The link may be old or mistyped.")}</p>
    <p><a class="btn primary" href="#/">Go to the library</a></p></div></div>`;
}

const doneCount = (g, guide) => store.get(`done:${g.id}`, []).filter(s => guide?.sections.some(x => x.slug === s)).length;

function guideCard(g, guide) {
  const total = guide?.sections.length ?? 0;
  const done = doneCount(g, guide);
  const pct = total ? Math.round(done / total * 100) : 0;
  return `<a class="gcard fx-card tilt rv theme-${g.category}" href="#/g/${g.id}">
    <div class="gart">${ART[g.category] || ""}<span class="ring">${ringSvg(pct, 64)}</span></div>
    <div class="gbody">
      <h4>${esc(g.title)}</h4>
      <p>${esc(g.subtitle)}</p>
      <div class="gmeta"><span><b>${done}</b> of ${total} sections read</span><span>${esc(g.updated)}</span></div>
    </div></a>`;
}

function plannedCard(p) {
  return `<div class="gcard planned rv theme-${p.category}">
    <div class="gart"></div>
    <div class="gbody"><h4>${esc(p.title)}</h4><p>${esc(p.subtitle)}</p><div class="gmeta"><span class="pill">Planned</span></div></div></div>`;
}

function libraryFor(meta, cats, guides, { heads = true } = {}) {
  return cats.map(c => {
    const gs = meta.guides.filter(g => g.category === c.id);
    const planned = meta.planned.filter(p => p.category === c.id);
    return `<section class="cat">
      ${heads ? `<div class="cat-head rv"><h3>${esc(c.title)}</h3><a href="#/c/${c.id}">Open category</a></div><p class="cat-blurb rv">${esc(c.blurb)}</p>` : ""}
      <div class="cards">${gs.map(g => guideCard(g, guides[g.id])).join("")}${planned.map(plannedCard).join("")}</div>
    </section>`;
  }).join("");
}

async function loadAll(meta) {
  const out = {};
  await Promise.all(meta.guides.map(async g => { out[g.id] = await getGuide(g.id).catch(() => null); }));
  return out;
}

// ---------- views ----------
async function homeView() {
  teardownGuide();
  document.title = "Whiteboard | Study notes for design interviews";
  const meta = await getMeta();
  const [guides, sum] = await Promise.all([loadAll(meta), trackerSummary()]);
  const last = store.get("last", null);
  const streak = touchStreak();
  const secTotal = Object.values(guides).reduce((n, g) => n + (g?.sections.length ?? 0), 0);
  const secDone = meta.guides.reduce((n, g) => n + doneCount(g, guides[g.id]), 0);
  const started = sum.total - sum.counts[0];
  const patterns = ["Strategy", "Observer", "State", "Factory", "Singleton", "Builder", "Decorator", "Command", "Chain of Responsibility", "Adapter", "Facade", "Composite"];
  const word = "What hurts?";

  view.innerHTML = `
    <section class="hero"><div class="wrap hero-grid">
      <div>
        <h1 aria-label="${word}">${word.split(" ").map((w, wi, arr) => `<span class="w" aria-hidden="true">${[...w].map((c, i) => `<span class="ch" style="--i:${i + arr.slice(0, wi).join(" ").length}">${c}</span>`).join("")}</span>`).join(" ")}</h1>
        <p class="lede">Pick the pain you recognize. The design pattern is the fix.</p>
        <div id="pains"></div>
      </div>
      <div class="stage" id="stage" aria-label="Before and after code"></div>
    </div></section>
    <div class="marquee" aria-hidden="true"><div class="marquee-track">${[...patterns, ...patterns, ...patterns, ...patterns].map(p => `<span>${p}</span>`).join("")}</div></div>
    <div class="wrap">
      <div class="block">
        ${last ? `<a class="continue fx-card rv" href="#/g/${last.guide}/${last.section}"><div><b>Continue reading</b><br><span>${esc(last.guideTitle)}: ${esc(last.title)}</span></div><span class="go">Resume</span></a>` : ""}
        <div class="stats" style="margin-top:${last ? 18 : 0}px">
          <div class="stat glass fx-card rv"><b data-n="${secDone}">0</b><span>of ${secTotal} sections read</span></div>
          <div class="stat glass fx-card rv"><b data-n="${started}">0</b><span>of ${sum.total} problems started</span></div>
          <div class="stat glass fx-card rv"><b data-n="${sum.counts[3]}">0</b><span>problems redone cold</span></div>
          <div class="stat glass fx-card rv"><b data-n="${streak}">0</b><span>${streak === 1 ? "day" : "days"} in a row</span></div>
        </div>
      </div>
      <div class="block" style="padding-top:34px">${libraryFor(meta, meta.categories, guides)}</div>
      <div class="block" style="padding-bottom:80px">
        <div class="teaser fx-card rv"><div>
          <h3>Problem tracker</h3>
          <p>${sum.counts[3]} of ${sum.total} problems redone cold. Track each one from a blind attempt to a clean second run.</p>
          <div class="dots" role="img" aria-label="Status of ${sum.total} problems">${sum.rows.map(r => `<span class="dot" data-s="${r.s}" title="${esc(r.title)}"></span>`).join("")}</div>
        </div><a class="btn primary" href="#/tracker">Open tracker</a></div>
      </div>
    </div>`;
  mountPain(view.querySelector("#pains"));
  view.querySelectorAll(".stat b").forEach(b => countUp(b, +b.dataset.n));
  paintRings(view);
  reveal(view);
}

async function categoryView(id) {
  teardownGuide();
  const meta = await getMeta();
  const cat = meta.categories.find(c => c.id === id);
  if (!cat) return notFound(view);
  document.title = `${cat.title} | Whiteboard`;
  const guides = await loadAll(meta);
  view.innerHTML = `<div class="wrap page">
    <div class="crumbs"><a href="#/">Home</a><i>/</i><span>${esc(cat.title)}</span></div>
    <h1 class="section-title">${esc(cat.title)}</h1>
    <p class="section-sub">${esc(cat.blurb)}</p>
    ${libraryFor(meta, [cat], guides, { heads: false })}
  </div>`;
  paintRings(view);
  reveal(view);
}

async function trackerView() {
  teardownGuide();
  document.title = "Problem tracker | Whiteboard";
  view.innerHTML = `<div class="wrap page">
    <div class="crumbs"><a href="#/">Home</a><i>/</i><span>Tracker</span></div>
    <h1 class="section-title">Problem tracker</h1>
    <p class="section-sub">Blind attempt first, then review against the guide, then redo it cold. Switch to the board to drag problems between stages.</p>
    <div id="tracker-full"></div></div>`;
  await mountTracker(view.querySelector("#tracker-full"));
}

// ---------- router ----------
let navId = 0;
let prevKey = null;
async function run(parts, id) {
  document.body.classList.remove("drawer");
  document.querySelectorAll(".topnav a").forEach(a => {
    const on = (a.dataset.nav === "tracker") === (parts[0] === "tracker") && (a.dataset.nav === "tracker" || !parts[0]);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  try {
    if (!parts.length) { await homeView(); window.scrollTo({ top: 0, behavior: "instant" }); }
    else if (parts[0] === "c" && parts[1]) { await categoryView(parts[1]); window.scrollTo({ top: 0, behavior: "instant" }); }
    else if (parts[0] === "g" && parts[1]) await renderGuide(view, parts, { notFound, loadError });
    else if (parts[0] === "tracker") { await trackerView(); window.scrollTo({ top: 0, behavior: "instant" }); }
    else { teardownGuide(); notFound(view); }
  } catch (err) {
    if (id === navId) { teardownGuide(); loadError(view, err); }
  }
}

async function route() {
  const id = ++navId;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const key = parts[0] === "g" ? parts.slice(0, 3).join("/") : parts.join("/");
  const sameSpot = key === prevKey;
  prevKey = key;
  if (document.startViewTransition && !reduce() && !sameSpot && id > 1) {
    try {
      const vt = document.startViewTransition(() => run(parts, id));
      vt.ready.catch(() => {}); vt.finished.catch(() => {});
      await vt.updateCallbackDone;
    } catch { /* transition skipped */ }
  } else {
    await run(parts, id);
  }
}

// ---------- chrome ----------
document.getElementById("menu-toggle").addEventListener("click", () => document.body.classList.toggle("drawer"));
document.addEventListener("click", async e => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  const text = btn.closest(".codeblock").querySelector("pre").innerText;
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  btn.textContent = "Copied";
  btn.classList.add("ok");
  setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("ok"); }, 1400);
});

addEventListener("hashchange", route);
initFx();
initSearch();
route();

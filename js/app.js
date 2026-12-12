import { getMeta, getGuide, esc } from "./content.js";
import { store, toast } from "./store.js";
import { renderGuide, teardownGuide } from "./guide.js";
import { initSearch } from "./search.js";
import { mountPain } from "./pain.js";
import { mountTracker, trackerSummary } from "./tracker.js";

const view = document.getElementById("view");

// ---------- theme ----------
function applyTheme(t) { document.documentElement.dataset.theme = t; }
document.getElementById("theme-toggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(next);
  store.set("theme", next);
});

// ---------- shared pieces ----------
function loadError(el, err) {
  document.title = "Could not load | Whiteboard";
  const offline = false;
  el.innerHTML = `<div class="wrap page"><div class="empty">
    <h1>The notes did not load</h1>
    <p>${offline
      ? `This site reads its notes with <code>fetch</code>, and browsers block that on files opened directly. In the project folder run <code>python3 -m http.server</code> and open <code>http://localhost:8000</code>. On GitHub Pages this works as is.`
      : `The browser could not fetch a content file (${esc(err?.message || "network error")}). Check the connection and reload.`}</p>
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

function guideRow(g, progress) {
  const pct = progress.total ? Math.round(progress.done / progress.total * 100) : 0;
  return `<a class="row" href="#/g/${g.id}">
    <div><h4>${esc(g.title)}</h4><p>${esc(g.subtitle)}</p></div>
    <div class="meter" data-guide="${g.id}">
      <div class="meter-label"><span>${progress.total ? `${progress.done} of ${progress.total} read` : "Not opened yet"}</span><span>${pct}%</span></div>
      <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
    </div></a>`;
}

function plannedRow(p) {
  return `<div class="row planned"><div><h4>${esc(p.title)}</h4><p>${esc(p.subtitle)}</p></div><span class="pill">Planned</span></div>`;
}

function libraryFor(meta, cats) {
  if (!Array.isArray(cats) || !Array.isArray(meta.guides)) {
    throw new Error("guides.json has an unexpected shape: keys are " + Object.keys(meta || {}).join(", "));
  }
  return cats.map(c => {
    const guides = meta.guides.filter(g => g.category === c.id);
    const planned = meta.planned.filter(p => p.category === c.id);
    return `<section class="cat">
      <div class="cat-head"><h3>${esc(c.title)}</h3><a href="#/c/${c.id}">Open category</a></div>
      <p class="cat-blurb">${esc(c.blurb)}</p>
      <div class="rows">${guides.map(g => guideRow(g, { done: store.get(`done:${g.id}`, []).length, total: store.get(`count:${g.id}`, 0) })).join("")}${planned.map(plannedRow).join("")}</div>
    </section>`;
  }).join("");
}

// meters need section counts, which come from the loaded guides
function fillMeters(meta, root) {
  meta.guides.forEach(async g => {
    const guide = await getGuide(g.id).catch(() => null);
    if (!guide) return;
    store.set(`count:${g.id}`, guide.sections.length);
    const m = root.querySelector(`.meter[data-guide="${g.id}"]`);
    if (!m) return;
    const done = store.get(`done:${g.id}`, []).filter(s => guide.sections.some(x => x.slug === s)).length;
    const pct = Math.round(done / guide.sections.length * 100);
    m.querySelector(".meter-label").innerHTML = `<span>${done} of ${guide.sections.length} read</span><span>${pct}%</span>`;
    m.querySelector(".meter-fill").style.width = pct + "%";
  });
}

// ---------- views ----------
async function homeView() {
  teardownGuide();
  document.title = "Whiteboard | Study notes for design interviews";
  const meta = await getMeta();
  const last = store.get("last", null);
  view.innerHTML = `
    <section class="hero"><div class="wrap hero-grid">
      <div>
        <h1>What hurts?</h1>
        <p class="lede">Pick the pain you recognize. The design pattern is the fix.</p>
        <div id="pains"></div>
      </div>
      <div class="stage" id="stage" aria-label="Before and after code"></div>
    </div></section>
    <div class="wrap">
      <div class="block" id="library">
        ${last ? `<a class="continue" href="#/g/${last.guide}/${last.section}"><div><b>Continue reading</b><br><span>${esc(last.guideTitle)}: ${esc(last.title)}</span></div><span class="go">Resume</span></a>` : ""}
      </div>
      <div class="block" style="padding-top:20px">${libraryFor(meta, meta.categories)}</div>
      <div class="block" id="tracker-teaser" style="padding-bottom:70px"></div>
    </div>`;
  mountPain(view.querySelector("#pains"));
  fillMeters(meta, view);
  const sum = await trackerSummary();
  view.querySelector("#tracker-teaser").innerHTML = `
    <div class="teaser"><div>
      <h3>Problem tracker</h3>
      <p>${sum.counts[3]} of ${sum.total} problems redone cold. Track each one from a blind attempt to a clean second run.</p>
      <div class="dots" role="img" aria-label="Status of ${sum.total} problems">${sum.rows.map(r => `<span class="dot" data-s="${r.s}" title="${esc(r.title)}"></span>`).join("")}</div>
    </div><a class="btn primary" href="#/tracker">Open tracker</a></div>`;
}

async function categoryView(id) {
  teardownGuide();
  const meta = await getMeta();
  const cat = meta.categories.find(c => c.id === id);
  if (!cat) return notFound(view);
  document.title = `${cat.title} | Whiteboard`;
  view.innerHTML = `<div class="wrap page">
    <div class="crumbs"><a href="#/">Home</a><i>/</i><span>${esc(cat.title)}</span></div>
    <h1 class="section-title">${esc(cat.title)}</h1>
    <p class="section-sub">${esc(cat.blurb)}</p>
    ${libraryFor(meta, [cat]).replace(/<div class="cat-head">.*?<\/div>\s*<p class="cat-blurb">.*?<\/p>/s, "")}
  </div>`;
  fillMeters(meta, view);
}

async function trackerView() {
  teardownGuide();
  document.title = "Problem tracker | Whiteboard";
  view.innerHTML = `<div class="wrap page">
    <div class="crumbs"><a href="#/">Home</a><i>/</i><span>Tracker</span></div>
    <h1 class="section-title">Problem tracker</h1>
    <p class="section-sub">Blind attempt first, then review against the guide, then redo it cold. Change the status as you go and score each run out of 10.</p>
    <div id="tracker-full"></div></div>`;
  await mountTracker(view.querySelector("#tracker-full"));
}

// ---------- router ----------
let navId = 0;
async function route() {
  const id = ++navId;
  document.body.classList.remove("drawer");
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  document.querySelectorAll(".topnav a").forEach(a => {
    const on = (a.dataset.nav === "tracker") === (parts[0] === "tracker") && (a.dataset.nav === "tracker" || !parts[0]);
    a.toggleAttribute("aria-current", on);
    if (on) a.setAttribute("aria-current", "page");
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

// ---------- chrome ----------
document.getElementById("menu-toggle").addEventListener("click", () => document.body.classList.toggle("drawer"));
document.addEventListener("click", async e => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  const text = btn.parentElement.querySelector("pre").innerText;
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
initSearch();
route();

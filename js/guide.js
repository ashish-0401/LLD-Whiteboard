import { getMeta, getGuide, renderMarkdown, esc } from "./content.js";
import { store, toast } from "./store.js";
import { mountTracker } from "./tracker.js";
import { burstAt, reveal, ringSvg, setRing, paintRings, ART } from "./fx.js";

const CHECK = `<span class="check"><svg viewBox="0 0 12 12" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5"/></svg></span>`;
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let mounted = null;   // { id, section }
let cleanup = [];

function addCleanup(fn) { cleanup.push(fn); }
export function teardownGuide() {
  cleanup.forEach(fn => { try { fn(); } catch { /* ignore */ } });
  cleanup = [];
  mounted = null;
  document.body.classList.remove("is-guide", "drawer");
  document.getElementById("progress").style.width = "0";
}

const doneKey = id => `done:${id}`;
const getDone = id => new Set(store.get(doneKey(id), []));

function scrollToAnchor(anchor) {
  const el = anchor && document.getElementById(anchor);
  if (el) {
    requestAnimationFrame(() => setTimeout(() => el.scrollIntoView({ block: "start" }), 30));
    return true;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  return false;
}

export async function renderGuide(view, route, { notFound, loadError }) {
  const [, id, sectionSlug, anchor] = route;

  if (mounted && mounted.id === id && mounted.section === (sectionSlug || mounted.section) && sectionSlug) {
    scrollToAnchor(anchor);
    return;
  }

  let meta, guide;
  try {
    meta = await getMeta();
    guide = await getGuide(id);
  } catch (err) {
    teardownGuide();
    return loadError(view, err);
  }
  if (!guide) { teardownGuide(); return notFound(view); }

  const last = store.get("last", null);
  let idx = guide.sections.findIndex(s => s.slug === sectionSlug);
  if (idx < 0 && sectionSlug) { teardownGuide(); return notFound(view, `The guide "${guide.title}" has no section called "${sectionSlug}".`); }
  if (idx < 0) idx = Math.max(0, guide.sections.findIndex(s => last && last.guide === id && s.slug === last.section));
  const section = guide.sections[idx];
  if (!sectionSlug) history.replaceState(null, "", `#/g/${id}/${section.slug}`);

  teardownGuide();
  mounted = { id, section: section.slug };
  document.body.classList.add("is-guide");
  store.set("last", { guide: id, section: section.slug, title: section.title, guideTitle: guide.title });
  document.title = `${section.title} | ${guide.title} | Whiteboard`;

  const cat = meta.categories.find(c => c.id === guide.category);
  const done = getDone(id);
  const words = guide.sections.reduce((n, x) => n + x.md.split(/\s+/).length, 0);
  const minutes = Math.max(1, Math.round(words / 220));
  const prev = guide.sections[idx - 1];
  const next = guide.sections[idx + 1];

  view.innerHTML = `
    <div class="guide">
      <nav class="rail" aria-label="Sections of ${esc(guide.title)}">
        <div class="rail-head">${ringSvg(Math.round(done.size / guide.sections.length * 100), 50)}<div><h2>${esc(guide.title)}</h2><p class="rail-sub"></p></div></div>
        <ol>${guide.sections.map(s => `
          <li class="${done.has(s.slug) ? "is-done" : ""}" data-slug="${s.slug}">
            <a href="#/g/${id}/${s.slug}" ${s.slug === section.slug ? 'aria-current="true"' : ""}>${CHECK}<span>${esc(s.title)}</span></a>
          </li>`).join("")}</ol>
      </nav>
      <div class="scrim" data-close-drawer></div>
      <article class="article">
        <div class="crumbs"><a href="#/">Home</a><i>/</i><a href="#/c/${cat.id}">${esc(cat.title)}</a><i>/</i><span>${esc(guide.title)}</span></div>
        <header class="banner theme-${cat.id} ${idx === 0 ? "" : "compact"}">
          ${(ART[cat.id] || "").replace("<svg ", '<svg class="art" ')}
          <h1>${esc(guide.title)}</h1>
          <p>${esc(guide.subtitle)}</p>
          <div class="chips"><span>${guide.sections.length} sections</span><span>About ${minutes} min to read</span><span>Updated ${esc(guide.updated)}</span></div>
        </header>
        <div class="section-body prose" id="body">${renderMarkdown(section.md)}</div>
        <div id="sentinel"></div>
        <div class="section-foot">
          <div class="foot-actions">
            <button class="btn done-btn" type="button" id="done-btn" aria-pressed="${done.has(section.slug)}"></button>
            <span class="rail-sub" id="foot-note" style="margin:0;color:var(--muted);font-size:14px"></span>
          </div>
          <div class="pager">
            ${prev ? `<a href="#/g/${id}/${prev.slug}"><small>Previous</small><b>${esc(prev.title)}</b></a>` : `<span class="none"></span>`}
            ${next ? `<a href="#/g/${id}/${next.slug}"><small>Next</small><b>${esc(next.title)}</b></a>` : `<span class="none"></span>`}
          </div>
        </div>
      </article>
      <aside class="toc" aria-label="On this page"></aside>
    </div>`;

  const body = view.querySelector("#body");
  hydrate(body, { id, section });
  [...body.children].forEach(c => c.classList.add("rv"));
  reveal(body);
  paintRings(view);
  buildToc(view, body);
  wireDone(view, guide, section, done);
  wireDrawer(view);
  wireProgress(view);
  scrollToAnchor(anchor);
}

function updateRailSub(view, guide, done) {
  view.querySelector(".rail-sub").textContent = `${done.size} of ${guide.sections.length} sections read`;
  const ring = view.querySelector(".rail .ringsvg");
  if (ring) setRing(ring, Math.round(done.size / guide.sections.length * 100));
  view.querySelector("#foot-note").textContent = "";
}

function wireDone(view, guide, section, done) {
  const btn = view.querySelector("#done-btn");
  const paint = () => {
    const on = done.has(section.slug);
    btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? "Marked as read" : "Mark section as read";
    view.querySelector(`.rail li[data-slug="${CSS.escape(section.slug)}"]`)?.classList.toggle("is-done", on);
    updateRailSub(view, guide, done);
  };
  const set = (on, quiet) => {
    if (on === done.has(section.slug)) return;
    on ? done.add(section.slug) : done.delete(section.slug);
    store.set(doneKey(guide.id), [...done]);
    paint();
    if (!quiet) toast(on ? "Marked as read" : "Marked as unread");
  };
  paint();
  btn.addEventListener("click", () => { const turningOn = !done.has(section.slug); set(turningOn); if (turningOn) burstAt(btn, 24); });

  // Reaching the end of a section after actually scrolling counts as read.
  let scrolled = false;
  const onScroll = () => { if (scrollY > 160) scrolled = true; };
  addEventListener("scroll", onScroll, { passive: true });
  const io = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && scrolled) set(true, false);
  }, { rootMargin: "0px 0px -10% 0px" });
  io.observe(view.querySelector("#sentinel"));
  addCleanup(() => { removeEventListener("scroll", onScroll); io.disconnect(); });
}

function wireDrawer(view) {
  const close = () => document.body.classList.remove("drawer");
  view.querySelector("[data-close-drawer]").addEventListener("click", close);
  view.querySelector(".rail").addEventListener("click", e => { if (e.target.closest("a")) close(); });
}

function wireProgress(view) {
  const bar = document.getElementById("progress");
  const article = view.querySelector("#body");
  const update = () => {
    const r = article.getBoundingClientRect();
    const total = r.height - innerHeight * 0.6;
    bar.style.width = total <= 0 ? "100%" : Math.min(100, Math.max(0, (-r.top / total) * 100)) + "%";
  };
  addEventListener("scroll", update, { passive: true });
  update();
  addCleanup(() => removeEventListener("scroll", update));
}

function buildToc(view, body) {
  const toc = view.querySelector(".toc");
  const heads = [...body.querySelectorAll("h3[id]")];
  if (heads.length < 2) { toc.remove(); return; }
  const { id, section } = mounted;
  toc.innerHTML = `<h3>On this page</h3><ul>${heads.map(h => `<li><a href="#/g/${id}/${section}/${h.id}" data-id="${h.id}">${h.innerHTML.replace(/<[^>]+>/g, "")}</a></li>`).join("")}</ul>`;
  const links = new Map([...toc.querySelectorAll("a")].map(a => [a.dataset.id, a]));
  const io = new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) {
      links.forEach(a => a.classList.remove("on"));
      links.get(en.target.id)?.classList.add("on");
    }
  }, { rootMargin: "-70px 0px -72% 0px" });
  heads.forEach(h => io.observe(h));
  addCleanup(() => io.disconnect());
}

// ---------- post processing of rendered markdown ----------
function hydrate(root, ctx) {
  // tables scroll on their own instead of the page
  root.querySelectorAll("table").forEach(t => {
    const w = document.createElement("div");
    w.className = "table-wrap";
    t.replaceWith(w);
    w.append(t);
  });

  // Pain / Fix / Tell / Trap paragraphs and the one-line takeaway
  root.querySelectorAll("p").forEach(p => {
    const s = p.firstElementChild;
    if (!s || s.tagName !== "STRONG" || p.firstChild !== s) return;
    const t = s.textContent.trim();
    const beat = { "Pain.": "pain", "Pain": "pain", "Fix.": "fix", "Tell.": "tell", "Trap.": "trap" }[t];
    if (beat) p.classList.add("beat", `beat-${beat}`);
    else if (/^One line to remember:?$/i.test(t)) p.classList.add("key");
  });

  // toggles: wrap the body so the height can animate
  root.querySelectorAll("details").forEach(d => {
    const sum = d.querySelector(":scope > summary");
    const rest = [...d.childNodes].filter(n => n !== sum);
    const wrap = document.createElement("div");
    wrap.className = "d-body";
    rest.forEach(n => wrap.append(n));
    d.append(wrap);
    sum.addEventListener("click", e => { e.preventDefault(); toggle(d, sum); });
  });

  // checklists remember their state
  const ckKey = `chk:${ctx.id}:${ctx.section.slug}`;
  const state = store.get(ckKey, {});
  root.querySelectorAll('input[type="checkbox"]').forEach((c, i) => {
    c.disabled = false;
    c.checked = !!state[i];
    c.addEventListener("change", () => { state[i] = c.checked; store.set(ckKey, state); });
  });

  // diagrams are inlined so the page theme colours them
  root.querySelectorAll(".diagram[data-diagram]").forEach(async el => {
    const name = el.dataset.diagram;
    const fig = document.createElement("figure");
    fig.className = "diagram";
    try {
      const path = `assets/diagrams/${name}.svg`;
      const inline = location.protocol === "file:" && window.__WB ? window.__WB[path] : undefined;
      if (inline != null) fig.innerHTML = inline;
      else {
        const res = await fetch(path, { cache: "no-cache" });
        if (!res.ok) throw new Error(String(res.status));
        fig.innerHTML = await res.text();
      }
    } catch {
      fig.innerHTML = `<p class="diagram-fallback">${esc(el.dataset.label || "Diagram")} (diagram could not load)</p>`;
    }
    el.replaceWith(fig);
  });

  root.querySelectorAll('.widget[data-widget="tracker"]').forEach(el => mountTracker(el, { compact: true }));
}

function toggle(d, sum) {
  d._anim?.cancel();
  const quick = reduce();
  const opening = !d.open;
  const start = d.offsetHeight;
  let end;
  if (opening) { d.open = true; end = d.offsetHeight; }
  else end = sum.offsetHeight + 2;
  if (quick) { d.open = opening; return; }
  d.style.overflow = "hidden";
  d._anim = d.animate({ height: [start + "px", end + "px"] }, { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
  d._anim.onfinish = () => { d.open = opening; d.style.height = d.style.overflow = ""; d._anim = null; };
  d._anim.oncancel = () => { d.style.height = d.style.overflow = ""; };
}

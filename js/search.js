import { getMeta, getGuide, chunkSection, esc } from "./content.js";

let index = null;
let building = null;
let selected = 0;
let current = [];

async function buildIndex() {
  if (index) return index;
  building ??= (async () => {
    const meta = await getMeta();
    const entries = [];
    for (const g of meta.guides) {
      const guide = await getGuide(g.id);
      if (!guide) continue;
      for (const s of guide.sections) {
        for (const c of chunkSection(s)) {
          entries.push({
            guide: g.id, guideTitle: g.title, section: s.slug, sectionTitle: s.title,
            anchor: c.anchor, title: c.title, text: c.text,
            hay: (c.title + " " + s.title + " " + c.text).toLowerCase(), low: c.title.toLowerCase(),
          });
        }
      }
    }
    index = entries;
    return entries;
  })();
  return building;
}

const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function snippet(text, terms) {
  const low = text.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const k = low.indexOf(t);
    if (k >= 0 && (at < 0 || k < at)) at = k;
  }
  const start = Math.max(0, (at < 0 ? 0 : at) - 45);
  const piece = (start > 0 ? "..." : "") + text.slice(start, start + 170) + (start + 170 < text.length ? "..." : "");
  return mark(esc(piece), terms);
}
function mark(html, terms) {
  if (!terms.length) return html;
  return html.replace(new RegExp("(" + terms.map(t => reEsc(esc(t))).join("|") + ")", "gi"), "<mark>$1</mark>");
}

export function runSearch(entries, query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out = [];
  for (const e of entries) {
    if (!terms.every(t => e.hay.includes(t))) continue;
    let score = 0;
    for (const t of terms) {
      if (e.low.includes(t)) score += 8;
      let n = 0, p = -1;
      while (n < 5 && (p = e.hay.indexOf(t, p + 1)) >= 0) n++;
      score += n;
    }
    if (e.low.includes(query.toLowerCase())) score += 10;
    out.push({ e, score, terms });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 30);
}

function href(e) {
  return `#/g/${e.guide}/${e.section}` + (e.anchor ? `/${e.anchor}` : "");
}

function paint(box, results, query) {
  current = results;
  selected = 0;
  if (!query.trim()) {
    box.innerHTML = `<div class="palette-empty">Type a word like <b>observer</b>, <b>static</b> or <b>parking lot</b>.</div>`;
    return;
  }
  if (!results.length) {
    box.innerHTML = `<div class="palette-empty">Nothing matches "${esc(query)}". Try fewer or shorter words.</div>`;
    return;
  }
  box.innerHTML = results.map((r, i) => `
    <a class="result" role="option" id="res-${i}" aria-selected="${i === 0}" href="${href(r.e)}">
      <span class="where">${esc(r.e.guideTitle)} / ${esc(r.e.sectionTitle)}</span>
      <b class="t">${mark(esc(r.e.title), r.terms)}</b>
      <span class="snip">${snippet(r.e.text, r.terms)}</span>
    </a>`).join("");
}

function select(box, i) {
  const items = box.querySelectorAll(".result");
  if (!items.length) return;
  selected = (i + items.length) % items.length;
  items.forEach((el, n) => el.setAttribute("aria-selected", String(n === selected)));
  items[selected].scrollIntoView({ block: "nearest" });
}

export function initSearch() {
  const pal = document.getElementById("palette");
  const input = pal.querySelector("input");
  const box = pal.querySelector(".results");
  let entries = null;
  let timer;

  const close = () => { pal.classList.remove("open"); document.body.style.overflow = ""; };
  const open = async () => {
    pal.classList.add("open");
    document.body.style.overflow = "hidden";
    input.value = "";
    paint(box, [], "");
    input.focus();
    try {
      entries = await buildIndex();
      if (input.value) paint(box, runSearch(entries, input.value), input.value);
    } catch {
      box.innerHTML = `<div class="palette-empty">Search could not load the notes. Check that the site is served over http.</div>`;
    }
  };

  document.getElementById("search-open").addEventListener("click", open);
  pal.addEventListener("click", e => { if (e.target === pal) close(); });
  box.addEventListener("click", e => { if (e.target.closest(".result")) close(); });
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => entries && paint(box, runSearch(entries, input.value), input.value), 60);
  });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); select(box, selected + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select(box, selected - 1); }
    else if (e.key === "Enter" && current[selected]) { location.hash = href(current[selected].e); close(); }
  });
  document.addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    if (e.key === "Escape" && pal.classList.contains("open")) close();
    else if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
      e.preventDefault();
      open();
    }
  });
}

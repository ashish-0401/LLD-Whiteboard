// Loads guide files, splits them into sections at runtime and renders markdown.
import { store } from "./store.js";

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const slugify = s => String(s).toLowerCase().replace(/<[^>]*>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// On file:// browsers block fetch, so content is read from content/bundle.js instead.
// On http(s) the live files are fetched, so edits show up without rebuilding.
async function fetchOk(path, as) {
  const inline = location.protocol === "file:" && window.__WB ? window.__WB[path] : undefined;
  if (inline != null) return as === "json" ? JSON.parse(inline) : inline;
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return as === "json" ? res.json() : res.text();
}

let metaPromise;
export const getMeta = () => (metaPromise ??= fetchOk("content/guides.json", "json"));

const jsonCache = new Map();
export function getJSON(path) {
  if (!jsonCache.has(path)) jsonCache.set(path, fetchOk(path, "json"));
  return jsonCache.get(path);
}

const guideCache = new Map();
export function getGuide(id) {
  if (!guideCache.has(id)) {
    guideCache.set(id, (async () => {
      const meta = await getMeta();
      const entry = meta.guides.find(g => g.id === id);
      if (!entry) return null;
      const md = await fetchOk(entry.file);
      return { ...entry, sections: splitSections(md) };
    })());
    guideCache.get(id).catch(() => guideCache.delete(id));
  }
  return guideCache.get(id);
}

// Section = everything under one "## " heading. Text before the first heading
// is kept and placed under that first heading.
function splitSections(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const intro = [];
  const sections = [];
  let cur = null;
  let fence = false;
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && line.match(/^## (.+)$/);
    if (m) {
      const title = m[1].trim().replace(/`/g, "");
      const num = title.match(/^(\d+)\.\s/);
      cur = { title, slug: num ? num[1] : slugify(title), lines: [line] };
      sections.push(cur);
    } else if (cur) {
      cur.lines.push(line);
    } else {
      intro.push(line);
    }
  }
  const introText = intro.join("\n").trim();
  if (introText && sections[0]) sections[0].lines.splice(1, 0, "", introText);
  return sections.map(s => ({ title: s.title, slug: s.slug, md: s.lines.join("\n") }));
}

// ---- markdown rendering ----
let seen = new Set();
function uniqueId(base) {
  let id = base || "section";
  let n = 2;
  while (seen.has(id)) id = `${base}-${n++}`;
  seen.add(id);
  return id;
}

function highlight(code, lang) {
  const l = (lang || "").split(/\s+/)[0];
  if (window.hljs && l && window.hljs.getLanguage(l)) {
    try { return { html: window.hljs.highlight(code, { language: l, ignoreIllegals: true }).value, lang: l }; } catch { /* fall through */ }
  }
  return { html: esc(code), lang: "plain" };
}
export { highlight };

let configured = false;
function configure() {
  if (configured) return;
  configured = true;
  window.marked.use({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const inner = this.parser.parseInline(tokens);
        if (depth === 3) return `<h3 id="${uniqueId(slugify(text))}">${inner}</h3>\n`;
        return `<h${depth}>${inner}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const { html, lang: l } = highlight(text.replace(/\n$/, ""), lang);
        return `<div class="codeblock"><div class="cb-bar"><i></i><i></i><i></i><span>${l === "plain" ? "text" : l}</span><button class="copy" type="button" aria-label="Copy code">Copy</button></div><pre><code class="hljs language-${l}">${html}</code></pre></div>\n`;
      },
    },
  });
}

export function renderMarkdown(md) {
  configure();
  seen = new Set();
  return window.marked.parse(md);
}

// ---- plain text for search ----
export function plainText(md) {
  return md
    .replace(/<[^>]+>/g, " ")
    .replace(/```[a-z]*\n?/gi, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Chunks of a section, split at "### " headings, for search results that land on the exact spot.
export function chunkSection(section) {
  const chunks = [];
  let cur = { title: section.title, anchor: null, lines: [] };
  let fence = false;
  seen = new Set();
  for (const line of section.md.split("\n")) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && line.match(/^### (.+)$/);
    if (m) {
      chunks.push(cur);
      cur = { title: m[1].trim().replace(/`/g, ""), anchor: uniqueId(slugify(m[1])), lines: [] };
    } else if (!(!fence && /^## /.test(line))) {
      cur.lines.push(line);
    }
  }
  chunks.push(cur);
  return chunks.map(c => ({ title: c.title, anchor: c.anchor, text: plainText(c.lines.join("\n")) })).filter(c => c.text || c.anchor);
}

export function lastPosition() { return store.get("last", null); }

import { getJSON, esc } from "./content.js";
import { store, toast } from "./store.js";
import { burstAt, burst } from "./fx.js";

const KEY = "tracker";
const load = () => store.get(KEY, {});

export async function trackerSummary() {
  const data = await getJSON("content/tracker.json");
  const saved = load();
  const counts = [0, 0, 0, 0];
  const rows = data.problems.map(p => {
    const s = Math.max(0, data.statuses.indexOf(saved[p.id]?.status ?? data.statuses[0]));
    counts[s]++;
    return { ...p, s };
  });
  return { data, rows, counts, total: rows.length };
}

// compact: small version for inside a guide. Full: the tracker page with notes, filters and backup.
export async function mountTracker(el, { compact = false } = {}) {
  const data = await getJSON("content/tracker.json");
  let level = 0;
  const saved = load();
  const persist = () => store.set(KEY, saved);
  const entry = id => (saved[id] ??= { status: data.statuses[0], score: "", notes: "" });
  const sIdx = id => Math.max(0, data.statuses.indexOf(entry(id).status));

  el.innerHTML = `<div class="tracker ${compact ? "compact" : ""}">
    <div class="tracker-top"></div>
    ${compact ? "" : `<div class="tracker-tools" role="group" aria-label="Filter by level">
      ${["All levels", "Level 1", "Level 2", "Level 3"].map((t, i) => `<button class="chip" type="button" data-level="${i}" aria-pressed="${i === 0}">${t}</button>`).join("")}
      <span class="view-toggle" role="group" aria-label="View">
        <button class="chip" type="button" data-view="table" aria-pressed="true">Table</button>
        <button class="chip" type="button" data-view="board" aria-pressed="false">Board</button>
      </span>
    </div>`}
    ${compact ? "" : `<div class="board" aria-label="Board of problems by status"></div>`}
    <div class="tbl" style="overflow-x:auto"><table>
      <thead><tr><th>Level</th><th>Problem</th><th class="time-col">Time</th><th>Status</th><th>Score</th>${compact ? "" : `<th class="notes-col">Notes</th>`}</tr></thead>
      <tbody></tbody>
    </table></div>
    ${compact
      ? `<div class="tracker-note">Saved in this browser. <a href="#/tracker">Open the full tracker</a> for notes and backup.</div>`
      : `<div class="tracker-foot">
          <button class="btn small" type="button" data-act="export">Export backup</button>
          <button class="btn small" type="button" data-act="import">Import backup</button>
          <button class="btn small danger" type="button" data-act="reset">Reset all</button>
          <input type="file" accept="application/json" hidden>
        </div>
        <div class="tracker-note">Progress lives in this browser only. Export a backup before you clear site data or switch devices, then import it on the other side.</div>`}
  </div>`;

  const body = el.querySelector("tbody");
  const top = el.querySelector(".tracker-top");

  function paintTop() {
    const counts = [0, 0, 0, 0];
    data.problems.forEach(p => counts[sIdx(p.id)]++);
    const n = data.problems.length;
    top.innerHTML = `
      <div class="count"><b>${counts[3]}</b>of ${n} redone cold</div>
      <div class="stack" role="img" aria-label="${counts[1]} blind attempts, ${counts[2]} reviewed, ${counts[3]} redone cold">
        <i class="s3" style="width:${counts[3] / n * 100}%"></i>
        <i class="s2" style="width:${counts[2] / n * 100}%"></i>
        <i class="s1" style="width:${counts[1] / n * 100}%"></i>
      </div>
      <div class="count">${counts[1] + counts[2] + counts[3]} started</div>`;
  }

  const board = el.querySelector(".board");
  function paintBoard() {
    if (!board) return;
    const list = data.problems.filter(p => !level || p.level === level);
    board.innerHTML = data.statuses.map((st, si) => {
      const cards = list.filter(p => sIdx(p.id) === si);
      return `<div class="col" data-s="${si}"><h4>${st}<span>${cards.length}</span></h4>${cards.map(p => `
        <div class="kcard" draggable="true" data-id="${p.id}">
          <b>${esc(p.title)}</b><small>${esc(p.patterns)}</small>
          <div class="kb"><span>Level ${p.level}, ${esc(p.time)}</span>${si < 3 ? `<button type="button" data-move="${p.id}" aria-label="Move ${esc(p.title)} to ${data.statuses[si + 1]}">Move on</button>` : ""}</div>
        </div>`).join("")}</div>`;
    }).join("");
  }
  function setStatus(id, status, at) {
    entry(id).status = status;
    persist();
    paintTop(); paintRows(); paintBoard();
    if (status === data.statuses[3]) { at ? burst(at.x, at.y, 30) : null; toast("Redone cold. Nice."); }
  }

  function paintRows() {
    const list = data.problems.filter(p => !level || p.level === level);
    body.innerHTML = list.map(p => {
      const e = entry(p.id);
      const si = sIdx(p.id);
      return `<tr data-id="${p.id}">
        <td class="lvl">Level ${p.level}</td>
        <td class="name"><a href="#/g/lld-interview-plan/${p.section}/${p.anchor}">${esc(p.title)}</a><small>${esc(p.patterns)}</small></td>
        <td class="lvl time-col">${esc(p.time)}</td>
        <td><select aria-label="Status of ${esc(p.title)}" data-s="${si}">${data.statuses.map(s => `<option ${s === e.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
        <td><input type="number" min="1" max="10" step="1" inputmode="numeric" aria-label="Score out of 10 for ${esc(p.title)}" value="${esc(e.score)}" placeholder="/10"></td>
        ${compact ? "" : `<td class="notes-col"><textarea rows="1" aria-label="Notes for ${esc(p.title)}" placeholder="What did you miss?">${esc(e.notes)}</textarea></td>`}
      </tr>`;
    }).join("");
  }

  body.addEventListener("change", ev => {
    const id = ev.target.closest("tr")?.dataset.id;
    if (!id) return;
    if (ev.target.tagName === "SELECT") {
      entry(id).status = ev.target.value;
      ev.target.dataset.s = String(data.statuses.indexOf(ev.target.value));
      paintTop(); paintBoard();
      if (ev.target.value === data.statuses[3]) burstAt(ev.target, 30);
    } else if (ev.target.type === "number") {
      const v = ev.target.value === "" ? "" : Math.min(10, Math.max(1, Math.round(+ev.target.value)));
      ev.target.value = v;
      entry(id).score = v;
    }
    persist();
  });
  body.addEventListener("input", ev => {
    if (ev.target.tagName !== "TEXTAREA") return;
    entry(ev.target.closest("tr").dataset.id).notes = ev.target.value;
    persist();
  });

  el.addEventListener("click", ev => {
    const vb = ev.target.closest("[data-view]");
    if (vb) {
      const isBoard = vb.dataset.view === "board";
      el.querySelector(".tracker").classList.toggle("is-board", isBoard);
      el.querySelectorAll("[data-view]").forEach(c => c.setAttribute("aria-pressed", String(c === vb)));
      store.set("trackerView", vb.dataset.view);
      return;
    }
    const mv = ev.target.closest("[data-move]");
    if (mv) {
      const id = mv.dataset.move;
      const r = mv.getBoundingClientRect();
      setStatus(id, data.statuses[Math.min(3, sIdx(id) + 1)], { x: r.left + r.width / 2, y: r.top });
      return;
    }
    const chip = ev.target.closest("[data-level]");
    if (chip) {
      level = +chip.dataset.level;
      el.querySelectorAll("[data-level]").forEach(c => c.setAttribute("aria-pressed", String(c === chip)));
      paintRows(); paintBoard();
      return;
    }
    const act = ev.target.closest("[data-act]")?.dataset.act;
    if (act === "export") {
      const blob = new Blob([JSON.stringify({ app: "whiteboard", version: 1, tracker: saved }, null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "whiteboard-tracker-backup.json" });
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Backup downloaded");
    } else if (act === "import") {
      el.querySelector('input[type="file"]').click();
    } else if (act === "reset" && confirm("Clear status, scores and notes for every problem?")) {
      Object.keys(saved).forEach(k => delete saved[k]);
      persist();
      paintTop();
      paintRows();
      paintBoard();
      toast("Tracker cleared");
    }
  });

  el.querySelector('input[type="file"]')?.addEventListener("change", async ev => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.app !== "whiteboard" || typeof parsed.tracker !== "object") throw new Error("shape");
      Object.keys(saved).forEach(k => delete saved[k]);
      Object.assign(saved, parsed.tracker);
      persist();
      paintTop();
      paintRows();
      paintBoard();
      toast("Backup imported");
    } catch {
      toast("That file is not a Whiteboard backup");
    }
    ev.target.value = "";
  });

  // drag and drop between columns
  if (board) {
    let dragId = null;
    board.addEventListener("dragstart", e => { const c = e.target.closest(".kcard"); if (!c) return; dragId = c.dataset.id; c.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", dragId); });
    board.addEventListener("dragend", () => { dragId = null; board.querySelectorAll(".drag, .over").forEach(n => n.classList.remove("drag", "over")); });
    board.addEventListener("dragover", e => { const col = e.target.closest(".col"); if (!col) return; e.preventDefault(); board.querySelectorAll(".over").forEach(n => n !== col && n.classList.remove("over")); col.classList.add("over"); });
    board.addEventListener("drop", e => {
      const col = e.target.closest(".col");
      if (!col || !dragId) return;
      e.preventDefault();
      const r = col.getBoundingClientRect();
      setStatus(dragId, data.statuses[+col.dataset.s], { x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top });
    });
  }

  paintTop();
  paintRows();
  paintBoard();
  if (board && store.get("trackerView", "table") === "board") el.querySelector('[data-view="board"]').click();
}

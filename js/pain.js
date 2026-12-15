import { getJSON, esc, highlight } from "./content.js";
import { burstAt } from "./fx.js";

const lines = (code, cls = "") => code.split("\n").map((l, n) => `<span class="ln ${cls}" style="--i:${n}"><span>${highlight(l, "java").html || " "}</span></span>`).join("");

// The home page moment: pick a pain, see the ugly code, then apply the pattern and watch the fix arrive.
export async function mountPain(el) {
  const items = await getJSON("content/pain-map.json");
  let current = 0;

  el.innerHTML = `
    <ul class="pains" role="list">
      ${items.map((p, i) => `<li><button class="pain-btn" type="button" data-i="${i}" aria-pressed="${i === 0}">${esc(p.pain)}</button></li>`).join("")}
    </ul>`;
  const stage = document.getElementById("stage");

  function show(i, { focus = false } = {}) {
    current = i;
    const p = items[i];
    el.querySelectorAll(".pain-btn").forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    if (focus) el.querySelectorAll(".pain-btn")[i].focus();
    stage.innerHTML = `
      <div class="stage-head"><span class="dots3"><i></i><i></i><i></i></span><h2>${esc(p.pain)}</h2></div>
      <div class="panes">
        <div class="pane before"><div class="pane-label"><span>Before</span></div><pre><code class="hljs">${lines(p.before)}</code></pre></div>
        <div class="pane after idle" id="after"><div class="pane-label"><span>After</span><span class="pname"></span></div><pre aria-live="polite"><span>Apply the pattern to see the fix.</span></pre></div>
      </div>
      <div class="stage-foot">
        <button class="btn primary" type="button" id="apply">Apply the pattern</button>
        <p class="why" hidden></p>
      </div>`;
    stage.querySelector("#apply").addEventListener("click", () => apply(p));
  }

  function apply(p) {
    const after = stage.querySelector("#after");
    after.classList.remove("idle", "on");
    after.querySelector(".pname").textContent = p.pattern;
    after.querySelector("pre").innerHTML = `<code class="hljs">${lines(p.after, "after-line")}</code>`;
    void after.offsetWidth;
    after.classList.add("on");
    const why = stage.querySelector(".why");
    why.hidden = false;
    why.innerHTML = `<strong>${esc(p.pattern)}.</strong> ${esc(p.line)}`;
    const btn = stage.querySelector("#apply");
    burstAt(btn, 22);
    btn.outerHTML = `<a class="btn primary" href="#/g/design-patterns/${p.section}">Read the ${esc(p.pattern)} section</a>`;
  }

  el.addEventListener("click", e => {
    const b = e.target.closest(".pain-btn");
    if (b) show(+b.dataset.i);
  });
  el.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      show((current + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length, { focus: true });
    }
  });
  show(0);
}

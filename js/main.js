// SwahziTech website. Plain JavaScript, no libraries.

// ---- Fill these in when the owner gives them. Empty = not shown on the page. ----
const CONTACT = {
  whatsapp: "255789428230", // numbers only, with country code. The phone number itself is written in the HTML pages
  email: "",
};

const $ = (s, root = document) => root.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.add("js");
$("#year").textContent = new Date().getFullYear();

// menu on phones
const menuBtn = $(".menu-btn"), menu = $("#menu");
const openMenu = on => { menu.classList.toggle("open", on); menuBtn.setAttribute("aria-expanded", on); menuBtn.setAttribute("aria-label", on ? "Close menu" : "Menu"); };
menuBtn.addEventListener("click", () => openMenu(!menu.classList.contains("open")));
menu.addEventListener("click", e => e.target.closest("a") && openMenu(false));
addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { openMenu(false); menuBtn.focus(); } });

// phones: the small button in the top bar appears when the big one has scrolled away
if ($(".acts")) new IntersectionObserver(([e]) => $(".top-btn").classList.toggle("wait", e.isIntersecting), { rootMargin: "-72px 0px 0px" }).observe($(".acts"));

// 1. hero: the sketch is a copy of the finished scene, drawn in pencil and torn along --x
if ($(".stage")) {
  const stage = $(".stage"), slide = $(".slide"), sketch = $(".scene").cloneNode(true);
  sketch.classList.add("sketch");
  const cut = document.createElement("div"), rim = document.createElement("div"), shade = document.createElement("div");
  cut.className = "paper-cut"; shade.className = "shade"; cut.setAttribute("aria-hidden", "true"); rim.className = "rim";
  cut.append(shade, rim, sketch); $(".scene").after(cut);
  // the same torn edge every time: small steps left and right of the line
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const torn = Array.from({ length: 71 }, (_, i) => ({ y: (i / 70) * 100, a: (rnd() - .5) * 11, b: 5 + rnd() * 9 }));
  const shape = extra => `polygon(0 0, ${torn.map(p => `calc(var(--x) + ${(p.a + (extra ? p.b : 0)).toFixed(1)}px) ${p.y.toFixed(2)}%`).join(", ")}, 0 100%)`;
  sketch.style.clipPath = shape(false); rim.style.clipPath = shape(true);

  const set = v => { const half = 8, w = slide.clientWidth || 1; stage.style.setProperty("--x", `${half + (v / 100) * (w - half * 2)}px`); };
  slide.addEventListener("input", () => { touched = true; set(+slide.value); });
  new ResizeObserver(() => set(+slide.value)).observe(stage);
  let touched = false;
  if (!calm) { // the page opens as a sketch, then the real thing comes in
    const from = 92, to = 50, ms = 1500; slide.value = from; let t0;
    const step = t => { t0 ??= t; if (touched) return; const p = Math.min(1, Math.max(0, (t - t0 - 500) / ms)), e = 1 - (1 - p) ** 4; slide.value = from + (to - from) * e; set(+slide.value); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
}

// 2. tech: files that sort themselves
if ($(".sorter")) {
  const box = $(".sorter"), desk = $(".desk"), btn = $("#sort"), note = $("#sort-note");
  const colour = ["var(--coffee)", "var(--khaki)", "var(--grey)"];
  // name, folder, messy place (left %, top %, turn)
  const files = [["app.js", 0, 4, 3, -7], ["logo.svg", 1, 37, 0, 5], ["plan.pdf", 2, 70, 5, -4], ["icon.png", 1, 13, 19, 8], ["notes.pdf", 2, 47, 17, -9], ["index.html", 0, 71, 24, 6],
    ["poster.png", 1, 2, 36, -5], ["style.css", 0, 34, 35, 7], ["report.pdf", 2, 63, 40, -8]];
  const count = [0, 0, 0];
  for (const [i, [name, folder, l, t, r]] of files.entries()) {
    const el = document.createElement("div"), slot = count[folder]++;
    el.className = "file"; el.innerHTML = `<i style="--c:${colour[folder]}"></i>${name}`;
    el.style.setProperty("--d", `${i * 70}ms`);
    el.place = sorted => { const s = el.style; s.setProperty("--l", `${sorted ? folder * 34.2 + 1.8 : l}%`); s.setProperty("--t", `${sorted ? 46 + slot * 14.5 : t}%`); s.setProperty("--r", sorted ? "0deg" : `${r}deg`); };
    el.place(false); desk.append(el);
  }
  btn.addEventListener("click", () => {
    const sorted = box.dataset.sorted !== "true"; box.dataset.sorted = sorted;
    desk.querySelectorAll(".file").forEach(f => f.place(sorted));
    btn.textContent = sorted ? "Mix them again" : "Sort the files";
    note.textContent = sorted ? "9 files in 3 folders, one click" : "9 files, no order";
  });
}

// 3. design: a poster with the visitor's words
if ($(".poster")) {
  const poster = $(".poster"), text = $(".poster-text"), input = $("#words"), pen = document.createElement("canvas").getContext("2d");
  const draw = () => {
    const words = (input.value.trim() || "Your words").split(/\s+/), W = poster.clientWidth * .86, H = poster.clientHeight * .5;
    pen.font = '700 100px "Barlow Condensed", "Arial Narrow", sans-serif';
    const wide = s => pen.measureText(s).width / 100;
    // try every number of lines and keep the biggest letters
    let best = { size: 0 };
    for (let limit = Math.max(...words.map(wide)), full = wide(words.join(" ")), k = 0; k <= 12; k++) {
      const max = limit + (full - limit) * (k / 12), lines = [""];
      for (const w of words) { const next = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (wide(next) <= max + .001) lines[lines.length - 1] = next; else lines.push(w); }
      const size = Math.min(W / Math.max(...lines.map(wide)), H / (lines.length * .88)) * .97;
      if (size > best.size) best = { size, lines };
    }
    text.style.fontSize = `${best.size}px`;
    text.replaceChildren(...best.lines.map(l => Object.assign(document.createElement("span"), { textContent: l })));
  };
  input.addEventListener("input", draw);
  document.querySelectorAll('[name="look"]').forEach(r => r.addEventListener("change", () => { poster.dataset.look = r.value; }));
  $("#move").addEventListener("change", e => poster.classList.toggle("moving", e.target.checked));
  new ResizeObserver(draw).observe(poster); document.fonts.load('700 100px "Barlow Condensed"').then(draw, draw);
}

// 4. digital products: a sheet that calculates. The numbers are examples, not prices.
if ($("#rows")) {
  const items = [["Domain name", 1, 40000, "--coffee-0", "#fff"], ["Hosting, months", 12, 15000, "--grey", "#fff"], ["Design, days", 3, 90000, "--khaki", "#2B1A12"], ["Building, days", 5, 100000, "--coffee-2", "#fff"]];
  const money = n => new Intl.NumberFormat("en").format(n), rows = $("#rows"), share = $("#share");
  for (const [name, n, cost, c, k] of items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<th scope="row">${name}</th><td><input type="number" inputmode="numeric" min="0" max="999" value="${n}" aria-label="${name}: how many"></td><td><input type="number" inputmode="numeric" min="0" max="99999999" step="1000" value="${cost}" aria-label="${name}: cost each"></td><td></td>`;
    rows.append(tr); const bar = document.createElement("div"); bar.style.cssText = `--c:var(${c});--k:${k}`; share.append(bar);
  }
  const work = () => {
    const totals = [...rows.children].map(tr => { const [a, b] = [...tr.querySelectorAll("input")].map(i => Math.min(+i.max, Math.max(0, +i.value || 0))); tr.lastElementChild.textContent = money(a * b); return a * b; });
    const sum = totals.reduce((a, b) => a + b, 0); $("#sum").textContent = `TZS ${money(sum)}`;
    totals.forEach((t, i) => { const p = sum ? Math.round(t / sum * 100) : 0, bar = share.children[i]; bar.style.setProperty("--v", p); bar.textContent = p >= 9 ? `${p}%` : ""; });
    share.setAttribute("aria-label", "Share of the budget: " + totals.map((t, i) => `${items[i][0]} ${sum ? Math.round(t / sum * 100) : 0}%`).join(", "));
  };
  rows.addEventListener("input", work); work();
}

// 5. contact: writes the first message
if ($("#idea")) {
  const form = $("#idea"), out = $("#message"), done = $("#copied"), send = $("#send");
  const message = () => { const need = form.elements.need.value, about = $("#about").value.trim(); return `Hello SwahziTech, I need ${need}.${about ? ` It should: ${about}` : ""}`; };
  const links = [];
  const link = (label, href) => { const a = document.createElement("a"); a.className = "btn big"; a.textContent = label; if (label === "Send on WhatsApp") { a.target = "_blank"; a.rel = "noopener"; } links.push([a, href]); send.prepend(a); };
  if (CONTACT.email) link("Send by email", () => `mailto:${CONTACT.email}?subject=${encodeURIComponent("My idea")}&body=${encodeURIComponent(message())}`);
  if (CONTACT.whatsapp) link("Send on WhatsApp", () => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(message())}`);
  if (links.length) $("#copy").classList.add("quiet"); // sending comes first, copying second
  const show = () => { out.textContent = message(); done.textContent = ""; links.forEach(([a, href]) => { a.href = href(); }); };
  form.addEventListener("input", show); form.addEventListener("submit", e => e.preventDefault()); show();
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(message()); done.textContent = "Copied"; }
    catch { const r = document.createRange(); r.selectNodeContents(out); getSelection().removeAllRanges(); getSelection().addRange(r); done.textContent = "The message is selected. Copy it now."; }
  });
}

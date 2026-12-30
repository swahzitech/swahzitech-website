// Safe to Spend. Plain JavaScript, no libraries. Nothing typed here is saved or sent anywhere.
// The sum comes from chapter 5 of The Money Between Paydays:
// money that has arrived, minus what it must cover before the next payment = what is safe to spend.

// ---- Change these to make a version for another brand or language ----
const TOOL = {
  currency: "USD",
  currencies: ["USD", "EUR", "GBP", "TZS", "KES", "UGX", "RWF", "NGN", "GHS", "ZAR", "INR", "PHP", "PKR", "BRL", "MXN", "CAD", "AUD", "AED"],
  rows: ["Rent and bills", "Food", "Transport and phone", "Business costs", "Debt payments", "Tax money", "Something unusual"],
  short: ["Rent", "Food", "Transport", "Business", "Debt", "Tax", "Unusual"],   // the same rows, inside the bar
  example: { arrived: 1500, rows: [400, 200, 100, 150, 100, 200, 50], days: 14 },
  lateDays: 18,   // average delay in a survey of 600 Dutch freelancers (2025), see the book's research folder
  colours: ["#B59A8A", "#8C8C8C", "#7A5743", "#DDD1BC", "#6B6B6B", "#A08A66", "#B4B4B4", "#86634E"],
};
const TEXT = {
  safe: "Safe to spend", empty: "Your answer", short: "You are short by", zero: "Nothing spare yet",
  startHere: "Type the money that has arrived. The answer changes as you type.",
  needBills: "Now add what this money must cover. Until then, do not treat it all as spending money.",
  perDay: (day, n) => n === 1 ? `That is for <b>1 day</b>.` : `That is about <b>${day} a day</b> for ${n} days.`,
  late: (day, late, all) => `<b>If the payment is ${late} days late,</b> this money must last ${all} days: about ${day} a day, and food and transport too.`,
  keep: "If your income changes a lot, keep part of it for a slow month.",
  zeroText: "This money covers what you listed, and no more. Wait before you buy anything extra.",
  shortText: "Pay for health, home and food first. See what can wait, and talk to the people you owe before the date, not after it.",
  left: "Safe to spend", leftShort: "Safe", other: "Name it", otherName: "Something else", amount: "Amount for",
  example: "These are example numbers. Tap a box and type your own.", mixed: "The grey numbers are still from the example. Change them or empty them.", exampleTitle: "Example: safe to spend",
  badNumber: "Use numbers only, for example 1,500", badDays: "Use a whole number of days, from 1 to 366", fix: "Check the marked box", fixText: "One box has something we cannot read as an amount.",
  copied: "Link copied", copyFail: "Copy the address from your browser",
};

{
  const el = id => document.getElementById(id);
  const rows = el("rows"), arrived = el("arrived"), days = el("days"), currency = el("currency"), answer = el("answer");
  const MAX = 1e13;

  // "1,500" "1 500" "1500.50" "1.500,50" -> number. null = empty, NaN = cannot be read
  const read = s => {
    s = s.trim().replace(/[\s\u00a0\u202f'’]/g, "");
    if (!s) return null;
    if (!/^\d[\d.,]*$|^[.,]\d+$/.test(s)) return NaN;
    const dot = s.lastIndexOf("."), comma = s.lastIndexOf(",");
    if (dot >= 0 && comma >= 0) { const dec = dot > comma ? "." : ","; s = s.split(dec === "." ? "," : ".").join("").replace(dec, "."); }
    else if (comma >= 0) s = /^\d{1,3}(,\d{2,3})*,\d{3}$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
    else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, "");
    const n = Number(s); return n <= MAX ? n : NaN;
  };
  const cents = n => Math.round(n * 100);
  const show = c => { const whole = c % 100 === 0; return new Intl.NumberFormat("en", { style: "currency", currency: currency.value, currencyDisplay: "narrowSymbol", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(c / 100); };
  const plain = n => new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(n);

  for (const c of TOOL.currencies) currency.add(new Option(c, c));
  currency.value = TOOL.currency;

  let made = 0;
  const addRow = (name, own) => {
    const id = `r${made++}`, row = document.createElement("div"); row.className = "row";
    const amount = Object.assign(document.createElement("input"), { id, inputMode: "decimal", placeholder: "0" }); amount.className = "amt";
    const bad = Object.assign(document.createElement("p"), { id: id + "-bad", className: "bad", hidden: true }); amount.setAttribute("aria-describedby", bad.id);
    let label;
    if (own) { label = Object.assign(document.createElement("input"), { placeholder: TEXT.other, maxLength: 40 }); label.className = "name"; label.setAttribute("aria-label", TEXT.other); const say = () => amount.setAttribute("aria-label", `${TEXT.amount} ${label.value.trim() || TEXT.otherName}`); say(); label.addEventListener("input", say); }
    else label = Object.assign(document.createElement("label"), { htmlFor: id, textContent: name });
    row.append(label, amount, bad); rows.append(row);
    row.name = () => own ? label.value.trim() || TEXT.otherName : name; row.amount = amount;
    return row;
  };
  TOOL.rows.forEach(r => addRow(r));

  const mark = (input, wrong, words) => { const p = el(input.id + "-bad"); input.setAttribute("aria-invalid", wrong); p.hidden = !wrong; p.textContent = wrong ? words : ""; };
  let speak;
  const say = (state, title, number, text) => {
    answer.dataset.state = state; el("a-title").textContent = title; el("a-number").textContent = number; el("a-number").hidden = !number; el("a-number").classList.toggle("long", number.length > 9);
    el("a-text").innerHTML = text;   // only our own words and formatted numbers, never what a visitor typed
    el("p-title").textContent = title; el("p-number").textContent = number;
    clearTimeout(speak); speak = setTimeout(() => { el("a-live").textContent = `${title} ${number}. ${el("a-text").textContent}`; }, 900);
  };

  function work() {
    const list = [...rows.children].map((row, i) => ({ name: row.name(), short: TOOL.short[i] || row.name(), v: read(row.amount.value), input: row.amount, c: TOOL.colours[i % TOOL.colours.length] }));
    const inn = read(arrived.value), d = days.value.trim() ? Number(days.value.trim()) : null, dBad = d !== null && !(Number.isInteger(d) && d >= 1 && d <= 366);
    mark(arrived, Number.isNaN(inn), TEXT.badNumber); mark(days, dBad, TEXT.badDays); list.forEach(r => mark(r.input, Number.isNaN(r.v), TEXT.badNumber));
    const used = list.filter(r => r.v > 0), wrong = Number.isNaN(inn) || list.some(r => Number.isNaN(r.v));
    const total = cents(inn || 0), out = used.reduce((s, r) => s + cents(r.v), 0), left = total - out;

    const inputs = [arrived, days, ...list.map(r => r.input)], eg = inputs.filter(i => i.classList.contains("eg")).length, all = eg === inputs.length;
    el("is-example").hidden = !eg; el("is-example").textContent = all ? TEXT.example : TEXT.mixed;
    if (wrong) say("fix", TEXT.fix, "", TEXT.fixText);
    else if (inn === null) say("empty", TEXT.empty, "", TEXT.startHere);
    else if (!used.length) say("empty", TEXT.empty, "", TEXT.needBills);
    else if (left < 0) say("short", TEXT.short, show(-left), TEXT.shortText);
    else if (left === 0) say("zero", TEXT.zero, show(0), TEXT.zeroText);
    else say("safe", all ? TEXT.exampleTitle : TEXT.safe, show(left), (d && !dBad ? TEXT.perDay(share(left, d), d) + " " : "") + TEXT.keep);

    const late = el("a-late"); late.hidden = !(!wrong && inn !== null && used.length && left > 0 && d && !dBad);
    late.innerHTML = late.hidden ? "" : TEXT.late(share(left, d + TOOL.lateDays), TOOL.lateDays, d + TOOL.lateDays);

    // the strip: all the money, cut into pieces
    const ok = !wrong && inn !== null && used.length, whole = Math.max(total, out) || 1, strip = el("strip"), parts = el("parts");
    strip.hidden = parts.hidden = !ok; strip.style.display = ok ? "" : "none"; strip.replaceChildren(); parts.replaceChildren();
    if (ok) {
      const piece = (name, short, v, c, cls = "") => {
        const i = document.createElement("i"); i.className = cls; i.style.setProperty("--c", c); i.style.width = `${(v / whole) * 100}%`; i.style.flexShrink = 1; const t = document.createElement("span"); t.textContent = short; const m = document.createElement("small"); m.textContent = brief(v); t.append(" ", m); i.append(t); if (["#7A5743", "#6B6B6B", "#86634E"].includes(c)) i.classList.add("dark"); strip.append(i);
        const li = document.createElement("li"), n = document.createElement("span"), a = document.createElement("span"); li.style.setProperty("--c", c); n.textContent = name; a.textContent = show(v); li.append(n, a); parts.append(li);
      };
      used.forEach(r => piece(r.name, r.short, cents(r.v), r.c));
      if (left > 0) piece(TEXT.left, TEXT.leftShort, left, "var(--khaki)", "left");
      strip.classList.toggle("many", strip.children.length > 10); names();
    }
    peek();
  }
  // names in the bar: across if they fit, upright in narrow pieces, then without the amount, none if there is no room (the list below has them all)
  const names = () => { for (const i of el("strip").children) {
    const t = i.firstChild, fits = () => t.offsetWidth + 4 <= i.clientWidth && t.offsetHeight + 6 <= i.clientHeight;
    for (const way of ["", "up", "up bare", "up bare cut", "none"]) { i.classList.remove("up", "bare", "cut", "none"); if (way) i.classList.add(...way.split(" ")); if (fits()) break; }
  } };
  // short amounts for the bar: $400 and $12K; without the letters for TZS and similar: 400K. The list below shows them in full
  const brief = v => {
    const s = show(v), letters = /[A-Z]{2}/.test(s); if (!letters && s.length <= 6) return s;
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1, ...(letters ? {} : { style: "currency", currency: currency.value, currencyDisplay: "narrowSymbol" }) }).format(v / 100);
  };
  new ResizeObserver(names).observe(el("strip")); document.fonts?.ready.then(names);
  const share = (left, d) => show(currencyWhole() ? Math.floor(left / d / 100) * 100 : Math.floor(left / d));
  const currencyWhole = () => ["TZS", "UGX", "RWF", "NGN", "PKR"].includes(currency.value);   // small coins are not used

  let seen = false; const peek = () => { el("peek").hidden = seen || !el("a-number").textContent; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting || e.boundingClientRect.top < 0; peek(); }, { threshold: .15 }).observe(answer);

  const tidy = input => { const n = read(input.value); if (n !== null && !Number.isNaN(n)) input.value = plain(n); };   // shows how we read it
  const sheet = el("sheet");
  sheet.addEventListener("input", e => { e.target.classList?.remove("eg"); work(); });
  sheet.addEventListener("focusin", e => { if (e.target.classList.contains("eg")) e.target.select(); });   // typing replaces the example number
  sheet.addEventListener("focusout", e => { if (e.target.matches("#arrived, .amt")) { tidy(e.target); } });
  sheet.addEventListener("submit", e => { e.preventDefault(); answer.scrollIntoView({ block: "start" }); });
  el("add").addEventListener("click", () => { if (rows.children.length >= 16) return; addRow("", true).querySelector(".name").focus(); if (rows.children.length >= 16) el("add").hidden = true; });
  const reset = () => { [...rows.children].slice(TOOL.rows.length).forEach(r => r.remove()); el("add").hidden = false; sheet.querySelectorAll("input").forEach(i => { i.value = ""; i.classList.remove("eg"); }); };
  el("clear").addEventListener("click", () => { reset(); work(); arrived.focus(); });
  const example = () => { reset(); arrived.value = plain(TOOL.example.arrived); [...rows.children].forEach((r, i) => { r.amount.value = plain(TOOL.example.rows[i]); }); days.value = TOOL.example.days; sheet.querySelectorAll("input").forEach(i => i.classList.add("eg")); work(); };
  el("example").addEventListener("click", example);
  el("share").addEventListener("click", async () => {   // shares only the address, never the numbers
    const url = location.href.split(/[?#]/)[0], b = el("share"), was = b.textContent;
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); b.textContent = TEXT.copied; } catch { b.textContent = TEXT.copyFail; }
    setTimeout(() => { b.textContent = was; }, 2500);
  });
  example();   // the tool opens filled in
}

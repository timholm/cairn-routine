"use strict";
/* Cairn Routine: a calm daily dashboard. Data lives in localStorage. */

const APP_NAME = "Cairn Routine";
const STORE_KEY = "cairn-routine-v1";
const TABS = ["Today", "Calendar", "Groceries", "Skin & Hair", "Products", "Money", "Rules"];
const MOODS = ["Heavy", "Low", "Okay", "Good", "Bright"];
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

let uidCounter = 1;
function uid() { return "id" + Date.now().toString(36) + (uidCounter++).toString(36); }

/* ---------- date helpers ---------- */
function toKey(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
}
function fromKey(k) { const p = k.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const shift = (x.getDay() + 6) % 7; return addDays(x, -shift); }
function dowIndex(d) { return (d.getDay() + 6) % 7; }
function fmtDay(d) { return DOW[dowIndex(d)] + ", " + MONTHS[d.getMonth()].slice(0, 3) + " " + d.getDate(); }
function fmtRange(mon) { const sun = addDays(mon, 6); return MONTHS[mon.getMonth()].slice(0, 3) + " " + mon.getDate() + " - " + MONTHS[sun.getMonth()].slice(0, 3) + " " + sun.getDate(); }
function todayKey() { return toKey(new Date()); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function money(n) { return "$" + Number(n || 0).toFixed(2).replace(/\.00$/, ""); }

/* ---------- seed data ---------- */
function seedState() {
  const t = new Date();
  const mon = mondayOf(t);
  const thu = toKey(addDays(mon, 3));
  const skinWeek = [
    { label: "Exfoliate night", morning: [], night: [], hair: [] },
    { label: "Recovery · wash day", morning: [], night: [], hair: [] },
    { label: "Treatment night", morning: [], night: [], hair: [] },
    { label: "Recovery", morning: [], night: [], hair: [] },
    { label: "Retinal night", morning: [], night: [], hair: [] },
    { label: "Recovery · wash day", morning: [], night: [], hair: [] },
    { label: "Recovery", morning: [], night: [], hair: [] }
  ];
  const morningSteps = [
    { id: uid(), name: "Water rinse", note: "Lukewarm water", toBuy: false },
    { id: uid(), name: "Vitamin C serum", note: "3 to 4 drops", toBuy: false },
    { id: uid(), name: "Soothing toner", note: "Centella", toBuy: false },
    { id: uid(), name: "Eye cream", note: "Pea sized", toBuy: false },
    { id: uid(), name: "Moisturiser gel", note: "Light layer", toBuy: false }
  ];
  const nightSteps = [
    { id: uid(), name: "Gentle cleanser", note: "Gel cleanser", toBuy: true },
    { id: uid(), name: "Red light spray", note: "Copper peptides", toBuy: false },
    { id: uid(), name: "Peptide serum", note: "Peptide + bakuchiol", toBuy: false },
    { id: uid(), name: "Eye cream", note: "Same as morning", toBuy: false },
    { id: uid(), name: "Barrier moisturiser", note: "Ceramides", toBuy: false }
  ];
  const hairSteps = [
    { id: uid(), name: "Scalp oil", note: "Pre-wash, 1 to 3 h before", toBuy: false },
    { id: uid(), name: "Lengths oil", note: "Pre-wash lengths", toBuy: false },
    { id: uid(), name: "Shampoo", note: "First wash removes oil", toBuy: false },
    { id: uid(), name: "Conditioner", note: "Lengths only, 2 to 3 min", toBuy: true },
    { id: uid(), name: "Leave-in", note: "Damp lengths", toBuy: false }
  ];
  skinWeek.forEach((d, i) => {
    d.morning = morningSteps.map(s => ({ ...s, id: uid() }));
    d.night = nightSteps.map(s => ({ ...s, id: uid() }));
    d.hair = (i === 1 || i === 5) ? hairSteps.map(s => ({ ...s, id: uid() })) : [];
  });
  return {
    settings: { name: "", theme: "light", budget: 1200 },
    schedule: [
      { id: uid(), time: "6:00 am", title: "Wake up, lamp on, wash face", note: "" },
      { id: uid(), time: "6:10 am", title: "Breathing (5 min) + yoga (25 min)", note: "By the lamp" },
      { id: uid(), time: "6:45 am", title: "Skincare and get ready", note: "" },
      { id: uid(), time: "7:15 am", title: "10-minute walk outside", note: "" },
      { id: uid(), time: "7:30 am", title: "Focused block: chores and admin", note: "" },
      { id: uid(), time: "8:50 am", title: "Deep work", note: "" },
      { id: uid(), time: "10:00 am", title: "Breakfast", note: "" },
      { id: uid(), time: "11:00 am", title: "Language class (1 hour)", note: "" },
      { id: uid(), time: "1:30 pm", title: "Pilates / workout", note: "" },
      { id: uid(), time: "5:20 pm", title: "Cook", note: "From prep" },
      { id: uid(), time: "7:00 pm", title: "Cleanup and dishes", note: "" },
      { id: uid(), time: "7:45 pm", title: "Free time or drawing", note: "" },
      { id: uid(), time: "8:30 pm", title: "Make overnight oats for tomorrow", note: "" },
      { id: uid(), time: "8:45 pm", title: "Skincare and hair routine", note: "" },
      { id: uid(), time: "9:00 pm", title: "Phone away, meditation", note: "" },
      { id: uid(), time: "9:30 pm", title: "Journaling, then reading in bed", note: "" },
      { id: uid(), time: "10:00 pm", title: "Lights out", note: "" }
    ],
    trackers: [
      { id: uid(), name: "Meditation", sub: "Day 12" },
      { id: uid(), name: "Magnesium", sub: "" },
      { id: uid(), name: "Vitamin D", sub: "" },
      { id: uid(), name: "B12", sub: "" },
      { id: uid(), name: "Read a book", sub: "10 pages" }
    ],
    habits: [
      { id: uid(), name: "Up at 6:00", dot: "#e8a2b4" },
      { id: uid(), name: "Lamp or daylight, 20 min", dot: "#e8a2b4" },
      { id: uid(), name: "Skincare", dot: "#9ccb9b" },
      { id: uid(), name: "No nap after 3 pm", dot: "#9ccb9b" },
      { id: uid(), name: "Phone away by 9 pm", dot: "#e8a2b4" },
      { id: uid(), name: "In bed by 10 pm", dot: "#e8a2b4" },
      { id: uid(), name: "Activity", dot: "#e8a2b4" }
    ],
    intentions: [
      { id: uid(), title: "Language: three 1-hour classes a week", sub: "Weekly", progress: 0 },
      { id: uid(), title: "Hair routine for 3 months", sub: "3 months", progress: 0 },
      { id: uid(), title: "Bloodwork: ferritin, thyroid, vitamin D", sub: "This month", progress: 0 }
    ],
    skinWeek,
    days: {},
    events: {},
    groceryLists: [
      { id: uid(), date: thu, title: "Grocery trip", items: [
        { id: uid(), name: "Protein bars", qty: "", done: false },
        { id: uid(), name: "Tofu", qty: "2", done: false },
        { id: uid(), name: "Lentils", qty: "1 bag", done: false }
      ] }
    ],
    meals: {},
    products: [
      { id: uid(), category: "Moisturiser", name: "Niacinamide gel", note: "Light", status: "have" },
      { id: uid(), category: "Moisturiser", name: "Oil-free hydrating gel", note: "Backup", status: "tobuy" },
      { id: uid(), category: "Moisturiser", name: "Barrier moisturiser", note: "Ceramides", status: "have" },
      { id: uid(), category: "Sun protection", name: "BB cream SPF 30", note: "Quarter teaspoon", status: "have" },
      { id: uid(), category: "Sun protection", name: "Untinted mineral SPF", note: "Try two brands", status: "tobuy" },
      { id: uid(), category: "Treatment", name: "Azelaic acid 10%", note: "For blemishes", status: "tobuy" },
      { id: uid(), category: "Mask", name: "Niacinamide night mask", note: "Last step", status: "have" },
      { id: uid(), category: "Scalp serum", name: "Scalp serum", note: "On dry scalp", status: "have" },
      { id: uid(), category: "Scalp oil", name: "Scalp oil", note: "1 to 3 h before washing", status: "have" },
      { id: uid(), category: "Lengths oil", name: "Batana oil", note: "Mid-lengths to ends", status: "tobuy" },
      { id: uid(), category: "Ends oil", name: "Castor oil", note: "1 to 2 drops, tips only", status: "have" }
    ],
    expenses: [],
    rules: [
      { id: uid(), text: "Phone away by 9 pm. The day ends when the phone goes in the drawer." },
      { id: uid(), text: "No nap after 3 pm. A walk instead." },
      { id: uid(), text: "Skincare happens even on tired days. The short version still counts." },
      { id: uid(), text: "One small step done beats a perfect plan skipped." },
      { id: uid(), text: "Lights out by 10 pm on weeknights." }
    ]
  };
}

/* ---------- state ---------- */
let state;
try {
  const raw = localStorage.getItem(STORE_KEY);
  state = raw ? JSON.parse(raw) : seedState();
} catch (e) { state = seedState(); }
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

let view = { tab: "Today", date: todayKey(), weekMon: toKey(mondayOf(new Date())), calMonth: toKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), skinDow: dowIndex(new Date()), groceryId: null, productFilter: "all" };

function dayState(key) {
  if (!state.days[key]) state.days[key] = { scheduleDone: [], trackerDone: [], habitsDone: [], skinDone: { morning: [], night: [], hair: [] }, water: 0, mood: null, energy: null, notes: "", tags: "" };
  return state.days[key];
}
function skinFor(key) { return state.skinWeek[dowIndex(fromKey(key))]; }

/* ---------- progress ---------- */
function categoryProgress(key) {
  const d = dayState(key); const skin = skinFor(key);
  const cats = [
    { name: "Schedule", color: "var(--c-schedule)", done: d.scheduleDone.length, total: state.schedule.length },
    { name: "Skin & hair", color: "var(--c-skin)", done: d.skinDone.morning.length + d.skinDone.night.length + d.skinDone.hair.length, total: skin.morning.length + skin.night.length + skin.hair.length },
    { name: "Trackers", color: "var(--c-trackers)", done: d.trackerDone.length + (d.water > 0 ? 1 : 0) + (d.mood ? 1 : 0) + (d.energy ? 1 : 0), total: state.trackers.length + 3 },
    { name: "Habits", color: "var(--c-habits)", done: d.habitsDone.length, total: state.habits.length }
  ];
  const done = cats.reduce((a, c) => a + c.done, 0);
  const total = cats.reduce((a, c) => a + c.total, 0);
  return { cats, done, total, pct: total ? Math.round(done / total * 100) : 0 };
}
function ringSVG(pct, size) {
  const r = (size / 2) - 3, c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(pct, 100) / 100);
  return `<svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="3.5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--green)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>`;
}
function stonesSVG(cats) {
  const stones = [
    { cy: 30, rx: 34, ry: 17, base: "#efe8d4", fill: "#d8cfb8" },
    { cy: 66, rx: 50, ry: 20, base: "#fbe9cf", fill: "#f0a24a" },
    { cy: 106, rx: 64, ry: 23, base: "#f8e2e8", fill: "#e8a2b4" },
    { cy: 150, rx: 78, ry: 26, base: "#e2efdf", fill: "#9ccb9b" }
  ];
  let defs = "", body = "";
  stones.forEach((s, i) => {
    const cat = cats[i]; const pct = cat.total ? Math.round(cat.done / cat.total * 100) : 0;
    const w = (s.rx * 2 * pct) / 100;
    defs += `<clipPath id="stone${i}"><ellipse cx="85" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}"/></clipPath>`;
    body += `<ellipse cx="85" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${s.base}"/>`;
    body += `<g clip-path="url(#stone${i})"><rect x="${85 - s.rx}" y="${s.cy - s.ry}" width="${w}" height="${s.ry * 2}" fill="${s.fill}"/></g>`;
    body += `<ellipse cx="85" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="none" stroke="rgba(60,50,30,.12)"/>`;
  });
  return `<svg class="stones" viewBox="0 0 170 190" role="img" aria-label="Stacked stones showing progress by category"><defs>${defs}</defs><ellipse cx="85" cy="180" rx="70" ry="7" fill="rgba(60,50,30,.10)"/>${body}</svg>`;
}

/* ---------- ui helpers ---------- */
const app = document.getElementById("app");
const tabsEl = document.getElementById("tabs");
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2400);
}
function openModal(html) {
  document.getElementById("modalBox").innerHTML = html;
  const bd = document.getElementById("modalBackdrop");
  bd.hidden = false; bd.style.display = "grid";
}
function closeModal() {
  const bd = document.getElementById("modalBackdrop");
  bd.hidden = true; bd.style.display = "none";
}
document.getElementById("modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop") closeModal(); });

function checkBtn(done, action, id) {
  return `<button class="check ${done ? "done" : ""}" data-action="${action}" data-id="${id}" aria-label="Toggle done">${done ? "&#10003;" : ""}</button>`;
}
function toggleIn(arr, id) { const i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id); }

function renderTabs() {
  tabsEl.innerHTML = TABS.map(t => `<button class="tab ${view.tab === t ? "active" : ""}" data-action="tab" data-id="${t}" role="tab">${t}</button>`).join("");
}
function render() {
  renderTabs();
  document.body.classList.toggle("dark", state.settings.theme === "dark");
  document.getElementById("themeBtn").textContent = state.settings.theme === "dark" ? "Dark" : "Light";
  if (view.tab === "Today") renderToday();
  else if (view.tab === "Calendar") renderCalendar();
  else if (view.tab === "Groceries") renderGroceries();
  else if (view.tab === "Skin & Hair") renderSkin();
  else if (view.tab === "Products") renderProducts();
  else if (view.tab === "Money") renderMoney();
  else if (view.tab === "Rules") renderRules();
  save();
}

/* ---------- Today ---------- */
function greeting() {
  const h = new Date().getHours();
  const g = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return state.settings.name ? g + ", " + state.settings.name : g;
}
function weekStripHTML() {
  const mon = fromKey(view.weekMon);
  let cells = "";
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i); const key = toKey(d); const p = categoryProgress(key);
    cells += `<button class="day-cell ${key === view.date ? "selected" : ""}" data-action="pick-day" data-id="${key}">
      <div class="dow">${DOW[i]}${key === todayKey() ? " ·" : ""}</div>
      <div class="ring">${ringSVG(p.pct, 44)}<div class="num">${d.getDate()}</div></div>
      <div class="daylabel">${esc(state.skinWeek[i].label)}</div></button>`;
  }
  return `<div class="week-nav"><button class="arrow-btn" data-action="week-prev" aria-label="Previous week">&#8249;</button>
    <span>${fmtRange(mon)}</span><button class="arrow-btn" data-action="week-next" aria-label="Next week">&#8250;</button>
    <button class="ghost-btn" data-action="week-today">This week</button></div>
    <div class="week">${cells}</div>`;
}
function renderToday() {
  const key = view.date; const d = dayState(key); const skin = skinFor(key);
  const prog = categoryProgress(key);
  const dateObj = fromKey(key);
  const dayName = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][dateObj.getDay()];
  const tags = d.tags || skin.label;

  const scheduleRows = state.schedule.map(s => {
    const done = d.scheduleDone.includes(s.id);
    return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-schedule", s.id)}
      <span class="item-time">${esc(s.time)}</span>
      <div class="item-main"><div class="item-title">${esc(s.title)}</div>${s.note ? `<div class="item-note">${esc(s.note)}</div>` : ""}</div>
      <span class="row-actions"><button class="icon-btn" data-action="edit-schedule" data-id="${s.id}" title="Edit">&#8230;</button></span></li>`;
  }).join("");

  const trackerRows = state.trackers.map(t => {
    const done = d.trackerDone.includes(t.id);
    return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-tracker", t.id)}
      <div class="item-main"><div class="item-title">${esc(t.name)}</div>${t.sub ? `<div class="item-note">${esc(t.sub)}</div>` : ""}</div>
      <span class="row-actions"><button class="icon-btn" data-action="edit-tracker" data-id="${t.id}" title="Edit">&#8230;</button></span></li>`;
  }).join("");

  const drops = Array.from({ length: 8 }, (_, i) => `<button class="drop ${i < d.water ? "filled" : ""}" data-action="water" data-id="${i + 1}" title="${i + 1} glasses">&#128167;</button>`).join("");
  const moodBtns = MOODS.map(m => `<button class="pill ${d.mood === m ? "active" : ""}" data-action="mood" data-id="${m}">${m}</button>`).join("");
  const energyBtns = [1,2,3,4,5].map(n => `<button class="pill ${d.energy === n ? "active" : ""}" data-action="energy" data-id="${n}">${n}</button>`).join("");

  const habitRows = state.habits.map(h => {
    const done = d.habitsDone.includes(h.id);
    return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-habit", h.id)}
      <div class="item-main"><div class="item-title">${esc(h.name)}</div></div>
      <span class="dot" style="background:${h.dot}"></span>
      <span class="row-actions"><button class="icon-btn" data-action="edit-habit" data-id="${h.id}" title="Edit">&#8230;</button></span></li>`;
  }).join("");

  const upcoming = [];
  for (let i = 0; i < 14; i++) {
    const dk = toKey(addDays(dateObj, i));
    (state.events[dk] || []).forEach(e => upcoming.push({ date: dk, title: e.title, color: e.color }));
    state.groceryLists.filter(g => g.date === dk).forEach(g => upcoming.push({ date: dk, title: g.title + " items", color: 1 }));
  }
  const upcomingHTML = upcoming.slice(0, 5).map(u => `<li><span class="item-time">${fmtDay(fromKey(u.date))}</span><span class="dot" style="background:${["var(--green)","var(--c-skin)","var(--c-trackers)","#7aa7d9"][u.color || 0]}"></span><div class="item-main"><div class="item-title">${esc(u.title)}</div></div></li>`).join("") || `<li class="empty">Nothing coming up in the next two weeks.</li>`;

  const skinSummary = ["morning", "night", "hair"].map(part => {
    const steps = skin[part]; if (!steps.length) return "";
    const doneN = d.skinDone[part].length;
    const label = part === "morning" ? "Morning skin" : part === "night" ? "Night skin" : "Hair";
    const dotC = part === "morning" ? "var(--c-skin)" : part === "night" ? "var(--c-trackers)" : "var(--c-habits)";
    return `<div class="subhead"><span><span class="dot" style="background:${dotC};display:inline-block;margin-right:7px"></span>${label}</span><span class="count">${doneN}/${steps.length}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${steps.length ? doneN / steps.length * 100 : 0}%"></div></div>`;
  }).join("");

  const intentionRows = state.intentions.map(it => `<div class="intention">
    <div class="item-main"><div class="item-title">${esc(it.title)}</div><div class="item-note">${esc(it.sub)}</div></div>
    <div class="stepper"><button data-action="intention-dec" data-id="${it.id}">-</button><span class="count">${it.progress}%</span><button data-action="intention-inc" data-id="${it.id}">+</button>
    <button class="icon-btn" data-action="edit-intention" data-id="${it.id}" title="Edit">&#8230;</button></div></div>`).join("");

  app.innerHTML = `
  <section class="card hero">
    <div>
      <h1>${esc(greeting())}</h1>
      <div class="tags">${fmtDay(dateObj)} · <button data-action="edit-tags" title="Edit day tags">${esc(tags)}</button></div>
      <p class="muted" style="margin:14px 0 0;max-width:420px">One small stone at a time. Each layer of the stack fills as its part of the day gets done.</p>
    </div>
    ${stonesSVG(prog.cats)}
    <div>
      <div class="pct">${prog.pct}%</div>
      <div class="muted" style="margin-top:4px">${prog.done} of ${prog.total} done</div>
      <ul class="legend">${prog.cats.map(c => `<li><span class="dot" style="background:${c.color}"></span>${c.name}<span class="muted">${c.done}/${c.total}</span></li>`).join("")}</ul>
    </div>
  </section>
  ${weekStripHTML()}
  <div class="cols-3" style="margin-top:16px">
    <section class="card">
      <div class="card-head"><h2>${dayName} schedule</h2><span><span class="count">${d.scheduleDone.length}/${state.schedule.length}</span> <button class="add-btn" data-action="add-schedule" title="Add schedule item">+</button></span></div>
      <ul class="checklist">${scheduleRows || `<li class="empty">No schedule items yet. Add one with +.</li>`}</ul>
    </section>
    <div class="grid">
      <section class="card">
        <div class="card-head"><h2>Trackers</h2><span><span class="count">${d.trackerDone.length}/${state.trackers.length}</span> <button class="add-btn" data-action="add-tracker" title="Add tracker">+</button></span></div>
        <ul class="checklist">${trackerRows}</ul>
        <div class="subhead"><span>Water</span><span class="count">${d.water} of 8 glasses</span></div>
        <div class="water-row">${drops}</div>
        <div class="subhead"><span>Mood</span><span class="count">${d.mood || "Not logged"}</span></div>
        <div class="pill-row">${moodBtns}</div>
        <div class="subhead"><span>Energy</span><span class="count">${d.energy ? d.energy + " of 5" : "Not logged"}</span></div>
        <div class="pill-row">${energyBtns}</div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Skin &amp; hair</h2><button class="ghost-btn" data-action="goto-skin">Edit</button></div>
        <div class="muted small">${esc(skin.label)}</div>
        ${skinSummary}
      </section>
    </div>
    <div class="grid">
      <section class="card">
        <div class="card-head"><h2>Coming up</h2></div>
        <ul class="checklist">${upcomingHTML}</ul>
      </section>
      <section class="card">
        <div class="card-head"><h2>Habits</h2><button class="add-btn" data-action="add-habit" title="Add habit">+</button></div>
        <ul class="checklist">${habitRows}</ul>
      </section>
      <section class="card">
        <div class="card-head"><h2>Intentions</h2><button class="add-btn" data-action="add-intention" title="Add intention">+</button></div>
        ${intentionRows || `<p class="empty">No intentions yet.</p>`}
      </section>
      <section class="card">
        <div class="card-head"><h2>${dayName} notes</h2></div>
        <textarea class="text-input" id="dayNotes" placeholder="No notes for ${fmtDay(dateObj)}. Add one here.">${esc(d.notes)}</textarea>
        <div class="form-row"><button class="primary-btn" data-action="save-notes">Save note</button></div>
      </section>
    </div>
  </div>`;
}

/* ---------- Calendar ---------- */
function renderCalendar() {
  const m = fromKey(view.calMonth);
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const start = mondayOf(first);
  const tk = todayKey();
  let cells = DOW.map(d => `<div class="cal-dow">${d}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i); const key = toKey(d);
    const other = d.getMonth() !== m.getMonth();
    const evs = (state.events[key] || []).map(e => `<span class="event-chip c${e.color || 0}">${esc(e.title)}</span>`).join("");
    const trips = state.groceryLists.filter(g => g.date === key).map(g => `<span class="event-chip c1">${esc(g.title)}</span>`).join("");
    const p = categoryProgress(key);
    cells += `<button class="cal-cell ${other ? "other" : ""} ${key === tk ? "today" : ""}" data-action="cal-day" data-id="${key}">
      <span class="dnum">${d.getDate()}</span>${evs}${trips}
      ${p.done ? `<span class="event-chip">${p.pct}% done</span>` : ""}</button>`;
  }
  app.innerHTML = `
  <div class="cal-head">
    <button class="arrow-btn" data-action="cal-prev" aria-label="Previous month">&#8249;</button>
    <h2>${MONTHS[m.getMonth()]} ${m.getFullYear()}</h2>
    <button class="arrow-btn" data-action="cal-next" aria-label="Next month">&#8250;</button>
    <button class="ghost-btn" data-action="cal-today">This month</button>
    <span class="muted small">Tap a day to add an event or open it in Today.</span>
  </div>
  <div class="cal-grid">${cells}</div>`;
}

/* ---------- Groceries ---------- */
function renderGroceries() {
  if (!view.groceryId || !state.groceryLists.find(g => g.id === view.groceryId)) {
    view.groceryId = state.groceryLists.length ? state.groceryLists[0].id : null;
  }
  const list = state.groceryLists.find(g => g.id === view.groceryId);
  const listCards = state.groceryLists.map(g => {
    const got = g.items.filter(i => i.done).length;
    return `<button class="list-card ${g.id === view.groceryId ? "selected" : ""}" data-action="pick-list" data-id="${g.id}">
      <div class="t">${fmtDay(fromKey(g.date))}</div><div class="s">${esc(g.title)}</div>
      <div class="s">${got}/${g.items.length} got</div></button>`;
  }).join("");
  let detail = `<p class="empty">No lists yet. Add one with +.</p>`;
  if (list) {
    const got = list.items.filter(i => i.done).length;
    const rows = list.items.map(i => `<li class="${i.done ? "done" : ""}">${checkBtn(i.done, "toggle-grocery", i.id)}
      <div class="item-main"><div class="item-title">${esc(i.name)}</div>${i.qty ? `<div class="item-note">Qty: ${esc(i.qty)}</div>` : ""}</div>
      <span class="row-actions"><button class="icon-btn" data-action="del-grocery" data-id="${i.id}" title="Delete">&#10005;</button></span></li>`).join("");
    detail = `
      <div class="card-head"><h2>${fmtDay(fromKey(list.date))}</h2><span class="count">${got}/${list.items.length} got</span></div>
      <div class="muted" style="margin-bottom:6px">${esc(list.title)}</div>
      <div class="form-row" style="margin:10px 0 6px">
        <input class="text-input" id="gName" placeholder="Add item">
        <input class="num-input" id="gQty" placeholder="Qty" style="width:80px">
        <button class="primary-btn" data-action="add-grocery">Add</button>
      </div>
      <ul class="checklist">${rows || `<li class="empty">Nothing on this list yet.</li>`}</ul>
      <div class="form-row"><button class="ghost-btn" data-action="edit-list">Rename list</button><button class="ghost-btn" data-action="del-list">Delete list</button></div>`;
  }
  const mon = fromKey(view.weekMon);
  const mealDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i); const key = toKey(d); const meal = state.meals[key] || {};
    return `<div class="meal-day"><h4>${DOW[i]} ${d.getDate()}</h4>
      <label>First meal</label><input data-meal="${key}:first" value="${esc(meal.first || "")}" placeholder="Tap to plan">
      <label>Lunch</label><input data-meal="${key}:lunch" value="${esc(meal.lunch || "")}" placeholder="Tap to plan">
      <label>Dinner</label><input data-meal="${key}:dinner" value="${esc(meal.dinner || "")}" placeholder="Tap to plan"></div>`;
  }).join("");
  app.innerHTML = `
  <div class="cols-2" style="grid-template-columns:.85fr 1.4fr">
    <section class="card">
      <div class="card-head"><h2>Lists</h2><button class="add-btn" data-action="add-list" title="Add list">+</button></div>
      ${listCards || `<p class="empty">No lists yet.</p>`}
    </section>
    <section class="card">${detail}</section>
  </div>
  <section class="card" style="margin-top:16px">
    <div class="card-head"><h2>Meals this week</h2>
      <span><button class="arrow-btn" data-action="week-prev">&#8249;</button> <span class="count">${fmtRange(mon)}</span> <button class="arrow-btn" data-action="week-next">&#8250;</button>
      <button class="ghost-btn" data-action="copy-meals">Copy last week</button></span></div>
    <div class="meals">${mealDays}</div>
  </section>`;
  app.querySelectorAll("[data-meal]").forEach(inp => inp.addEventListener("change", () => {
    const [key, slot] = inp.dataset.meal.split(":");
    if (!state.meals[key]) state.meals[key] = {};
    state.meals[key][slot] = inp.value; save(); toast("Meal saved");
  }));
}

/* ---------- Skin & Hair ---------- */
function renderSkin() {
  const dow = view.skinDow;
  const day = state.skinWeek[dow];
  const dateForDow = addDays(fromKey(view.weekMon), dow);
  const key = toKey(dateForDow);
  const d = dayState(key);
  const dayName = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][dow];
  const strip = state.skinWeek.map((s, i) => `<button class="day-cell ${i === dow ? "selected" : ""}" data-action="skin-day" data-id="${i}">
    <div class="dow">${DOW[i]}</div><div class="daylabel">${esc(s.label)}</div></button>`).join("");
  function partHTML(part, label, dotC) {
    const steps = day[part];
    const rows = steps.map(s => {
      const done = d.skinDone[part].includes(s.id);
      return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-skin", part + ":" + s.id)}
        <div class="item-main"><div class="item-title">${esc(s.name)}${s.toBuy ? `<span class="tag tobuy">to buy</span>` : ""}</div>${s.note ? `<div class="item-note">${esc(s.note)}</div>` : ""}</div>
        <span class="row-actions"><button class="icon-btn" data-action="edit-skin" data-id="${part}:${s.id}" title="Edit">&#8230;</button></span></li>`;
    }).join("");
    return `<section class="card">
      <div class="card-head"><h3><span class="dot" style="background:${dotC};display:inline-block;margin-right:8px"></span>${label}</h3><span class="count">${d.skinDone[part].length}/${steps.length}</span></div>
      <ul class="checklist">${rows || `<li class="empty">No steps for ${label.toLowerCase()} on ${dayName}.</li>`}</ul>
      <div class="form-row"><button class="ghost-btn" data-action="add-skin" data-id="${part}">+ Add step</button></div>
    </section>`;
  }
  app.innerHTML = `
  <div class="cal-head"><h2>${dayName}</h2><span class="muted">${esc(day.label)}</span>
    <button class="ghost-btn" data-action="rename-day">Rename day</button>
    <span class="muted small">Showing ${fmtDay(dateForDow)}. Checks count toward that date.</span></div>
  <div class="week">${strip}</div>
  <div class="cols-3" style="margin-top:16px">
    ${partHTML("morning", "Morning skin", "var(--c-skin)")}
    ${partHTML("night", "Night skin", "var(--c-trackers)")}
    ${partHTML("hair", "Hair", "var(--c-habits)")}
  </div>`;
}

/* ---------- Products ---------- */
function renderProducts() {
  const cats = [...new Set(state.products.map(p => p.category))];
  const filters = [["all", "All"], ["tobuy", "To buy"], ["have", "Got it"]];
  const filterRow = filters.map(([v, l]) => `<button class="pill ${view.productFilter === v ? "active" : ""}" data-action="prod-filter" data-id="${v}">${l}</button>`).join("");
  const cards = cats.map(cat => {
    const items = state.products.filter(p => p.category === cat && (view.productFilter === "all" || p.status === view.productFilter));
    if (!items.length) return "";
    const rows = items.map(p => `<div class="prod-item">
      <div class="item-main"><div class="item-title">${esc(p.name)}${p.status === "tobuy" ? `<span class="tag tobuy">to buy</span>` : ""}</div>${p.note ? `<div class="item-note">${esc(p.note)}</div>` : ""}</div>
      <span class="prod-actions">
        <button class="chip-btn ${p.status === "tobuy" ? "on" : ""}" data-action="prod-status" data-id="${p.id}:tobuy">To buy</button>
        <button class="chip-btn ${p.status === "have" ? "on" : ""}" data-action="prod-status" data-id="${p.id}:have">Got it</button>
        <button class="chip-btn" data-action="prod-del" data-id="${p.id}">Delete</button>
      </span></div>`).join("");
    return `<section class="card"><div class="card-head"><h3>${esc(cat)}</h3><span class="count">${items.length}</span></div>${rows}</section>`;
  }).join("");
  const toBuyCount = state.products.filter(p => p.status === "tobuy").length;
  app.innerHTML = `
  <div class="cal-head"><h2>Your products</h2><span class="muted">${toBuyCount} to buy</span>
    <button class="primary-btn" data-action="add-product">Add product</button></div>
  <div class="filter-row">${filterRow}</div>
  <div class="prod-grid">${cards || `<section class="card"><p class="empty">Nothing here under this filter.</p></section>`}</div>`;
}

/* ---------- Money ---------- */
function renderMoney() {
  const now = new Date();
  const monthKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  const monthExpenses = state.expenses.filter(e => e.date.startsWith(monthKey));
  const spent = monthExpenses.reduce((a, e) => a + Number(e.amount || 0), 0);
  const budget = Number(state.settings.budget || 0);
  const remaining = budget - spent;
  const weeks = [];
  const thisMon = mondayOf(now);
  for (let i = 3; i >= 0; i--) {
    const mon = addDays(thisMon, -7 * i); const sun = addDays(mon, 6);
    const total = state.expenses.filter(e => { const d = fromKey(e.date); return d >= mon && d <= sun; }).reduce((a, e) => a + Number(e.amount || 0), 0);
    weeks.push({ label: MONTHS[mon.getMonth()].slice(0, 3) + " " + mon.getDate(), total });
  }
  const maxWeek = Math.max(...weeks.map(w => w.total), 1);
  const weekBudget = budget / 4.33;
  const bars = weeks.map(w => `<div class="bar-wrap"><div class="bar-amt">${money(w.total)}</div>
    <div class="bar ${w.total > weekBudget ? "over" : ""}" style="height:${Math.max(3, w.total / maxWeek * 100)}%"></div>
    <div class="bar-label">Week of<br>${w.label}</div></div>`).join("");
  const byCat = {};
  monthExpenses.forEach(e => { byCat[e.category || "Other"] = (byCat[e.category || "Other"] || 0) + Number(e.amount || 0); });
  const catRows = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="prod-item"><div class="item-main"><div class="item-title">${esc(c)}</div></div><span class="count">${money(v)}</span></div>`).join("") || `<p class="empty">No spending logged this month yet.</p>`;
  const rows = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(e => `<li>
    <span class="item-time">${fmtDay(fromKey(e.date))}</span>
    <div class="item-main"><div class="item-title">${esc(e.label)}</div><div class="item-note">${esc(e.category || "Other")}</div></div>
    <span class="count">${money(e.amount)}</span>
    <span class="row-actions"><button class="icon-btn" data-action="del-expense" data-id="${e.id}" title="Delete">&#10005;</button></span></li>`).join("");
  app.innerHTML = `
  <div class="money-stats">
    <section class="card"><div class="muted small">Spent in ${MONTHS[now.getMonth()]}</div><div class="stat-num">${money(spent)}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${budget ? Math.min(100, spent / budget * 100) : 0}%;background:${spent > budget ? "var(--c-skin)" : "var(--green)"}"></div></div>
      <div class="muted small" style="margin-top:7px">of ${money(budget)} budget</div></section>
    <section class="card"><div class="muted small">Remaining</div><div class="stat-num" style="color:${remaining < 0 ? "var(--c-skin)" : "inherit"}">${money(remaining)}</div>
      <div class="form-row"><input class="num-input" id="budgetInput" type="number" min="0" step="10" value="${budget}"><button class="ghost-btn" data-action="save-budget">Set monthly budget</button></div></section>
    <section class="card"><div class="muted small">Entries this month</div><div class="stat-num">${monthExpenses.length}</div>
      <div class="muted small" style="margin-top:7px">Average ${monthExpenses.length ? money(spent / monthExpenses.length) : "$0"} per entry</div></section>
  </div>
  <div class="cols-2" style="margin-top:16px">
    <section class="card"><div class="card-head"><h2>Spending by week</h2></div><div class="bars">${bars}</div>
      <p class="muted small">Orange weeks went over a quarter of the monthly budget.</p></section>
    <section class="card"><div class="card-head"><h2>By category, this month</h2></div>${catRows}</section>
  </div>
  <section class="card" style="margin-top:16px">
    <div class="card-head"><h2>Log spending</h2></div>
    <div class="form-row" style="margin-top:0">
      <input class="text-input" id="expLabel" placeholder="What was it?">
      <input class="num-input" id="expAmount" type="number" min="0" step="0.01" placeholder="Amount">
      <input class="text-input" id="expCat" placeholder="Category" style="flex:0 1 160px">
      <input class="text-input" id="expDate" type="date" value="${todayKey()}" style="flex:0 1 160px">
      <button class="primary-btn" data-action="add-expense">Add</button>
    </div>
    <ul class="checklist" style="margin-top:10px">${rows || `<li class="empty">No entries yet. Log your first one above.</li>`}</ul>
  </section>`;
}

/* ---------- Rules ---------- */
function renderRules() {
  const rows = state.rules.map((r, i) => `<li>
    <span class="item-time" style="min-width:30px">${i + 1}.</span>
    <div class="item-main"><div class="item-title" style="font-weight:500">${esc(r.text)}</div></div>
    <span class="row-actions">
      <button class="icon-btn" data-action="rule-up" data-id="${r.id}" title="Move up">&#8593;</button>
      <button class="icon-btn" data-action="rule-down" data-id="${r.id}" title="Move down">&#8595;</button>
      <button class="icon-btn" data-action="edit-rule" data-id="${r.id}" title="Edit">&#8230;</button>
    </span></li>`).join("");
  app.innerHTML = `
  <section class="card" style="max-width:820px">
    <div class="card-head"><h2>My rules</h2><span class="count">${state.rules.length} rules</span></div>
    <p class="muted" style="margin-top:0">The short list you actually live by. Keep it honest and keep it short.</p>
    <ul class="checklist">${rows || `<li class="empty">No rules yet.</li>`}</ul>
    <div class="form-row"><input class="text-input" id="ruleInput" placeholder="Add a rule you will actually keep"><button class="primary-btn" data-action="add-rule">Add rule</button></div>
  </section>`;
}

/* ---------- modals ---------- */
function simpleModal(title, fields, onSave, extraButtons) {
  const html = `<h3>${esc(title)}</h3>` + fields.map(f => {
    if (f.type === "select") return `<label>${esc(f.label)}</label><select class="select-input" id="mf_${f.key}">${f.options.map(o => `<option value="${esc(o.v)}" ${o.v === f.value ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select>`;
    if (f.type === "checkbox") return `<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--ink)"><input type="checkbox" id="mf_${f.key}" ${f.value ? "checked" : ""}> ${esc(f.label)}</label>`;
    return `<label>${esc(f.label)}</label><input class="text-input" id="mf_${f.key}" type="${f.type || "text"}" value="${esc(f.value || "")}" placeholder="${esc(f.placeholder || "")}">`;
  }).join("") + `<div class="modal-actions">${extraButtons || ""}<button class="ghost-btn" id="mfCancel">Cancel</button><button class="primary-btn" id="mfSave">Save</button></div>`;
  openModal(html);
  document.getElementById("mfCancel").onclick = closeModal;
  document.getElementById("mfSave").onclick = () => {
    const out = {};
    fields.forEach(f => { const el = document.getElementById("mf_" + f.key); out[f.key] = f.type === "checkbox" ? el.checked : el.value.trim(); });
    onSave(out); closeModal(); render();
  };
  const first = document.querySelector("#modalBox input, #modalBox select");
  if (first) first.focus();
}
function deleteBtn(label, fn) {
  return `<button class="ghost-btn" style="margin-right:auto;color:#b3402e" onclick="window.__modalDelete && window.__modalDelete()">${label}</button>`;
}
function withDelete(fn) { window.__modalDelete = () => { fn(); closeModal(); render(); toast("Deleted"); }; }

function settingsModal() {
  openModal(`<h3>Settings</h3>
    <label>Your name (used in the greeting)</label>
    <input class="text-input" id="setName" value="${esc(state.settings.name)}" placeholder="e.g. Alex">
    <label>Theme</label>
    <select class="select-input" id="setTheme"><option value="light" ${state.settings.theme === "light" ? "selected" : ""}>Light</option><option value="dark" ${state.settings.theme === "dark" ? "selected" : ""}>Dark</option></select>
    <label>Your data</label>
    <p class="muted small" style="margin:4px 0 8px">Everything is stored only in this browser. Export a backup before switching devices.</p>
    <div class="form-row">
      <button class="ghost-btn" id="exportBtn">Export JSON</button>
      <button class="ghost-btn" id="importBtn">Import JSON</button>
      <input type="file" id="importFile" accept="application/json" hidden>
      <button class="ghost-btn" id="resetBtn" style="color:#b3402e">Reset demo data</button>
    </div>
    <div class="modal-actions"><button class="ghost-btn" id="setCancel">Cancel</button><button class="primary-btn" id="setSave">Save</button></div>`);
  document.getElementById("setCancel").onclick = closeModal;
  document.getElementById("setSave").onclick = () => {
    state.settings.name = document.getElementById("setName").value.trim();
    state.settings.theme = document.getElementById("setTheme").value;
    closeModal(); render(); toast("Settings saved");
  };
  document.getElementById("exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "cairn-routine-backup.json"; a.click();
    URL.revokeObjectURL(a.href);
  };
  const fileInput = document.getElementById("importFile");
  document.getElementById("importBtn").onclick = () => fileInput.click();
  fileInput.onchange = () => {
    const f = fileInput.files[0]; if (!f) return;
    f.text().then(txt => {
      try { const parsed = JSON.parse(txt); if (!parsed.settings || !parsed.schedule) throw new Error("bad file"); state = parsed; closeModal(); render(); toast("Backup imported"); }
      catch (e) { toast("That file does not look like a Cairn Routine backup"); }
    });
  };
  document.getElementById("resetBtn").onclick = () => {
    if (confirm("Reset everything back to the starter demo data? Your current data will be replaced.")) {
      state = seedState(); view.date = todayKey(); view.weekMon = toKey(mondayOf(new Date())); closeModal(); render(); toast("Demo data restored");
    }
  };
}

/* ---------- actions ---------- */
document.getElementById("themeBtn").addEventListener("click", () => {
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark"; render();
});
document.getElementById("settingsBtn").addEventListener("click", settingsModal);
document.getElementById("brand").addEventListener("click", () => { view.tab = "Today"; view.date = todayKey(); view.weekMon = toKey(mondayOf(new Date())); render(); });

document.addEventListener("click", e => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action; const id = el.dataset.id;
  const d = dayState(view.date);

  if (action === "tab") { view.tab = id; render(); }
  else if (action === "pick-day") { view.date = id; render(); }
  else if (action === "week-prev") { view.weekMon = toKey(addDays(fromKey(view.weekMon), -7)); render(); }
  else if (action === "week-next") { view.weekMon = toKey(addDays(fromKey(view.weekMon), 7)); render(); }
  else if (action === "week-today") { view.weekMon = toKey(mondayOf(new Date())); view.date = todayKey(); render(); }
  else if (action === "goto-skin") { view.tab = "Skin & Hair"; view.skinDow = dowIndex(fromKey(view.date)); render(); }
  else if (action === "toggle-schedule") { toggleIn(d.scheduleDone, id); render(); }
  else if (action === "toggle-tracker") { toggleIn(d.trackerDone, id); render(); }
  else if (action === "toggle-habit") { toggleIn(d.habitsDone, id); render(); }
  else if (action === "water") { const n = Number(id); d.water = d.water === n ? n - 1 : n; render(); }
  else if (action === "mood") { d.mood = d.mood === id ? null : id; render(); }
  else if (action === "energy") { const n = Number(id); d.energy = d.energy === n ? null : n; render(); }
  else if (action === "save-notes") { d.notes = document.getElementById("dayNotes").value; render(); toast("Note saved"); }
  else if (action === "edit-tags") {
    simpleModal("Day tags", [{ key: "tags", label: "Tags for " + fmtDay(fromKey(view.date)), value: d.tags || skinFor(view.date).label, placeholder: "Home day · Recovery · wash day" }],
      out => { d.tags = out.tags; });
  }
  else if (action === "add-schedule") {
    simpleModal("Add schedule item", [
      { key: "time", label: "Time", placeholder: "7:30 am" }, { key: "title", label: "What", placeholder: "Morning walk" }, { key: "note", label: "Note (optional)" }
    ], out => { if (out.title) { state.schedule.push({ id: uid(), time: out.time, title: out.title, note: out.note }); sortSchedule(); } });
  }
  else if (action === "edit-schedule") {
    const s = state.schedule.find(x => x.id === id); if (!s) return;
    withDelete(() => { state.schedule = state.schedule.filter(x => x.id !== id); Object.values(state.days).forEach(dd => { dd.scheduleDone = dd.scheduleDone.filter(x => x !== id); }); });
    simpleModal("Edit schedule item", [
      { key: "time", label: "Time", value: s.time }, { key: "title", label: "What", value: s.title }, { key: "note", label: "Note", value: s.note }
    ], out => { s.time = out.time; s.title = out.title; s.note = out.note; sortSchedule(); }, deleteBtn("Delete item"));
  }
  else if (action === "add-tracker") {
    simpleModal("Add tracker", [{ key: "name", label: "Name", placeholder: "Vitamin D" }, { key: "sub", label: "Detail (optional)", placeholder: "With breakfast" }],
      out => { if (out.name) state.trackers.push({ id: uid(), name: out.name, sub: out.sub }); });
  }
  else if (action === "edit-tracker") {
    const t = state.trackers.find(x => x.id === id); if (!t) return;
    withDelete(() => { state.trackers = state.trackers.filter(x => x.id !== id); });
    simpleModal("Edit tracker", [{ key: "name", label: "Name", value: t.name }, { key: "sub", label: "Detail", value: t.sub }],
      out => { t.name = out.name; t.sub = out.sub; }, deleteBtn("Delete tracker"));
  }
  else if (action === "add-habit") {
    simpleModal("Add habit", [{ key: "name", label: "Habit", placeholder: "In bed by 10 pm" }],
      out => { if (out.name) state.habits.push({ id: uid(), name: out.name, dot: "#e8a2b4" }); });
  }
  else if (action === "edit-habit") {
    const h = state.habits.find(x => x.id === id); if (!h) return;
    withDelete(() => { state.habits = state.habits.filter(x => x.id !== id); });
    simpleModal("Edit habit", [{ key: "name", label: "Habit", value: h.name }],
      out => { h.name = out.name; }, deleteBtn("Delete habit"));
  }
  else if (action === "intention-inc" || action === "intention-dec") {
    const it = state.intentions.find(x => x.id === id); if (!it) return;
    it.progress = Math.max(0, Math.min(100, it.progress + (action === "intention-inc" ? 10 : -10))); render();
  }
  else if (action === "add-intention") {
    simpleModal("Add intention", [{ key: "title", label: "Intention", placeholder: "Run a 5k" }, { key: "sub", label: "Timeframe", placeholder: "This month" }],
      out => { if (out.title) state.intentions.push({ id: uid(), title: out.title, sub: out.sub, progress: 0 }); });
  }
  else if (action === "edit-intention") {
    const it = state.intentions.find(x => x.id === id); if (!it) return;
    withDelete(() => { state.intentions = state.intentions.filter(x => x.id !== id); });
    simpleModal("Edit intention", [{ key: "title", label: "Intention", value: it.title }, { key: "sub", label: "Timeframe", value: it.sub }],
      out => { it.title = out.title; it.sub = out.sub; }, deleteBtn("Delete intention"));
  }
  /* calendar */
  else if (action === "cal-prev") { const m = fromKey(view.calMonth); view.calMonth = toKey(new Date(m.getFullYear(), m.getMonth() - 1, 1)); render(); }
  else if (action === "cal-next") { const m = fromKey(view.calMonth); view.calMonth = toKey(new Date(m.getFullYear(), m.getMonth() + 1, 1)); render(); }
  else if (action === "cal-today") { view.calMonth = toKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); render(); }
  else if (action === "cal-day") {
    const evs = state.events[id] || [];
    const listHTML = evs.map(ev => `<div class="prod-item"><div class="item-main"><div class="item-title">${esc(ev.title)}</div></div><button class="chip-btn" data-del-ev="${ev.id}">Delete</button></div>`).join("");
    openModal(`<h3>${fmtDay(fromKey(id))}</h3>${listHTML || `<p class="empty">No events this day.</p>`}
      <label>Add event</label><input class="text-input" id="evTitle" placeholder="Dentist, office day, trip...">
      <label>Colour</label><select class="select-input" id="evColor"><option value="0">Green</option><option value="1">Orange</option><option value="2">Pink</option><option value="3">Blue</option></select>
      <div class="modal-actions"><button class="ghost-btn" id="evOpen">Open in Today</button><button class="ghost-btn" id="evCancel">Close</button><button class="primary-btn" id="evSave">Add event</button></div>`);
    document.getElementById("evCancel").onclick = closeModal;
    document.getElementById("evOpen").onclick = () => { view.date = id; view.weekMon = toKey(mondayOf(fromKey(id))); view.tab = "Today"; closeModal(); render(); };
    document.getElementById("evSave").onclick = () => {
      const title = document.getElementById("evTitle").value.trim(); if (!title) return;
      if (!state.events[id]) state.events[id] = [];
      state.events[id].push({ id: uid(), title, color: Number(document.getElementById("evColor").value) });
      closeModal(); render(); toast("Event added");
    };
    document.querySelectorAll("[data-del-ev]").forEach(b => b.onclick = () => {
      state.events[id] = (state.events[id] || []).filter(x => x.id !== b.dataset.delEv); closeModal(); render();
    });
  }
  /* groceries */
  else if (action === "pick-list") { view.groceryId = id; render(); }
  else if (action === "add-list") {
    simpleModal("Add grocery list", [{ key: "date", label: "Trip date", type: "date", value: todayKey() }, { key: "title", label: "Title", placeholder: "Grocery trip" }],
      out => { const g = { id: uid(), date: out.date || todayKey(), title: out.title || "Grocery trip", items: [] }; state.groceryLists.push(g); view.groceryId = g.id; });
  }
  else if (action === "edit-list") {
    const g = state.groceryLists.find(x => x.id === view.groceryId); if (!g) return;
    simpleModal("Rename list", [{ key: "date", label: "Trip date", type: "date", value: g.date }, { key: "title", label: "Title", value: g.title }],
      out => { g.date = out.date || g.date; g.title = out.title || g.title; });
  }
  else if (action === "del-list") {
    state.groceryLists = state.groceryLists.filter(x => x.id !== view.groceryId); view.groceryId = null; render(); toast("List deleted");
  }
  else if (action === "add-grocery") {
    const g = state.groceryLists.find(x => x.id === view.groceryId); if (!g) return;
    const name = document.getElementById("gName").value.trim(); if (!name) return;
    g.items.push({ id: uid(), name, qty: document.getElementById("gQty").value.trim(), done: false }); render();
  }
  else if (action === "toggle-grocery") {
    const g = state.groceryLists.find(x => x.id === view.groceryId); const it = g && g.items.find(x => x.id === id);
    if (it) { it.done = !it.done; render(); }
  }
  else if (action === "del-grocery") {
    const g = state.groceryLists.find(x => x.id === view.groceryId); if (g) { g.items = g.items.filter(x => x.id !== id); render(); }
  }
  else if (action === "copy-meals") {
    const mon = fromKey(view.weekMon); let copied = 0;
    for (let i = 0; i < 7; i++) {
      const src = state.meals[toKey(addDays(mon, i - 7))]; const dstKey = toKey(addDays(mon, i));
      if (src) { state.meals[dstKey] = { ...src }; copied++; }
    }
    render(); toast(copied ? "Last week copied" : "Nothing to copy from last week");
  }
  /* skin */
  else if (action === "skin-day") { view.skinDow = Number(id); render(); }
  else if (action === "rename-day") {
    const day = state.skinWeek[view.skinDow];
    simpleModal("Rename day", [{ key: "label", label: "Day type for " + DOW[view.skinDow], value: day.label, placeholder: "Recovery · wash day" }],
      out => { if (out.label) day.label = out.label; });
  }
  else if (action === "toggle-skin") {
    const [part, sid] = id.split(":");
    const dk = toKey(addDays(fromKey(view.weekMon), view.skinDow));
    toggleIn(dayState(dk).skinDone[part], sid); render();
  }
  else if (action === "add-skin") {
    const part = id;
    simpleModal("Add step", [{ key: "name", label: "Step", placeholder: "Gentle cleanser" }, { key: "note", label: "Note (optional)" }, { key: "toBuy", label: "Mark as to buy", type: "checkbox", value: false }],
      out => { if (out.name) state.skinWeek[view.skinDow][part].push({ id: uid(), name: out.name, note: out.note, toBuy: out.toBuy }); });
  }
  else if (action === "edit-skin") {
    const [part, sid] = id.split(":");
    const step = state.skinWeek[view.skinDow][part].find(x => x.id === sid); if (!step) return;
    withDelete(() => { state.skinWeek[view.skinDow][part] = state.skinWeek[view.skinDow][part].filter(x => x.id !== sid); });
    simpleModal("Edit step", [{ key: "name", label: "Step", value: step.name }, { key: "note", label: "Note", value: step.note }, { key: "toBuy", label: "Mark as to buy", type: "checkbox", value: step.toBuy }],
      out => { step.name = out.name; step.note = out.note; step.toBuy = out.toBuy; }, deleteBtn("Delete step"));
  }
  /* products */
  else if (action === "prod-filter") { view.productFilter = id; render(); }
  else if (action === "prod-status") {
    const [pid, st] = id.split(":"); const p = state.products.find(x => x.id === pid);
    if (p) { p.status = st; render(); }
  }
  else if (action === "prod-del") { state.products = state.products.filter(x => x.id !== id); render(); toast("Product deleted"); }
  else if (action === "add-product") {
    simpleModal("Add product", [
      { key: "name", label: "Product", placeholder: "Niacinamide gel" },
      { key: "category", label: "Category", placeholder: "Moisturiser" },
      { key: "note", label: "Note (optional)" },
      { key: "status", label: "Status", type: "select", value: "tobuy", options: [{ v: "tobuy", l: "To buy" }, { v: "have", l: "Got it" }] }
    ], out => { if (out.name) state.products.push({ id: uid(), name: out.name, category: out.category || "Other", note: out.note, status: out.status }); });
  }
  /* money */
  else if (action === "save-budget") {
    const v = Number(document.getElementById("budgetInput").value);
    if (v >= 0) { state.settings.budget = v; render(); toast("Budget set"); }
  }
  else if (action === "add-expense") {
    const label = document.getElementById("expLabel").value.trim();
    const amount = Number(document.getElementById("expAmount").value);
    const cat = document.getElementById("expCat").value.trim() || "Other";
    const date = document.getElementById("expDate").value || todayKey();
    if (!label || !(amount > 0)) { toast("Add a label and an amount"); return; }
    state.expenses.push({ id: uid(), label, amount, category: cat, date }); render(); toast("Spending logged");
  }
  else if (action === "del-expense") { state.expenses = state.expenses.filter(x => x.id !== id); render(); }
  /* rules */
  else if (action === "add-rule") {
    const v = document.getElementById("ruleInput").value.trim(); if (!v) return;
    state.rules.push({ id: uid(), text: v }); render();
  }
  else if (action === "edit-rule") {
    const r = state.rules.find(x => x.id === id); if (!r) return;
    withDelete(() => { state.rules = state.rules.filter(x => x.id !== id); });
    simpleModal("Edit rule", [{ key: "text", label: "Rule", value: r.text }],
      out => { if (out.text) r.text = out.text; }, deleteBtn("Delete rule"));
  }
  else if (action === "rule-up" || action === "rule-down") {
    const i = state.rules.findIndex(x => x.id === id); const j = action === "rule-up" ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < state.rules.length) { const t = state.rules[i]; state.rules[i] = state.rules[j]; state.rules[j] = t; render(); }
  }
});

function sortSchedule() {
  function mins(t) {
    const m = String(t).trim().toLowerCase().match(/(\d{1,2}):(\d{2})\s*(am|pm)?/);
    if (!m) return 9999;
    let h = Number(m[1]); const min = Number(m[2]);
    if (m[3] === "pm" && h < 12) h += 12; if (m[3] === "am" && h === 12) h = 0;
    return h * 60 + min;
  }
  state.schedule.sort((a, b) => mins(a.time) - mins(b.time));
}

/* ---------- init ---------- */
render();

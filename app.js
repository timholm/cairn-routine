"use strict";
/* Cairn Routine v2: a calm daily dashboard. Data lives in localStorage. */

const APP_NAME = "Cairn Routine";
const APP_VERSION = "2.0.2";
const STORE_KEY = "cairn-routine-v1";
const TABS = ["Today", "Work", "Calendar", "Groceries", "Self-care", "Fitness", "Notebook", "Money", "Rules"];
const MOODS = ["Heavy", "Low", "Okay", "Good", "Bright"];
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const PRIORITIES = ["High", "Medium", "Low", "None"];
const PRIO_ORDER = { High: 0, Medium: 1, Low: 2, None: 3 };
const EXPENSE_CATS = ["Groceries", "Rent", "Cafe", "Bills & subscriptions", "Loans & credit cards", "Fun & entertainment", "Clothes", "Other"];
const WORKOUT_TYPES = ["Yoga", "Gym", "Cardio", "Walk", "Run", "Strength", "Rest"];
const TYPE_COLORS = { Yoga: "#9ccb9b", Gym: "#f0a24a", Cardio: "#e8a2b4", Walk: "#7aa7d9", Run: "#b48ad9", Strength: "#d8cfb8", Rest: "#c9c2b2" };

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
function monthKeyOf(key) { return key.slice(0, 7); }
function addMonthsToKey(mk, n) { const p = mk.split("-").map(Number); const d = new Date(p[0], p[1] - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function monthLabel(mk) { const p = mk.split("-").map(Number); return MONTHS[p[1] - 1] + " " + p[0]; }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function money(n) { const v = Number(n || 0); return (v < 0 ? "-$" : "$") + Math.abs(v).toFixed(2).replace(/\.00$/, ""); }
function cleanHTML(html) {
  return String(html || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+="[^"]*"/gi, "").replace(/\son\w+='[^']*'/gi, "");
}

/* ---------- seed data ---------- */
function seedState() {
  const t = new Date();
  const mon = mondayOf(t);
  const tk = todayKey();
  const mk = monthKeyOf(tk);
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
    version: 2,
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
      { id: uid(), name: "Meditation", sub: "", counter: true, counterStart: toKey(addDays(t, -11)) },
      { id: uid(), name: "Magnesium", sub: "With dinner", counter: false, counterStart: null },
      { id: uid(), name: "Vitamin D", sub: "With breakfast", counter: false, counterStart: null },
      { id: uid(), name: "B12", sub: "", counter: false, counterStart: null },
      { id: uid(), name: "Read a book", sub: "10 pages", counter: false, counterStart: null }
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
    reminders: [
      { id: uid(), text: "Water the plants", done: false },
      { id: uid(), text: "Charge headphones tonight", done: false }
    ],
    tasks: [
      { id: uid(), title: "Plan the week ahead", date: toKey(addDays(t, -1)), time: "9:00", ampm: "AM", priority: "Medium", done: false },
      { id: uid(), title: "Reply to messages", date: tk, time: "10:00", ampm: "AM", priority: "High", done: false },
      { id: uid(), title: "Book a dentist appointment", date: tk, time: "2:00", ampm: "PM", priority: "Low", done: false },
      { id: uid(), title: "Tidy the desk", date: toKey(addDays(t, 1)), time: "11:00", ampm: "AM", priority: "None", done: false },
      { id: uid(), title: "Review the monthly budget", date: toKey(addDays(t, 3)), time: "6:00", ampm: "PM", priority: "Medium", done: false }
    ],
    fitness: {
      goal: 5,
      log: [
        { id: uid(), date: toKey(mon), type: "Yoga", minutes: 30, notes: "Morning flow", done: true },
        { id: uid(), date: toKey(addDays(mon, 2)), type: "Gym", minutes: 45, notes: "Upper body", done: true },
        { id: uid(), date: tk, type: "Yoga", minutes: 25, notes: "", done: false },
        { id: uid(), date: toKey(addDays(mon, 4)), type: "Cardio", minutes: 20, notes: "Easy pace", done: false }
      ],
      weekStats: { [toKey(mon)]: { steps: 18400, calories: 5200 } }
    },
    notebook: {
      pages: [
        { id: uid(), title: "Welcome", html: "<h1>Welcome to your notebook</h1><p>Use this space for longer notes: plans, lists, journal entries, anything that does not fit in a checklist.</p><p>Pages save automatically as you type.</p>", updated: tk },
        { id: uid(), title: "Ideas", html: "<h2>Ideas to explore</h2><ul><li>Weekend project list</li><li>Books to read next</li><li>Gift ideas for the family</li></ul>", updated: tk }
      ]
    },
    selfCare: {
      week: skinWeek,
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
      ]
    },
    days: {},
    events: {},
    groceryLists: [
      { id: uid(), date: toKey(addDays(mon, 3)), title: "Grocery trip", items: [
        { id: uid(), name: "Protein bars", qty: "", done: false },
        { id: uid(), name: "Tofu", qty: "2", done: false },
        { id: uid(), name: "Lentils", qty: "1 bag", done: false }
      ] }
    ],
    meals: {},
    money: {
      income: [
        { id: uid(), source: "Paycheck", amount: 2400, date: mk + "-01" },
        { id: uid(), source: "Side project", amount: 350, date: mk + "-15" }
      ],
      bills: [
        { id: uid(), name: "Rent", amount: 1200, dueDay: 1, paidMonths: { [mk]: true } },
        { id: uid(), name: "Electricity", amount: 85, dueDay: 12, paidMonths: {} },
        { id: uid(), name: "Phone", amount: 45, dueDay: 20, paidMonths: {} },
        { id: uid(), name: "Subscriptions", amount: 25, dueDay: 5, paidMonths: {} }
      ]
    },
    expenses: [
      { id: uid(), label: "Weekly groceries", amount: 64.2, category: "Groceries", date: toKey(addDays(t, -2)) },
      { id: uid(), label: "Bus pass top-up", amount: 18, category: "Other", date: toKey(addDays(t, -1)) },
      { id: uid(), label: "Coffee with a friend", amount: 6.5, category: "Cafe", date: tk }
    ],
    rules: [
      { id: uid(), text: "Phone away by 9 pm. The day ends when the phone goes in the drawer." },
      { id: uid(), text: "No nap after 3 pm. A walk instead." },
      { id: uid(), text: "Skincare happens even on tired days. The short version still counts." },
      { id: uid(), text: "One small step done beats a perfect plan skipped." },
      { id: uid(), text: "Lights out by 10 pm on weeknights." }
    ]
  };
}

/* ---------- migration: v1 state -> v2 shape, user data preserved ---------- */
function migrateState(raw) {
  const base = seedState();
  if (!raw || typeof raw !== "object") return base;
  const s = base;
  if (raw.settings && typeof raw.settings === "object") s.settings = { ...base.settings, ...raw.settings };
  if (Array.isArray(raw.schedule)) s.schedule = raw.schedule;
  if (Array.isArray(raw.trackers)) s.trackers = raw.trackers.map(t => ({ counter: false, counterStart: null, ...t }));
  if (Array.isArray(raw.habits)) s.habits = raw.habits;
  if (Array.isArray(raw.intentions)) s.intentions = raw.intentions;
  if (Array.isArray(raw.reminders)) s.reminders = raw.reminders;
  if (Array.isArray(raw.tasks)) s.tasks = raw.tasks;
  if (raw.fitness && typeof raw.fitness === "object") {
    s.fitness = { goal: Number(raw.fitness.goal) || 5, log: Array.isArray(raw.fitness.log) ? raw.fitness.log : [], weekStats: raw.fitness.weekStats || {} };
  }
  if (raw.notebook && Array.isArray(raw.notebook.pages)) {
    s.notebook = { pages: raw.notebook.pages.map(p => ({ id: p.id || uid(), title: p.title || "Untitled", html: cleanHTML(p.html || ""), updated: p.updated || todayKey() })) };
  }
  const week = (raw.selfCare && Array.isArray(raw.selfCare.week)) ? raw.selfCare.week : (Array.isArray(raw.skinWeek) ? raw.skinWeek : null);
  if (week && week.length === 7) {
    s.selfCare.week = week.map(d => ({ label: d.label || "Recovery", morning: d.morning || [], night: d.night || [], hair: d.hair || [] }));
  }
  const prods = (raw.selfCare && Array.isArray(raw.selfCare.products)) ? raw.selfCare.products : (Array.isArray(raw.products) ? raw.products : null);
  if (prods) s.selfCare.products = prods;
  if (raw.days && typeof raw.days === "object") s.days = raw.days;
  if (raw.events && typeof raw.events === "object") s.events = raw.events;
  if (Array.isArray(raw.groceryLists)) s.groceryLists = raw.groceryLists;
  if (raw.meals && typeof raw.meals === "object") s.meals = raw.meals;
  if (Array.isArray(raw.expenses)) s.expenses = raw.expenses;
  if (raw.money && typeof raw.money === "object") {
    s.money = {
      income: Array.isArray(raw.money.income) ? raw.money.income : [],
      bills: Array.isArray(raw.money.bills) ? raw.money.bills.map(b => ({ paidMonths: {}, ...b })) : []
    };
  }
  if (Array.isArray(raw.rules)) s.rules = raw.rules;
  s.version = 2;
  return s;
}

/* ---------- state ---------- */
let state;
try {
  const raw = localStorage.getItem(STORE_KEY);
  state = raw ? migrateState(JSON.parse(raw)) : seedState();
} catch (e) { state = seedState(); }
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

let view = {
  tab: "Today", date: todayKey(), weekMon: toKey(mondayOf(new Date())),
  calMonth: toKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
  skinDow: dowIndex(new Date()), groceryId: null, productFilter: "all",
  workMode: "day", workDate: todayKey(), selfSub: "routine",
  fitnessWeekMon: toKey(mondayOf(new Date())), notebookId: null,
  moneyMode: "month", moneyMonth: monthKeyOf(todayKey()), moneyCat: "Groceries"
};

function dayState(key) {
  if (!state.days[key]) state.days[key] = { scheduleDone: [], trackerDone: [], habitsDone: [], skinDone: { morning: [], night: [], hair: [] }, water: 0, mood: null, energy: null, notes: "", tags: "" };
  const d = state.days[key];
  d.scheduleDone = d.scheduleDone || []; d.trackerDone = d.trackerDone || []; d.habitsDone = d.habitsDone || [];
  d.skinDone = d.skinDone || { morning: [], night: [], hair: [] };
  ["morning", "night", "hair"].forEach(p => { d.skinDone[p] = d.skinDone[p] || []; });
  if (d.water == null) d.water = 0;
  if (d.notes == null) d.notes = ""; if (d.tags == null) d.tags = "";
  return d;
}
function skinFor(key) { return state.selfCare.week[dowIndex(fromKey(key))]; }

/* ---------- work / fitness / self-care progress ---------- */
function taskMinutes(t) {
  const m = String(t.time || "").trim().match(/(\d{1,2}):(\d{2})/);
  if (!m) return 9999;
  let h = Number(m[1]); const min = Number(m[2]);
  if (t.ampm === "PM" && h < 12) h += 12; if (t.ampm === "AM" && h === 12) h = 0;
  return h * 60 + min;
}
function sortTasks(list) {
  return [...list].sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1) || taskMinutes(a) - taskMinutes(b) || (PRIO_ORDER[a.priority] ?? 3) - (PRIO_ORDER[b.priority] ?? 3));
}
function tasksOn(key) { return sortTasks(state.tasks.filter(t => t.date === key)); }
function workProgress(key) {
  const items = tasksOn(key);
  const done = items.filter(t => t.done).length;
  return { done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0, items };
}
function fitnessOn(key) { return state.fitness.log.filter(w => w.date === key); }
function fitnessProgress(key) {
  const planned = fitnessOn(key).filter(w => w.type !== "Rest");
  const done = planned.filter(w => w.done).length;
  return { done, total: planned.length, pct: planned.length ? Math.round(done / planned.length * 100) : 0, items: fitnessOn(key) };
}
function selfCareProgress(key) {
  const d = dayState(key); const skin = skinFor(key);
  const total = skin.morning.length + skin.night.length + skin.hair.length;
  const done = d.skinDone.morning.length + d.skinDone.night.length + d.skinDone.hair.length;
  return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
}
function weekWorkoutStats(monKey) {
  const mon = fromKey(monKey); const sun = addDays(mon, 6);
  const entries = state.fitness.log.filter(w => { const d = fromKey(w.date); return d >= mon && d <= sun; });
  const doneWorkouts = entries.filter(w => w.done && w.type !== "Rest");
  const byType = {};
  doneWorkouts.forEach(w => { byType[w.type] = (byType[w.type] || 0) + Number(w.minutes || 0); });
  return {
    entries, count: doneWorkouts.length,
    minutes: doneWorkouts.reduce((a, w) => a + Number(w.minutes || 0), 0),
    byType
  };
}
function weekStreak() {
  const goal = Number(state.fitness.goal) || 5;
  let mon = mondayOf(new Date());
  let streak = 0;
  if (weekWorkoutStats(toKey(mon)).count >= goal) streak++;
  mon = addDays(mon, -7);
  while (weekWorkoutStats(toKey(mon)).count >= goal) { streak++; mon = addDays(mon, -7); }
  return streak;
}

/* ---------- overall progress (stones) ---------- */
function categoryProgress(key) {
  const d = dayState(key);
  const work = workProgress(key); const fit = fitnessProgress(key); const care = selfCareProgress(key);
  const trackerDone = d.trackerDone.length + (d.water > 0 ? 1 : 0) + (d.mood ? 1 : 0) + (d.energy ? 1 : 0);
  const cats = [
    { name: "Schedule", color: "var(--c-schedule)", done: d.scheduleDone.length, total: state.schedule.length },
    { name: "Work & fitness", color: "var(--c-skin)", done: work.done + fit.done, total: work.total + fit.total },
    { name: "Self-care", color: "var(--c-trackers)", done: care.done, total: care.total },
    { name: "Trackers & habits", color: "var(--c-habits)", done: trackerDone + d.habitsDone.length, total: state.trackers.length + 3 + state.habits.length }
  ];
  const done = cats.reduce((a, c) => a + c.done, 0);
  const total = cats.reduce((a, c) => a + c.total, 0);
  return { cats, done, total, pct: total ? Math.round(done / total * 100) : 0 };
}
function ringSVG(pct, size) {
  const r = (size / 2) - 3, c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(pct, 100) / 100);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="3.5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--green)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>`;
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
  const act = tabsEl.querySelector ? tabsEl.querySelector(".tab.active") : null;
  if (act && act.scrollIntoView) act.scrollIntoView({ inline: "center", block: "nearest" });
}
function render() {
  renderTabs();
  document.body.classList.toggle("dark", state.settings.theme === "dark");
  document.getElementById("themeBtn").textContent = state.settings.theme === "dark" ? "Dark" : "Light";
  if (view.tab === "Today") renderToday();
  else if (view.tab === "Work") renderWork();
  else if (view.tab === "Calendar") renderCalendar();
  else if (view.tab === "Groceries") renderGroceries();
  else if (view.tab === "Self-care") renderSelfCare();
  else if (view.tab === "Fitness") renderFitness();
  else if (view.tab === "Notebook") renderNotebook();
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
      <div class="daylabel">${esc(state.selfCare.week[i].label)}</div></button>`;
  }
  return `<div class="week-nav"><button class="arrow-btn" data-action="week-prev" aria-label="Previous week">&#8249;</button>
    <span>${fmtRange(mon)}</span><button class="arrow-btn" data-action="week-next" aria-label="Next week">&#8250;</button>
    <button class="ghost-btn" data-action="week-today">This week</button></div>
    <div class="week">${cells}</div>`;
}
function trackerSub(t, key) {
  if (t.counter && t.counterStart) {
    const n = Math.round((fromKey(key) - fromKey(t.counterStart)) / 86400000) + 1;
    return n > 0 ? "Day " + n : t.sub || "";
  }
  return t.sub || "";
}
function catCardHTML(title, prog, itemsHTML, tabName, emptyText) {
  return `<section class="card cat-card">
    <div class="card-head"><h2>${title}</h2><button class="ghost-btn" data-action="tab" data-id="${tabName}">Open</button></div>
    <div class="cat-pct">${prog.total ? prog.pct + "%" : "—"}</div>
    <div class="progress-track"><div class="progress-fill" style="width:${prog.pct}%"></div></div>
    <div class="muted small" style="margin-top:7px">${prog.total ? prog.done + " of " + prog.total + " done" : emptyText}</div>
    <ul class="cat-items">${itemsHTML}</ul>
  </section>`;
}
function renderToday() {
  const key = view.date; const d = dayState(key); const skin = skinFor(key);
  const prog = categoryProgress(key);
  const dateObj = fromKey(key);
  const dayName = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][dateObj.getDay()];
  const tags = d.tags || skin.label;

  const work = workProgress(key); const fit = fitnessProgress(key); const care = selfCareProgress(key);
  const workItems = work.items.slice(0, 4).map(t => `<li class="${t.done ? "done" : ""}"><span class="mini-check">${t.done ? "&#10003;" : "&#9675;"}</span><span>${esc(t.title)}</span>${t.priority && t.priority !== "None" ? `<span class="tag prio-${t.priority.toLowerCase()}">${t.priority}</span>` : ""}</li>`).join("");
  const fitItems = fit.items.filter(w => w.type !== "Rest").slice(0, 4).map(w => `<li class="${w.done ? "done" : ""}"><span class="mini-check">${w.done ? "&#10003;" : "&#9675;"}</span><span>${esc(w.type)}${w.minutes ? " · " + w.minutes + " min" : ""}</span></li>`).join("");
  const careNext = [];
  ["morning", "night", "hair"].forEach(part => {
    skin[part].forEach(s => { if (!d.skinDone[part].includes(s.id) && careNext.length < 3) careNext.push(s.name); });
  });
  const careItems = careNext.map(n => `<li><span class="mini-check">&#9675;</span><span>${esc(n)}</span></li>`).join("") + (care.total && care.done === care.total ? `<li class="done"><span class="mini-check">&#10003;</span><span>All steps done</span></li>` : "");

  const scheduleRows = state.schedule.map(s => {
    const done = d.scheduleDone.includes(s.id);
    return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-schedule", s.id)}
      <span class="item-time">${esc(s.time)}</span>
      <div class="item-main"><div class="item-title">${esc(s.title)}</div>${s.note ? `<div class="item-note">${esc(s.note)}</div>` : ""}</div>
      <span class="row-actions"><button class="icon-btn" data-action="edit-schedule" data-id="${s.id}" title="Edit">&#8230;</button></span></li>`;
  }).join("");

  const trackerRows = state.trackers.map(t => {
    const done = d.trackerDone.includes(t.id);
    const sub = trackerSub(t, key);
    return `<li class="${done ? "done" : ""}">${checkBtn(done, "toggle-tracker", t.id)}
      <div class="item-main"><div class="item-title">${esc(t.name)}</div>${sub ? `<div class="item-note">${esc(sub)}</div>` : ""}</div>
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

  const reminderRows = state.reminders.map(r => `<li class="${r.done ? "done" : ""}">${checkBtn(r.done, "rem-toggle", r.id)}
    <div class="item-main"><div class="item-title">${esc(r.text)}</div></div>
    <span class="row-actions"><button class="icon-btn" data-action="rem-del" data-id="${r.id}" title="Delete">&#10005;</button></span></li>`).join("");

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
  <div class="cat-cards">
    ${catCardHTML("Work", work, workItems, "Work", "No tasks planned for this day.")}
    ${catCardHTML("Fitness", fit, fitItems, "Fitness", "No workouts planned for this day.")}
    ${catCardHTML("Self-care", care, careItems, "Self-care", "No routine steps for this day.")}
  </div>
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
        <div class="card-head"><h2>Self-care</h2><button class="ghost-btn" data-action="goto-selfcare">Edit</button></div>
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
        <div class="card-head"><h2>Reminders</h2></div>
        <ul class="checklist">${reminderRows || `<li class="empty">No reminders. Add a short one below.</li>`}</ul>
        <div class="form-row"><input class="text-input" id="remInput" placeholder="Add a reminder"><button class="primary-btn" data-action="rem-add">Add</button></div>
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

/* ---------- Work ---------- */
function taskRowHTML(t, opts) {
  const o = opts || {};
  const timeLabel = t.time ? t.time + " " + (t.ampm || "") : "";
  return `<li class="${t.done ? "done" : ""}">${checkBtn(t.done, "task-toggle", t.id)}
    <div class="item-main"><div class="item-title">${esc(t.title)}${t.priority && t.priority !== "None" ? `<span class="tag prio-${t.priority.toLowerCase()}">${t.priority}</span>` : ""}</div>
    ${timeLabel || o.showDate ? `<div class="item-note">${o.showDate ? fmtDay(fromKey(t.date)) + (timeLabel ? " · " : "") : ""}${timeLabel}</div>` : ""}</div>
    <span class="row-actions">
      ${o.carry ? `<button class="chip-btn" data-action="carry-move" data-id="${t.id}">Move to today</button>` : ""}
      ${o.tomorrow ? `<button class="icon-btn" data-action="task-tomorrow" data-id="${t.id}" title="Move to tomorrow">&#8594;</button>` : ""}
      <button class="icon-btn" data-action="task-edit" data-id="${t.id}" title="Edit">&#8230;</button>
      <button class="icon-btn" data-action="task-del" data-id="${t.id}" title="Delete">&#10005;</button>
    </span></li>`;
}
function renderWork() {
  const key = view.workDate;
  const dateObj = fromKey(key);
  const dayName = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][dateObj.getDay()];
  const modeRow = `<div class="pill-row" style="margin:0">
    <button class="pill ${view.workMode === "day" ? "active" : ""}" data-action="work-mode" data-id="day">Day</button>
    <button class="pill ${view.workMode === "week" ? "active" : ""}" data-action="work-mode" data-id="week">Week</button></div>`;
  let body = "";
  if (view.workMode === "week") {
    const mon = mondayOf(dateObj);
    const cols = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(mon, i); const dk = toKey(d); const tasks = tasksOn(dk);
      return `<div class="work-col ${dk === todayKey() ? "today-col" : ""}">
        <div class="work-col-head"><span>${DOW[i]} ${d.getDate()}</span><button class="add-btn small-add" data-action="work-week-day" data-id="${dk}" title="Open this day">+</button></div>
        <ul class="checklist">${tasks.map(t => taskRowHTML(t, {})).join("") || `<li class="empty">Nothing planned.</li>`}</ul>
      </div>`;
    }).join("");
    body = `<div class="work-week">${cols}</div>
      <p class="muted small" style="margin-top:10px">Tap + on a day to add tasks there. Tap a circle to tick a task done.</p>`;
  } else {
    const tasks = tasksOn(key);
    const carried = sortTasks(state.tasks.filter(t => t.date < key && !t.done));
    const next7 = sortTasks(state.tasks.filter(t => t.date > key && t.date <= toKey(addDays(dateObj, 7))));
    const doneCount = tasks.filter(t => t.done).length;
    body = `<div class="cols-2" style="grid-template-columns:1.5fr 1fr">
    <section class="card">
      <div class="card-head"><h2>Today's agenda</h2><span class="count">${doneCount}/${tasks.length} done</span></div>
      <div class="form-row" style="margin-top:0">
        <input class="text-input" id="taskTitle" placeholder="Add a task">
        <input class="num-input" id="taskTime" placeholder="9:00" style="width:84px">
        <select class="select-input" id="taskAmpm"><option>AM</option><option>PM</option></select>
        <select class="select-input" id="taskPrio">${PRIORITIES.map(p => `<option ${p === "Medium" ? "selected" : ""}>${p}</option>`).join("")}</select>
        <button class="primary-btn" data-action="work-add">Add task</button>
      </div>
      <ul class="checklist" style="margin-top:8px">${tasks.map(t => taskRowHTML(t, { tomorrow: true })).join("") || `<li class="empty">Nothing planned yet. Add a task above.</li>`}</ul>
      <p class="muted small">Tap a circle to tick. The arrow moves a task to tomorrow; the dots button edits it.</p>
    </section>
    <div class="grid">
      <section class="card">
        <div class="card-head"><h2>Carried over</h2>${carried.length ? `<button class="ghost-btn" data-action="carry-all">Move all to today</button>` : ""}</div>
        <ul class="checklist">${carried.map(t => taskRowHTML(t, { carry: true, showDate: true })).join("") || `<li class="empty">Nothing carried over. Clean slate.</li>`}</ul>
      </section>
      <section class="card">
        <div class="card-head"><h2>Next 7 days</h2></div>
        <ul class="checklist">${next7.map(t => taskRowHTML(t, { showDate: true })).join("") || `<li class="empty">Nothing planned for the next 7 days.</li>`}</ul>
      </section>
    </div>
  </div>`;
  }
  app.innerHTML = `
  <div class="cal-head">
    <button class="arrow-btn" data-action="work-prev" aria-label="Previous day">&#8249;</button>
    <h2>${view.workMode === "week" ? "Week of " + fmtRange(mondayOf(dateObj)) : dayName + ", " + MONTHS[dateObj.getMonth()].slice(0, 3) + " " + dateObj.getDate()}</h2>
    <button class="arrow-btn" data-action="work-next" aria-label="Next day">&#8250;</button>
    <button class="ghost-btn" data-action="work-today">Today</button>
    ${modeRow}
  </div>
  ${body}`;
}

/* ---------- Calendar ---------- */
function renderCalendar() {
  const m = fromKey(view.calMonth);
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const start = mondayOf(first);
  const tk = todayKey();
  const mk = monthKeyOf(view.calMonth);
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
  const highlights = [];
  Object.keys(state.events).filter(k => monthKeyOf(k) === mk).sort().forEach(k => {
    (state.events[k] || []).forEach(e => highlights.push({ date: k, title: e.title, color: e.color || 0 }));
  });
  state.groceryLists.filter(g => monthKeyOf(g.date) === mk).forEach(g => highlights.push({ date: g.date, title: g.title, color: 1 }));
  highlights.sort((a, b) => a.date.localeCompare(b.date));
  const highlightRows = highlights.map(h => `<li><button class="highlight-row" data-action="cal-day" data-id="${h.date}">
    <span class="item-time">${fmtDay(fromKey(h.date))}</span>
    <span class="dot" style="background:${["var(--green)","var(--c-skin)","var(--c-trackers)","#7aa7d9"][h.color]}"></span>
    <span class="item-main"><span class="item-title">${esc(h.title)}</span></span></button></li>`).join("");
  app.innerHTML = `
  <div class="cal-head">
    <button class="arrow-btn" data-action="cal-prev" aria-label="Previous month">&#8249;</button>
    <h2>${MONTHS[m.getMonth()]} ${m.getFullYear()}</h2>
    <button class="arrow-btn" data-action="cal-next" aria-label="Next month">&#8250;</button>
    <button class="ghost-btn" data-action="cal-today">This month</button>
    <span class="muted small">Tap a day to add an event or open it in Today.</span>
  </div>
  <div class="cal-grid">${cells}</div>
  <section class="card" style="margin-top:16px">
    <div class="card-head"><h2>This month's highlights</h2><span class="count">${highlights.length} entries</span></div>
    <ul class="checklist">${highlightRows || `<li class="empty">No events or trips this month yet. Tap a day above to add one.</li>`}</ul>
  </section>`;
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

/* ---------- Self-care (Routine + Products) ---------- */
function renderSelfCare() {
  const prodCount = state.selfCare.products.length;
  const subRow = `<div class="pill-row" style="margin:0 0 16px">
    <button class="pill ${view.selfSub === "routine" ? "active" : ""}" data-action="self-sub" data-id="routine">Routine</button>
    <button class="pill ${view.selfSub === "products" ? "active" : ""}" data-action="self-sub" data-id="products">Products (${prodCount})</button></div>`;
  if (view.selfSub === "products") { renderProductsInto(subRow); return; }
  const dow = view.skinDow;
  const day = state.selfCare.week[dow];
  const dateForDow = addDays(fromKey(view.weekMon), dow);
  const key = toKey(dateForDow);
  const d = dayState(key);
  const dayName = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][dow];
  const strip = state.selfCare.week.map((s, i) => `<button class="day-cell ${i === dow ? "selected" : ""}" data-action="skin-day" data-id="${i}">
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
  app.innerHTML = subRow + `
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
function renderProductsInto(subRow) {
  const products = state.selfCare.products;
  const cats = [...new Set(products.map(p => p.category))];
  const filters = [["all", "All"], ["tobuy", "To buy"], ["have", "Got it"]];
  const filterRow = filters.map(([v, l]) => `<button class="pill ${view.productFilter === v ? "active" : ""}" data-action="prod-filter" data-id="${v}">${l}</button>`).join("");
  const cards = cats.map(cat => {
    const items = products.filter(p => p.category === cat && (view.productFilter === "all" || p.status === view.productFilter));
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
  const toBuyCount = products.filter(p => p.status === "tobuy").length;
  app.innerHTML = subRow + `
  <div class="cal-head"><h2>Your products</h2><span class="muted">${toBuyCount} to buy</span>
    <button class="primary-btn" data-action="add-product">Add product</button></div>
  <div class="filter-row">${filterRow}</div>
  <div class="prod-grid">${cards || `<section class="card"><p class="empty">Nothing here under this filter.</p></section>`}</div>`;
}

/* ---------- Fitness ---------- */
function fmtMinutes(mins) {
  const h = Math.floor(mins / 60); const m = mins % 60;
  return h ? h + "h " + (m ? m + "m" : "") : m + "m";
}
function renderFitness() {
  const mon = fromKey(view.fitnessWeekMon);
  const stats = weekWorkoutStats(view.fitnessWeekMon);
  const goal = Number(state.fitness.goal) || 5;
  const goalReached = stats.count >= goal;
  const weekStat = state.fitness.weekStats[view.fitnessWeekMon] || { steps: 0, calories: 0 };
  const totalMins = stats.minutes;
  const stackSegs = Object.entries(stats.byType).map(([type, mins]) => `<div class="stack-seg" style="width:${totalMins ? mins / totalMins * 100 : 0}%;background:${TYPE_COLORS[type] || "#c9c2b2"}" title="${esc(type)}: ${mins} min"></div>`).join("");
  const stackLegend = Object.entries(stats.byType).map(([type, mins]) => `<span><span class="dot" style="background:${TYPE_COLORS[type] || "#c9c2b2"};display:inline-block;margin-right:6px"></span>${esc(type)} ${mins} min</span>`).join("");
  const tk = todayKey();
  const todayEntries = fitnessOn(tk);
  const todayRows = todayEntries.map(w => `<li class="${w.done ? "done" : ""}">${checkBtn(w.done, "fit-toggle", w.id)}
    <div class="item-main"><div class="item-title">${esc(w.type)}${w.minutes ? " · " + w.minutes + " min" : ""}</div>${w.notes ? `<div class="item-note">${esc(w.notes)}</div>` : ""}</div>
    <span class="row-actions"><button class="icon-btn" data-action="fit-edit" data-id="${w.id}" title="Edit">&#8230;</button></span></li>`).join("");
  const logDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i); const dk = toKey(d); const entries = fitnessOn(dk);
    const rows = entries.map(w => `<li class="${w.done ? "done" : ""}">${checkBtn(w.done, "fit-toggle", w.id)}
      <div class="item-main"><div class="item-title">${esc(w.type)}${w.minutes ? " · " + w.minutes + " min" : ""}</div>${w.notes ? `<div class="item-note">${esc(w.notes)}</div>` : ""}</div>
      <span class="row-actions"><button class="icon-btn" data-action="fit-edit" data-id="${w.id}" title="Edit">&#8230;</button><button class="icon-btn" data-action="fit-del" data-id="${w.id}" title="Delete">&#10005;</button></span></li>`).join("");
    return `<div class="log-day">
      <div class="log-day-head"><span>${DOW[i]} ${d.getDate()}${dk === tk ? " · today" : ""}</span><button class="add-btn small-add" data-action="fit-add" data-id="${dk}" title="Add workout">+</button></div>
      <ul class="checklist">${rows || `<li class="empty">Rest day. Nothing logged.</li>`}</ul></div>`;
  }).join("");
  const trainMonthDate = addDays(mon, 3);
  const tFirst = new Date(trainMonthDate.getFullYear(), trainMonthDate.getMonth(), 1);
  const tStart = mondayOf(tFirst);
  const trainedDays = new Set(state.fitness.log.filter(w => w.done && w.type !== "Rest").map(w => w.date));
  let trainCells = DOW.map(d => `<div class="cal-dow">${d}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = addDays(tStart, i); const dk = toKey(d);
    trainCells += `<button class="train-cell ${d.getMonth() !== trainMonthDate.getMonth() ? "other" : ""} ${trainedDays.has(dk) ? "trained" : ""} ${dk === tk ? "today-cell" : ""}" data-action="train-day" data-id="${dk}" title="${fmtDay(d)}">${d.getDate()}</button>`;
  }
  app.innerHTML = `
  <div class="cal-head">
    <button class="arrow-btn" data-action="fit-prev" aria-label="Previous week">&#8249;</button>
    <h2>${fmtRange(mon)}</h2>
    <button class="arrow-btn" data-action="fit-next" aria-label="Next week">&#8250;</button>
    <button class="ghost-btn" data-action="fit-today">This week</button>
  </div>
  <div class="money-stats">
    <section class="card"><div class="muted small">Workouts this week</div>
      <div class="stat-num">${stats.count}<span class="muted" style="font-size:20px"> / ${goal}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, goal ? stats.count / goal * 100 : 0)}%"></div></div>
      <div class="muted small" style="margin-top:7px">${goalReached ? "Goal reached. Nicely done." : "Goal: " + goal + " a week"}</div>
      <div class="form-row"><input class="num-input" id="goalInput" type="number" min="1" max="14" value="${goal}" style="width:80px"><button class="ghost-btn" data-action="fit-goal-save">Set weekly goal</button></div></section>
    <section class="card"><div class="muted small">Total time</div><div class="stat-num">${fmtMinutes(totalMins) || "0m"}</div>
      <div class="muted small" style="margin-top:7px">Week streak: ${weekStreak()} ${weekStreak() === 1 ? "week" : "weeks"} at goal</div>
      <div class="subhead"><span>By type</span></div>
      <div class="stack-bar">${stackSegs || `<div class="stack-seg" style="width:100%;background:var(--bg-soft)"></div>`}</div>
      <div class="legend-inline" style="margin-top:8px">${stackLegend || `<span class="muted">No completed workouts yet this week.</span>`}</div></section>
    <section class="card"><div class="muted small">This week's totals</div>
      <div class="form-row" style="margin-top:8px"><input class="num-input" id="stepsInput" type="number" min="0" value="${weekStat.steps || 0}" placeholder="Steps"><span class="muted small">steps</span></div>
      <div class="form-row"><input class="num-input" id="calInput" type="number" min="0" value="${weekStat.calories || 0}" placeholder="Calories"><span class="muted small">calories</span></div>
      <div class="form-row"><button class="ghost-btn" data-action="fit-stats-save">Save totals</button></div>
      <div class="muted small" style="margin-top:8px">Type in your week's step and calorie totals from your watch or phone.</div></section>
  </div>
  <div class="cols-2" style="margin-top:16px;grid-template-columns:1.4fr 1fr">
    <section class="card">
      <div class="card-head"><h2>Workout log</h2><span class="count">${stats.entries.length} entries</span></div>
      ${logDays}
    </section>
    <div class="grid">
      <section class="card">
        <div class="card-head"><h2>Today's workouts</h2><button class="add-btn" data-action="fit-add" data-id="${tk}" title="Add workout">+</button></div>
        <ul class="checklist">${todayRows || `<li class="empty">Nothing planned for today. Add one with +.</li>`}</ul>
      </section>
      <section class="card train-card">
        <div class="card-head"><h2>Training days</h2><span class="count">${MONTHS[trainMonthDate.getMonth()]}</span></div>
        <div class="train-grid">${trainCells}</div>
        <p class="muted small" style="margin-top:10px">Green days had a completed workout. Tap a day to jump to its week.</p>
      </section>
    </div>
  </div>`;
}

/* ---------- Notebook ---------- */
function currentPage() {
  if (!state.notebook.pages.length) {
    const p = { id: uid(), title: "Untitled", html: "<p></p>", updated: todayKey() };
    state.notebook.pages.push(p);
  }
  if (!view.notebookId || !state.notebook.pages.find(p => p.id === view.notebookId)) {
    view.notebookId = state.notebook.pages[0].id;
  }
  return state.notebook.pages.find(p => p.id === view.notebookId);
}
function renderNotebook() {
  const page = currentPage();
  const listRows = state.notebook.pages.map(p => `<div class="nb-page-row">
    <button class="nb-page ${p.id === page.id ? "selected" : ""}" data-action="nb-pick" data-id="${p.id}">
      <span class="t">${esc(p.title || "Untitled")}</span><span class="s">${fmtDay(fromKey(p.updated || todayKey()))}</span></button>
    <button class="icon-btn" data-action="nb-del" data-id="${p.id}" title="Delete page">&#10005;</button></div>`).join("");
  app.innerHTML = `
  <div class="nb-layout">
    <section class="card">
      <div class="card-head"><h2>Pages</h2><button class="add-btn" data-action="nb-new" title="New page">+</button></div>
      ${listRows}
      <p class="muted small">Pages save automatically as you type.</p>
    </section>
    <section class="card">
      <input class="text-input nb-title" id="nbTitle" value="${esc(page.title || "")}" placeholder="Page title">
      <div class="nb-toolbar" id="nbToolbar">
        <button data-action="nb-cmd" data-id="bold" title="Bold"><b>B</b></button>
        <button data-action="nb-cmd" data-id="italic" title="Italic"><i>I</i></button>
        <button data-action="nb-cmd" data-id="underline" title="Underline"><u>U</u></button>
        <button data-action="nb-cmd" data-id="h1" title="Heading 1">H1</button>
        <button data-action="nb-cmd" data-id="h2" title="Heading 2">H2</button>
        <button data-action="nb-cmd" data-id="p" title="Normal text">Aa</button>
        <button data-action="nb-cmd" data-id="insertUnorderedList" title="Bullet list">&#8226; List</button>
        <button data-action="nb-cmd" data-id="insertOrderedList" title="Numbered list">1. List</button>
      </div>
      <div class="note-editor" id="nbEditor" contenteditable="true" data-placeholder="Start writing...">${page.html || ""}</div>
    </section>
  </div>`;
  const editor = document.getElementById("nbEditor");
  const titleInput = document.getElementById("nbTitle");
  editor.addEventListener("input", () => {
    page.html = cleanHTML(editor.innerHTML);
    page.updated = todayKey();
    save();
  });
  titleInput.addEventListener("change", () => {
    page.title = titleInput.value.trim() || "Untitled";
    page.updated = todayKey();
    render();
  });
  document.querySelectorAll("#nbToolbar button").forEach(b => b.addEventListener("mousedown", e => e.preventDefault()));
}

/* ---------- Money ---------- */
function monthIncome(mk) { return state.money.income.filter(i => monthKeyOf(i.date) === mk).reduce((a, i) => a + Number(i.amount || 0), 0); }
function monthSpent(mk) { return state.expenses.filter(e => monthKeyOf(e.date) === mk).reduce((a, e) => a + Number(e.amount || 0), 0); }
function renderMoney() {
  const modeRow = `<div class="pill-row" style="margin:0">
    <button class="pill ${view.moneyMode === "month" ? "active" : ""}" data-action="money-mode" data-id="month">Month</button>
    <button class="pill ${view.moneyMode === "week" ? "active" : ""}" data-action="money-mode" data-id="week">Week</button></div>`;
  if (view.moneyMode === "week") { renderMoneyWeek(modeRow); return; }
  const mk = view.moneyMonth;
  const income = monthIncome(mk);
  const spent = monthSpent(mk);
  const left = income - spent;
  const monthExpenses = state.expenses.filter(e => monthKeyOf(e.date) === mk);
  const byCat = {};
  monthExpenses.forEach(e => { byCat[e.category || "Other"] = (byCat[e.category || "Other"] || 0) + Number(e.amount || 0); });
  const maxCat = Math.max(...Object.values(byCat), 1);
  const catBars = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="hbar-row">
    <span>${esc(c)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${v / maxCat * 100}%"></span></span><span class="count">${money(v)}</span></div>`).join("") || `<p class="empty">No spending logged this month yet.</p>`;
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const catChips = EXPENSE_CATS.map(c => `<button class="chip-btn ${view.moneyCat === c ? "on" : ""}" data-action="money-cat" data-id="${esc(c)}">${esc(c)}</button>`).join("");
  const billsTotal = state.money.bills.reduce((a, b) => a + Number(b.amount || 0), 0);
  const billsPaid = state.money.bills.filter(b => b.paidMonths && b.paidMonths[mk]).reduce((a, b) => a + Number(b.amount || 0), 0);
  const billRows = [...state.money.bills].sort((a, b) => (a.dueDay || 1) - (b.dueDay || 1)).map(b => {
    const paid = !!(b.paidMonths && b.paidMonths[mk]);
    return `<li class="${paid ? "done" : ""}">${checkBtn(paid, "bill-toggle", b.id)}
      <div class="item-main"><div class="item-title">${esc(b.name)}</div><div class="item-note">Due day ${b.dueDay || 1} · ${paid ? "Paid" : "Not paid yet"}</div></div>
      <span class="count">${money(b.amount)}</span>
      <span class="row-actions"><button class="icon-btn" data-action="del-bill" data-id="${b.id}" title="Delete">&#10005;</button></span></li>`;
  }).join("");
  const incomeRows = state.money.income.filter(i => monthKeyOf(i.date) === mk).sort((a, b) => a.date.localeCompare(b.date)).map(i => `<li>
    <span class="item-time">${fmtDay(fromKey(i.date))}</span>
    <div class="item-main"><div class="item-title">${esc(i.source)}</div></div>
    <span class="count">${money(i.amount)}</span>
    <span class="row-actions"><button class="icon-btn" data-action="del-income" data-id="${i.id}" title="Delete">&#10005;</button></span></li>`).join("");
  const expenseRows = [...monthExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map(e => `<li>
    <span class="item-time">${fmtDay(fromKey(e.date))}</span>
    <div class="item-main"><div class="item-title">${esc(e.label)}</div><div class="item-note">${esc(e.category || "Other")}</div></div>
    <span class="count">${money(e.amount)}</span>
    <span class="row-actions"><button class="icon-btn" data-action="del-expense" data-id="${e.id}" title="Delete">&#10005;</button></span></li>`).join("");
  app.innerHTML = `
  <div class="cal-head">
    <button class="arrow-btn" data-action="money-prev" aria-label="Previous month">&#8249;</button>
    <h2>${monthLabel(mk)}</h2>
    <button class="arrow-btn" data-action="money-next" aria-label="Next month">&#8250;</button>
    <button class="ghost-btn" data-action="money-today">This month</button>
    ${modeRow}
  </div>
  <div class="money-stats">
    <section class="card"><div class="muted small">Left this month</div>
      <div class="stat-num" style="color:${left < 0 ? "var(--c-skin)" : "inherit"}">${money(left)}</div>
      <div class="muted small" style="margin-top:7px">Income ${money(income)} · spent ${money(spent)}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${income ? Math.min(100, spent / income * 100) : 0}%;background:${spent > income ? "var(--c-skin)" : "var(--green)"}"></div></div></section>
    <section class="card"><div class="muted small">Monthly bills</div>
      <div class="stat-num">${money(billsPaid)}<span class="muted" style="font-size:18px"> of ${money(billsTotal)} paid</span></div>
      <div class="muted small" style="margin-top:7px">${state.money.bills.length} bills tracked. Tick each one as you pay it.</div></section>
    <section class="card"><div class="muted small">Where it went</div>
      <div class="stat-num" style="font-size:24px">${topCat ? esc(topCat[0]) : "Nothing yet"}</div>
      <div class="muted small" style="margin-top:7px">${topCat ? money(topCat[1]) + " (" + Math.round(topCat[1] / Math.max(spent, 1) * 100) + "% of spending)" : "Log spending below to see the pattern."}</div>
      <div class="muted small">${monthExpenses.length} entries · average ${monthExpenses.length ? money(spent / monthExpenses.length) : "$0"}</div></section>
  </div>
  <div class="cols-2" style="margin-top:16px">
    <section class="card">
      <div class="card-head"><h2>Spending</h2></div>
      <div class="form-row" style="margin-top:0">
        <input class="num-input" id="expAmount" type="number" min="0" step="0.01" placeholder="Amount">
        <input class="text-input" id="expLabel" placeholder="What was it for?">
        <input class="text-input" id="expDate" type="date" value="${todayKey()}" style="flex:0 1 160px">
      </div>
      <div class="filter-row" style="margin:12px 0 0">${catChips}</div>
      <div class="form-row"><button class="primary-btn" data-action="add-expense">Add expense</button></div>
      <ul class="checklist" style="margin-top:10px">${expenseRows || `<li class="empty">No entries this month yet.</li>`}</ul>
    </section>
    <div class="grid">
      <section class="card">
        <div class="card-head"><h2>Monthly bills</h2></div>
        <ul class="checklist">${billRows || `<li class="empty">No bills yet. Add your regulars below.</li>`}</ul>
        <div class="form-row">
          <input class="text-input" id="billName" placeholder="Bill name">
          <input class="num-input" id="billAmount" type="number" min="0" step="0.01" placeholder="Amount">
          <input class="num-input" id="billDue" type="number" min="1" max="31" placeholder="Due day" style="width:96px">
          <button class="primary-btn" data-action="add-bill">Add bill</button>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Income</h2><span class="count">${money(income)}</span></div>
        <ul class="checklist">${incomeRows || `<li class="empty">No income logged this month.</li>`}</ul>
        <div class="form-row">
          <input class="text-input" id="incSource" placeholder="Source, e.g. Paycheck">
          <input class="num-input" id="incAmount" type="number" min="0" step="0.01" placeholder="Amount">
          <input class="text-input" id="incDate" type="date" value="${todayKey()}" style="flex:0 1 160px">
          <button class="primary-btn" data-action="add-income">Add income</button>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>By category</h2></div>
        ${catBars}
      </section>
    </div>
  </div>`;
}
function renderMoneyWeek(modeRow) {
  const now = new Date();
  const budget = Number(state.settings.budget || 0);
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
  const rows = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map(e => `<li>
    <span class="item-time">${fmtDay(fromKey(e.date))}</span>
    <div class="item-main"><div class="item-title">${esc(e.label)}</div><div class="item-note">${esc(e.category || "Other")}</div></div>
    <span class="count">${money(e.amount)}</span>
    <span class="row-actions"><button class="icon-btn" data-action="del-expense" data-id="${e.id}" title="Delete">&#10005;</button></span></li>`).join("");
  app.innerHTML = `
  <div class="cal-head"><h2>Spending by week</h2>${modeRow}</div>
  <div class="cols-2">
    <section class="card"><div class="bars">${bars}</div>
      <p class="muted small">Orange weeks went over a quarter of the monthly budget.</p></section>
    <section class="card"><div class="muted small">Monthly budget (for the week view)</div>
      <div class="stat-num">${money(budget)}</div>
      <div class="form-row"><input class="num-input" id="budgetInput" type="number" min="0" step="10" value="${budget}"><button class="ghost-btn" data-action="save-budget">Set monthly budget</button></div>
      <div class="muted small" style="margin-top:8px">The Month view works from your real income and bills instead.</div></section>
  </div>
  <section class="card" style="margin-top:16px">
    <div class="card-head"><h2>Recent entries</h2></div>
    <ul class="checklist">${rows || `<li class="empty">No entries yet. Log spending in the Month view.</li>`}</ul>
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
function deleteBtn(label) {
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
    <p class="muted small" style="margin:4px 0 8px">Everything is stored only in this browser (Cairn Routine v${APP_VERSION}). Export a backup before switching devices. Backups from v1 import fine and upgrade automatically.</p>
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
      try {
        const parsed = JSON.parse(txt);
        if (!parsed || typeof parsed !== "object" || !parsed.settings || !Array.isArray(parsed.schedule)) throw new Error("bad file");
        state = migrateState(parsed);
        view.notebookId = null; view.groceryId = null;
        closeModal(); render(); toast("Backup imported");
      } catch (e) { toast("That file does not look like a Cairn Routine backup"); }
    });
  };
  document.getElementById("resetBtn").onclick = () => {
    if (confirm("Reset everything back to the starter demo data? Your current data will be replaced.")) {
      state = seedState();
      view.date = todayKey(); view.weekMon = toKey(mondayOf(new Date())); view.workDate = todayKey();
      view.fitnessWeekMon = view.weekMon; view.moneyMonth = monthKeyOf(todayKey()); view.notebookId = null; view.groceryId = null;
      closeModal(); render(); toast("Demo data restored");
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
  else if (action === "goto-selfcare") { view.tab = "Self-care"; view.selfSub = "routine"; view.skinDow = dowIndex(fromKey(view.date)); render(); }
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
    withDelete(() => { state.schedule = state.schedule.filter(x => x.id !== id); Object.values(state.days).forEach(dd => { dd.scheduleDone = (dd.scheduleDone || []).filter(x => x !== id); }); });
    simpleModal("Edit schedule item", [
      { key: "time", label: "Time", value: s.time }, { key: "title", label: "What", value: s.title }, { key: "note", label: "Note", value: s.note }
    ], out => { s.time = out.time; s.title = out.title; s.note = out.note; sortSchedule(); }, deleteBtn("Delete item"));
  }
  else if (action === "add-tracker") {
    simpleModal("Add tracker", [
      { key: "name", label: "Name", placeholder: "Vitamin D" },
      { key: "sub", label: "Detail (optional)", placeholder: "With breakfast" },
      { key: "counter", label: "Show a day counter (Day 1, Day 2...)", type: "checkbox", value: false }
    ], out => { if (out.name) state.trackers.push({ id: uid(), name: out.name, sub: out.sub, counter: out.counter, counterStart: out.counter ? todayKey() : null }); });
  }
  else if (action === "edit-tracker") {
    const t = state.trackers.find(x => x.id === id); if (!t) return;
    withDelete(() => { state.trackers = state.trackers.filter(x => x.id !== id); });
    simpleModal("Edit tracker", [
      { key: "name", label: "Name", value: t.name },
      { key: "sub", label: "Detail", value: t.sub },
      { key: "counter", label: "Show a day counter (Day 1, Day 2...)", type: "checkbox", value: !!t.counter },
      { key: "counterStart", label: "Counter start date", type: "date", value: t.counterStart || todayKey() }
    ], out => { t.name = out.name; t.sub = out.sub; t.counter = out.counter; t.counterStart = out.counter ? (out.counterStart || todayKey()) : null; }, deleteBtn("Delete tracker"));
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
  /* reminders */
  else if (action === "rem-add") {
    const v = document.getElementById("remInput").value.trim(); if (!v) return;
    state.reminders.push({ id: uid(), text: v, done: false }); render();
  }
  else if (action === "rem-toggle") {
    const r = state.reminders.find(x => x.id === id); if (r) { r.done = !r.done; render(); }
  }
  else if (action === "rem-del") { state.reminders = state.reminders.filter(x => x.id !== id); render(); }
  /* work */
  else if (action === "work-mode") { view.workMode = id; render(); }
  else if (action === "work-prev") { view.workDate = toKey(addDays(fromKey(view.workDate), view.workMode === "week" ? -7 : -1)); render(); }
  else if (action === "work-next") { view.workDate = toKey(addDays(fromKey(view.workDate), view.workMode === "week" ? 7 : 1)); render(); }
  else if (action === "work-today") { view.workDate = todayKey(); render(); }
  else if (action === "work-week-day") { view.workDate = id; view.workMode = "day"; render(); }
  else if (action === "work-add") {
    const title = document.getElementById("taskTitle").value.trim(); if (!title) { toast("Give the task a name first"); return; }
    state.tasks.push({ id: uid(), title, date: view.workDate, time: document.getElementById("taskTime").value.trim(), ampm: document.getElementById("taskAmpm").value, priority: document.getElementById("taskPrio").value, done: false });
    render();
  }
  else if (action === "task-toggle") {
    const t = state.tasks.find(x => x.id === id); if (t) { t.done = !t.done; render(); }
  }
  else if (action === "task-del") { state.tasks = state.tasks.filter(x => x.id !== id); render(); toast("Task deleted"); }
  else if (action === "task-tomorrow") {
    const t = state.tasks.find(x => x.id === id); if (t) { t.date = toKey(addDays(fromKey(t.date), 1)); render(); toast("Moved to tomorrow"); }
  }
  else if (action === "carry-move") {
    const t = state.tasks.find(x => x.id === id); if (t) { t.date = view.workDate; render(); toast("Moved to today"); }
  }
  else if (action === "carry-all") {
    state.tasks.forEach(t => { if (t.date < view.workDate && !t.done) t.date = view.workDate; });
    render(); toast("Carried-over tasks moved to today");
  }
  else if (action === "task-edit") {
    const t = state.tasks.find(x => x.id === id); if (!t) return;
    withDelete(() => { state.tasks = state.tasks.filter(x => x.id !== id); });
    simpleModal("Edit task", [
      { key: "title", label: "Task", value: t.title },
      { key: "date", label: "Date", type: "date", value: t.date },
      { key: "time", label: "Time", value: t.time, placeholder: "9:00" },
      { key: "ampm", label: "AM or PM", type: "select", value: t.ampm || "AM", options: [{ v: "AM", l: "AM" }, { v: "PM", l: "PM" }] },
      { key: "priority", label: "Priority", type: "select", value: t.priority || "None", options: PRIORITIES.map(p => ({ v: p, l: p })) }
    ], out => { t.title = out.title; t.date = out.date || t.date; t.time = out.time; t.ampm = out.ampm; t.priority = out.priority; }, deleteBtn("Delete task"));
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
  /* self-care */
  else if (action === "self-sub") { view.selfSub = id; render(); }
  else if (action === "skin-day") { view.skinDow = Number(id); render(); }
  else if (action === "rename-day") {
    const day = state.selfCare.week[view.skinDow];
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
      out => { if (out.name) state.selfCare.week[view.skinDow][part].push({ id: uid(), name: out.name, note: out.note, toBuy: out.toBuy }); });
  }
  else if (action === "edit-skin") {
    const [part, sid] = id.split(":");
    const step = state.selfCare.week[view.skinDow][part].find(x => x.id === sid); if (!step) return;
    withDelete(() => { state.selfCare.week[view.skinDow][part] = state.selfCare.week[view.skinDow][part].filter(x => x.id !== sid); });
    simpleModal("Edit step", [{ key: "name", label: "Step", value: step.name }, { key: "note", label: "Note", value: step.note }, { key: "toBuy", label: "Mark as to buy", type: "checkbox", value: step.toBuy }],
      out => { step.name = out.name; step.note = out.note; step.toBuy = out.toBuy; }, deleteBtn("Delete step"));
  }
  /* products */
  else if (action === "prod-filter") { view.productFilter = id; render(); }
  else if (action === "prod-status") {
    const [pid, st] = id.split(":"); const p = state.selfCare.products.find(x => x.id === pid);
    if (p) { p.status = st; render(); }
  }
  else if (action === "prod-del") { state.selfCare.products = state.selfCare.products.filter(x => x.id !== id); render(); toast("Product deleted"); }
  else if (action === "add-product") {
    simpleModal("Add product", [
      { key: "name", label: "Product", placeholder: "Niacinamide gel" },
      { key: "category", label: "Category", placeholder: "Moisturiser" },
      { key: "note", label: "Note (optional)" },
      { key: "status", label: "Status", type: "select", value: "tobuy", options: [{ v: "tobuy", l: "To buy" }, { v: "have", l: "Got it" }] }
    ], out => { if (out.name) state.selfCare.products.push({ id: uid(), name: out.name, category: out.category || "Other", note: out.note, status: out.status }); });
  }
  /* fitness */
  else if (action === "fit-prev") { view.fitnessWeekMon = toKey(addDays(fromKey(view.fitnessWeekMon), -7)); render(); }
  else if (action === "fit-next") { view.fitnessWeekMon = toKey(addDays(fromKey(view.fitnessWeekMon), 7)); render(); }
  else if (action === "fit-today") { view.fitnessWeekMon = toKey(mondayOf(new Date())); render(); }
  else if (action === "train-day") { view.fitnessWeekMon = toKey(mondayOf(fromKey(id))); render(); }
  else if (action === "fit-goal-save") {
    const v = Number(document.getElementById("goalInput").value);
    if (v >= 1 && v <= 14) { state.fitness.goal = v; render(); toast("Weekly goal set"); }
  }
  else if (action === "fit-stats-save") {
    state.fitness.weekStats[view.fitnessWeekMon] = {
      steps: Math.max(0, Number(document.getElementById("stepsInput").value) || 0),
      calories: Math.max(0, Number(document.getElementById("calInput").value) || 0)
    };
    render(); toast("Totals saved");
  }
  else if (action === "fit-toggle") {
    const w = state.fitness.log.find(x => x.id === id); if (w) { w.done = !w.done; render(); }
  }
  else if (action === "fit-del") { state.fitness.log = state.fitness.log.filter(x => x.id !== id); render(); toast("Workout deleted"); }
  else if (action === "fit-add") {
    const date = id;
    simpleModal("Add workout, " + fmtDay(fromKey(date)), [
      { key: "type", label: "Type", type: "select", value: "Yoga", options: WORKOUT_TYPES.map(t => ({ v: t, l: t })) },
      { key: "minutes", label: "Minutes", type: "number", value: "30" },
      { key: "notes", label: "Notes (optional)" },
      { key: "done", label: "Already done", type: "checkbox", value: false }
    ], out => { state.fitness.log.push({ id: uid(), date, type: out.type, minutes: Math.max(0, Number(out.minutes) || 0), notes: out.notes, done: out.done }); });
  }
  else if (action === "fit-edit") {
    const w = state.fitness.log.find(x => x.id === id); if (!w) return;
    withDelete(() => { state.fitness.log = state.fitness.log.filter(x => x.id !== id); });
    simpleModal("Edit workout", [
      { key: "type", label: "Type", type: "select", value: w.type, options: WORKOUT_TYPES.map(t => ({ v: t, l: t })) },
      { key: "date", label: "Date", type: "date", value: w.date },
      { key: "minutes", label: "Minutes", type: "number", value: String(w.minutes || 0) },
      { key: "notes", label: "Notes", value: w.notes },
      { key: "done", label: "Done", type: "checkbox", value: !!w.done }
    ], out => { w.type = out.type; w.date = out.date || w.date; w.minutes = Math.max(0, Number(out.minutes) || 0); w.notes = out.notes; w.done = out.done; }, deleteBtn("Delete workout"));
  }
  /* notebook */
  else if (action === "nb-new") {
    const p = { id: uid(), title: "Untitled", html: "<p></p>", updated: todayKey() };
    state.notebook.pages.unshift(p); view.notebookId = p.id; render();
  }
  else if (action === "nb-pick") { view.notebookId = id; render(); }
  else if (action === "nb-del") {
    state.notebook.pages = state.notebook.pages.filter(x => x.id !== id);
    if (view.notebookId === id) view.notebookId = null;
    render(); toast("Page deleted");
  }
  else if (action === "nb-cmd") {
    const editor = document.getElementById("nbEditor"); if (!editor) return;
    editor.focus();
    if (id === "h1" || id === "h2" || id === "p") document.execCommand("formatBlock", false, id);
    else document.execCommand(id, false, null);
    const page = currentPage();
    page.html = cleanHTML(editor.innerHTML); page.updated = todayKey(); save();
  }
  /* money */
  else if (action === "money-mode") { view.moneyMode = id; render(); }
  else if (action === "money-prev") { view.moneyMonth = addMonthsToKey(view.moneyMonth, -1); render(); }
  else if (action === "money-next") { view.moneyMonth = addMonthsToKey(view.moneyMonth, 1); render(); }
  else if (action === "money-today") { view.moneyMonth = monthKeyOf(todayKey()); render(); }
  else if (action === "money-cat") { view.moneyCat = id; render(); }
  else if (action === "save-budget") {
    const v = Number(document.getElementById("budgetInput").value);
    if (v >= 0) { state.settings.budget = v; render(); toast("Budget set"); }
  }
  else if (action === "add-expense") {
    const label = document.getElementById("expLabel").value.trim();
    const amount = Number(document.getElementById("expAmount").value);
    const date = document.getElementById("expDate").value || todayKey();
    if (!label || !(amount > 0)) { toast("Add an amount and what it was for"); return; }
    state.expenses.push({ id: uid(), label, amount, category: view.moneyCat || "Other", date });
    view.moneyMonth = monthKeyOf(date);
    render(); toast("Spending logged");
  }
  else if (action === "del-expense") { state.expenses = state.expenses.filter(x => x.id !== id); render(); }
  else if (action === "add-income") {
    const source = document.getElementById("incSource").value.trim();
    const amount = Number(document.getElementById("incAmount").value);
    const date = document.getElementById("incDate").value || todayKey();
    if (!source || !(amount > 0)) { toast("Add a source and an amount"); return; }
    state.money.income.push({ id: uid(), source, amount, date });
    view.moneyMonth = monthKeyOf(date);
    render(); toast("Income added");
  }
  else if (action === "del-income") { state.money.income = state.money.income.filter(x => x.id !== id); render(); }
  else if (action === "add-bill") {
    const name = document.getElementById("billName").value.trim();
    const amount = Number(document.getElementById("billAmount").value);
    const dueDay = Math.min(31, Math.max(1, Number(document.getElementById("billDue").value) || 1));
    if (!name || !(amount > 0)) { toast("Add a bill name and amount"); return; }
    state.money.bills.push({ id: uid(), name, amount, dueDay, paidMonths: {} });
    render(); toast("Bill added");
  }
  else if (action === "bill-toggle") {
    const b = state.money.bills.find(x => x.id === id); if (!b) return;
    b.paidMonths = b.paidMonths || {};
    b.paidMonths[view.moneyMonth] = !b.paidMonths[view.moneyMonth];
    render();
  }
  else if (action === "del-bill") { state.money.bills = state.money.bills.filter(x => x.id !== id); render(); toast("Bill deleted"); }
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

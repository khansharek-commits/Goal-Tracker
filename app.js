/*
  app.js: the "brain".

  It decides which screen to show (welcome, who-are-you, or the village),
  listens to the shared village notebook, and draws everything.

  The scores and village picture are still PRETEND (the preview buttons)
  until we build the Sunday check-in in Step 3 and scoring in Step 4.
*/
import { online, openVillage, saveVillage } from "./db.js";

const PEOPLE = { sharek: "Sharek", nicole: "Nicole" };

// The rules we've agreed on (used for scoring in Step 4).
const RULES = {
  gymTarget: 3,        // gym sessions a week
  bedTarget: 4,        // on-time nights out of 5 (Sunday to Thursday)
  cookTarget: 3,       // home-cooked nights a week
  hostPerMonth: 1,     // events hosted a month
  jarPerMiss: 5,       // dollars into the date night jar per missed goal
};

const PREVIEWS = {
  great: {
    news: "A wonderful week! Two new villagers moved in and a festival filled the square.",
    village: { villagers: 11, farm: 5, market: 3, bakery: 4, lanterns: 7, lanternsLit: 7,
               cottageHealth: [1, 1, 1, 1], festival: true, feast: true, storm: false },
    sharek: [
      { habit: "Gym", detail: "4 / 3 sessions", status: "ok" },
      { habit: "Bed on time", detail: "5 / 5 nights", status: "ok" },
      { habit: "Spanish", detail: "Yes", status: "ok" },
    ],
    nicole: [
      { habit: "Honest chat", detail: "Yes", status: "ok" },
      { habit: "Cooking", detail: "4 / 3 nights", status: "ok" },
      { habit: "Hosting", detail: "1 / 1 this month", status: "ok" },
    ],
    jar: 20,
  },
  mixed: {
    news: "A lantern went dark after a late night, but the bakery smells wonderful.",
    village: { villagers: 7, farm: 3, market: 2, bakery: 2, lanterns: 5, lanternsLit: 4,
               cottageHealth: [1, 0.45, 1, 0.8], festival: false, feast: false, storm: false },
    sharek: [
      { habit: "Gym", detail: "3 / 3 sessions", status: "ok" },
      { habit: "Bed on time", detail: "3 / 5 nights", status: "miss" },
      { habit: "Spanish", detail: "Yes", status: "ok" },
    ],
    nicole: [
      { habit: "Honest chat", detail: "Yes", status: "ok" },
      { habit: "Cooking", detail: "2 / 3 nights", status: "miss" },
      { habit: "Hosting", detail: "0 / 1 this month", status: "wait" },
    ],
    jar: 30,
  },
  rough: {
    news: "A storm rolled in. Three villagers packed their bags and a cottage roof caved in.",
    village: { villagers: 3, farm: 1, market: 0, bakery: 1, lanterns: 4, lanternsLit: 1,
               cottageHealth: [0.3, 0.2, 0.55, 0.25], festival: false, feast: false, storm: true },
    sharek: [
      { habit: "Gym", detail: "1 / 3 sessions", status: "miss" },
      { habit: "Bed on time", detail: "1 / 5 nights", status: "miss" },
      { habit: "Spanish", detail: "No", status: "miss" },
    ],
    nicole: [
      { habit: "Honest chat", detail: "No", status: "miss" },
      { habit: "Cooking", detail: "1 / 3 nights", status: "miss" },
      { habit: "Hosting", detail: "0 / 1 this month", status: "wait" },
    ],
    jar: 55,
  },
};

// Builds one person's scorecard.
function cardHTML(name, colour, habits) {
  const done = habits.filter(h => h.status === "ok").length;
  const counted = habits.filter(h => h.status !== "wait").length;
  const symbol = { ok: "✓", miss: "✗", wait: "…" };
  return `
    <article class="card">
      <h2><span class="dot" style="background:${colour}"></span>${name}</h2>
      <ul>
        ${habits.map(h => `
          <li><span>${h.habit}<br><small>${h.detail}</small></span>
              <span class="${h.status}">${symbol[h.status]}</span></li>`).join("")}
      </ul>
      <div class="score">${done} of ${counted} goals this week</div>
    </article>`;
}

// ---------- Small helpers ----------
const $ = id => document.getElementById(id);
const store = {   // this phone's own memory (wrapped in try in case it's blocked)
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

// ---------- The secret key ----------
// The village's private link ends in #key=something-secret. The key is never
// stored in the code on GitHub: it lives only in your link and on your phones.
let key = location.hash.startsWith("#key=")
  ? decodeURIComponent(location.hash.slice(5)).trim()
  : store.get("village-key");
if (!key && !online) key = "practice";   // practice mode: just try it out
if (key) {
  store.set("village-key", key);
  // keep the key in the address bar, so "Add to Home Screen" remembers it
  history.replaceState(null, "", location.pathname + "#key=" + encodeURIComponent(key));
}

let data = {};            // the shared village notebook
let preview = "mixed";    // which pretend week to show (until Step 3)

// ---------- Drawing the page ----------
function render() {
  const p = PREVIEWS[preview];
  const travelling = Object.keys(PEOPLE).filter(k => data.travel?.[k]);

  $("scene").innerHTML = drawVillage(p.village) + (travelling.length
    ? `<div class="banner">✈ ${travelling.map(k => PEOPLE[k]).join(" & ")} ${travelling.length > 1 ? "are" : "is"} travelling · village paused</div>` : "");
  $("news").textContent = p.news;
  $("cards").innerHTML =
    cardHTML("Sharek", "var(--sharek)", p.sharek) +
    cardHTML("Nicole", "var(--nicole)", p.nicole);
  $("jar").innerHTML = `
    <div style="font-size:2.2rem" aria-hidden="true">🫙</div>
    <div>
      <div class="amount">$${p.jar}</div>
      <p>Date night fund · $${RULES.jarPerMiss} for each missed goal</p>
    </div>`;
  document.querySelectorAll("[data-preview]").forEach(b =>
    b.classList.toggle("on", b.dataset.preview === preview));

  // Travel mode: one switch each
  $("travel").innerHTML = `<h3>✈ Travel mode</h3>
    <p class="small">Away from home? Switch yours on and your habits pause, so nothing crumbles.</p>` +
    Object.entries(PEOPLE).map(([who, name]) => `
      <label class="switch-row">
        <span><strong>${name}</strong> <small>${data.travel?.[who] ? "is travelling" : "is home"}</small></span>
        <input type="checkbox" data-travel="${who}" ${data.travel?.[who] ? "checked" : ""}>
        <span class="switch ${who}" aria-hidden="true"></span>
      </label>`).join("");
  document.querySelectorAll("[data-travel]").forEach(box =>
    box.onchange = () => saveVillage(key, { [`travel.${box.dataset.travel}`]: box.checked }));

  $("sync").textContent = online
    ? "● Live · changes show on both phones"
    : "Practice mode · saved on this phone only, until Firebase is set up";
}

// ---------- Start up ----------
document.querySelectorAll("[data-preview]").forEach(b =>
  b.addEventListener("click", () => { preview = b.dataset.preview; render(); }));

// Week label, e.g. "Week of Sunday 29 November"
const today = new Date();
const sunday = new Date(today);
sunday.setDate(today.getDate() - today.getDay());
$("week-label").textContent =
  "Week of Sunday " + sunday.toLocaleDateString("en-GB", { day: "numeric", month: "long" });

if (!key) {
  // opened without the private link
  $("private").hidden = false;
} else {
  $("village-page").hidden = false;
  render();
  // listen to the shared notebook: runs now and whenever either phone changes it
  openVillage(key, incoming => { data = incoming || {}; render(); },
    err => { $("sync").textContent = "⚠ Can't reach the village right now (" + (err.code || err.message) + ")"; });
}

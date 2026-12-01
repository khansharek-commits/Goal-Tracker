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
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
function timeAgo(ms) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

// Makes a secret village code like "maple-otter-lantern-fig-42".
const WORDS = ["maple", "otter", "lantern", "fig", "willow", "acorn", "bakery", "meadow", "pebble", "clover",
  "honey", "fern", "robin", "plum", "harbour", "thistle", "mossy", "sparrow", "teapot", "orchard", "cobble",
  "hazel", "juniper", "marigold", "quill", "saffron", "tulip", "walnut", "badger", "heron", "lark", "pine",
  "biscuit", "candle", "daisy", "ember", "fable", "garden", "hearth", "ivy", "kettle", "lily", "mill", "nutmeg",
  "oak", "poppy", "quince", "river", "sage", "thyme", "umbrella", "violet", "wren", "yarrow", "zephyr", "basil",
  "cocoa", "dune", "elder", "frost", "ginger", "hollow", "inkwell", "jam"];
function newVillageCode() {
  const n = crypto.getRandomValues(new Uint32Array(5));
  return [0, 1, 2, 3].map(i => WORDS[n[i] % WORDS.length]).join("-") + "-" + (10 + n[4] % 90);
}

// ---------- What we know right now ----------
let code = store.get("village-code");   // the secret code (kept on this phone)
let me = store.get("village-me");       // "sharek" or "nicole"
let data = undefined;                   // the shared village notebook
let preview = "mixed";                  // which pretend week to show
let justCreated = false;
let stopListening = null;

// Opened from an invite link like ...#join=maple-otter-lantern-fig-42 ?
if (location.hash.startsWith("#join=")) {
  code = decodeURIComponent(location.hash.slice(6)).trim().toLowerCase();
  store.set("village-code", code);
  history.replaceState(null, "", location.pathname);
}

// ---------- Choosing which screen to show ----------
function route() {
  $("setup").hidden = !!code;
  $("who").hidden = !code || !!me;
  $("village-page").hidden = !code || !me;
  $("me-line").hidden = !code || !me;
  if (code) connect();   // check the code is real straight away
  if (code && me) {
    $("me-line").innerHTML = `You're ${PEOPLE[me]} · <button class="link" id="not-me">not you?</button>`;
    $("not-me").onclick = () => { me = null; store.set("village-me", null); route(); };
    if (data !== undefined) render();
  }
}

function connect() {
  if (stopListening) return;
  stopListening = openVillage(code, incoming => {
    const firstTime = data === undefined;
    if (incoming === null && !justCreated) {
      // nobody has created a village with this code
      leave("We couldn't find a village with that code. Check the spelling and try again.");
      return;
    }
    data = incoming || {};
    if (!me) return;          // still on the "who's holding this phone?" screen
    if (firstTime) markSeen();
    render();
  }, err => {
    $("sync").textContent = "⚠ Can't reach the village right now: " + (err.code || err.message);
  });
}

function leave(message) {
  if (stopListening) stopListening();
  stopListening = null; data = undefined; code = null; me = null;
  store.set("village-code", null); store.set("village-me", null);
  $("setup-error").textContent = message || "";
  route();
}

function markSeen() {
  saveVillage(code, { [`members.${me}.lastSeen`]: Date.now() });
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && code && me && data) markSeen();
});

// ---------- Drawing the village page ----------
function render() {
  const p = PREVIEWS[preview];
  const d = data || {};
  const travelling = Object.keys(PEOPLE).filter(k => d.travel?.[k]);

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

  // Travel mode: my switch, and my partner's status
  const partner = me === "sharek" ? "nicole" : "sharek";
  $("travel").innerHTML = `
    <label class="switch-row">
      <span><strong>✈ Travel mode</strong><br><small>Away from home? Pause your habits so nothing crumbles.</small></span>
      <input type="checkbox" id="travel-switch" ${d.travel?.[me] ? "checked" : ""}>
      <span class="switch" aria-hidden="true"></span>
    </label>
    <p class="small">${PEOPLE[partner]} is ${d.travel?.[partner] ? "<strong>travelling</strong> right now ✈" : "at home"}.</p>`;
  $("travel-switch").onchange = e => saveVillage(code, { [`travel.${me}`]: e.target.checked });

  // Who's been here lately + invite
  const seen = d.members?.[partner]?.lastSeen;
  const link = location.origin + location.pathname + "#join=" + encodeURIComponent(code);
  $("together").innerHTML = `
    <p>${seen ? `${PEOPLE[partner]} last opened the village <strong>${timeAgo(seen)}</strong>.`
              : `${PEOPLE[partner]} hasn't joined yet. Send the invite!`}</p>
    <button class="soft-btn" id="invite-btn">💌 Invite ${PEOPLE[partner]}</button>
    <details><summary>Village code</summary><code>${code}</code>
      <p class="small">Keep this secret: it's the key to your village.
         <button class="link" id="leave-btn">Use a different village</button></p></details>`;
  $("invite-btn").onclick = async () => {
    const text = `Come join our village 🏡 ${link}`;
    if (navigator.share) { try { await navigator.share({ title: "Our Village", text }); } catch {} }
    else { try { await navigator.clipboard.writeText(link); $("invite-btn").textContent = "Link copied ✓"; } catch { prompt("Copy this link:", link); } }
  };
  $("leave-btn").onclick = () => { if (confirm("Leave this village on this phone? (Nothing is deleted.)")) leave(); };

  $("sync").textContent = online
    ? "● Connected · changes appear on both phones"
    : "Practice mode · saved on this phone only, until Firebase is set up";
}

// ---------- Buttons ----------
$("create-btn").onclick = async () => {
  code = newVillageCode();
  justCreated = true;
  store.set("village-code", code);
  await saveVillage(code, { createdAt: Date.now() });
  route();
};
$("join-form").onsubmit = e => {
  e.preventDefault();
  const typed = $("join-code").value.trim().toLowerCase();
  if (typed.length < 16) { $("setup-error").textContent = "That code looks too short."; return; }
  code = typed; store.set("village-code", code); $("setup-error").textContent = ""; route();
};
document.querySelectorAll("[data-me]").forEach(b => b.onclick = () => {
  me = b.dataset.me; store.set("village-me", me); route();
  if (data !== undefined) markSeen();
});
document.querySelectorAll("[data-preview]").forEach(b =>
  b.addEventListener("click", () => { preview = b.dataset.preview; render(); }));

// Week label, e.g. "Week of Sunday 29 November"
const today = new Date();
const sunday = new Date(today);
sunday.setDate(today.getDate() - today.getDay());
$("week-label").textContent =
  "Week of Sunday " + sunday.toLocaleDateString("en-GB", { day: "numeric", month: "long" });

route();

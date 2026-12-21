/*
  app.js: the "brain" of the page.

  One shared page for both of you. The first time, it asks whose phone this
  is; after that the "Today" card shows that person's habits to tick.
  Every tick is saved to the shared village (a secret GitHub Gist, see db.js)
  and the village, scorecards and jar are worked out by scoring.js.
*/
import { openVillage, saveVillage, connect, disconnect, isConnected, syncNow } from "./db.js";
import { PEOPLE, HABITS, JAR_PER_MISS, ymd, addDays, dow, weekStart, niceDay,
         isDone, countsOn, scorecard, jar, village, news, weekStrip, summary } from "./scoring.js";

// ---------- Small helpers ----------
const $ = id => document.getElementById(id);
const store = {   // this phone's own memory (wrapped in try in case it's blocked)
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const today = () => ymd(new Date());

let data = {};                         // the shared village notebook
let me = store.get("village-me");      // whose phone is this? "sharek" or "nicole"

// What time is it in the village? It follows this phone's clock.
function timeOfDay() {
  const h = new Date().getHours();
  return h < 5 ? "night" : h < 7 ? "dawn" : h < 17 ? "day" : h < 20 ? "dusk" : "night";
}
const TIMES = ["dawn", "day", "dusk", "night"];
const TIME_NAMES = { dawn: "🌅 Dawn", day: "☀️ Day", dusk: "🌇 Dusk", night: "🌙 Night" };
let peek = null;                       // tap the village to peek at another time of day

// A little burst of sparkles over the village when a habit is ticked
function burst() {
  const r = $("scene").getBoundingClientRect();
  const b = document.createElement("div");
  b.className = "burst";
  b.style.left = r.left + r.width / 2 + "px"; b.style.top = r.top + r.height / 2 + "px";
  b.innerHTML = Array.from({ length: 12 }, (_, i) => {
    const a = i / 12 * Math.PI * 2, d = 70 + (i % 3) * 30;
    return `<span style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px">${["✨", "🌸", "⭐"][i % 3]}</span>`;
  }).join("");
  document.body.append(b);
  setTimeout(() => b.remove(), 1400);
}

function toast(text) {
  const t = $("toast");
  t.textContent = text; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 2600);
}

// ---------- Whose phone? (asked once) ----------
function renderWho() {
  $("who").hidden = !!me;
  document.querySelectorAll("[data-me]").forEach(b => b.onclick = () => {
    me = b.dataset.me; store.set("village-me", me);
    if (!data.startedAt) saveVillage({ startedAt: today() });
    render();
  });
}

// ---------- The "Today" card ----------
function renderToday() {
  const box = $("today");
  box.hidden = !me;
  if (!me) return;
  const day = today();
  const cards = scorecard(data, me, today());

  box.innerHTML = `
    <div class="today-head">
      <h2>Your day, ${PEOPLE[me]}</h2>
      <p class="small">${niceDay(day)}</p>
    </div>
    ${HABITS[me].map(h => {
      const c = cards.find(x => x.id === h.id);
      if (!countsOn(h, day)) return `
        <div class="tick-row free"><span class="icon">${h.icon}</span>
          <span><strong>${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dow(day)]}: free night 🎉</strong>
          <small>Bedtime only counts Sunday to Thursday</small></span></div>`;
      const done = isDone(data, day, me, h.id);
      return `
        <button class="tick-row ${done ? "done" : ""}" data-habit="${h.id}" aria-pressed="${done}">
          <span class="icon">${h.icon}</span>
          <span><strong>${h.today}</strong>
            <small>${c.detail}${h.per === "week" ? " this week" : ""}</small>
            ${h.per === "week" ? `<span class="strip" aria-hidden="true">${weekStrip(data, me, h, day).map(d =>
              `<i class="${d.state}${d.today ? " now" : ""}">${d.letter}</i>`).join("")}</span>` : ""}</span>
          <span class="check" aria-hidden="true">${done ? "✓" : ""}</span>
        </button>`;
    }).join("")}
    <p class="small switch-person">Not ${PEOPLE[me]}? <button class="link" id="switch-person">Switch person</button></p>`;

  box.querySelectorAll("[data-habit]").forEach(b => b.onclick = () => {
    const h = HABITS[me].find(x => x.id === b.dataset.habit);
    const nowDone = !isDone(data, day, me, h.id);
    const changes = { [`log.${day}.${me}.${h.id}`]: nowDone };
    if (!data.startedAt) changes.startedAt = day;
    saveVillage(changes);
    if (nowDone) {
      const feast = me === "nicole" && ((h.id === "host" && isDone(data, day, "nicole", "cook")) ||
                                        (h.id === "cook" && isDone(data, day, "nicole", "host")));
      toast(feast ? "🍽 It's a village feast!" : h.cheer);
      burst();
    }
  });
  $("switch-person").onclick = () => { me = null; store.set("village-me", ""); render(); };
}

// ---------- Scorecards ----------
function cardHTML(who) {
  const rows = scorecard(data, who, today());
  const symbol = { ok: "✓", miss: "✗", wait: "…", away: "✈" };
  const met = rows.filter(r => r.status === "ok").length;
  return `
    <article class="card">
      <h2><span class="dot" style="background:var(--${who})"></span>${PEOPLE[who]}</h2>
      <ul>
        ${rows.map(r => `
          <li><span>${r.short}<br><small>${r.detail}</small></span>
              <span class="${r.status}">${symbol[r.status]}</span></li>`).join("")}
      </ul>
      <div class="score">${met} of ${rows.length} goals met so far</div>
    </article>`;
}

// ---------- Draw the whole page ----------
function render() {
  const now = today();
  const v = village(data, now);
  const travelling = Object.keys(PEOPLE).filter(k => data.travel?.[k]);

  // Travel days are written into the log, so they don't count against you later
  for (const who of travelling) {
    if (!data.log?.[now]?.[who]?.away) saveVillage({ [`log.${now}.${who}.away`]: true });
  }

  v.time = peek || timeOfDay();
  const sceneHTML = drawVillage(v) + (travelling.length
    ? `<div class="banner">✈ ${travelling.map(k => PEOPLE[k]).join(" & ")} ${travelling.length > 1 ? "are" : "is"} travelling · village paused</div>` : "")
    + (peek ? `<div class="time-chip">${TIME_NAMES[peek]}</div>` : "");
  // only redraw the picture when something changed, so the animations don't restart
  if (sceneHTML !== render.sceneHTML) { $("scene").innerHTML = sceneHTML; render.sceneHTML = sceneHTML; }
  $("news").textContent = news(data, now, v);

  renderWho();
  renderToday();

  $("cards").innerHTML = cardHTML("sharek") + cardHTML("nicole");

  const j = jar(data, now);
  $("jar").innerHTML = `
    <div style="font-size:2.2rem" aria-hidden="true">🫙</div>
    <div>
      <div class="amount">$${j.total}</div>
      <p>Date night fund · $${JAR_PER_MISS} for each missed goal, added when each week ends
         (hosting: when each month ends)</p>
    </div>`;

  $("share").onclick = async () => {
    const text = summary(data, today());
    try {
      if (navigator.share) await navigator.share({ text });       // iPhone's share sheet (Messages, WhatsApp…)
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); toast("Copied! Paste it into a message."); }
      else prompt("Copy this and paste it into a message:", text);
    } catch (e) { if (e.name !== "AbortError") toast("Couldn't share just now."); }
  };

  // Travel mode: one switch each
  $("travel").innerHTML = `<h3>✈ Travel mode</h3>
    <p class="small">Away from home? Switch yours on and your habits pause, so nothing crumbles.</p>` +
    Object.entries(PEOPLE).map(([who, name]) => `
      <label class="switch-row">
        <span><strong>${name}</strong> <small>${data.travel?.[who] ? "is travelling" : "is home"}</small></span>
        <input type="checkbox" data-travel="${who}" ${data.travel?.[who] ? "checked" : ""}>
        <span class="switch ${who}" aria-hidden="true"></span>
      </label>`).join("");
  document.querySelectorAll("[data-travel]").forEach(box => box.onchange = () => {
    const who = box.dataset.travel;
    saveVillage({ [`travel.${who}`]: box.checked, [`log.${now}.${who}.away`]: box.checked });
  });

  // Cloud sync: paste the GitHub token once per phone
  $("cloud").innerHTML = isConnected()
    ? `<p class="small">Synced with GitHub, so you both see the same village.
         <button class="link" id="sync-now">Sync now</button> ·
         <button class="link" id="disconnect">Turn off on this phone</button></p>`
    : `<h3>☁ Cloud sync</h3>
       <p class="small">Paste your GitHub token once on each phone so you both share one village.</p>
       <form class="join" id="token-form">
         <input id="token-input" type="password" placeholder="ghp_…" autocomplete="off" autocapitalize="off" spellcheck="false">
         <button>Connect</button>
       </form>`;
  if (isConnected()) {
    $("sync-now").onclick = () => syncNow();
    $("disconnect").onclick = () => { if (confirm("Turn off cloud sync on this phone?")) { disconnect(); render(); } };
  } else {
    $("token-form").onsubmit = async e => {
      e.preventDefault();
      const t = $("token-input").value.trim();
      if (t.length < 20) { $("sync").textContent = "⚠ That doesn't look like a whole token."; return; }
      await connect(t);
      render();
    };
  }
}

// ---------- Start up ----------
const ws = weekStart(today());
$("week-label").textContent = "Week of " + niceDay(ws).replace(",", "").split(" ").slice(0, 3).join(" ");

$("village-page").hidden = false;
// listen to the shared notebook: shows our last copy now, then keeps it fresh
openVillage(incoming => { data = incoming || {}; render(); },
            status => { $("sync").textContent = status; });
// if the app stays open past midnight, roll over to the new day
// (and the village's time of day keeps up with the clock)
setInterval(() => {
  if (today() !== render.lastDay || timeOfDay() !== render.lastTime) {
    render.lastDay = today(); render.lastTime = timeOfDay(); render();
  }
}, 60 * 1000);
render.lastDay = today(); render.lastTime = timeOfDay();

// Tap the village to peek at dawn, day, dusk and night. It goes back by itself.
$("scene").onclick = () => {
  peek = TIMES[(TIMES.indexOf(peek || timeOfDay()) + 1) % TIMES.length];
  render();
  clearTimeout($("scene").timer);
  $("scene").timer = setTimeout(() => { peek = null; render(); }, 12000);
};

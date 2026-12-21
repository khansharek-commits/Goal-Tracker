/*
  app.js: the "brain" of the page.

  One shared page for both of you. The first time, it asks whose phone this
  is; after that the "Today" card shows that person's habits to tick.
  Every tick is saved to the shared village (a secret GitHub Gist, see db.js)
  and the village, scorecards and progress are worked out by scoring.js.
*/
import { openVillage, saveVillage, connect, disconnect, isConnected, syncNow } from "./db.js";
import { PEOPLE, HABITS, ymd, addDays, dow, weekStart, niceDay,
         isDone, countsOn, scorecard, village, news, weekStrip, summary, progress, daysSince } from "./scoring.js";

// ---------- Small helpers ----------
const $ = id => document.getElementById(id);
const store = {   // this phone's own memory (wrapped in try in case it's blocked)
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const today = () => ymd(new Date());

let data = {};                         // the shared village notebook
let me = store.get("village-me");      // whose phone is this? "sharek" or "nicole"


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

// ---------- Promises made to villagers ----------
// Saved as promises.<habit> = { by, made, due, friend }. A promise is "kept" if the
// habit was ticked between the day it was made and its due day.
function promiseList(now) {
  const out = [];
  for (const [habit, p] of Object.entries(data.promises || {})) {
    if (!p || !p.by || !p.due || now > addDays(p.due, 3)) continue;      // forgotten after a few days
    let kept = false;
    for (let d = p.made; d <= p.due && d <= now; d = addDays(d, 1)) if (isDone(data, d, p.by, habit)) kept = true;
    if (kept && now > addDays(p.due, 1)) continue;
    const dueWord = p.due === now ? (habit === "bed" ? "tonight" : "today")
      : p.due === addDays(now, 1) ? "tomorrow"
      : "by " + new Date(p.due + "T12:00").toLocaleDateString("en-GB", { weekday: "long" });
    out.push({ habit, by: p.by, byName: PEOPLE[p.by], friend: p.friend, due: p.due, dueWord,
               state: kept ? "kept" : now > p.due ? "broken" : "pending" });
  }
  return out;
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
      const vow = promiseList(day).find(p => p.habit === h.id && p.by === me && p.state === "pending");
      return `
        <button class="tick-row ${done ? "done" : ""}" data-habit="${h.id}" aria-pressed="${done}">
          <span class="icon">${h.icon}</span>
          <span><strong>${h.today}</strong>
            <small>${c.detail}${h.per === "week" ? " this week" : ""}</small>
            ${vow && !done ? `<small class="vow">🤝 You promised ${vow.friend}: ${vow.dueWord}</small>` : ""}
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

// ---------- The progress dashboard ----------
let span = store.get("village-span") || "week";       // "week" or "month"
let picked = null;                                     // the day tapped on the mood chart
const MOOD = { great: "Thriving", mixed: "Ticking along", rough: "Stormy" };
const shortDay = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function renderProgress() {
  const now = today();
  const p = progress(data, now, span);
  const pct = x => Math.round(x * 100) + "%";
  const goals = Object.values(p.people).flat().filter(h => h.target !== null);
  const onTrack = goals.filter(h => h.status !== "behind").length;
  const title = span === "week"
    ? "Week of " + shortDay(p.from).replace(/^\w+ /, "")
    : new Date(p.from + "T12:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  // village mood: one bar per day, taller = happier village
  const sel = p.mood.find(m => m.date === picked) || p.mood.find(m => m.date === now) || p.mood[0];
  const bars = p.mood.map((m, i) => {
    const label = span === "week" ? "SMTWTFS"[i] : (i % 7 === 0 ? String(+m.date.slice(8)) : "");
    const h = m.state === "day" ? Math.max(4, m.score * 100) : 0;
    return `<button class="bar ${m.state}${m.date === sel.date ? " sel" : ""}${m.date === now ? " now" : ""}" data-day="${m.date}"
      aria-label="${shortDay(m.date)}: ${m.state === "day" ? pct(m.score) + ", " + MOOD[m.scene] : m.state === "future" ? "still to come" : "before the village started"}">
      <span class="fill" style="height:${h}%"></span><span class="lab">${label}</span></button>`;
  }).join("");
  const detail = sel.state === "day"
    ? `<strong>${shortDay(sel.date)}</strong> · ${pct(sel.score)} · ${MOOD[sel.scene]}${sel.feast ? " · 🍽 feast" : sel.festival ? " · 🎉 festival" : ""}`
    : `<strong>${shortDay(sel.date)}</strong> · ${sel.state === "future" ? "still to come" : "before the village started"}`;

  const chip = { met: "✓ Goal met", track: "On track", behind: "! Behind", info: "" };
  const habit = (who, h) => {
    const pctDone = h.target ? Math.min(100, h.done / h.target * 100) : 0;
    const lead = span === "month" ? new Date(p.from + "T12:00").getDay() : 0;   // calendar starts on Sunday
    const cells = Array(lead).fill('<i class="blank"></i>').join("") + h.days.map(d =>
      `<i class="${d.state}${d.date === now ? " now" : ""}" title="${shortDay(d.date)}">${span === "week" ? "SMTWTFS"[new Date(d.date + "T12:00").getDay()] : +d.date.slice(8)}</i>`).join("");
    return `<div class="goal">
      <div class="goal-top"><span>${h.icon} ${h.short}</span>
        <span class="num">${h.target === null ? `${h.done} this week <small>(goal: 1 a month)</small>` : `${h.done} / ${h.target}`}</span></div>
      ${h.target === null ? "" : `<div class="track"><span class="${who}" style="width:${pctDone}%"></span></div>`}
      ${h.status === "info" ? "" : `<div class="chip is-${h.status}">${chip[h.status]}</div>`}
      <div class="cal ${span}">${cells}</div>
    </div>`;
  };

  $("progress").innerHTML = `
    <div class="prog-head">
      <h2>How we're doing</h2>
      <div class="seg" role="group" aria-label="Show">
        <button data-span="week" aria-pressed="${span === "week"}">Week</button>
        <button data-span="month" aria-pressed="${span === "month"}">Month</button>
      </div>
    </div>
    <p class="small">${title}</p>
    <div class="tiles">
      <div class="tile"><b>${p.avg === null ? "–" : pct(p.avg)}</b><span>village mood</span></div>
      <div class="tile"><b>${onTrack}/${goals.length}</b><span>goals on track</span></div>
      <div class="tile"><b>${p.feasts}</b><span>${p.feasts === 1 ? "feast" : "feasts"} 🍽</span></div>
    </div>
    <h3>Village mood each day</h3>
    <div class="mood ${span}" role="group" aria-label="Village mood each day">
      <span class="line l80"><em>thriving</em></span><span class="line l45"><em>stormy below</em></span>${bars}
    </div>
    <p class="detail small">${detail}</p>
    ${Object.entries(p.people).map(([who, hs]) => `
      <h3 class="who-head"><span class="dot" style="background:var(--${who})"></span>${PEOPLE[who]}</h3>
      ${hs.map(h => habit(who, h)).join("")}`).join("")}
    <p class="small share-line"><button class="link" id="share">💌 Send this week as a text</button></p>`;

  $("progress").querySelectorAll("[data-span]").forEach(b => b.onclick = () => {
    span = b.dataset.span; store.set("village-span", span); picked = null; renderProgress();
  });
  $("progress").querySelectorAll("[data-day]").forEach(b => b.onclick = () => { picked = b.dataset.day; renderProgress(); });
  $("share").onclick = async () => {
    const text = summary(data, today());
    try {
      if (navigator.share) await navigator.share({ text });       // iPhone's share sheet (Messages, WhatsApp…)
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); toast("Copied! Paste it into a message."); }
      else prompt("Copy this and paste it into a message:", text);
    } catch (e) { if (e.name !== "AbortError") toast("Couldn't share just now."); }
  };
}

// ---------- Draw the whole page ----------
function render() {
  const now = today();
  const v = village(data, now);
  // Travel mode has been removed: if it was left switched on, switch it off
  for (const who of Object.keys(PEOPLE).filter(k => data.travel?.[k])) {
    saveVillage({ [`travel.${who}`]: false, [`log.${now}.${who}.away`]: false });
  }

  // The village itself is Riverside (in the riverside/ folder), shown in a frame.
  // We send it the village score; it does the walking, building and weather.
  const host = $("scene");
  let frame = host.querySelector("iframe");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.title = "Riverside";
    frame.src = "./riverside/index.html?tracker";
    frame.style.cssText = "display:block;border:0;width:100%;height:560px";
    host.replaceChildren(frame);
    frame.onload = () => frame.sendScore?.();
    window.addEventListener("message", e => {
      if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
      const m = e.data || {};
      if (m.type === "valeHeight") frame.style.height = m.h + "px";
      // a conversation comforted someone, or you made them a promise
      if (m.type === "valeSave" && me) {
        const day = today();
        if (m.kind === "talk" && /^[A-Z][a-z]{1,10}$/.test(m.villager))
          saveVillage({ [`talks.${day}.${m.villager}`]: PEOPLE[me] });
        const h = m.kind === "promise" && HABITS[me].find(x => x.id === m.habit);
        if (h) {
          const due = h.id === "bed" ? day : h.id === "host" ? addDays(day, 6) : addDays(day, 1);
          saveVillage({ [`promises.${h.id}`]: { by: me, made: day, due, friend: h.friend } });
          toast(`🤝 You made a promise to ${h.friend}`);
        }
      }
    });
  }
  // each habit ticked today makes one villager joyful for the rest of the day
  const cheer = Object.entries(HABITS).flatMap(([who, hs]) => hs.filter(h => isDone(data, now, who, h.id))
    .map(h => ({ name: h.friend, by: PEOPLE[who], habit: h.id })));
  const history={}
  for(let i=1;i<=7;i++){
    const d=addDays(now,-i)
    history[d]={...village(data,d),paused:Object.keys(PEOPLE).some(k=>data.log?.[d]?.[k]?.away)}
  }
  // for conversations: how each habit is going, promises, and who was comforted today
  const habits = Object.entries(HABITS).flatMap(([who, hs]) => {
    const card = scorecard(data, who, now);
    return hs.map(h => ({ id: h.id, owner: who, ownerName: PEOPLE[who], friend: h.friend, short: h.short,
      status: card.find(x => x.id === h.id).status, since: daysSince(data, who, h.id, now), cheered: isDone(data, now, who, h.id) }));
  });
  const talkState = { me, meName: PEOPLE[me], habits, promises: promiseList(now), talks: data.talks?.[now] || {}, news: news(data, now, v) };
  frame.sendScore=()=>frame.contentWindow.postMessage({type:"vale",score:v.score,scene:v.scene,festival:v.festival,paused:false,cheer,history,...talkState},location.origin)
  frame.sendScore()
  $("news").textContent = news(data, now, v);

  renderWho();
  renderToday();

  $("cards").innerHTML = cardHTML("sharek") + cardHTML("nicole");


  renderProgress();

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
setInterval(() => { if (today() !== render.lastDay) { render.lastDay = today(); render(); } }, 60 * 1000);
render.lastDay = today();

// ---------- Keep the Home Screen app up to date ----------
// iPhones keep Home Screen apps paused in the background and reuse old copies
// of the files. Whenever the app comes back to the front, we compare each file
// with a fresh copy from GitHub. If anything changed, we fetch the new files
// and reload, so you always get the latest version.
const FILES = ["./", "style.css", "app.js", "db.js", "scoring.js",
  "riverside/index.html?tracker", "riverside/vale.js", "riverside/actors.js", "riverside/life.js", "riverside/talk.js"];
let checking = false, lastCheck = 0;
async function checkForUpdate(byHand) {
  if (checking || (!byHand && Date.now() - lastCheck < 60 * 1000)) return;
  checking = true; lastCheck = Date.now();
  try {
    const text = (f, cache) => fetch(f, { cache }).then(r => r.ok ? r.text() : null, () => null);
    let changed = false;
    for (const f of FILES) {
      const [mine, fresh] = await Promise.all([text(f, "force-cache"), text(f, "no-store")]);
      if (mine !== null && fresh !== null && mine !== fresh) { changed = true; break; }
    }
    if (changed) {
      toast("✨ Getting the latest version…");
      await Promise.all(FILES.map(f => fetch(f, { cache: "reload" }).catch(() => {})));
      setTimeout(() => location.reload(), 700);
    } else if (byHand) toast("You're on the latest version ✓");
  } finally { checking = false; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate(); });
setTimeout(checkForUpdate, 3000);
$("update").onclick = () => checkForUpdate(true);

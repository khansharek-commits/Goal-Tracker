/*
  scoring.js: the village's "rulebook".

  Every day each of you ticks your habits. The ticks are saved like this:
    log: { "2026-12-06": { sharek: { gym: true, bed: true, spanish: true },
                           nicole: { honest: true, cook: true, host: false } } }

  From those ticks this file works out:
    - how the village looks today (a rolling 7 days, so every day counts),
    - the village news line,
    - each scorecard for this week,
    - the date night jar (settled each Sunday for the week just finished,
      and at the end of each month for hosting).
*/

// ---------- The habits and their targets ----------
export const PEOPLE = { sharek: "Sharek", nicole: "Nicole" };
export const JAR_PER_MISS = 5;   // dollars per missed goal

export const HABITS = {
  sharek: [
    { id: "gym", icon: "🏋️", short: "Gym", per: "week", target: 3, unit: "sessions",
      today: "Went to the gym", friend: "Hugo",
      cheer: "🏋️ Your gym session made Hugo's day!" },
    { id: "bed", icon: "🌙", short: "Bed on time", per: "week", target: 4, unit: "nights",
      days: [0, 1, 2, 3, 4],   // Sunday to Thursday nights only
      today: "Going to bed on time tonight", friend: "Elliot",
      cheer: "🌙 Elliot will keep the lanterns lit tonight. Sleep well!" },
    { id: "spanish", icon: "🇪🇸", short: "Spanish", per: "week", target: 6, unit: "days",
      today: "Did my 5 minutes of Spanish", friend: "Hazel",
      cheer: "🇪🇸 ¡Muy bien! Hazel's market stall is buzzing." },
  ],
  nicole: [
    { id: "honest", icon: "💬", short: "Honest chat", per: "week", target: 1, unit: "chat",
      today: "We had an honest conversation", friend: "Clara",
      cheer: "💬 Clara's smiling. The square feels warmer today." },
    { id: "cook", icon: "🍳", short: "Cooking", per: "week", target: 3, unit: "nights",
      today: "Cooked at home tonight", friend: "Mila",
      cheer: "🍳 Mila's bakery smells of fresh bread!" },
    { id: "host", icon: "🎉", short: "Hosting", per: "month", target: 1, unit: "event",
      today: "Hosted an event today", friend: "Poppy",
      cheer: "🎉 Festival time! Poppy's dancing in the square." },
  ],
};

// ---------- Dates (always written as "YYYY-MM-DD") ----------
export const ymd = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const dow = s => parse(s).getDay();                 // 0 = Sunday … 6 = Saturday
export const weekStart = s => addDays(s, -dow(s));         // the Sunday on or before
const monthStart = s => s.slice(0, 8) + "01";
const nextMonth = s => { const d = parse(monthStart(s)); d.setMonth(d.getMonth() + 1); return ymd(d); };
function range(from, to) { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; }
export const niceDay = s => parse(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

// ---------- Reading the ticks ----------
const entry = (data, date, who) => data.log?.[date]?.[who] || {};
export const isDone = (data, date, who, id) => !!entry(data, date, who)[id];
const isAway = (data, date, who) => !!entry(data, date, who).away;
export const countsOn = (h, date) => !h.days || h.days.includes(dow(date));   // bed: Sun–Thu only

// How did one habit go over some days? Travel days don't count, and shrink the target.
function tally(data, who, h, days) {
  const allowed = days.filter(d => countsOn(h, d));
  const home = allowed.filter(d => !isAway(data, d, who));
  const target = home.length ? Math.ceil(h.target * home.length / allowed.length) : 0;
  const done = home.filter(d => isDone(data, d, who, h.id)).length;
  return { done, target, met: done >= target, skipped: target === 0 };
}
const weekDays = ws => range(ws, addDays(ws, 6));
const monthDays = ms => range(ms, addDays(nextMonth(ms), -1));

// ---------- Scorecards: this week so far ----------
export function scorecard(data, who, today) {
  const ws = weekStart(today);
  return HABITS[who].map(h => {
    const days = h.per === "week" ? weekDays(ws) : monthDays(monthStart(today));
    const t = tally(data, who, h, days);
    // could it still be reached with the days that are left?
    const left = days.filter(d => d > today && countsOn(h, d)).length
               + (countsOn(h, today) && !isDone(data, today, who, h.id) ? 1 : 0);
    const status = t.skipped ? "away" : t.met ? "ok" : t.done + left < t.target ? "miss" : "wait";
    return { ...h, ...t, status, detail: t.skipped ? "paused ✈"
      : `${t.done} / ${t.target} ${h.per === "month" ? "this month" : h.unit}` };
  });
}

// ---------- The date night jar ----------
// Only full weeks (Sunday to Saturday) after you started count, and only once they're over.
export function jar(data, today) {
  if (!data.startedAt) return { total: 0, history: [] };
  const history = [];
  let ws = weekStart(data.startedAt);
  if (ws !== data.startedAt) ws = addDays(ws, 7);
  for (; addDays(ws, 6) < today; ws = addDays(ws, 7)) {
    for (const who of Object.keys(HABITS)) {
      for (const h of HABITS[who].filter(h => h.per === "week")) {
        const t = tally(data, who, h, weekDays(ws));
        if (!t.skipped && !t.met) history.push({ when: ws, who, habit: h.short, done: t.done, target: t.target });
      }
    }
  }
  let ms = monthStart(data.startedAt);
  if (ms !== data.startedAt) ms = nextMonth(ms);
  for (; addDays(nextMonth(ms), -1) < today; ms = nextMonth(ms)) {
    for (const who of Object.keys(HABITS)) {
      for (const h of HABITS[who].filter(h => h.per === "month")) {
        const t = tally(data, who, h, monthDays(ms));
        if (!t.skipped && !t.met) history.push({ when: ms, who, habit: h.short, done: t.done, target: t.target });
      }
    }
  }
  return { total: history.length * JAR_PER_MISS, history };
}

// ---------- How the village looks today ----------
// A rolling 7 days: each habit scores how close you are to its pace.
// Days before the village started, and travel days, count as "okay" (0.55),
// so a new village or your first day home isn't punished.
const OKAY = 0.55;
export function village(data, today) {
  const start = data.startedAt || today;
  const win = range(addDays(today, -6), today);
  const scores = [];
  for (const who of Object.keys(HABITS)) {
    for (const h of HABITS[who].filter(h => h.per === "week")) {
      const allowed = win.filter(d => countsOn(h, d));
      const real = allowed.filter(d => d >= start && !isAway(data, d, who));
      const weight = real.length / allowed.length;   // how much real data we have
      let pace = OKAY;
      if (real.length) {
        const expected = h.target * real.length / (h.days ? h.days.length : 7);
        const done = real.filter(d => isDone(data, d, who, h.id)).length;
        pace = Math.min(1, done / expected);
      }
      scores.push(weight * pace + (1 - weight) * OKAY);
    }
  }
  const score = scores.reduce((a, b) => a + b, 0) / scores.length;

  const recent = range(addDays(today, -2), today);
  const festival = recent.some(d => isDone(data, d, "nicole", "host"));
  const feast = recent.some(d => isDone(data, d, "nicole", "host") && isDone(data, d, "nicole", "cook"));
  const bedNights = win.filter(d => isDone(data, d, "sharek", "bed")).length;

  const scene = festival || score >= 0.8 ? "great" : score >= 0.45 ? "mixed" : "rough";
  return { scene, score, festival, feast, lanternsLit: bedNights, storm: scene === "rough" };
}

// ---------- The village news line ----------
// How many home days since this habit was last ticked? (travel days don't count)
function daysSince(data, who, id, today) {
  let n = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDays(today, -i);
    if (isDone(data, d, who, id) || (data.startedAt && d < data.startedAt)) return n;
    if (!isAway(data, d, who)) n++;
  }
  return n;
}
export function news(data, today, v) {
  const t = (who, id) => isDone(data, today, who, id);
  if (v.feast && t("nicole", "host")) return "🍽 A village feast! Nicole hosted and cooked tonight.";
  if (t("nicole", "host")) return "🎉 There's a festival in the square and everyone's out celebrating.";
  const happy = [];
  if (t("sharek", "gym")) happy.push("Hugo is beaming after Sharek's gym session");
  if (t("nicole", "cook")) happy.push("Mila's bakery smells of fresh bread");
  if (t("sharek", "spanish")) happy.push("Hazel's stall is buzzing");
  if (t("nicole", "honest")) happy.push("Clara is smiling");
  if (t("sharek", "bed")) happy.push("Elliot will keep the lanterns lit");
  if (happy.length) {
    const s = happy.length > 1 ? happy.slice(0, -1).join(", ") + " and " + happy.at(-1) : happy[0];
    return "Today " + s + ".";
  }
  // nothing ticked yet today: gentle warnings if things have been slipping
  if (!data.startedAt || daysSince(data, "sharek", "gym", today) < 3 && daysSince(data, "nicole", "cook", today) < 4)
    return v.scene === "rough"
      ? "Storm clouds hang over the village. A few good days will clear them."
      : "A quiet day in the village. Tick today's habits to bring it to life.";
  if (daysSince(data, "sharek", "gym", today) >= 3)
    return `Hugo's looking glum: no gym for ${daysSince(data, "sharek", "gym", today)} days.`;
  return "Mila's bakery chimney has gone cold. Nobody has cooked at home for a few days.";
}


// ---------- This week at a glance: seven dots, Sunday to Saturday ----------
// Each dot is "done", "todo" (a day that has passed or is today), "future",
// "off" (a day this habit doesn't count, like Friday bedtime) or "away".
export function weekStrip(data, who, h, today) {
  return weekDays(weekStart(today)).map(d => ({
    letter: "SMTWTFS"[dow(d)], today: d === today,
    state: !countsOn(h, d) ? "off" : isDone(data, d, who, h.id) ? "done"
         : isAway(data, d, who) ? "away" : d > today ? "future" : "todo",
  }));
}

// ---------- A summary you can text to each other ----------
export function summary(data, today) {
  const v = village(data, today);
  const mood = { great: "thriving ☀️", mixed: "ticking along 🌤", rough: "under storm clouds 🌧" }[v.scene];
  const lines = ["🏡 Our Village · week of " + niceDay(weekStart(today)).split(" ").slice(1).join(" ")];
  for (const who of Object.keys(HABITS)) {
    const rows = scorecard(data, who, today);
    lines.push(PEOPLE[who] + ": " + rows.map(r =>
      `${r.icon} ${r.short} ${r.skipped ? "paused" : r.done + "/" + r.target}${r.status === "ok" ? " ✓" : ""}`).join(" · "));
  }
  lines.push("The village is " + mood);
  lines.push("🫙 Date night jar: $" + jar(data, today).total);
  return lines.join("\n");
}

// ---------- The progress dashboard: this week or this month ----------
// For each day: the village mood. For each habit: how many done against the
// goal for the period, and whether you're on track with the days gone so far.
// Weekly goals are scaled up for a month (gym 3 a week ≈ 13 in December).
export function progress(data, today, span) {
  const from = span === "week" ? weekStart(today) : monthStart(today);
  const to = span === "week" ? addDays(from, 6) : addDays(nextMonth(from), -1);
  const days = range(from, to);
  const start = data.startedAt;
  const begun = d => start && d >= start;

  const mood = days.map(d => d > today ? { date: d, state: "future" }
    : !begun(d) ? { date: d, state: "before" }
    : { date: d, state: "day", ...village(data, d) });

  const people = {};
  for (const who of Object.keys(HABITS)) {
    people[who] = HABITS[who].map(h => {
      const allowed = days.filter(d => countsOn(h, d));
      const home = allowed.filter(d => begun(d) && !isAway(data, d, who));
      const done = home.filter(d => isDone(data, d, who, h.id)).length;
      let target = null;                      // hosting has no weekly goal
      if (h.per === "month") { if (span === "month" && home.length) target = h.target; }
      else target = Math.round(h.target * home.length / (h.days ? h.days.length : 7));
      const gone = home.filter(d => d <= today).length;
      const soFar = target ? target * gone / home.length : 0;
      const status = target === null ? "info" : done >= target ? "met" : done + 0.5 >= soFar ? "track" : "behind";
      const dayStates = days.map(d => ({ date: d,
        state: !countsOn(h, d) ? "off" : isDone(data, d, who, h.id) ? "done"
             : isAway(data, d, who) ? "away" : d > today ? "future" : !begun(d) ? "before" : "todo" }));
      return { ...h, done, target, status, days: dayStates };
    });
  }

  const sofar = mood.filter(m => m.state === "day");
  const avg = sofar.length ? sofar.reduce((a, m) => a + m.score, 0) / sofar.length : null;
  const feasts = days.filter(d => d <= today && isDone(data, d, "nicole", "host") && isDone(data, d, "nicole", "cook")).length;
  const added = jar(data, today).history.filter(x => x.when >= from && x.when <= to).length * JAR_PER_MISS;
  return { span, from, to, days, mood, people, avg, feasts, added };
}

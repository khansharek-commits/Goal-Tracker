/*
  db.js: the "messenger" between the app and the shared village notebook.

  Just like Career Quest, the village is saved in a secret GitHub Gist
  (a private little file in Sharek's GitHub account) called our-village.json.
  Each phone pastes a GitHub token once, then:
    - reads the Gist when the app opens, and every 30 seconds after that,
    - writes to it a moment after either of you changes something.

  Without a token the app runs in "practice mode": saved on this phone only.
*/

const FILE = "our-village.json";
const API = "https://api.github.com";
const POLL_MS = 30 * 1000;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

let token = store.get("village-token");
let gistId = store.get("village-gist");
let data = JSON.parse(store.get("village-data") || "{}");   // last copy we saw
let pending = [];          // changes made on this phone, not yet sent
let busy = null;           // the sync that's running now, if any
let pushTimer = null;
let onChange = () => {}, onStatus = () => {};

export const isConnected = () => !!token;

// ---------- Little helpers ----------
// Turns { "travel.sharek": true } into { travel: { sharek: true } }
function nest(changes) {
  const out = {};
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split(".");
    let node = out;
    keys.slice(0, -1).forEach(k => node = node[k] ??= {});
    node[keys.at(-1)] = value;
  }
  return out;
}
function deepMerge(target, extra) {
  for (const [k, v] of Object.entries(extra)) {
    if (v && typeof v === "object" && !Array.isArray(v)) target[k] = deepMerge(target[k] || {}, v);
    else target[k] = v;
  }
  return target;
}
function keep(newData) {
  data = newData;
  store.set("village-data", JSON.stringify(data));
  onChange(data);
}

// ---------- Talking to GitHub ----------
async function gh(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    // keep GitHub's own explanation, so the app can show exactly what went wrong
    let why = ""; try { why = (await res.json()).message || ""; } catch {}
    const err = new Error(why || "HTTP " + res.status);
    err.status = res.status;
    err.bad = res.status === 401 || res.status === 403 || res.status === 404;
    throw err;
  }
  return res.json();
}

// Find the village Gist, or make it the very first time.
async function findOrMakeGist() {
  if (gistId) return;
  for (let page = 1; page <= 10; page++) {
    const list = await gh(`/gists?per_page=100&page=${page}`);
    const hit = list.find(g => g.files && g.files[FILE]);
    if (hit) { gistId = hit.id; store.set("village-gist", gistId); return; }
    if (list.length < 100) break;
  }
  const made = await gh("/gists", {
    method: "POST",
    body: JSON.stringify({
      description: "Our Village (shared by the app, please don't edit)",
      public: false,
      files: { [FILE]: { content: JSON.stringify(data) } },
    }),
  });
  gistId = made.id;
  store.set("village-gist", gistId);
}

async function readGist() {
  const g = await gh(`/gists/${gistId}`);
  const f = g.files && g.files[FILE];
  if (!f) return {};
  let text = f.content;
  if (f.truncated) text = await (await fetch(f.raw_url, { cache: "no-store" })).text();
  try { return JSON.parse(text) || {}; } catch { return {}; }
}

// One sync: fetch the latest, add our own changes on top, send it back.
function sync() {
  if (!token) return Promise.resolve();
  if (busy) return busy;
  clearTimeout(pushTimer);
  busy = (async () => {
    onStatus("☁ Syncing…");
    try {
      await findOrMakeGist();
      let latest = await readGist();
      if (pending.length) {
        const mine = pending; pending = [];
        mine.forEach(c => deepMerge(latest, nest(c)));
        await gh(`/gists/${gistId}`, {
          method: "PATCH",
          body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(latest) } } }),
        });
      }
      keep(latest);
      onStatus("☁ Synced " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    } catch (e) {
      if (e.bad && !gistId) {   // the token can't reach Gists: forget it so the paste box comes back
        token = null;
        store.set("village-token", null); store.set("village-gist", null);
        onChange(data);
      }
      onStatus(e.status === 401 ? `⚠ GitHub says the token is wrong or expired (401: ${e.message}).`
        : e.bad ? `⚠ GitHub refused (${e.status}: ${e.message}). The token probably can't use Gists.`
        : e.status ? `⚠ Sync failed (${e.status}: ${e.message}). Will try again.`
        : navigator.onLine === false ? "⚠ Offline. Will sync when you're back online."
        : `⚠ Couldn't reach GitHub (${e.message}). Will try again.`);
    } finally {
      busy = null;
      if (pending.length) pushTimer = setTimeout(sync, 800);   // changes made while we were busy
    }
  })();
  return busy;
}

// ---------- What app.js uses ----------

// Start: show the last saved copy straight away, then keep it fresh.
export function openVillage(changeFn, statusFn) {
  onChange = changeFn; onStatus = statusFn;
  onChange(data);
  // check for the other phone's changes every 30 seconds, and whenever the app is reopened
  setInterval(() => { if (document.visibilityState === "visible") sync(); }, POLL_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
  if (!token) { onStatus("Practice mode · saved on this phone only"); return; }
  sync();
}

// Save a change, e.g. { "travel.sharek": true }.
export function saveVillage(changes) {
  keep(deepMerge(data, nest(changes)));      // show it on this phone instantly
  if (!token) return;
  pending.push(changes);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(sync, 800);         // send it a moment later
}

// Paste-a-token-once: turns cloud sync on for this phone.
export async function connect(newToken) {
  token = newToken.trim(); gistId = null;
  store.set("village-token", token); store.set("village-gist", null);
  await sync();
}

export function disconnect() {
  token = null; gistId = null;
  store.set("village-token", null); store.set("village-gist", null);
  onStatus("Practice mode · saved on this phone only");
}

export const syncNow = sync;

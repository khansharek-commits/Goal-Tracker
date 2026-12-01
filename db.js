/*
  db.js: the "messenger" between the app and the shared online notebook.

  The whole village is ONE document in Firebase's database, named after your
  secret village code. Both phones listen to that document, so when one phone
  changes it, the other sees the change straight away.

  If Firebase isn't set up yet (config.js says null), we use "practice mode":
  the same document is kept in this phone's own storage instead.
*/

const cfg = window.FIREBASE_CONFIG;
export const online = !!(cfg && cfg.projectId);

let firestore = null, fs = null;
if (online) {
  const SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  const app = await import(SDK + "firebase-app.js");
  fs = await import(SDK + "firebase-firestore.js");
  firestore = fs.getFirestore(app.initializeApp(cfg));
}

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

// ---------- Practice mode helpers (this phone only) ----------
const practiceKey = code => "practice-village-" + code;
const practiceListeners = new Set();
function readPractice(code) {
  try { return JSON.parse(localStorage.getItem(practiceKey(code))); } catch { return null; }
}

/*
  openVillage(code, onChange, onError)
  Starts listening to the village. onChange(data) runs now and after every
  change from either phone. data is null if no village has that code.
*/
export function openVillage(code, onChange, onError) {
  if (online) {
    return fs.onSnapshot(fs.doc(firestore, "villages", code),
      snap => onChange(snap.exists() ? snap.data() : null),
      err => onError(err));
  }
  const listener = () => onChange(readPractice(code));
  const storageListener = e => { if (e.key === practiceKey(code)) listener(); };
  practiceListeners.add(listener);
  window.addEventListener("storage", storageListener);
  setTimeout(listener);
  return () => { practiceListeners.delete(listener); window.removeEventListener("storage", storageListener); };
}

/*
  saveVillage(code, changes)
  Saves only the bits that changed, e.g. { "travel.sharek": true }.
  Creates the village if it doesn't exist yet.
*/
export async function saveVillage(code, changes) {
  if (online) {
    return fs.setDoc(fs.doc(firestore, "villages", code), nest(changes), { merge: true });
  }
  const data = deepMerge(readPractice(code) || {}, nest(changes));
  try { localStorage.setItem(practiceKey(code), JSON.stringify(data)); } catch { /* storage blocked */ }
  practiceListeners.forEach(fn => fn());
}

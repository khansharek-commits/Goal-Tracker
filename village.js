/*
  village.js: the "artist".

  drawVillage(state) takes a plain list of numbers, for example:
    { villagers: 7, farm: 3, market: 2, bakery: 2, lanterns: 5, lanternsLit: 4,
      cottageHealth: [1, 0.4, 1, 0.8], festival: false, feast: false, storm: false }
  and returns a picture (an SVG drawing) of the village in that state.

  Style: a busy, hand-painted storybook poster seen from above. Deep greens,
  bright sky, lots of little details. The picture is 400 wide x 440 tall.
  y = 0 is the top; bigger y means further down (closer to you).
*/

// ---------- Helpers ----------

// A "seeded" random number maker: the same seed always gives the same
// numbers, so trees and grass don't jump around each time we redraw.
function rng(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f1 = n => n.toFixed(1);

// A painterly tree: dark blobs first, then lighter ones on top towards the
// top-left, as if the sun is shining from there.
const TREE_GREENS = [
  ["#24502a", "#3a7334", "#5a9842", "#8cc062"],   // leafy green
  ["#21473a", "#336a4c", "#4f8b5d", "#7fb37f"],   // blue-green (forest)
];
function tree(x, y, k = 1, seed = 1, kind = 0, trunk = true) {
  const r = rng(seed);
  const g = TREE_GREENS[kind];
  let blobs = "";
  for (let layer = 0; layer < 4; layer++) {
    const n = 7 - layer;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = r() * (9 - layer * 2);
      const bx = Math.cos(a) * d - layer * 1.6;
      const by = -20 + Math.sin(a) * d * 0.8 - layer * 2.2;
      const br = 7.5 - layer * 1.5 + r() * 2;
      blobs += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(br)}" fill="${g[layer]}"/>`;
    }
  }
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k)})">
    <ellipse cx="3" cy="0" rx="13" ry="3.5" fill="#173117" opacity=".28"/>
    ${trunk ? `<path d="M-2.2 0 L-1.2 -14 L1.2 -14 L2.2 0Z" fill="#5e4029"/>` : ""}
    ${blobs}</g>`;
}

// A hanging wooden name tag, like the labels on a storybook map.
function tag(x, y, text) {
  const w = text.length * 4.3 + 10;
  return `<g transform="translate(${x} ${y})">
    <line x1="0" y1="-7" x2="0" y2="0" stroke="#5a3e26" stroke-width=".7"/>
    <rect x="${f1(-w / 2)}" y="0" width="${f1(w)}" height="11" rx="1.5" fill="#f6ecd2" stroke="#8a6a45" stroke-width=".9"/>
    <text x="0" y="8" font-size="7" text-anchor="middle" fill="#4a3220" font-family="Fraunces, Georgia, serif" font-weight="600">${text}</text>
  </g>`;
}

// Hats for villagers with jobs.
const HATS = {
  straw: `<ellipse cx="0" cy="-22.5" rx="8.5" ry="2.2" fill="#e6c26e"/><path d="M-4.5 -22.5 Q0 -29 4.5 -22.5Z" fill="#e6c26e"/><path d="M-4.4 -23.4 h8.8" stroke="#c9483b" stroke-width="1"/>`,
  chef: `<rect x="-3.8" y="-29" width="7.6" height="6" fill="#fff"/><circle cx="-2.8" cy="-29.5" r="2.7" fill="#fff"/><circle cx="2.8" cy="-29.5" r="2.7" fill="#fff"/><circle cx="0" cy="-31.5" r="3" fill="#fff"/>`,
};

// A speech bubble that pops up every so often above someone's head.
function bubble(x, y, text, colour, delay) {
  const w = Math.max(13, text.length * 4.4 + 6);
  return `<g transform="translate(${x + 5} ${y - 34})"><g class="chat" style="animation-delay:${delay}s">
    <path d="M${f1(-w / 2)} -7 h${f1(w)} a3 3 0 0 1 3 3 v5 a3 3 0 0 1 -3 3 h${f1(-w / 2 + 2)} l-3 3.5 v-3.5 h${f1(-w / 2 + 1)} a3 3 0 0 1 -3 -3 v-5 a3 3 0 0 1 3 -3z" fill="#fffdf6" stroke="#8a6a45" stroke-width=".6"/>
    <text x="${f1(1.5)}" y="1.8" font-size="7" font-weight="800" font-family="Nunito" text-anchor="middle" fill="${colour}">${text}</text>
  </g></g>`;
}

// A little person. Used for villagers and for Sharek & Nicole.
function person(x, y, o) {
  const s = o.scale || 1;
  const hair = o.longHair
    ? `<path d="M-5.6 -18 Q-6.5 -26.5 0 -26 Q6.5 -26.5 5.6 -18 L6.2 -10.5 Q3.2 -9.5 3.2 -14 Q3.2 -21.5 0 -21.5 Q-3.2 -21.5 -3.2 -14 Q-3.2 -9.5 -6.2 -10.5 Z" fill="${o.hair}"/>`
    : `<path d="M-5.3 -18.5 Q-5.8 -25.5 0 -25.3 Q5.8 -25.5 5.3 -18.5 Q3.5 -22 0 -21.8 Q-3.5 -22 -5.3 -18.5 Z" fill="${o.hair}"/>`;
  return `
  <g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="1" cy="1" rx="6" ry="1.8" fill="#173117" opacity=".3"/>
    <g class="bob" style="animation-delay:${o.delay || 0}s">
      <rect class="${o.walk ? "legL" : ""}" x="-3" y="-4" width="2.2" height="4.5" rx="1" fill="#4a3628"/>
      <rect class="${o.walk ? "legR" : ""}" x=".8" y="-4" width="2.2" height="4.5" rx="1" fill="#4a3628"/>
      <path d="M-5.5 -2.5 Q-6.5 -14 0 -15 Q6.5 -14 5.5 -2.5 Z" fill="${o.top}"/>
      <path d="M1 -14.6 Q6.5 -14 5.5 -2.5 L2.5 -2.5 Z" fill="#000" opacity=".12"/>
      <circle cx="0" cy="-19" r="5.2" fill="${o.skin}"/>
      ${hair}
      ${o.hat ? HATS[o.hat] : ""}
      ${o.extra || ""}
      <circle cx="-1.9" cy="-18.6" r=".6" fill="#2b1d12"/>
      <circle cx="1.9" cy="-18.6" r=".6" fill="#2b1d12"/>
      <circle cx="-3" cy="-17" r="1" fill="#f19a8a" opacity=".5"/>
      <circle cx="3" cy="-17" r="1" fill="#f19a8a" opacity=".5"/>
    </g>
  </g>`;
}

// ---------- The landscape ----------

function defs() {
  return `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3f78b5"/><stop offset=".55" stop-color="#8fc0e0"/><stop offset="1" stop-color="#e4efe2"/>
    </linearGradient>
    <linearGradient id="stormsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4b5666"/><stop offset="1" stop-color="#9aa0a0"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f6c9e"/><stop offset="1" stop-color="#5d9cc4"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

// A big puffy cloud with a soft blue shadow underneath.
function cumulus(x, y, k, storm) {
  const light = storm ? "#6c7584" : "#fffdf6", shade = storm ? "#4c5462" : "#c9dbec";
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <ellipse cx="0" cy="6" rx="34" ry="8" fill="${shade}"/>
    <circle cx="-20" cy="0" r="11" fill="${light}"/><circle cx="-4" cy="-8" r="16" fill="${light}"/>
    <circle cx="14" cy="-3" r="13" fill="${light}"/><circle cx="27" cy="3" r="8" fill="${light}"/>
    <ellipse cx="2" cy="6" rx="30" ry="5" fill="${shade}" opacity=".7"/>
  </g>`;
}

function skyAndSea(s) {
  let out = `<rect width="400" height="130" fill="url(#${s.storm ? "stormsky" : "sky"})"/>`;
  out += cumulus(70, 32, 1.4, s.storm) + cumulus(300, 22, 1.1, s.storm) + cumulus(205, 55, .7, s.storm);
  out += `<g class="drift" style="animation-duration:90s">${cumulus(0, 70, .5, s.storm)}</g>`;
  if (s.storm) out += cumulus(160, 25, 1.6, true) + cumulus(380, 50, 1.3, true);
  // birds
  if (!s.storm) {
    const wing = (x, y, d) => `<path transform="translate(${x} ${y})" d="M0 0 q3 -3 6 0 q3 -3 6 0"><animate attributeName="d" values="M0 0 q3 -3 6 0 q3 -3 6 0;M0 0 q3 2 6 0 q3 2 6 0;M0 0 q3 -3 6 0 q3 -3 6 0" dur=".7s" begin="${d}s" repeatCount="indefinite"/></path>`;
    out += `<g stroke="#2d3b4a" stroke-width=".9" fill="none">
      <animateMotion path="M-40 45 Q200 15 440 35" dur="28s" repeatCount="indefinite"/>
      ${wing(0, 0, 0)}${wing(14, -7, .2)}${wing(26, 3, .4)}</g>`;
  }
  // distant blue mountains
  out += `<path d="M0 92 L35 66 L60 80 L95 58 L140 84 L175 70 L215 90 L215 110 L0 110Z" fill="#7d9fb5" opacity=".75"/>`;
  // the sea on the right, with a little boat
  out += `<path d="M215 84 Q300 80 400 78 V112 H215Z" fill="url(#sea)"/>
    <g stroke="#cfe5f2" stroke-width=".8" opacity=".7"><line x1="250" y1="92" x2="270" y2="92"/><line x1="330" y1="88" x2="352" y2="88"/><line x1="300" y1="100" x2="316" y2="100"/><line x1="370" y1="97" x2="390" y2="97"/></g>
    <g transform="translate(345 94)"><g><animateTransform attributeName="transform" type="translate" values="0 0;-15 1.2;-30 0;-15 1.2;0 0" dur="40s" repeatCount="indefinite"/><path d="M-9 0 h18 l-3 4 h-12Z" fill="#7a4a2e"/><path d="M0 -1 V-14 L8 -2Z" fill="#fbf3e2"/><path d="M-1 -1 V-11 L-7 -2Z" fill="#e8d9bd"/></g></g>`;
  return out;
}

function groundAndForest(s) {
  const r = rng(11);
  // back row of forest behind the meadow (stops before the sea)
  let back = "";
  for (let i = 0; i < 20; i++) back += tree(-5 + i * 11 + r() * 6, 108 + r() * 4, .8 + r() * .3, 100 + i, 1, false);
  // the meadow
  let ground = `<path d="M0 108 Q100 100 200 110 Q300 116 400 106 V440 H0Z" fill="#6aa646"/>`;
  // painterly mottled patches of colour
  const patches = ["#5a983c", "#7cb553", "#8cc160", "#4f8a36", "#9ac76a"];
  for (let i = 0; i < 80; i++) {
    const x = r() * 400, y = 115 + r() * 325, rx = 8 + r() * 30;
    ground += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(rx * .38)}" fill="${patches[i % 5]}" opacity=".45"/>`;
  }
  // grass tufts
  let tufts = "";
  for (let i = 0; i < 110; i++) {
    const x = f1(r() * 400), y = f1(118 + r() * 320);
    tufts += `<path d="M${x} ${y} l-1.6 -4 M${x} ${y} l0 -5 M${x} ${y} l1.6 -4"/>`;
  }
  ground += `<g stroke="#3f7a2c" stroke-width=".7" stroke-linecap="round" opacity=".7">${tufts}</g>`;
  if (s.storm) ground += `<rect y="105" width="400" height="335" fill="#3a4a3a" opacity=".22"/>`;
  return back + ground;
}

// Dirt paths linking every part of the village to the square.
function paths() {
  const routes = [
    "M200 445 C196 405 204 345 200 302",
    "M205 248 C205 222 212 200 214 186",
    "M265 265 C292 248 312 225 330 210",
    "M135 265 C110 245 95 222 85 196",
    "M128 290 C105 305 90 320 72 338",
    "M270 292 C295 312 312 330 330 350",
  ];
  const r = rng(5);
  let pebbles = "";
  for (let i = 0; i < 26; i++) pebbles += `<circle cx="${f1(188 + r() * 24)}" cy="${f1(310 + r() * 125)}" r="${f1(.6 + r() * .8)}" fill="#a88a5c"/>`;
  return `<g fill="none" stroke-linecap="round">
      ${routes.map(d => `<path d="${d}" stroke="#b39463" stroke-width="16"/>`).join("")}
      ${routes.map(d => `<path d="${d}" stroke="#ddc697" stroke-width="12"/>`).join("")}
    </g>${pebbles}`;
}

// ---------- Parts of the village that grow and crumble ----------

// Farm: level 0–5 = how many fields are planted. Grows with on-time bedtimes.
function farm(level) {
  const plots = [[10, 126], [54, 126], [98, 126], [28, 154], [72, 154]];
  let out = "";
  plots.forEach(([x, y], i) => {
    const planted = i < level;
    let rows = "";
    for (let rr = 0; rr < 5; rr++) {
      const yy = y + 3 + rr * 4.5, xx = x + 0.6 + rr * 0.94;
      rows += planted
        ? `<line x1="${f1(xx + 2)}" y1="${f1(yy)}" x2="${f1(xx + 38)}" y2="${f1(yy)}" stroke="${rr % 2 ? "#e2bf4f" : "#3f7d2c"}" stroke-width="2.4" stroke-linecap="round"/>`
        : `<line x1="${f1(xx + 2)}" y1="${f1(yy)}" x2="${f1(xx + 38)}" y2="${f1(yy)}" stroke="#7f5e3c" stroke-width="1"/>`;
    }
    out += `<path d="M${x} ${y} h40 l5 24 h-40Z" fill="${planted ? "#77ab4c" : "#a57d52"}" stroke="#6e5232" stroke-width=".8"/>${rows}`;
  });
  // chickens
  const chicken = (delay) => `<ellipse cx="0" cy="0" rx="3" ry="2.2" fill="#fbf6ea"/>
      <g><animateTransform attributeName="transform" type="rotate" values="0 1 -1;0 1 -1;40 1 -1;0 1 -1" keyTimes="0;.6;.8;1" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/>
        <circle cx="2.4" cy="-2" r="1.4" fill="#fbf6ea"/><path d="M3.8 -2 l1.4 .4 l-1.4 .4Z" fill="#e3a43c"/><circle cx="2.2" cy="-3.4" r=".6" fill="#d9483b"/></g>`;
  out += [[22, 196, 0], [44, 194, .7]].map(([x, y, d]) => `<g transform="translate(${x} ${y})">${chicken(d)}</g>`).join("");
  out += `<g transform="translate(32 200)"><g><animateMotion path="M0 0 l12 4 l-3 6 l-12 -3z" dur="9s" repeatCount="indefinite"/>${chicken(.3)}</g></g>`;
  // the farmer, hard at work (only when something is planted)
  if (level >= 1) {
    const hoe = `<g transform="translate(4 -9)"><g><animateTransform attributeName="transform" type="rotate" values="-50;15;-50" dur="1.4s" repeatCount="indefinite"/>
      <line x1="0" y1="0" x2="10" y2="9" stroke="#6b4a30" stroke-width="1.3"/><path d="M9 8 l4.5 -1 l-1 4.5z" fill="#7d786e"/></g></g>`;
    out += person(118, 192, { top: "#8a6a45", hair: "#3b2a1a", skin: "#d9a77f", hat: "straw", extra: hoe });
  }
  // windmill with turning sails
  out += `<g transform="translate(152 160)">
      <ellipse cx="2" cy="0" rx="10" ry="2.5" fill="#173117" opacity=".25"/>
      <path d="M-7 0 L-5 -26 L5 -26 L7 0Z" fill="#efe3c8" stroke="#8a6a45" stroke-width=".7"/>
      <path d="M-7 -25 L0 -35 L7 -25Z" fill="#9b4a35"/>
      <rect x="-2" y="-8" width="4" height="8" rx="1.5" fill="#6b4a30"/>
      <g transform="translate(0 -26)">
        <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="14s" repeatCount="indefinite"/>
          ${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><rect x="-1" y="-20" width="2" height="20" fill="#6b4a30"/><rect x="1" y="-19" width="5" height="14" fill="#f6ecd2" stroke="#8a6a45" stroke-width=".5"/></g>`).join("")}
        </g>
        <circle r="2" fill="#5a3e26"/>
      </g>
    </g>`;
  return `<g aria-label="Farm">${out}${tag(60, 113, "Farm")}</g>`;
}

// Market: level 0–4 = number of stalls. Grows with Spanish practice.
function market(level) {
  if (level <= 0) {
    return `<g transform="translate(214 186)">
      <rect x="-1" y="-18" width="2" height="18" fill="#6b4a30"/>
      <rect x="-19" y="-26" width="38" height="10" rx="2" fill="#f6ecd2" stroke="#8a6a45" stroke-width=".8"/>
      <text x="0" y="-19" font-size="6" text-anchor="middle" fill="#4a3220" font-family="Nunito" font-weight="800">market soon</text>
    </g>`;
  }
  const awnings = ["#c9483b", "#3f6fa0", "#d99a2b", "#5f8a3f"];
  const fruit = ["#e05a47", "#f0b43c", "#8fbf55", "#b46ac2"];
  let stalls = "";
  const n = Math.min(level, 4);
  for (let i = 0; i < n; i++) {
    const x = 180 + i * 23, y = 188 - (i % 2) * 5;
    stalls += `
    <g transform="translate(${x} ${y})">
      <ellipse cx="1" cy="0" rx="12" ry="2.5" fill="#173117" opacity=".25"/>
      <rect x="-10" y="-10" width="20" height="10" fill="#b98f5c"/><rect x="-10" y="-10" width="20" height="2" fill="#8a6a45"/>
      <circle cx="-5" cy="-11.5" r="2.4" fill="${fruit[i]}"/><circle cx="0" cy="-12" r="2.4" fill="#f6d36b"/><circle cx="5" cy="-11.5" r="2.4" fill="${fruit[(i + 1) % 4]}"/>
      <rect x="-11" y="-25" width="1.5" height="15" fill="#5e4029"/><rect x="9.5" y="-25" width="1.5" height="15" fill="#5e4029"/>
      <path d="M-13.5 -25 h27 l-2 7 h-23 Z" fill="${awnings[i]}"/>
      <path d="M-7 -25 h4.5 l-.5 7 h-4.5 Z M3 -25 h4.5 l.5 7 h-4.5 Z" fill="#fbf3e2" opacity=".9"/>
    </g>`;
  }
  // the market seller, calling out to customers in Spanish
  stalls += person(164, 198, { top: "#3f6fa0", hair: "#1f1a16", skin: "#c88c62", longHair: true, delay: .4 });
  stalls += bubble(164, 198, "¡Hola!", "#c9483b", 1);
  // barrels and crates next to the stalls
  stalls += `<g transform="translate(${180 + n * 23 - 6} 192)">
      <rect x="0" y="-8" width="7" height="8" rx="1.5" fill="#8a5a36"/><line x1="0" y1="-5.5" x2="7" y2="-5.5" stroke="#4a3220" stroke-width=".6"/><line x1="0" y1="-2.5" x2="7" y2="-2.5" stroke="#4a3220" stroke-width=".6"/>
      <rect x="8" y="-6" width="7" height="6" fill="#c49a62" stroke="#7a5a3a" stroke-width=".5"/></g>`;
  return `<g aria-label="Market">${stalls}${tag(214, 150, "Market")}</g>`;
}

// Kitchen & bakery: level 0–4. Grows with Nicole's home cooking.
function bakery(level) {
  const roofY = level >= 4 ? -64 : -42;
  const smoke = level >= 2
    ? [0, 1.3, 2.6].map(d => `<circle class="smoke" style="animation-delay:${d}s" cx="19" cy="${roofY - 30}" r="4" fill="#fff"/>`).join("") : "";
  const awning = level >= 3
    ? `<path d="M-30 -22 h60 l-3 7 h-54 Z" fill="#d99a2b"/>
       <path d="M-21 -22 h7 l-1 7 h-7 Z M-3 -22 h7 l0 7 h-7 Z M15 -22 h7 l1 7 h-7 Z" fill="#fbf3e2"/>` : "";
  const bread = level >= 3
    ? `<rect x="-26" y="-4" width="20" height="4" fill="#8a5a36"/><ellipse cx="-21" cy="-6" rx="4" ry="2.4" fill="#d8954a"/><ellipse cx="-12" cy="-6" rx="4" ry="2.4" fill="#c27f3c"/>` : "";
  const upstairs = level >= 4
    ? `<rect x="-26" y="-64" width="52" height="22" fill="#efe0c4"/>
       <path d="M-26 -64 V-42 M26 -64 V-42 M0 -64 V-42" stroke="#5e4029" stroke-width="1.6" fill="none"/>
       <rect x="-17" y="-59" width="9" height="8" rx="1" fill="#ffd36b" stroke="#5e4029" stroke-width=".8"/>
       <rect x="8" y="-59" width="9" height="8" rx="1" fill="#ffd36b" stroke="#5e4029" stroke-width=".8"/>
       <rect x="-28" y="-44" width="56" height="3" fill="#5e4029"/>` : "";
  const window = level >= 1 ? "#ffcf6b" : "#4b3b2e";
  let shingles = "";
  for (let i = 1; i < 4; i++) shingles += `<line x1="${-33 + i * 3}" y1="${roofY - i * 5.5}" x2="${33 - i * 3}" y2="${roofY - i * 5.5}" stroke="#36404a" stroke-width=".7"/>`;
  return `
  <g transform="translate(335 210)" aria-label="Kitchen and bakery" opacity="${level === 0 ? .65 : 1}">
    <ellipse cx="4" cy="1" rx="40" ry="6" fill="#173117" opacity=".25"/>
    ${upstairs}
    <rect x="-30" y="-42" width="60" height="42" fill="#efe0c4"/>
    <path d="M-30 -42 V0 M30 -42 V0 M-30 -26 H30" stroke="#5e4029" stroke-width="1.8" fill="none"/>
    <rect x="14" y="${roofY - 26}" width="10" height="20" fill="#7d5a42"/>
    ${smoke}
    <path d="M-35 ${roofY + 1} L-24 ${roofY - 20} L24 ${roofY - 20} L35 ${roofY + 1}Z" fill="#4d5966"/>
    <path d="M-35 ${roofY + 1} L-24 ${roofY - 20} L-16 ${roofY - 20} L-25 ${roofY + 1}Z" fill="#fff" opacity=".1"/>
    ${shingles}
    <rect x="6" y="-17" width="12" height="17" rx="5" fill="#6b4a30"/>
    <rect x="-22" y="-38" width="12" height="9" rx="1.5" fill="${window}" stroke="#5e4029" stroke-width=".8"/>
    <rect x="9" y="-38" width="12" height="9" rx="1.5" fill="${window}" stroke="#5e4029" stroke-width=".8"/>
    ${awning}${bread}
  </g>${tag(292, level >= 4 ? 128 : 150, "Bakery")}
  ${level >= 2 ? person(294, 214, { top: "#fbf3e2", hair: "#4a2e1a", skin: "#e8b896", hat: "chef", delay: .9,
      extra: `<ellipse cx="5.5" cy="-8" rx="4.2" ry="2.3" fill="#d8954a"/><path d="M3 -8.5 l1 -1 M5.5 -8.5 l1 -1 M8 -8.5 l1 -1" stroke="#a8682e" stroke-width=".6"/>` }) : ""}`;
}

// A cottage. health: 1 = perfect, 0 = ruined.
const COTTAGE_STYLES = [
  { wall: "#efe0c4", roof: "#3f6f96", beam: "#5e4029" },
  { wall: "#8a6446", roof: "#4f7a4a", beam: "#4a3220" },
  { wall: "#f3e7d0", roof: "#a84a38", beam: "#5e4029" },
  { wall: "#7d6a58", roof: "#46505c", beam: "#3a2a1c" },
];
function cottage(x, y, health, style, flip) {
  const st = COTTAGE_STYLES[style];
  const tilt = health < 0.5 ? (0.5 - health) * 24 : 0;
  const lit = health > 0.5;
  const cracks = health < 0.65
    ? `<path d="M-9 -16 l3 4 l-2 3 l3 4" stroke="#3a2a1c" stroke-width="1" fill="none"/><path d="M10 -20 l-2 5 l3 3" stroke="#3a2a1c" stroke-width="1" fill="none"/>` : "";
  const rubble = health < 0.35
    ? `<circle cx="-20" cy="0" r="2.6" fill="#9a8a72"/><circle cx="-16" cy="1" r="1.9" fill="#7f705c"/><circle cx="21" cy="0" r="2.2" fill="#9a8a72"/><rect x="14" y="-2" width="8" height="1.6" fill="#6b4a30" transform="rotate(20 18 -1)"/>` : "";
  const flowers = health > 0.7
    ? [-14, -10, -6].map((dx, i) => `<circle cx="${dx}" cy="-1" r="1.5" fill="${["#f3a1b5", "#fff3c4", "#e05a47"][i]}"/>`).join("") : "";
  return `
  <g transform="translate(${x} ${y}) ${flip ? "scale(-1 1)" : ""}" opacity="${f1(0.6 + health * 0.4)}">
    <ellipse cx="3" cy="1" rx="25" ry="4.5" fill="#173117" opacity=".28"/>
    <rect x="-18" y="-28" width="36" height="28" fill="${st.wall}"/>
    <path d="M-18 -28 V0 M18 -28 V0 M-18 -14 H18" stroke="${st.beam}" stroke-width="1.4" fill="none"/>
    ${cracks}
    <rect x="-12" y="-24" width="8" height="7" rx="1" fill="${lit ? "#ffd36b" : "#3a2f28"}" stroke="${st.beam}" stroke-width=".7"/>
    <rect x="4" y="-12" width="8" height="12" rx="3.5" fill="#5e4029"/>
    <rect x="8" y="-46" width="5" height="10" fill="#7d5a42"/>
    <g transform="rotate(${f1(tilt)} -22 -26)">
      <path d="M-23 -26 L-12 -44 L12 -44 L23 -26Z" fill="${st.roof}"/>
      <path d="M-23 -26 L-12 -44 L-6 -44 L-15 -26Z" fill="#fff" opacity=".12"/>
      <line x1="-18" y1="-33" x2="18" y2="-33" stroke="#000" stroke-opacity=".18" stroke-width=".7"/>
      <line x1="-14" y1="-39" x2="14" y2="-39" stroke="#000" stroke-opacity=".18" stroke-width=".7"/>
    </g>
    ${health > 0.7 ? [0, 1.5, 3].map(d => `<circle class="smoke" style="animation-delay:${d + x / 100}s" cx="10.5" cy="-48" r="3" fill="#fff"/>`).join("") : ""}
    ${flowers}${rubble}
  </g>`;
}

// The village square. Lanterns: Nicole adds them, Sharek's bedtimes keep them lit.
function square(s) {
  const cx = 200, cy = 275, rx = 82, ry = 30;
  const r = rng(21);
  let cobbles = "";
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.92;
    cobbles += `<ellipse cx="${f1(cx + Math.cos(a) * rx * d)}" cy="${f1(cy + Math.sin(a) * ry * d)}" rx="2.6" ry="1.4" fill="#c9b892" opacity=".8"/>`;
  }
  let lanterns = "";
  const total = Math.min(s.lanterns, 10);
  for (let i = 0; i < total; i++) {
    const angle = Math.PI + (i + 0.5) * (Math.PI * 2 / Math.max(total, 1));
    const x = cx + Math.cos(angle) * (rx + 7), y = cy + Math.sin(angle) * (ry + 5);
    const lit = i < s.lanternsLit;
    lanterns += `
      <g transform="translate(${f1(x)} ${f1(y)})">
        ${lit ? `<circle class="flicker" cx="0" cy="-25" r="13" fill="url(#glow)"/>` : ""}
        <rect x="-.9" y="-21" width="1.8" height="21" fill="#3a2a1c"/>
        <path d="M-3.5 -28 h7 l-1 7 h-5Z" fill="${lit ? "#ffd96b" : "#7d786e"}" stroke="#3a2a1c" stroke-width=".8"/>
        <path d="M-4.5 -28 L0 -31.5 L4.5 -28Z" fill="#3a2a1c"/>
      </g>`;
  }
  const bunting = s.festival ? (() => {
    const flags = ["#c9483b", "#f0b43c", "#3f6fa0", "#5f8a3f", "#f3a1b5"];
    let tri = "";
    for (let i = 0; i < 16; i++) {
      const t = i / 15, x = 115 + t * 170, y = 236 + Math.sin(t * Math.PI) * 14;
      tri += `<path d="M${f1(x - 4)} ${f1(y)} h8 l-4 8 Z" fill="${flags[i % 5]}"/>`;
    }
    return `<path d="M115 236 Q200 264 285 236" stroke="#4a3220" stroke-width=".8" fill="none"/>${tri}`;
  })() : "";
  const feast = s.feast ? `
    <g transform="translate(200 298)">
      <rect x="-36" y="-5" width="72" height="8" rx="2" fill="#9a6a42"/>
      <rect x="-36" y="-7" width="72" height="3" fill="#fbf3e2"/>
      ${[-28, -17, -6, 6, 17, 28].map((x, i) => `<circle cx="${x}" cy="-9" r="3" fill="${["#d8954a", "#e05a47", "#8fbf55", "#f6d36b", "#c27f3c", "#e05a47"][i]}"/>`).join("")}
    </g>` : "";
  return `
  <ellipse cx="${cx + 3}" cy="${cy + 3}" rx="${rx}" ry="${ry}" fill="#173117" opacity=".18"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#e3d4b0"/>
  ${cobbles}
  <g transform="translate(${cx} ${cy - 4})">
    <ellipse cx="0" cy="0" rx="10" ry="4" fill="#8f8270"/>
    <rect x="-10" y="-8" width="20" height="8" fill="#b0a38c"/>
    <path d="M-10 -6 h20 M-10 -3 h20" stroke="#8f8270" stroke-width=".6"/>
    <ellipse cx="0" cy="-8" rx="10" ry="3.5" fill="#3f6f96"/>
    <rect x="-9" y="-24" width="1.6" height="16" fill="#5e4029"/><rect x="7.4" y="-24" width="1.6" height="16" fill="#5e4029"/>
    <path d="M-13 -22 L0 -30 L13 -22Z" fill="#a84a38"/>
  </g>
  ${feast}${lanterns}${bunting}`;
}

// Villagers: one arrives with each gym visit, they leave when it's skipped.
// Each villager gets a "role": strolling along a path, standing and chatting
// in the square, or (once there are enough of them) kids running around.
const SPOTS = [
  [162, 262], [240, 262], [175, 292], [228, 294], [140, 280], [262, 282],
  [150, 300], [252, 304], [118, 262], [282, 262], [100, 304], [302, 312],
];
const WALKS = [   // from the edge of the square out to each place, and back
  { d: "M205 252 C205 222 212 200 214 198", dur: 16 },   // to the market
  { d: "M262 270 C290 250 310 228 318 218", dur: 18 },   // to the bakery
  { d: "M140 268 C112 246 96 224 90 206", dur: 17 },     // to the farm
  { d: "M132 290 C106 305 92 318 76 340", dur: 15 },     // into a cottage
  { d: "M268 292 C294 310 310 328 328 350", dur: 19 },   // into a cottage
  { d: "M200 318 C204 345 196 370 200 390", dur: 14 },   // down the front path
];
const KIDS_LOOP = "M150 282 A50 16 0 1 0 250 282 A50 16 0 1 0 150 282";
const ROLES = ["stand", "walk", "stand", "walk", "walk", "stand", "kid", "walk", "stand", "walk", "kid", "walk"];
const CHATTER = [["♥", "#d9483b"], ["♪", "#3f6fa0"], ["…", "#4a3220"], ["☺", "#5f8a3f"], ["!", "#d99a2b"]];
const LOOKS = [
  { top: "#3f6fa0", hair: "#2b1d12", skin: "#f3c9a3" },
  { top: "#c9483b", hair: "#7a4a2a", skin: "#e0a77f", longHair: true },
  { top: "#d99a2b", hair: "#1f1a16", skin: "#c88c62" },
  { top: "#7a5fa8", hair: "#c27f3c", skin: "#f6d5b8", longHair: true },
  { top: "#5f8a3f", hair: "#4a2e1a", skin: "#a8724c" },
  { top: "#f3a1b5", hair: "#1f1a16", skin: "#f3c9a3", longHair: true },
  { top: "#efe3c8", hair: "#8a8a8a", skin: "#e8b896" },
];
function villagers(n) {
  let out = "", walkNo = 0, standNo = 0, kidNo = 0;
  for (let i = 0; i < Math.min(n, 20); i++) {
    const look = LOOKS[i % LOOKS.length];
    const role = ROLES[i] || "stand";
    if (role === "walk") {
      const w = WALKS[walkNo++];
      // keyPoints: walk out, pause, walk back, pause
      out += `<g><animateMotion path="${w.d}" dur="${w.dur}s" begin="${-(i * 3.7) % w.dur}s" repeatCount="indefinite"
          keyPoints="0;1;1;0;0" keyTimes="0;.42;.5;.92;1" calcMode="linear"/>
        ${person(0, 0, { ...look, scale: 1.05, walk: true })}</g>`;
    } else if (role === "kid") {
      out += `<g><animateMotion path="${KIDS_LOOP}" dur="11s" begin="${-kidNo++ * 2.2}s" repeatCount="indefinite"/>
        ${person(0, 0, { ...look, scale: .78, walk: true })}</g>`;
    } else {
      const [x, y] = SPOTS[standNo];
      out += person(x, y, { ...look, scale: 1.05, delay: (i * 0.37) % 2.6 });
      const [icon, colour] = CHATTER[standNo % CHATTER.length];
      out += bubble(x, y, icon, colour, standNo * 1.9);
      standNo++;
    }
  }
  return out;
}

// Butterflies fluttering over the flowers (not in a storm).
function butterflies(s) {
  if (s.storm) return "";
  const fly = (path, colour, dur) => `<g><animateMotion path="${path}" dur="${dur}s" repeatCount="indefinite"/>
    <g><animateTransform attributeName="transform" type="scale" values="1 1;.25 1;1 1" dur=".3s" repeatCount="indefinite"/>
      <ellipse cx="-1.6" cy="0" rx="1.8" ry="1.3" fill="${colour}"/><ellipse cx="1.6" cy="0" rx="1.8" ry="1.3" fill="${colour}"/></g></g>`;
  return fly("M140 330 q10 -12 22 -2 q12 10 0 18 q-14 6 -22 -16z", "#f3a1b5", 9)
       + fly("M250 340 q-12 -10 -20 2 q-6 14 10 14 q16 -2 10 -16z", "#f0d24a", 8)
       + fly("M40 260 q14 -10 22 4 q4 12 -12 10 q-14 -2 -10 -14z", "#b9a0e0", 10);
}

// Little extras that make it feel lived-in: flowers, fences, laundry.
function decorations() {
  let out = "";
  const r = rng(33);
  [[40, 262], [360, 272], [40, 365], [360, 378], [150, 340], [250, 345], [120, 420], [285, 425]].forEach(([x, y], j) => {
    for (let i = 0; i < 9; i++) {
      out += `<circle cx="${f1(x + r() * 20 - 10)}" cy="${f1(y + r() * 8 - 4)}" r="${f1(1 + r())}" fill="${["#f3a1b5", "#fff3c4", "#e05a47", "#f0b43c", "#b9a0e0"][(i + j) % 5]}"/>`;
    }
  });
  // fence along the front path
  for (let i = 0; i < 6; i++) {
    out += `<rect x="${f1(171 - i * 1.2)}" y="${330 + i * 14}" width="1.6" height="7" fill="#6b4a30"/><rect x="${f1(229 + i * 1.2)}" y="${330 + i * 14}" width="1.6" height="7" fill="#6b4a30"/>`;
  }
  out += `<path d="M172 333 L165 403 M230 333 L237 403" stroke="#6b4a30" stroke-width="1"/>`;
  // laundry line between the first cottage and the farm
  out += `<g><rect x="84" y="226" width="1.4" height="16" fill="#5e4029"/><rect x="116" y="222" width="1.4" height="16" fill="#5e4029"/>
      <path d="M85 227 Q101 232 117 223" stroke="#5e4029" stroke-width=".5" fill="none"/>
      <g><animateTransform attributeName="transform" type="rotate" values="-3 101 228;3 101 228;-3 101 228" dur="3s" repeatCount="indefinite"/>
      <rect x="90" y="228" width="5" height="7" fill="#fbf3e2"/><rect x="98" y="229" width="6" height="6" fill="#3f6fa0"/><rect x="107" y="227" width="5" height="7" fill="#c9483b"/></g></g>`;
  return out;
}

// Sharek & Nicole: placeholder characters until your own artwork is added.
function couple() {
  return `
  ${person(182, 418, { top: "#4f7a5a", hair: "#1f1712", skin: "#c99a72", scale: 1.75 })}
  ${person(218, 418, { top: "#d98a6c", hair: "#4a2e1a", skin: "#e8b896", longHair: true, scale: 1.65, delay: .6 })}
  <g font-family="Nunito" font-weight="800" font-size="8" text-anchor="middle">
    <rect x="161" y="422" width="40" height="12" rx="6" fill="#fffaf1" opacity=".95"/>
    <text x="181" y="431" fill="#3f6b4c">Sharek</text>
    <rect x="199" y="422" width="40" height="12" rx="6" fill="#fffaf1" opacity=".95"/>
    <text x="219" y="431" fill="#c06a4c">Nicole</text>
  </g>
  <g transform="translate(200 362)"><g class="chat" style="animation-delay:2s;animation-duration:7s">
    <path d="M0 4 C-9 -3 -6 -10 0 -6 C6 -10 9 -3 0 4Z" fill="#e05a6b" stroke="#fffdf6" stroke-width="1"/></g></g>`;
}

function weather(s) {
  if (!s.storm) return "";
  let drops = "";
  for (let i = 0; i < 80; i++) {
    const x = (i * 53) % 400, y = (i * 97) % 440;
    drops += `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 10}"/>`;
  }
  return `<rect width="400" height="440" fill="#26303f" opacity=".2"/>
    <g class="rain" stroke="#dfe8f2" stroke-width="1" opacity=".6">${drops}</g>`;
}

// ---------- Put it all together (back to front, like layers of paint) ----------
function drawVillage(s) {
  const h = s.cottageHealth;
  return `
<svg viewBox="0 0 400 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Our village">
  ${defs()}
  ${skyAndSea(s)}
  ${groundAndForest(s)}
  ${tree(250, 132, 1.1, 2, 0)}${tree(268, 140, .9, 3, 1)}${tree(392, 142, 1.2, 4, 0)}
  ${paths()}
  ${farm(s.farm)}
  ${market(s.market)}
  ${bakery(s.bakery)}
  ${tree(122, 222, 1, 5, 0)}${tree(278, 222, .95, 6, 0)}
  ${cottage(55, 245, h[0], 0)}
  ${cottage(355, 258, h[1], 1, true)}
  ${decorations()}
  ${square(s)}
  ${villagers(s.villagers)}
  ${butterflies(s)}
  ${tree(18, 300, 1.4, 7, 0)}${tree(386, 310, 1.3, 8, 1)}
  ${cottage(70, 352, h[2], 2)}
  ${cottage(333, 366, h[3], 3, true)}
  ${tree(108, 398, 1, 9, 0)}${tree(296, 404, 1.05, 10, 0)}
  ${tree(15, 438, 1.6, 11, 1)}${tree(390, 440, 1.5, 12, 0)}
  ${couple()}
  ${weather(s)}
</svg>`;
}

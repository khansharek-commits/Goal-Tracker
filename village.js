/*
  village.js: the "artist".

  drawVillage(state) takes a plain list of numbers, for example:
    { villagers: 7, farm: 3, market: 2, bakery: 2, lanterns: 5, lanternsLit: 4,
      cottageHealth: [1, 0.4], festival: false, feast: false, storm: false }
  and returns a picture (an SVG drawing) of the village in that state.

  The picture is 400 wide x 520 tall. y = 0 is the top of the sky,
  bigger y means further down the picture (closer to you).
*/

// ---------- Small helpers ----------

// A cute little person. Used for villagers and for Sharek & Nicole.
function person(x, y, o) {
  const s = o.scale || 1;
  const hair = o.longHair
    ? `<path d="M-5.6 -16 Q-6.5 -24.5 0 -24 Q6.5 -24.5 5.6 -16 L6.2 -8.5 Q3.2 -7.5 3.2 -12 Q3.2 -19.5 0 -19.5 Q-3.2 -19.5 -3.2 -12 Q-3.2 -7.5 -6.2 -8.5 Z" fill="${o.hair}"/>`
    : `<path d="M-5.3 -16.5 Q-5.8 -23.5 0 -23.3 Q5.8 -23.5 5.3 -16.5 Q3.5 -20 0 -19.8 Q-3.5 -20 -5.3 -16.5 Z" fill="${o.hair}"/>`;
  return `
  <g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="1" rx="6.5" ry="2" fill="#3b2a1a" opacity=".18"/>
    <g class="bob" style="animation-delay:${o.delay || 0}s">
      <path d="M-5.5 0 Q-6.5 -12 0 -13 Q6.5 -12 5.5 0 Z" fill="${o.top}"/>
      <circle cx="0" cy="-17" r="5.2" fill="${o.skin}"/>
      ${hair}
      <circle cx="-1.9" cy="-16.6" r=".6" fill="#3b2a1a"/>
      <circle cx="1.9" cy="-16.6" r=".6" fill="#3b2a1a"/>
      <circle cx="-3" cy="-15" r="1" fill="#f19a8a" opacity=".5"/>
      <circle cx="3" cy="-15" r="1" fill="#f19a8a" opacity=".5"/>
    </g>
  </g>`;
}

// A small cottage. health: 1 = perfect, 0 = ruined.
function cottage(x, y, health, wall, roof) {
  const tilt = health < 0.5 ? (0.5 - health) * 20 : 0; // crooked roof when damaged
  const cracks = health < 0.6
    ? `<path d="M-8 -14 l3 4 l-2 3 l3 4" stroke="#7a5a3c" stroke-width="1" fill="none"/>
       <path d="M10 -18 l-2 5 l3 3" stroke="#7a5a3c" stroke-width="1" fill="none"/>` : "";
  const windowFill = health > 0.5 ? "#ffd36b" : "#5b4a3a";
  const rubble = health < 0.35
    ? `<circle cx="-18" cy="0" r="2.5" fill="#a08a6e"/><circle cx="-14" cy="1" r="1.8" fill="#8f7a60"/><circle cx="19" cy="0" r="2" fill="#a08a6e"/>` : "";
  return `
  <g transform="translate(${x} ${y})" opacity="${0.55 + health * 0.45}">
    <ellipse cx="0" cy="1" rx="22" ry="4" fill="#3b2a1a" opacity=".15"/>
    <rect x="-16" y="-26" width="32" height="26" rx="2" fill="${wall}"/>
    ${cracks}
    <rect x="-10" y="-18" width="8" height="8" rx="1.5" fill="${windowFill}"/>
    <rect x="3" y="-14" width="7" height="14" rx="3" fill="#8b5e3c"/>
    <g transform="rotate(${tilt} -18 -26)">
      <path d="M-20 -24 L0 -42 L20 -24 Z" fill="${roof}"/>
    </g>
    ${rubble}
  </g>`;
}

// ---------- Each part of the village ----------

function sky(s) {
  const top = s.storm ? "#6f7d90" : "#9fcbe3";
  const mid = s.storm ? "#a9a7a2" : "#fbe3bd";
  const low = s.storm ? "#c2b8a3" : "#ffd59a";
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/>
      <stop offset=".55" stop-color="${mid}"/>
      <stop offset="1" stop-color="${low}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/>
      <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sunGlow">
      <stop offset="0" stop-color="#fff3c4" stop-opacity="1"/>
      <stop offset=".35" stop-color="#ffd27a" stop-opacity=".8"/>
      <stop offset="1" stop-color="#ffd27a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="520" fill="url(#sky)"/>
  ${s.storm ? "" : `<circle cx="320" cy="178" r="60" fill="url(#sunGlow)"/><circle cx="320" cy="178" r="18" fill="#fff1c2"/>`}`;
}

function clouds(s) {
  const c = s.storm ? "#5d6675" : "#fffaf0";
  const cloud = (x, y, k, d) => `
    <g class="drift" style="animation-delay:${d}s;animation-duration:${s.storm ? 25 : 70}s">
      <g transform="translate(${x} ${y}) scale(${k})" fill="${c}" opacity="${s.storm ? .95 : .9}">
        <ellipse cx="0" cy="0" rx="26" ry="10"/><ellipse cx="-12" cy="-6" rx="12" ry="10"/>
        <ellipse cx="8" cy="-9" rx="15" ry="12"/>
      </g>
    </g>`;
  let out = cloud(0, 160, 1, -10) + cloud(0, 195, .7, -40) + cloud(0, 150, .8, -55);
  if (s.storm) out += cloud(0, 175, 1.5, -5) + cloud(0, 150, 1.3, -18) + cloud(0, 200, 1.2, -30);
  return out;
}

function hills() {
  return `
  <path d="M0 215 Q60 175 130 200 T260 190 T400 200 V520 H0 Z" fill="#b5d19a"/>
  <path d="M0 250 Q90 215 180 240 T400 235 V520 H0 Z" fill="#98c37a"/>`;
}

// Farm: level 0–5 = how many fields are planted. Grows with on-time bedtimes.
function farm(level) {
  let fields = "";
  for (let i = 0; i < 5; i++) {
    const x = 14 + (i % 3) * 40 + (i >= 3 ? 20 : 0);
    const y = i < 3 ? 262 : 286;
    const planted = i < level;
    let rows = "";
    if (planted) {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          rows += `<circle cx="${x + 5 + c * 5.5}" cy="${y + 4 + r * 4.5}" r="1.7" fill="${r % 2 ? "#e9c45a" : "#5e9a44"}"/>`;
        }
      }
    }
    fields += `<rect x="${x}" y="${y}" width="36" height="20" rx="3" fill="${planted ? "#7fb35d" : "#b08a5f"}" stroke="#8a6a45" stroke-width=".8"/>${rows}`;
  }
  // a little red barn
  const barn = `
    <g transform="translate(140 300)">
      <rect x="-12" y="-18" width="24" height="18" fill="#c4614e"/>
      <path d="M-14 -17 L0 -29 L14 -17 Z" fill="#8f3f33"/>
      <rect x="-4" y="-11" width="8" height="11" fill="#f3e2c7"/>
    </g>`;
  return `<g aria-label="Farm">${fields}${barn}</g>`;
}

// Market: level 0–4 = number of stalls. Grows with Spanish practice.
function market(level) {
  if (level <= 0) {
    return `<g transform="translate(200 300)">
      <rect x="-1" y="-18" width="2" height="18" fill="#8b5e3c"/>
      <rect x="-16" y="-24" width="32" height="9" rx="2" fill="#f3e2c7" stroke="#8b5e3c" stroke-width=".8"/>
      <text x="0" y="-17.5" font-size="5.5" text-anchor="middle" fill="#6b4a2e" font-family="Nunito">market soon</text>
    </g>`;
  }
  const colours = ["#d9695b", "#5c8fb5", "#e3a43c", "#7a9e5a"];
  let stalls = "";
  for (let i = 0; i < Math.min(level, 4); i++) {
    const x = 165 + i * 24;
    const y = 312 - (i % 2) * 4;
    const col = colours[i];
    stalls += `
    <g transform="translate(${x} ${y})">
      <rect x="-10" y="-10" width="20" height="10" fill="#c9a36f"/>
      <circle cx="-5" cy="-11" r="2.3" fill="${["#e05a47", "#f0b43c", "#8fbf55", "#b46ac2"][i]}"/>
      <circle cx="0" cy="-11.5" r="2.3" fill="#f6d36b"/>
      <circle cx="5" cy="-11" r="2.3" fill="#e05a47"/>
      <rect x="-11" y="-24" width="1.5" height="14" fill="#7a5134"/>
      <rect x="9.5" y="-24" width="1.5" height="14" fill="#7a5134"/>
      <path d="M-13 -24 h26 l-2 6 h-22 Z" fill="${col}"/>
      <path d="M-7 -24 h4 l-.5 6 h-4 Z M3 -24 h4 l.5 6 h-4 Z" fill="#fff8ec" opacity=".85"/>
    </g>`;
  }
  return `<g aria-label="Market">${stalls}</g>`;
}

// Kitchen & bakery: level 0–4. Grows with Nicole's home cooking.
function bakery(level) {
  const smoke = level >= 2
    ? `<circle class="smoke" cx="22" cy="-56" r="4" fill="#fff"/>
       <circle class="smoke" style="animation-delay:1.3s" cx="22" cy="-56" r="4" fill="#fff"/>
       <circle class="smoke" style="animation-delay:2.6s" cx="22" cy="-56" r="4" fill="#fff"/>` : "";
  const awning = level >= 3
    ? `<path d="M-26 -22 h52 l-3 7 h-46 Z" fill="#e3a43c"/>
       <path d="M-18 -22 h6 l-1 7 h-6 Z M0 -22 h6 l0 7 h-6 Z M16 -22 h6 l1 7 h-6 Z" fill="#fff8ec"/>` : "";
  const bread = level >= 3
    ? `<ellipse cx="-14" cy="-8" rx="4" ry="2.4" fill="#d8954a"/><ellipse cx="-6" cy="-8" rx="4" ry="2.4" fill="#c98540"/>` : "";
  const upstairs = level >= 4
    ? `<rect x="-14" y="-62" width="28" height="18" fill="#f2dcc0"/><rect x="-5" y="-57" width="10" height="8" rx="2" fill="#ffd36b"/>
       <path d="M-18 -60 L0 -74 L18 -60 Z" fill="#a24b3c"/>` : "";
  const ovenGlow = level >= 1 ? "#ffcb6b" : "#5b4a3a";
  return `
  <g transform="translate(325 322)" aria-label="Kitchen and bakery" opacity="${level === 0 ? .6 : 1}">
    <ellipse cx="0" cy="1" rx="34" ry="5" fill="#3b2a1a" opacity=".15"/>
    ${upstairs}
    <rect x="-26" y="-42" width="52" height="42" rx="3" fill="#f2dcc0"/>
    <rect x="16" y="-60" width="10" height="16" fill="#9a6a4a"/>
    ${smoke}
    <path d="M-31 -40 L0 -${level >= 4 ? 52 : 62} L31 -40 Z" fill="#c4614e"/>
    <rect x="4" y="-14" width="12" height="14" rx="5" fill="#8b5e3c"/>
    <rect x="-20" y="-30" width="14" height="10" rx="2" fill="${ovenGlow}"/>
    ${awning}${bread}
    <rect x="-17" y="-39" width="34" height="8" rx="2" fill="#6b4a2e"/>
    <text x="0" y="-33" font-size="6" text-anchor="middle" fill="#fdf6e9" font-family="Nunito" font-weight="800">BAKERY</text>
  </g>`;
}

function ground() {
  return `
  <path d="M0 320 Q100 300 200 318 T400 315 V520 H0 Z" fill="#82b462"/>
  <path d="M0 360 Q120 345 230 362 T400 360 V520 H0 Z" fill="#74a956"/>
  <!-- winding dirt path from the bottom up to the square -->
  <path d="M170 520 Q185 480 190 450 Q195 430 200 418 L215 418 Q214 440 222 460 Q232 490 250 520 Z" fill="#e2c697"/>
  <!-- little flowers -->
  ${[[30,400],[60,470],[110,505],[300,490],[360,430],[340,500],[20,450],[380,470]].map(([x,y],i)=>
    `<circle cx="${x}" cy="${y}" r="2" fill="${["#f3a1b5","#fff3c4","#f0b43c"][i%3]}"/><circle cx="${x+5}" cy="${y+3}" r="1.6" fill="#fff8ec"/>`).join("")}`;
}

// The village square. Lanterns: Nicole adds them, Sharek's bedtimes keep them lit.
function square(s) {
  const cx = 200, cy = 405, rx = 105, ry = 30;
  let lanterns = "";
  const total = Math.min(s.lanterns, 10);
  for (let i = 0; i < total; i++) {
    // spread lanterns around the back half of the square, then the front
    const angle = Math.PI + (i + 0.5) * (Math.PI * 2 / Math.max(total, 1));
    const x = cx + Math.cos(angle) * (rx + 6);
    const y = cy + Math.sin(angle) * (ry + 4);
    const lit = i < s.lanternsLit;
    lanterns += `
      <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        ${lit ? `<circle class="flicker" cx="0" cy="-24" r="12" fill="url(#glow)"/>` : ""}
        <rect x="-.8" y="-20" width="1.6" height="20" fill="#5a4330"/>
        <rect x="-3" y="-27" width="6" height="7" rx="1.5" fill="${lit ? "#ffd96b" : "#8f8a80"}" stroke="#5a4330" stroke-width=".8"/>
      </g>`;
  }
  const bunting = s.festival ? (() => {
    const flags = ["#d9695b", "#f0b43c", "#5c8fb5", "#7a9e5a", "#f3a1b5"];
    let tri = "";
    for (let i = 0; i < 14; i++) {
      const t = i / 13, x = 100 + t * 200, y = 345 + Math.sin(t * Math.PI) * 14;
      tri += `<path d="M${x - 4} ${y} h8 l-4 8 Z" fill="${flags[i % 5]}"/>`;
    }
    return `<path d="M100 345 Q200 373 300 345" stroke="#6b4a2e" stroke-width=".8" fill="none"/>${tri}`;
  })() : "";
  const feast = s.feast ? `
    <g transform="translate(200 402)">
      <rect x="-38" y="-6" width="76" height="9" rx="2" fill="#a8774d"/>
      <rect x="-38" y="-8" width="76" height="3" fill="#fff8ec"/>
      ${[-30,-18,-6,6,18,30].map((x,i)=>`<circle cx="${x}" cy="-10" r="3" fill="${["#d8954a","#e05a47","#8fbf55","#f6d36b","#c98540","#e05a47"][i]}"/>`).join("")}
    </g>` : "";
  return `
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#e8d3ab"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx - 10}" ry="${ry - 7}" fill="none" stroke="#d6bd90" stroke-dasharray="4 5"/>
  <!-- a well in the middle -->
  <g transform="translate(${cx} ${cy - 2})">
    <ellipse cx="0" cy="0" rx="10" ry="4" fill="#9a8b78"/>
    <rect x="-10" y="-8" width="20" height="8" fill="#b3a28a"/>
    <ellipse cx="0" cy="-8" rx="10" ry="3.5" fill="#6d8fa3"/>
  </g>
  ${feast}
  ${lanterns}
  ${bunting}`;
}

// Villagers: one arrives with each gym visit, they leave when it's skipped.
const SPOTS = [
  [150, 400], [255, 395], [175, 420], [230, 425], [125, 410], [280, 412],
  [205, 432], [140, 428], [262, 432], [110, 395], [295, 395], [185, 388],
  [60, 380], [340, 390], [90, 440], [315, 440], [45, 420], [360, 415],
];
const LOOKS = [
  { top: "#5c8fb5", hair: "#3b2a1a", skin: "#f3c9a3" },
  { top: "#d9695b", hair: "#7a4a2a", skin: "#e0a77f", longHair: true },
  { top: "#e3a43c", hair: "#222", skin: "#c88c62" },
  { top: "#8a6fb5", hair: "#c98540", skin: "#f6d5b8", longHair: true },
  { top: "#7a9e5a", hair: "#5a3a22", skin: "#a8724c" },
  { top: "#f3a1b5", hair: "#222", skin: "#f3c9a3", longHair: true },
];
function villagers(n) {
  let out = "";
  for (let i = 0; i < Math.min(n, SPOTS.length); i++) {
    const [x, y] = SPOTS[i];
    out += person(x, y, { ...LOOKS[i % LOOKS.length], scale: 1.1, delay: (i * 0.37) % 2.6 });
  }
  return out;
}

// Sharek & Nicole: placeholder characters until your own artwork is added.
function couple() {
  return `
  ${person(160, 488, { top: "#5c8f6b", hair: "#2b1f16", skin: "#c99a72", scale: 1.9 })}
  ${person(202, 488, { top: "#d98a6c", hair: "#5a3a22", skin: "#e8b896", longHair: true, scale: 1.8, delay: .6 })}
  <g font-family="Nunito" font-weight="800" font-size="8" text-anchor="middle">
    <rect x="140" y="492" width="40" height="12" rx="6" fill="#fffaf1" opacity=".92"/>
    <text x="160" y="501" fill="#5c8f6b">Sharek</text>
    <rect x="182" y="492" width="40" height="12" rx="6" fill="#fffaf1" opacity=".92"/>
    <text x="202" y="501" fill="#d98a6c">Nicole</text>
  </g>`;
}

function weather(s) {
  if (!s.storm) return "";
  let drops = "";
  for (let i = 0; i < 70; i++) {
    const x = (i * 53) % 400, y = (i * 97) % 520;
    drops += `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 10}" />`;
  }
  return `<rect width="400" height="520" fill="#2b3545" opacity=".18"/>
    <g class="rain" stroke="#dfe8f2" stroke-width="1" opacity=".6">${drops}</g>`;
}


// Round storybook trees dotted around the hills
function trees(front) {
  const spots = [[95,250,1],[255,262,.9],[285,250,1.1],[20,330,1.2],[385,330,1.1],[95,360,.9],[300,365,.8],[15,500,1.4],[385,505,1.3]];
  return spots.filter(([x,y]) => front ? y > 320 : y <= 320).map(([x,y,k]) => `
    <g transform="translate(${x} ${y}) scale(${k})">
      <ellipse cx="0" cy="1" rx="10" ry="3" fill="#3b2a1a" opacity=".15"/>
      <rect x="-1.8" y="-10" width="3.6" height="10" fill="#7a5134"/>
      <circle cx="0" cy="-18" r="11" fill="#5e9a44"/>
      <circle cx="-5" cy="-21" r="6" fill="#74b257"/>
      <circle cx="4" cy="-14" r="5" fill="#4f8a3a" opacity=".6"/>
    </g>`).join("");
}

// ---------- Put it all together ----------
function drawVillage(s) {
  return `
<svg viewBox="0 130 400 390" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Our village">
  ${sky(s)}
  ${clouds(s)}
  ${hills()}
  ${trees(false)}
  ${farm(s.farm)}
  ${market(s.market)}
  ${bakery(s.bakery)}
  ${ground()}
  ${trees(true)}
  ${cottage(42, 372, s.cottageHealth[0], "#f2dcc0", "#5c8fb5")}
  ${cottage(368, 388, s.cottageHealth[1], "#efe0c6", "#7a9e5a")}
  ${square(s)}
  ${villagers(s.villagers)}
  ${couple()}
  ${weather(s)}
</svg>`;
}

/*
  village.js: the "artist".

  The village is Sharek's own painted artwork (in the art/ folder), with a
  see-through "life layer" drawn on top: smoke, birds, rain, speech bubbles...

  drawVillage(state) takes the village numbers, for example:
    { villagers: 7, farm: 3, market: 2, bakery: 2, lanterns: 5, lanternsLit: 4,
      cottageHealth: [1, 0.4, 1, 0.8], festival: false, feast: false, storm: false }
  picks the painting that matches the mood of the week, and returns the HTML.

  All positions below are PERCENTAGES of the painting: [across, down].
  (0,0) is the top-left corner, (100,100) the bottom-right.
*/

const SCENES = {
  // A thriving week: busy market, festival, sunshine.
  great: {
    img: "art/village-great.jpg", w: 765, h: 509, bubbleSize: 2.4,
    smoke: [[82.6, 19], [87.4, 24.5], [23.4, 60.5], [80.9, 65.5]],
    talkers: [[42.2, 39, "¡Hola!", "#c9483b"], [53, 53.5, "♪", "#3f6fa0"], [28.6, 52.5, "♥", "#d9483b"],
              [62.5, 73.5, "!", "#d99a2b"], [71.4, 53.5, "☺", "#5f8a3f"], [31.2, 64.5, "…", "#4a3220"]],
    couple: [49.8, 77],
    sparkles: [[58, 18.5], [66, 21], [74, 17.5], [84, 20], [93, 17.8]],
    butterflies: [[30, 84], [64, 90], [16, 62]],
    birds: true,
    // after dark: street lamps (Sharek's bedtimes keep them lit) and cosy windows
    lamps: [[47.3, 45], [60.7, 46.5], [67, 52], [47.5, 62], [36, 49]],
    windows: [[80, 43], [88, 44], [74, 47], [23.5, 49], [25, 73], [77, 78]],
    moon: [12, 10],
  },
  // An okay week: quieter village, a few stalls.
  mixed: {
    img: "art/village-mixed.jpg", w: 765, h: 509, bubbleSize: 2.4,
    smoke: [[83.6, 29.5], [24, 63.5]],
    talkers: [[43.2, 50, "¡Hola!", "#c9483b"], [40.2, 59.5, "♪", "#3f6fa0"]],
    couple: [49.8, 76],
    sparkles: [[60, 20], [70, 22], [86, 19.5], [95, 21]],
    butterflies: [[28, 86], [66, 88]],
    birds: true,
    lamps: [[37.2, 48], [48.2, 46], [63, 47.5], [31.6, 59], [45.2, 68.5], [69.7, 56.5]],
    windows: [[78, 46], [86, 47], [20.5, 54], [23, 80], [78, 79]],
    moon: [12, 10],
  },
  // A rough week: storm, puddles, the market has packed up.
  rough: {
    img: "art/village-rough.jpg", w: 695, h: 812, bubbleSize: 2.2,
    smoke: [[88, 29.5], [81, 67.5]],
    talkers: [[41.3, 51.5, "…", "#4a3220"], [60.4, 51.5, "brr", "#3f6fa0"], [44.4, 58.5, "☂", "#d99a2b"]],
    couple: [50, 79.5],
    lamps: [[34.8, 50.6], [66.1, 50.6], [34.9, 61.2], [66.1, 61.2]],
    puddles: [[63, 71.5, 7], [43.5, 78.2, 5], [78.5, 58.5, 5], [17.5, 57.5, 5], [74, 89, 4]],
    mist: [[30, 30], [70, 27]],
    storm: true, alwaysLit: true,    // it's so gloomy the lamps are on all day
    windows: [[80.5, 39.5], [87.5, 39.5], [80.5, 45], [16.5, 74]],
  },
};

// Which painting fits this week? (Step 4 will make this smarter.)
function chooseScene(s) {
  if (s.scene) return s.scene;          // scoring.js has already decided
  if (s.storm) return "rough";
  if (s.festival || (s.villagers >= 10 && s.market >= 3)) return "great";
  return "mixed";
}

// ---------- Pieces of the life layer ----------

// A speech bubble whose tail points down at (x, y), the top of someone's head.
function talk(x, y, text, colour, delay, k) {
  const w = Math.max(13, text.length * 4.6 + 7);
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="chat" style="animation-delay:${delay}s">
    <rect x="${-w / 2}" y="-17" width="${w}" height="12" rx="4" fill="#fffdf6" stroke="#6b4a30" stroke-width=".7"/>
    <path d="M-2.6 -5.3 L0 -1 L2.6 -5.3" fill="#fffdf6" stroke="#6b4a30" stroke-width=".7" stroke-linejoin="round"/>
    <rect x="-2.3" y="-6" width="4.6" height="1.3" fill="#fffdf6"/>
    <text x="0" y="-8.2" font-size="8" font-weight="800" font-family="Nunito, sans-serif" text-anchor="middle" fill="${colour}">${text}</text>
  </g></g>`;
}

function heart(x, y, k) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="chat" style="animation-delay:2s;animation-duration:7s">
    <path d="M0 4 C-9 -3 -6 -10 0 -6 C6 -10 9 -3 0 4Z" fill="#e05a6b" stroke="#fffdf6" stroke-width="1.2"/></g></g>`;
}

function smokePuffs(x, y, k, i) {
  return [0, 1.4, 2.8].map(d =>
    `<circle class="smoke" style="animation-delay:${(d + i * .6).toFixed(1)}s" cx="${x}" cy="${y}" r="${(4 * k).toFixed(1)}" fill="#f4f1ea"/>`).join("");
}

function birds(W, H, k) {
  const wing = (x, y, d) => `<path transform="translate(${x} ${y})" d="M0 0 q3 -3 6 0 q3 -3 6 0"><animate attributeName="d" values="M0 0 q3 -3 6 0 q3 -3 6 0;M0 0 q3 2 6 0 q3 2 6 0;M0 0 q3 -3 6 0 q3 -3 6 0" dur=".7s" begin="${d}s" repeatCount="indefinite"/></path>`;
  return `<g stroke="#3a3530" stroke-width="1" fill="none"><animateMotion path="M${-W * .1} ${H * .1} Q${W * .5} ${H * .02} ${W * 1.1} ${H * .08}" dur="26s" repeatCount="indefinite"/>
    <g transform="scale(${k})">${wing(0, 0, 0)}${wing(14, -7, .2)}${wing(26, 3, .4)}</g></g>`;
}

function sparkle(x, y, k, i) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><path class="twinkle" style="animation-delay:${(i * .7).toFixed(1)}s" d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z" fill="#fff"/></g>`;
}

function butterfly(x, y, k, i) {
  const colours = ["#f3a1b5", "#f0d24a", "#b9a0e0"];
  return `<g transform="translate(${x} ${y}) scale(${k})"><g>
    <animateMotion path="M0 0 q10 -12 22 -2 q12 10 0 18 q-14 6 -22 -16z" dur="${8 + i}s" repeatCount="indefinite"/>
    <g><animateTransform attributeName="transform" type="scale" values="1 1;.25 1;1 1" dur=".3s" repeatCount="indefinite"/>
      <ellipse cx="-1.6" cy="0" rx="1.8" ry="1.3" fill="${colours[i % 3]}"/><ellipse cx="1.6" cy="0" rx="1.8" ry="1.3" fill="${colours[i % 3]}"/></g></g></g>`;
}

function rain(W, H) {
  let drops = "";
  for (let i = 0; i < 140; i++) {
    const x = (i * 53.7) % W, y = (i * 97.3) % H;
    drops += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 4).toFixed(0)}" y2="${(y + 16).toFixed(0)}"/>`;
  }
  return `<g class="rain" stroke="#dfe8f2" stroke-width="1.3" opacity=".45">${drops}</g>
    <rect class="flash" width="${W}" height="${H}" fill="#fff"/>`;
}

// The night sky: a moon and some stars in the top strip of the painting.
function nightSky(sc, W, H, k) {
  let out = "";
  for (let i = 0; i < 26; i++) {
    const x = (i * 37.9 + 11) % 100, y = (i * 7.3) % 15 + 1;
    out += `<circle class="star" style="animation-delay:${(i * .37 % 4).toFixed(2)}s" cx="${(x / 100 * W).toFixed(0)}" cy="${(y / 100 * H).toFixed(0)}" r="${(.5 * k).toFixed(1)}" fill="#fff"/>`;
  }
  if (sc.moon) {
    const mx = sc.moon[0] / 100 * W, my = sc.moon[1] / 100 * H;
    out += `<circle cx="${mx}" cy="${my}" r="${26 * k}" fill="url(#moonglow)"/>
            <circle cx="${mx}" cy="${my}" r="${7 * k}" fill="#fdf6d8"/>
            <circle cx="${mx + 3 * k}" cy="${my - 2 * k}" r="${6.2 * k}" fill="#232a4d" opacity=".55"/>`;
  }
  return out;
}

// Fireflies drift about where the butterflies play in the daytime.
function firefly(x, y, k, i) {
  return `<g transform="translate(${x} ${y})"><circle class="firefly" style="animation-delay:${(-i * 1.9).toFixed(1)}s;animation-duration:${7 + i % 3}s" r="${(1.1 * k).toFixed(1)}" fill="#f6f39a"/></g>`;
}

// ---------- Put it all together ----------
function drawVillage(state) {
  const sc = SCENES[chooseScene(state)];
  const { w: W, h: H } = sc;
  const X = p => (p / 100 * W).toFixed(1), Y = p => (p / 100 * H).toFixed(1);
  const k = sc.bubbleSize;
  const time = state.time || "day";            // "dawn", "day", "dusk" or "night"
  const dark = time === "night", dim = dark || time === "dusk";
  let life = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd77a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient>
    <radialGradient id="mistfill"><stop offset="0" stop-color="#e8eef0" stop-opacity=".5"/><stop offset="1" stop-color="#e8eef0" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonglow"><stop offset="0" stop-color="#fdf6d8" stop-opacity=".45"/><stop offset="1" stop-color="#fdf6d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="window"><stop offset="0" stop-color="#ffc85a" stop-opacity=".95"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient></defs>`;

  if (dark && !sc.storm) life += nightSky(sc, W, H, k);
  if (sc.birds && !dark) life += birds(W, H, k * .9);
  if (!dim) (sc.sparkles || []).forEach(([x, y], i) => life += sparkle(X(x), Y(y), k * .7, i));
  (sc.mist || []).forEach(([x, y], i) => life += `<ellipse class="mist" style="animation-delay:${-i * 9}s" cx="${X(x)}" cy="${Y(y)}" rx="${W * .3}" ry="${H * .05}" fill="url(#mistfill)"/>`);
  sc.smoke.forEach(([x, y], i) => life += smokePuffs(X(x), Y(y), k, i));
  // lamps glow: Sharek's bedtimes keep them lit
  if (dim || sc.alwaysLit) (sc.lamps || []).slice(0, Math.max(1, state.lanternsLit || 0)).forEach(([x, y], i) =>
    life += `<circle class="flicker" style="animation-delay:${i * .5}s" cx="${X(x)}" cy="${Y(y)}" r="${12 * k}" fill="url(#glow)"/>`);
  // windows light up as it gets dark
  if (dim) (sc.windows || []).forEach(([x, y], i) =>
    life += `<circle class="flicker" style="animation-delay:${(i * .8).toFixed(1)}s;animation-duration:4s" cx="${X(x)}" cy="${Y(y)}" r="${(dark ? 9 : 6) * k}" fill="url(#window)"/>`);
  (sc.puddles || []).forEach(([x, y, r], i) =>
    life += `<ellipse class="ripple" style="animation-delay:${(i * .45).toFixed(2)}s" cx="${X(x)}" cy="${Y(y)}" rx="${r * k}" ry="${(r * k * .35).toFixed(1)}" fill="none" stroke="#e6eef4" stroke-width="1.2"/>`);
  if (dark) {
    (sc.butterflies || sc.puddles || []).forEach(([x, y], i) => {
      for (let n = 0; n < 3; n++) life += firefly(X(x + n * 5 - 5), Y(y - n * 4), k, i * 3 + n);
    });
    life += talk(X(sc.talkers[0][0]), Y(sc.talkers[0][1]), "zzz", "#3f6fa0", 1, k);   // most villagers are asleep
  } else {
    (sc.butterflies || []).forEach(([x, y], i) => life += butterfly(X(x), Y(y), k * .9, i));
    sc.talkers.forEach(([x, y, text, colour], i) => life += talk(X(x), Y(y), text, colour, i * 1.7, k));
  }
  life += heart(X(sc.couple[0]), Y(sc.couple[1]), k);
  if (sc.storm) life += rain(W, H);

  return `<div class="stage">
    <img src="${sc.img}" width="${W}" height="${H}" alt="Our village, painted">
    <div class="tint ${time}${sc.storm ? " gloomy" : ""}"></div>
    <svg class="life" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${life}</svg>
  </div>`;
}

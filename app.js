/*
  app.js: the "brain".

  For Step 1 everything here is PRETEND data, so we can see the village
  react. In Step 2 this will come from the shared online database,
  and in Step 3/4 it will be worked out from your Sunday check-in answers.
*/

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

// Draws everything on the page for one preview.
function show(name) {
  const p = PREVIEWS[name];
  document.getElementById("scene").innerHTML = drawVillage(p.village);
  document.getElementById("news").textContent = p.news;
  document.getElementById("cards").innerHTML =
    cardHTML("Sharek", "var(--sharek)", p.sharek) +
    cardHTML("Nicole", "var(--nicole)", p.nicole);
  document.getElementById("jar").innerHTML = `
    <div style="font-size:2.2rem" aria-hidden="true">🫙</div>
    <div>
      <div class="amount">$${p.jar}</div>
      <p>Date night fund · $5 for each missed goal</p>
    </div>`;
  document.querySelectorAll("[data-preview]").forEach(b =>
    b.classList.toggle("on", b.dataset.preview === name));
}

// Show the week label, e.g. "Week of Sunday 29 November"
const today = new Date();
const sunday = new Date(today);
sunday.setDate(today.getDate() - today.getDay());
document.getElementById("week-label").textContent =
  "Week of Sunday " + sunday.toLocaleDateString("en-GB", { day: "numeric", month: "long" }) + " · preview";

// Make the preview buttons work
document.querySelectorAll("[data-preview]").forEach(b =>
  b.addEventListener("click", () => show(b.dataset.preview)));

show("mixed");

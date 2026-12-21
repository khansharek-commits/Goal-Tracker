/*
  talk.js: conversations with the villagers.

  Tap a villager and they tell you what's on their mind. You pick what to say
  back. Kind words comfort them for the rest of the day (a yellow heart), and
  you can make a promise ("I'll go to the gym tomorrow"). They remember it,
  and thank you when you keep it (or tell you when you don't).

  Six villagers each look after one habit:
    Hugo → gym, Elliot → bed on time, Hazel → Spanish,
    Clara → honest chats, Mila → cooking, Poppy → hosting.
  They get worried when their habit slips. Everyone else worries when the
  whole village is struggling.

  Each conversation is a little tree of "steps":
    { say: "what the villager says", options: [ { label, next, act } ] }
  "next" is the step to go to, "act" is what to remember: "comfort" or "promise".
*/

// When does a habit's villager start to worry? (days since it was last done)
const WORRY_AFTER = { gym: 4, bed: 3, spanish: 2, honest: 5, cook: 4 };

// Per-habit words, written for the person who owns the habit ("you")
const LINES = {
  gym: {
    what: "the gym",
    worry: n => `I haven't seen you at the gym in ${n} days. My rounds feel so heavy without you.`,
    other: (who, n) => `I'm worried about ${who}. No gym for ${n} days.`,
    help: "Even a short session counts. Put your gym shoes by the door tonight?",
    promise: "I'll go to the gym tomorrow 🤝",
    due: "tomorrow",
  },
  bed: {
    what: "bed on time",
    worry: n => `The lanterns keep flickering… you've been up late for ${n} nights. I worry about you.`,
    other: (who, n) => `${who} has been up late for ${n} nights. The lanterns are flickering.`,
    help: "Phone away half an hour before bed. I'll dim the lanterns for you.",
    promise: "I'll be in bed on time tonight 🤝",
    due: "tonight",
  },
  spanish: {
    what: "your Spanish",
    worry: n => `¿Dónde estás? No Spanish for ${n} days. My stall feels quiet without your ¡hola!`,
    other: (who, n) => `${who} hasn't practised Spanish for ${n} days. My stall misses it.`,
    help: "Just five minutes. Maybe with your morning coffee?",
    promise: "I'll do my 5 minutes of Spanish tomorrow 🤝",
    due: "tomorrow",
  },
  honest: {
    what: "an honest chat",
    worry: n => `It's been ${n} days since you two had a real heart-to-heart. The flowers notice these things.`,
    other: (who, n) => `It's been ${n} days since you two had a real heart-to-heart.`,
    help: "Maybe a walk tonight, phones in pockets? Just ask how the other is really doing.",
    promise: "We'll have an honest chat tomorrow 🤝",
    due: "tomorrow",
  },
  cook: {
    what: "cooking at home",
    worry: n => `The bakery oven has been cold for ${n} days. I miss the smell of your cooking.`,
    other: (who, n) => `${who} hasn't cooked at home for ${n} days. The lane smells of nothing.`,
    help: "Something simple counts. Pasta and a salad is still a home-cooked meal!",
    promise: "I'll cook at home tomorrow 🤝",
    due: "tomorrow",
  },
  host: {
    what: "a get-together",
    worry: () => `It's been a while since anyone threw a party. I've been saving my best herbs!`,
    other: who => `It's been a while since ${who} hosted. I've been saving my best herbs!`,
    help: "It doesn't need to be big. A few friends round for tea counts.",
    promise: "I'll plan a get-together this week 🤝",
    due: "this week",
  },
};

// The habit a villager looks after, if any
export const friendHabit = (name, habits) => habits.find(h => h.friend === name);

// Is this villager worried about their own habit?
export function worriedAbout(name, habits) {
  const h = friendHabit(name, habits);
  if (!h || h.cheered || !(h.id in WORRY_AFTER)) return null;
  return h.status === "miss" || h.since >= WORRY_AFTER[h.id] ? h : null;
}

// Build a villager's conversation.
// v = { name, job, happyLine, sadLine, mood: "worried"|"content"|"joyful", comforted }
// s = the shared state from the app: { me, meName, habits, promises, news }
export function conversation(v, s) {
  const me = s.meName || "friend";
  const h = friendHabit(v.name, s.habits || []);
  const mine = h && h.owner === s.me;
  const promise = (s.promises || []).find(p => p.friend === v.name);
  const worry = worriedAbout(v.name, s.habits || []);
  const steps = {};
  const end = (say, act) => ({ say, options: [{ label: "Bye for now 👋", act, next: null }] });

  // Promises come first: they remember!
  if (promise && promise.byName === me) {
    if (promise.state === "kept") steps.start = { say: `${me}! You kept your promise. I knew you would. 🥹`,
      options: [{ label: "I told you I would 😊", next: "proud", act: "comfort" }] };
    else if (promise.state === "pending") steps.start = { say: `I haven't forgotten your promise: ${LINES[promise.habit].what}, ${promise.dueWord}. I'm counting on you!`,
      options: [{ label: "I won't let you down", next: "trust", act: "comfort" }] };
    else steps.start = { say: `You promised me… I waited, ${me}. I'm not cross, just a little sad.`,
      options: [{ label: "I'm sorry. Let me try again", next: "promise_" + promise.habit }, { label: "I know. I'm sorry", next: "forgive", act: "comfort" }] };
    steps.proud = end("Come and see me again soon, okay? 💛");
    steps.trust = end("I believe you. 💛");
    steps.forgive = end("Thank you for saying that. Tomorrow's a new day.");
  } else if (worry && mine) {
    // Their habit is slipping, and it's yours
    steps.start = { say: LINES[worry.id].worry(worry.since),
      options: [{ label: "I'm sorry, I've let it slip", next: "sorry" },
                { label: "What would help?", next: "help" },
                { label: LINES[worry.id].promise, next: "promise_" + worry.id }] };
    steps.sorry = { say: "Thank you for saying that. It means a lot. Will you try again?",
      options: [{ label: LINES[worry.id].promise, next: "promise_" + worry.id }, { label: "Soon, I need a little time", next: "soon", act: "comfort" }] };
    steps.help = { say: LINES[worry.id].help,
      options: [{ label: LINES[worry.id].promise, next: "promise_" + worry.id }, { label: "That's a good idea, thank you", next: "thanks", act: "comfort" }] };
    steps.soon = end("Okay. I'll be right here when you're ready. 💛");
    steps.thanks = end("Any time. I believe in you.");
  } else if (worry) {
    // Their habit is slipping, and it's your partner's
    steps.start = { say: LINES[worry.id].other(worry.ownerName, worry.since),
      options: [{ label: `I'll cheer ${worry.ownerName} on`, next: "cheer", act: "comfort" },
                { label: "Maybe we could do it together?", next: "together", act: "comfort" }] };
    steps.cheer = end(`Would you? Tell ${worry.ownerName} I believe in them. 💛`);
    steps.together = end("Oh, that's lovely. Everything's easier with company.");
  } else if (v.mood === "worried") {
    // The whole village is struggling
    const low = (s.habits || []).filter(x => x.status === "miss" || x.since >= (WORRY_AFTER[x.id] || 99))[0];
    steps.start = { say: v.sadLine,
      options: [{ label: "You're not alone in this", next: "notalone", act: "comfort" },
                { label: "What's been the hardest part?", next: "hardest" }] };
    steps.notalone = end("…Thank you. That helps more than you know. 💛");
    steps.hardest = low
      ? { say: `Honestly? Since ${low.owner === s.me ? "your" : low.ownerName + "'s"} ${low.short.toLowerCase()} slipped, everyone's been a bit down.`,
          options: low.owner === s.me
            ? [{ label: LINES[low.id].promise, next: "promise_" + low.id }, { label: "I hear you. I'll do better", next: "better", act: "comfort" }]
            : [{ label: `I'll talk to ${low.ownerName}`, next: "better", act: "comfort" }] }
      : end("Just a grey patch. Talking to you helps.", "comfort");
    steps.better = end("That's all any of us can do. Thank you for listening.");
  } else {
    // A good day: a friendly chat
    steps.start = { say: `Hi ${me}! ${v.happyLine}`,
      options: [{ label: "How's your day going?", next: "day" },
                { label: "Any news in the village?", next: "news" },
                { label: "Thank you for everything you do", next: "thank", act: "comfort" }] };
    steps.day = end(v.dayLine || "Busy, but the good kind of busy!");
    steps.news = end(s.news || "Quiet and peaceful. Just how I like it.");
    steps.thank = end("Aw, stop it, you'll make me blush. 💛");
  }

  // Making a promise (one step for each habit)
  for (const id of Object.keys(LINES)) steps["promise_" + id] = {
    say: `Then it's a promise! I'll be watching for you ${LINES[id].due}. 💛`,
    options: [{ label: "Deal 🤝", act: "promise", habit: id, next: null }] };
  return steps;
}

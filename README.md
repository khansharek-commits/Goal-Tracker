# Our Village

A cosy shared habit tracker for Sharek and Nicole. Each day you tick your habits,
and the village of Riverside, with 16 villagers walking about, grows or crumbles.

- `index.html`: the page layout
- `style.css`: colours, fonts and phone layout
- `riverside/`: the living village (made with ChatGPT). `vale.js` runs it, `life.js` is where
  villagers live, work and walk, `actors.js` draws them, `assets/` holds the artwork.
  The app sends it the 7-day village score; it does the rest.
  `talk.js` holds the conversations: what villagers say and the replies you can pick.
- `village.js` and `art/`: the earlier painted village (no longer shown, kept in case you want it back)
- `scoring.js`: the rulebook (habits, targets, village mood, scorecards, progress dashboard)
- `app.js`: the page's brain (daily ticks, travel mode, drawing everything)
- `db.js`: syncs the village through a secret GitHub Gist, like Career Quest

Live at https://khansharek-commits.github.io/Goal-Tracker/

# Cairn Routine

![Cairn Routine](preview.png)

A calm daily dashboard for your routine: schedule, work tasks, fitness,
self-care routines, groceries, a notebook, money and rules, all in one
gentle page.

Your day is a cairn: four stacked stones (Schedule, Work & fitness,
Self-care, Trackers & habits) that fill in as you get things done. One
small stone at a time.

**Live demo:** https://timholm.github.io/cairn-routine/

## Features

- **Today** - greeting, stacked-stone day progress, week strip with
  per-day rings, Work / Fitness / Self-care category cards computed from
  your real day, a timed schedule checklist, trackers with supplement
  checklists (optional day counters), water, mood and energy logging,
  reminders, habits, coming-up events, intentions with progress, and a
  notes box for the day.
- **Work** - a daily agenda with task priorities and times, carried-over
  unfinished tasks with one-tap move to today, a next-7-days view, and a
  week view with a column per day.
- **Calendar** - month view with events and grocery trips, tap any day to
  add an event or open it in Today, plus a "This month's highlights"
  list.
- **Groceries** - shopping lists per trip with quantities, plus a weekly
  meal planner with copy-last-week.
- **Self-care** - a different routine per weekday (recovery nights,
  wash days, treatment nights) with morning, night and hair checklists,
  editable day labels and to-buy flags, plus your product shelf by
  category with To buy / Got it status.
- **Fitness** - weekly workout goal with streak, total time and a
  by-type breakdown, a workout log by day, today's workouts checklist,
  manual weekly step and calorie totals, and a training-days month grid.
- **Notebook** - multi-page notes with a small rich-text editor (bold,
  italic, underline, headings, lists) that saves as you type.
- **Money** - monthly view with a "left this month" headline from real
  income, monthly bills with paid toggles, category-chip expense logging
  and category bars, plus the weekly spending bars.
- **Rules** - the short list you actually live by, reorderable.
- Light and dark themes, JSON export/import backups, and a settings panel
  for your name. Data from v1 upgrades automatically on first load, and
  v1 backups still import.

## Privacy

Everything is stored in your browser's localStorage. No account, no
server, no tracking. Export a JSON backup from Settings before switching
devices.

## Run it locally

It is plain HTML, CSS and JavaScript with no build step:

```sh
git clone https://github.com/timholm/cairn-routine.git
cd cairn-routine
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` in a browser.

## Tech

- Vanilla JavaScript, one `app.js`, one `styles.css`, no dependencies
- localStorage persistence with versioned key `cairn-routine-v1`
  (v2 migrates v1 data forward in place)
- Inline SVG for the stacked stones and progress rings

## Inspiration

The layout was inspired by a routine-dashboard concept shared on TikTok
by [@ethereallunica](https://www.tiktok.com/@ethereallunica). This is an
original implementation written from scratch; no code or assets were
copied.

## License

MIT. See [LICENSE](LICENSE).

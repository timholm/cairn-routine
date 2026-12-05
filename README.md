# Cairn Routine

![Cairn Routine](preview.png)

A calm daily dashboard for your routine: schedule, habits, skin and hair
routines, groceries, products, money and rules, all in one gentle page.

Your day is a cairn: four stacked stones (Schedule, Skin & hair, Trackers,
Habits) that fill in as you get things done. One small stone at a time.

**Live demo:** https://timholm.github.io/cairn-routine/

## Features

- **Today** - greeting, stacked-stone day progress, week strip with
  per-day rings, a timed schedule checklist, trackers with water, mood and
  energy logging, habits, coming-up events, intentions with progress, and
  a notes box for the day.
- **Calendar** - month view with events and grocery trips, tap any day to
  add an event or open it in Today.
- **Groceries** - shopping lists per trip with quantities, plus a weekly
  meal planner with copy-last-week.
- **Skin & Hair** - a different routine per weekday (recovery nights,
  wash days, treatment nights) with morning, night and hair checklists
  and to-buy flags.
- **Products** - your product shelf by category, with To buy / Got it
  status so restocks never sneak up on you.
- **Money** - monthly budget, spending log, weekly bars and category
  totals.
- **Rules** - the short list you actually live by, reorderable.
- Light and dark themes, JSON export/import backups, and a settings panel
  for your name.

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
- Inline SVG for the stacked stones and progress rings

## Inspiration

The layout was inspired by a routine-dashboard concept shared on TikTok
by [@ethereallunica](https://www.tiktok.com/@ethereallunica). This is an
original implementation written from scratch; no code or assets were
copied.

## License

MIT. See [LICENSE](LICENSE).

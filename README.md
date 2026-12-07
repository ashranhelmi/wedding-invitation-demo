# Wedding e-invitation (demo)

A single-page Malay wedding e-invitation (Walimatul Urus): entrance screen, couple names,
invitation text, date card with Hijri date, venue + programme, guest wishes, and a sticky
bottom bar for music, calendar, maps and contacts.

**Everything in this demo is fictional**: the couple, parents, date, venue and phone numbers.

## Stack
- Plain HTML + Tailwind CSS (Play CDN) + Alpine.js, no build step, no backend
- Self-hosted fonts (`fonts/`), background music (`audio/`)
- Add to Google Calendar / Apple Calendar (.ics), Google Maps / Waze, WhatsApp contacts
- Guest wishes: optional Google Sheet + Apps Script backend (`google-apps-script/Code.gs`).
  With `APPS_SCRIPT_URL = null` the page shows sample wishes.

## Run
Open `index.html` through any static server, e.g. `python3 -m http.server 8080`, then
http://localhost:8080. Edit names, date and venue in `index.html` and `js/app.js`.

Falling petals adapted from a CodePen by Diaco m.lotfollahi (diacodesign.com).

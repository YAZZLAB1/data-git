# Yazz Closet

A private wardrobe app, published as a Claude artifact. No build step: `index.html`, `style.css`, `app.js`, `hero.jpg`.

- **Home**: item count, saved outfits, favorites, most worn, today's pick, suggestions.
- **Closet**: filter by category, colour, season and favorites; search and sort. Each piece keeps the original photo, an optional clean version, and a cut-out of it.
- **In the wash**: mark a piece as not clean. It stays in the closet, greyed out, and is left out of outfits and today's pick until it is clean. Trips and Gaps still count it.
- **Outfits**: tap or drag pieces onto a board, or let Claude build four looks around held pieces.
- **Trips**: dates, weather and plans become a tick list plus day-by-day outfits.
- **Gaps**: what is missing, and what there is plenty of.

Page capabilities: `db` (collections `items`, `looks`, `trips`, `settings`, editors only), `assets` (photos), `sample` (Claude, with images and web search) and `desktop` (install as an app).

## Design rules

- Near-black `#0d0d0d`, charcoal `#1a1a1a`, off-white text, one accent: deep crimson. Texture on the header only.
- Grenze Gotisch for titles, Barlow for everything else.
- No animation over 0.8s; all of it is off under `prefers-reduced-motion`.
- No motorcycle-brand logos or artwork.

## Good to know

- An artifact page cannot upload to other sites, so clean photos are made outside the app and added to a piece.
- `cutOut()` measures the background colour from the photo's edges. When it cannot tell garment from background (white on white) it keeps the photo as it is.
- Claude can only pick pieces from the closet list; anything it invents is dropped.
- The earlier white design is in git history, commit "Add digital closet app".

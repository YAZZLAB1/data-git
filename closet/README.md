# My digital closet

A private wardrobe app, published as a Claude artifact (`index.html` + `app.js`, no build step).

- **Closet**: add photos; Claude names and sorts them. Each piece keeps the original photo and an optional clean flat-lay version.
- **Outfits**: describe an event, get four looks, hold or swap pieces, save.
- **Packing**: dates, weather and plans become a tick list plus day-by-day outfits.
- **Gaps**: what is missing, and what there is plenty of.

Page capabilities: `db` (collections `items`, `looks`, `trips`, `settings`, editors only), `assets` (photos), `sample` (Claude, with images and web search) and `desktop` (install as an app).

Design notes: an artifact page cannot upload to other sites, so clean photos are made outside the app and added to a piece. Claude can only pick pieces from the closet list; anything it invents is dropped.

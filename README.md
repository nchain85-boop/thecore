# The Core 地心馆

A 20,000-seat arena you can take apart. Lift the layers off from the roof to the dressing rooms, find the nearest toilet, walk the route to a seat, sit in it, then plan the whole night there and back.

A working concept designed and built by Tidewright. The business, people and prices are invented, and everything you change stays in your browser.

| Page | What it is |
|---|---|
| `/` | The model: layers, amenities, routes and seat views |
| `/#/on`, `/#/event/lions` | Shows, and choosing a block |
| `/#/travel`, `/#/stay`, `/#/night` | Ways in, places to stay, and the evening worked out |
| `/#/staff` | The control room: gates, queues and notices, seen by every visitor |
| `/slides/` | Five 3:4 Rednote cards with the site running live inside them |

## Slides

Press **干净截图 Clean Screenshot Mode** to hide the controls. Arrow keys or a swipe turn the page. Esc, or a tap outside the card, brings the controls back. `/slides/?clean&slide=3` opens one card directly.

## Files

- `js/venue.js`: the building, routes, shows, travel and hotels. `js/model.js`: the 3D scene, camera and show lighting. `js/parts.js`: everything in it, modelled in code. `js/build.js`: the modelling kit. `js/post.js`: contact shadows, bloom and colour. `js/poster.js`: the drawn posters. `js/app.js`: every page. `vendor/three.js`: Three.js 0.188, cut down to the parts used (MIT, `vendor/THREE-LICENSE`).
- `js/kit.js`, `js/slides-kit.js`: language, saved state and the card layout.

## Running it

GitHub Pages can serve this folder as it is.

```
npm install
npm run build                     # tests, then a smaller copy in dist/
python3 -m http.server 8123       # then, in another window:
python3 tests/flows.py            # every journey in a real browser (needs Playwright)
```

Fonts are under the SIL Open Font Licence (`fonts/OFL.txt`).

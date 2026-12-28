# Blinkstack

A blocky tower-climbing game for phones, in portrait. You are The Thumb, a giant finger from the sky, and you guide
Pip up nine floors: dig, build, craft, flick monsters off the screen, and befriend 41 creatures disguised as blocks.

<img src="docs/title.png" width="30%" alt="Title screen"> <img src="docs/play.png" width="30%" alt="Footing Meadow, the first floor"> <img src="docs/tussle.png" width="30%" alt="A tussle, fought by linking matching tiles">

## Play it

Plain HTML, CSS and JavaScript, with no build step and no dependencies. Open `index.html`, or serve the folder:

    python3 -m http.server

It is designed for touch on an upright phone. On a desktop, use the browser's phone emulation.

To host it on GitHub Pages: Settings, Pages, "Deploy from a branch", `main`, `/ (root)`.

## Where things are

- `src/`: the game. `world.js` builds towers, `data.js` holds creatures, recipes and dialogue, `main.js` starts it.
- `src/lands.js` and `src/landart.js`: the landscapes of the other giants, and how they look.
- `src/sleepers.js` and `src/away.js`: the other giants, for after the ending. The first holds their Blinks, people and
  dialogue, the second builds their towers and does the travelling.
- `DESIGN.md`: how the genres were bent to fit a phone.
- `REPORT.md`: a review of the game, its weak spots and ideas for more.
- `test/`: checks and simulated players. Most need [Playwright](https://playwright.dev) with Chromium; the contact
  sheets need Python with Pillow. `node test/e2e.js 17` plays the whole story in tower 17.

Saves live in the browser. A change to `src/world.js` shifts blocks in existing saves, and the towers listed in
`src/main.js` must then be checked again with `node test/pick.js 1 71`.

The other giants have landscapes of their own (`src/lands.js`, drawn by `src/landart.js`): six kinds, three layouts each.
`node test/lands.js all 1 14` finds which plans can be explored on foot (the `LANDFIT` list in `src/away.js`), `all 0 0 check` proves the list,
`node test/landview.js` draws every layout whole, `node test/wishes.js` checks there is enough of what people ask for, and `node test/finds.js`
plays the five lost things. Floors somebody reached before the landscapes came keep their old shape, which `node test/sameaway.js <older release>` proves.
Those older floors come from Nod-like towers (`FITS`, `node test/away.js table 7 1`). `node test/away.js 0 5` climbs whole giants and
`node test/awaye2e.js 0 1` plays them. `node test/dreams.js away` solves their dreams.

## Fonts

Jersey 15 and Nunito are used under the SIL Open Font License; see `fonts/`.

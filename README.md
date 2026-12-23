# Kopio

Make Singapore kopi with your own hands, and find out what it's called.

Brew with the sock, spoon in the condensed milk, tip the pot, top up with hot water, stir, pull it, ice it, tie it up in a ta pau bag. Everything on the counter can be dragged like the real thing: pots tip when you hold them over the cup, stop when you move away, and spill if you miss.

- **DIY**: make anything. The lit sign spells out the name of what you've made, word by word. Pour pure kopi and it reads *Di Lo*; add water and it turns into *Gau*, then plain, then *Po*.
- **Pick a name**: choose from the board, type it the way you'd say it, or build one of 4,224 names. You get one clue at a time, and each word on the sign lights up as you earn it.
- **Serve**: you get a poster card to sign, save and share. A link such as `#kopi-c-siew-dai-peng-by-mei` opens the same drink for whoever receives it, and they can try to make it back.

It works with a mouse, a finger or the keyboard, on two layouts: a full stall front on a computer, and a counter with sliding shelves on a phone.

## Run it

It is a static site with no build step. Any web server will do:

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123.

## Put it online with GitHub Pages

Settings → Pages → *Deploy from a branch* → pick the branch and `/ (root)` → Save. The site appears at `https://<owner>.github.io/kopio/`.

## Tests

```bash
npm test                 # naming rules, clues and links, over every possible order
node tests/e2e.mjs       # plays whole orders in a real browser (needs Playwright)
```

## How it is put together

| File | What it does |
| --- | --- |
| `js/lingo.js` | The language: cup contents ⇄ name, tolerant order parsing, share links, clues, what Uncle says when you reach for the wrong thing |
| `js/stage.js` | The counter: picking up, tipping, pouring, spooning, stirring, ice, spills, the sock and the bag |
| `js/liquid.js` | Colour of the drink (light absorbed by the brew, scattered by milk) and a small fluid simulation for milk and stirring |
| `js/sound.js` | Every sound, synthesised |
| `js/card.js` | The poster |
| `js/app.js` | Shelves, sign, modes, sharing |
| `art/` | Source of all pictures: `textures/make_textures.py` draws the prints and labels, `blender/` models and renders the objects, `pack.py` turns renders into `assets/` |

### Rebuilding the pictures

```bash
python3 art/textures/make_textures.py
node art/raster.mjs art/textures/cup.svg art/textures/png/cup.png 4096 900   # and the other SVGs, see art/textures
pip install bpy numpy pillow
KOPIO_RAW=/tmp/raw python art/blender/render_all.py 0 1
python art/pack.py /tmp/raw
node art/promo.mjs http://127.0.0.1:8123/
```

## Notes on the lingo

Names are said in this order: drink, milk, extras, sweetness, strength, ice, takeaway. Stalls differ, spellings differ, and any order is understood. Amounts are the app's own simplification: two spoons is normal sweetness, and the share of brew to water decides Po, plain, Gau or Di Lo.

Fonts: Bowlby One, Rubik and Noto Sans SC (subset), under the SIL Open Font License, see `fonts/OFL.txt`. The Hornbill and Otter tin brands are made up.

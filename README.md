# Kopio

Make Singapore kopi, teh and Milo with your own hands, and find out what it's called.

Brew with the sock, spoon in the condensed milk or the Milo, tip the pot, top up with hot water, stir, pull it, ice it, tie it up in a ta pau (takeaway) bag. Everything on the counter can be dragged like the real thing: pots tip when you hold them over the cup, stop when you move away, and spill if you miss.

- **DIY**: make anything. The lit sign spells out the name of what you've made, word by word, with plain English under every word. Pour pure kopi and it reads *Di Lo* (no water added); add water and it turns into *Gau* (strong), then plain, then *Po* (weak).
- **Pick a name**: choose from the board, type it the way you'd say it, or build one of 12,144 names. You get one clue at a time, and each word on the sign lights up as you earn it. Clues explain the lingo as they go.
- **Serve**: the drink leaves the counter, the counter is clear for the next one, and you get a poster card to sign, save and share.
- **Send it**: a link such as `#kopi-c-siew-dai-peng-with-toast-eggs-by-mei` sets a table for whoever receives it. They hold the cup to drink it (or tap for a sip), eat the kaya toast and the eggs bite by bite, and can make one back. They get it in whatever you made it in: `#kopi-in-classic-by-mei`. Write a few words on the card if you like: they travel inside the link itself (`-note-…`), so nothing is stored anywhere, and anyone who has the link can read them.

There is background sound too: a kopi shop while you make the drink, and a calmer tune for whoever drinks it. It starts at the first touch, steps back while you pour and stops when the page is out of sight. The note at the top turns it off and remembers; the speaker beside it silences everything.

There are two china cups on the shelf: one with orchids, and the old-school kopitiam cup, thick cream china with an engraved green bouquet. Take whichever you like.

The making page has two backgrounds: a tiled wall, or, with the picture button, the kopi shop beyond the counter, where your customers are waiting.

Your friend sits at a round marble table by a window that takes up most of the page, with a street of shophouses outside. Nothing hangs in front of it: a paper slip at the front of the table, right above the buttons, says who made what. Behind the cup stands your card. They pick it up, it opens in their hand and shows what you wrote and who it is from, and they put it back on the table. *What's in it?* explains the words. The same picture button closes the shutters and brings back the tiled wall.

It speaks English, 中文 and 日本語. The A文 button at the top switches at any moment without disturbing your drink, and a phone set to Chinese or Japanese opens in that language by itself. The kopi words stay the same everywhere, since they are what you say at the counter; what they mean is in your language. Orders can be typed in all three (*kopi o peng*, 咖啡乌冰, アイスコーヒー).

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

# in a real browser (these need Playwright)
node tests/e2e.mjs       # plays whole orders, one clue at a time
node tests/language.mjs  # all three languages on six shapes of screen: nothing left in English, nothing cut off
node tests/view.mjs      # the backgrounds, at the stall and at the friend's table, on nine shapes of screen; nothing covers the words or the buttons
node tests/cups.mjs      # the two china cups: pick up either one, and a friend gets the one you used
node tests/hands.mjs     # every hand movement with a mouse, on a phone and on a tablet
node tests/stream.mjs    # watches every pour frame by frame: one unbroken line from the spout to the drink
node tests/shelf.mjs     # picks up everything by hand; the plate, tin or rail that held it must stay where it was
node tests/full.mjs      # keeps adding things to a full cup; it must say so every time
node tests/friend.mjs    # drinks and eats what a friend sent, on a computer and a phone; checks the counter is clear after serving
node tests/note.mjs      # the friend's card on nine shapes of screen: pick it up, read it, put it back; and writing it
node tests/sound.mjs     # listens to the audio: silence once you stop pouring, the right music in the right place, clean loops, working switches
```

## How it is put together

| File | What it does |
| --- | --- |
| `js/lingo.js` | The rules: cup contents ⇄ name, tolerant order parsing, share links, the steps of an order |
| `js/words/` | Every sentence, in one file per language: meanings, clues, Uncle's replies, buttons |
| `js/speak.js` | Which language is in use |
| `js/stage.js` | The counter: picking up, tipping, pouring, spooning, stirring, ice, spills, the sock and the bag. Also the friend's table: sips and bites |
| `js/liquid.js` | Colour of the drink (light absorbed by the brew and the Milo, scattered by milk) and a small fluid simulation for milk and stirring |
| `js/sound.js` | Every sound effect, synthesised |
| `js/music.js` | Background music: which loop plays where, fading, looping, the switch |
| `js/card.js` | The poster |
| `js/app.js` | Shelves, sign, modes, sharing |
| `art/` | Source of all pictures: `textures/make_textures.py` draws the prints and labels, `textures/bouquet.py` engraves the old-school cup, `blender/` models and renders the objects, `pack.py` turns renders into `assets/`. `audio.py` turns two recordings into the loops in `audio/` |

### Rebuilding the pictures

```bash
python3 art/textures/make_textures.py
node art/raster.mjs art/textures/cup.svg art/textures/png/cup.png 4096 900   # and the other SVGs, see art/textures
pip install bpy numpy pillow
python art/textures/bouquet.py
KOPIO_RAW=/tmp/raw python art/blender/render_all.py 0 1
python art/pack.py /tmp/raw                     # or only some: pack.py /tmp/raw cup_classic s_classic
node art/promo.mjs http://127.0.0.1:8123/
```

### Rebuilding the kopi shop view and the window

```bash
python art/hall.py picture.jpg        # writes assets/hall.webp
python art/window.py street.jpg       # writes assets/window.webp and the sunlight on the table, assets/sun.webp
```

Both throw what is far away out of focus the way a lens would, so the counter feels close, the words stay easy to read, and nobody can be recognised. Through the window only the street is blurred: the frame is near. Its edges in the picture are set at the top of `window.py`.

### Rebuilding the music

```bash
pip install numpy scipy        # and ffmpeg
python art/audio.py kopi-shop-recording.m4a music.mp3
```

It removes hum, knocks and private tags, warms the room up so it doesn't sound like pouring, evens out the volume and bakes in a seamless loop. If the loop points it prints change, copy them into `js/music.js`.

### Adding a language

Copy `js/words/en.js`, translate it, and add it to `PACKS` and `TAG` in `js/speak.js`. `npm test` tells you what is missing. Chinese and Japanese use small heavy fonts for the sign and headings; after changing those words, cut them again:

```bash
pyftsubset NotoSansJP-Black.ttf --text="$(node art/glyphs.mjs ja)" --flavor=woff2 --output-file=fonts/kopio-jp.woff2
```

## Notes on the lingo

Names are said in this order: drink, milk, extras, sweetness, strength, ice, takeaway. Stalls differ, spellings differ, and any order is understood. Amounts are the app's own simplification: two spoons is normal sweetness, and the share of brew to water decides Po, plain, Gau or Di Lo. For Milo it is spoons of powder: one is Po, two plain, three Gau. A Milo Dinosaur is iced Milo with another dry spoon on top.

Fonts: Bowlby One, Rubik, Kalam (the handwriting on the card), Noto Sans SC and Noto Sans JP (subsets), under the SIL Open Font License, see `fonts/OFL.txt`. The Hornbill, Otter and Kucing (cat) tin brands are made up. Milo is the name people order by; it is a trademark of Nestlé, which has nothing to do with this app.

The background sounds were supplied by the owner of this project: a kopi shop recording, and the track “Beneath the Lily Pads” (from *Reflections in Blue*). The pictures behind the kopi shop view and the window were supplied by the owner too. They are here for this app only; check before you reuse them elsewhere.

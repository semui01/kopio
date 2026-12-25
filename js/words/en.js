// English. Every pack in this folder has the same shape (tests/words.test.mjs checks that), so a new language is one new file and one line in js/speak.js.
// The kopi words themselves (Kopi C Siew Dai) are the same in every language: they are what you say at the counter.
// Rules: a clue explains the lingo it uses and fits two lines on a phone. Clues never name the thing outright; hints do.
// q, given to clues and hints: s the order, n spoons of sweetness, mn spoons of Milo, malt true for plain Milo, pots poured from,
// none 'o' or 'c' when this clue must also say why no milk or sugar went in first.
const spoons = ['', 'One spoon', 'Two spoons', 'Three spoons'];
const skip = (q) => ({ o: 'O: no milk. Kosong: no sugar. ', c: 'Kosong means no sugar. ' })[q.none] || '';
const strength = (q) => (q.none ? { po: 'Po: weak, ', gau: 'Gau: strong, ', dilo: 'Di lo: no water, ' } : { po: 'Po means weak: ', gau: 'Gau means strong: ', dilo: 'Di lo means no water: ' })[q.s.body] || '';

export default {
  code: 'en', name: 'English', locale: 'en-SG',
  face: 'sans-serif', heavy: 'Rubik',   // fonts: for sentences, after Rubik; for the sign and headings
  idle: 'Singapore coffee', second: true,   // second: the sign has room for the Chinese next to the English, like the real ones

  // mean: on the sign, as few words as possible. gloss: one short sentence. more: the story, told only on the card.
  words: {
    kopi: { mean: 'coffee', gloss: 'Coffee, with sweet condensed milk unless you say otherwise.' },
    teh: { mean: 'tea', gloss: 'Tea, with sweet condensed milk unless you say otherwise.' },
    yuanyang: { mean: 'coffee and tea', gloss: 'Coffee and tea in one cup.', more: 'Named after mandarin ducks, an odd-looking pair.' },
    milo: { mean: 'chocolate malt', gloss: 'Chocolate malt drink.', more: 'Old-timers call it Tak Giu, “kick ball”, after the footballer on the tin.' },
    neslo: { mean: 'coffee and Milo', gloss: 'Coffee and Milo in one cup.', more: 'Half Nescafé, half Milo, hence the name.' },
    tehmilo: { mean: 'tea and Milo', gloss: 'Tea and Milo in one cup.' },
    yymilo: { mean: 'coffee, tea and Milo', gloss: 'Coffee, tea and Milo, all in one cup. Brave.' },
    o: { mean: 'no milk', gloss: 'Black, from Hokkien. No milk.' },
    c: { mean: 'evaporated milk', gloss: 'Evaporated milk, the thin one that pours.', more: 'Many say the C is for Carnation, the old tin brand.' },
    dino: { mean: 'iced, powder on top', gloss: 'Iced, with a hill of dry Milo powder on top.' },
    halia: { mean: 'ginger', gloss: 'Ginger, from Malay.' },
    guyou: { mean: 'butter', gloss: 'Butter, from Hokkien. An old-timer’s order.' },
    tarik: { mean: 'pulled, frothy', gloss: 'Pulled, from Malay. Poured from high up until it froths.' },
    kosong: { mean: 'no sugar', gloss: 'Zero, from Malay. No sugar.' },
    siewdai: { mean: 'less sweet', gloss: 'Less sweet.' },
    gahdai: { mean: 'extra sweet', gloss: 'Sweeter.' },
    po: { mean: 'weak', gloss: 'Thin, from Hokkien. More water.' },
    gau: { mean: 'strong', gloss: 'Thick, from Hokkien. Less water.' },
    dilo: { mean: 'no water added', gloss: 'Straight down from the pot, from Hokkien. No water at all.' },
    peng: { mean: 'iced', gloss: 'With ice, from Hokkien.' },
    tapau: { mean: 'takeaway', gloss: 'To take away.' },
  },

  /** The whole order as a sentence. */
  describe(s) {
    const a = [{ kopi: 'Coffee', teh: 'Tea', yuanyang: 'Coffee and tea', milo: 'Chocolate malt', neslo: 'Coffee and chocolate malt', tehmilo: 'Tea and chocolate malt', yymilo: 'Coffee, tea and chocolate malt' }[s.base] + { milk: ' with condensed milk', o: ', no milk', c: ' with evaporated milk' }[s.milk]];
    if (s.milk !== 'milk' || s.sweet !== 'normal') a.push({ kosong: 'no sugar', siewdai: 'less sweet', normal: 'with sugar', gahdai: 'extra sweet' }[s.sweet]);
    if (s.halia) a.push('with ginger'); if (s.guyou) a.push('with butter'); if (s.body !== 'normal') a.push({ po: 'weak', gau: 'strong', dilo: 'undiluted' }[s.body]); if (s.tarik) a.push('pulled till frothy');
    if (s.dino) a.push('iced, with extra powder on top'); else if (s.peng) a.push('iced'); if (s.tapau) a.push('to take away'); return a.join(', ') + '.';
  },

  clue: {
    vessel: ({ s }) => (s.tapau ? 'Ta pau means takeaway. What holds a drink and hangs from one finger?' : s.dino ? 'A Dinosaur is iced and very tall. Which glass?' : s.peng ? 'Peng means iced, and ice needs room. Which glass?' : 'Not iced (peng), not takeaway (ta pau). So it’s hot. Which cup?'),
    cond: ({ s }) => ({ siewdai: 'Siew dai means less sweet. One spoon of the thick, sticky milk.', normal: 'No O, no C? Then it’s the thick, sweet, sticky milk. Two spoons.', gahdai: 'Gah dai means extra sweet. Three spoons of the thick, sticky milk.' })[s.sweet],
    sugar: ({ s }) => (s.milk === 'o' ? 'O means no milk. ' : 'C milk goes in last. ') + { siewdai: 'Siew dai: less sweet. One spoon of the white stuff.', normal: 'Sweetness first: two spoons of the white stuff.', gahdai: 'Gah dai: extra sweet. Three spoons of the white stuff.' }[s.sweet],
    halia: () => 'Halia: it has a bite, and it grows underground.',
    milo: (q) => (q.malt ? (q.none ? `${skip(q)}Brown powder. ` : 'The brown powder every school kid loves. ') + (strength(q) ? strength(q) + spoons[q.mn].toLowerCase() : spoons[q.mn]) + '.' : q.none ? `${skip(q)}First, one spoon of the brown powder.` : { neslo: 'Neslo is coffee and Milo in one cup.', tehmilo: 'Tea and Milo in one cup.', yymilo: 'Coffee, tea and Milo in one cup.' }[q.s.base] + ' First, one spoon of brown powder.'),
    brew: (q) => {
      if (q.pots.length === 2) return q.none ? `${skip(q)}Coffee half first: the dark one, to the line.` : q.s.base === 'yuanyang' ? 'Yuan yang: half coffee, half tea. The dark one first, to the line.' : 'Now the coffee: the dark one, up to the line.';
      const what = { kopi: 'Now the dark stuff.', neslo: 'Now the coffee, the dark stuff.', teh: 'Now the red stuff.', tehmilo: 'Now the tea, the red stuff.' }[q.s.base], how = { po: 'less than half.', gau: 'leave a little room.', dilo: 'right to the top.', normal: q.none ? 'Stop at the line.' : 'Stop at the line, about two-thirds.' }[q.s.body];
      return `${skip(q)}${what} ${strength(q)}${how}`;
    },
    brew2: (q) => 'Now the tea half, the red one. ' + (strength(q) ? strength(q) + { po: 'only as much again.', gau: 'leave a little room.', dilo: 'right to the top.' }[q.s.body] : 'Same amount again.'),
    water: ({ s, malt }) => (malt ? 'Now something hot and clear to wake the powder up. Fill to the line.' : { po: 'Weak means plenty of the clear, hot stuff. Top it up.', normal: 'Too strong like that. Top up with the clear, hot stuff.', gau: 'Strong, remember? So just a splash of the clear, hot stuff.' }[s.body]),
    evap: () => 'Now the C: evaporated milk, the thin one that pours. One short pour.',
    guyou: ({ s }) => `Gu you: it’s golden, it melts, and yes, it goes in the ${{ kopi: 'kopi', teh: 'teh', milo: 'Milo' }[s.base] || 'cup'}.`,
    stir: ({ s, n, mn }) => (mn ? 'Powder everywhere. Bring it together.' : s.milk === 'c' && !n ? 'The milk is just floating about. Bring it together.' : 'The sweetness is asleep at the bottom. Wake it up.'),
    tarik: () => 'Tarik means pulled. Fill the steel mug, lift it high, pour. Three times.',
    ice: ({ s }) => (s.dino ? 'Dinosaurs live in the ice age. One big scoop.' : 'Still hot! Peng means iced.'),
    dino: () => 'Now the Dinosaur: one more spoon of powder, on top of the ice. Don’t stir!',
    tie: () => 'Can’t walk down the street like that. Close it up.',
    serve: () => 'Looks right. Add toast or eggs if you like, then call the customer.',
  },
  hint: {
    vessel: ({ s }) => (s.tapau ? 'The plastic bag with the red string.' : s.peng ? 'The tall glass. The glass mug also can.' : 'Either flower cup. The glass mug also can.'),
    cond: ({ n }) => `Condensed milk, the red tin with the hornbill. ${spoons[n]}.`,
    sugar: ({ n }) => `Sugar, the white bowl. ${spoons[n]}.`,
    halia: () => 'Ginger. Drop some slices in.',
    milo: ({ mn }) => `Milo, the green tin with the football cat. ${spoons[mn]}.`,
    brew: ({ pots }) => (pots[0] === 'kopi' ? 'Kopi, the steel pot. Stop at the line.' : 'Teh, the white pot with the blue rim. Stop at the line.'),
    brew2: () => 'Teh, the white pot with the blue rim.',
    water: () => 'Hot water, the green kettle. Fill to the line.',
    evap: () => 'Evaporated milk, the blue tin with the otter.',
    guyou: () => 'Butter. Drop one slab in.',
    stir: () => 'Take a teaspoon and stir round and round.',
    tarik: () => 'The steel mug. Down to the cup to fill, up high to pour.',
    ice: () => 'One scoop of ice.',
    dino: () => 'Milo again, the green tin. One spoon on top.',
    tie: () => 'Pull the red string upwards.',
    serve: () => 'Press Serve.',
  },

  // What Uncle says when you reach for the wrong thing during an order.
  no: {
    haveOne: 'You already have one. Finish this first.', properCup: 'They’re sitting right there. Give them a proper cup.', walkOff: 'They’re walking off with it. This one they have to return.', tooSmall: 'Too small. Where will the ice go?', hotGlass: 'That glass is for iced drinks. Hot one will burn their fingers.', needVessel: 'Need something to put it in first.',
    oNoMilk: 'O means no milk. The thick milk stays in the tin.', thickNotC: 'That’s the thick one. C is the thin one, blue tin.', enoughMilk: (n) => `Enough milk. Any more and it’s ${n === 1 ? 'normal sweet' : 'too sweet'}.`,
    kosong: 'Kosong means no sugar! Put it back.', milkSweet: 'No need. The thick milk is sweet already.', enoughSugar: 'Enough sugar already.',
    o: 'O means no milk.', evapForC: 'That milk is for C. This one wants the thick milk.', evapEnough: 'Enough milk already.', evapLast: 'Not yet. This milk goes in last.',
    noMilo: (name) => `No Milo in this one. They said ${name}.`, hillLast: 'Not yet. The powder hill goes on last.', miloEnough: 'Enough Milo already.', waitMilo: 'Wait. Something goes in before the Milo.',
    thatsKopi: (name) => `That’s kopi, coffee. They said ${name}.`, kopiEnough: 'Enough kopi already.', waitKopi: 'Wait. Something goes in before the kopi.',
    thatsTeh: (name) => `That’s teh, tea. They said ${name}.`, coffeeFirst: 'Coffee first, then tea.', tehEnough: 'Enough teh already.', waitTeh: 'Wait. Something goes in before the teh.',
    noWater: 'Di lo means no water! Not one drop.', waterAfter: (first) => `Water comes after the ${{ kopi: 'kopi', teh: 'teh', milo: 'powder' }[first]}.`, waterEnough: 'Enough water already.',
    iceEnd: 'Not yet. Ice goes in at the end.', notIced: 'Nobody said peng (iced). This one is hot.',
    oneSlab: 'One slab is enough.', butterTop: 'Not yet. Butter goes on top.', noButter: 'Butter is only for gu you. They didn’t say that.', gingerEnough: 'Enough ginger.', notYet: 'Not yet.', noGinger: 'Ginger is only for halia. They didn’t say that.',
    nothingYet: 'Nothing to stir yet.', nothingToStir: 'Nothing inside to stir.', dontStir: 'Don’t stir a Dinosaur. The hill will sink.', stirred: 'Stirred already. Any more and you’ll make a hole.', finishFirst: 'Not yet. Finish putting things in first.',
    pullEnough: 'Enough pulling.', pullLater: 'Not yet. Make the drink first, then pull.', noPull: 'They didn’t say tarik (pulled). No need.', notThat: 'Not that one.',
  },

  // Everything else that comes out on the slip.
  say: {
    setting: 'Setting up the stall…', cantOpen: 'Couldn’t open the stall. Check your connection and reload.', pouring: 'Pouring…',
    firstBrew: 'First, brew. Pull the sock up and down, three times.', orderBrew: 'Order in! First, brew. Pull the sock up and down, three times.', bitMore: 'A bit more. Up to the line.', keepGoing: 'Keep going. Up, down.', brewFirst: 'Brew first. Pull the sock up and down.', hintBrew: 'Drag the sock up, then let it down. Or press the green button.',
    dips: ['', 'That’s one. Two more.', 'Smells good. One more.', 'That’s the stuff.'],
    takeCup: 'Now take a cup. Any one you like.', needCup: 'Need a cup first.', upToYou: 'Milk first, sugar first, or straight to the pot. Up to you.',
    placed: { cup: 'The orchid cup. Now put something in.', classic: 'The old-school kopitiam cup, thick and heavy. Now put something in.', mug: 'Glass mug, so you can see everything. Now put something in.', tall: 'Tall glass: that one is for ice. Now put something in.', bag: 'Ta pau means takeaway. Fill it, then pull the string to tie it.' },
    spoons: ['', 'One spoon. Siew dai (less sweet) so far.', 'Two spoons. That’s normal sweetness.', 'Three spoons. Gah dai, extra sweet. Sweet tooth ah?', 'Four spoons! Even the ants will queue.'],
    milo: ['', 'One spoon of Milo.', 'Two spoons of Milo. Now it needs hot water.', 'Three spoons. Gau: strong.', 'Whole tin also can.'],
    word: (en, w) => `${en}: ${w.gloss}`, mixed: 'Nicely mixed. Ting, ting, ting.', tied: 'Tied. Hang it on your finger and go.', normalNow: 'Normal strength now. No need to say anything for that.', oDrops: 'Condensed milk is in, so the O drops off.',
    isTied: 'Tied up already. Nothing else can go in.', drinkFirst: 'Put a drink in first.', permit: 'Any higher and it needs a building permit.', pullLater: 'Make a drink first, then pull it.',
    stopFull: 'Stop! Full already.', stop: 'Stop, stop! Enough.', spilled: 'Aiyo, spilled. The towel is on the shelf.',
    full: 'Full already! It’s spilling over.', stillFull: 'Aiyo, still full! Use the towel.', noRoom: (what, again) => `${again ? 'Still full' : 'Full already'}! No room for ${what}.`, pushed: (what) => `Still full! The ${what} pushed some out.`,
    things: { kopi: 'kopi', teh: 'teh', water: 'hot water', evap: 'evaporated milk', condensed: 'condensed milk', milo: 'Milo', ice: 'ice', more: 'more' },
    higher: 'Higher! Lift the mug, let it fall.', pulls: ['', 'One pull. Look at the bubbles. Again.', 'Two. Now it’s properly tarik.', 'Three pulls. Nice and frothy.'],
    food: { toast: 'Kaya toast. Now it’s breakfast.', eggs: 'Soft-boiled eggs, dark soy, white pepper. Correct.' }, addFood: 'Looks good! Add toast or eggs if you like, or press Serve.',
    orderUp: 'Order up!', served: 'Served! The counter is clear. Take a cup for the next one.',
    seated: 'A window seat. Take your time.', lifted: 'There they are. Your customers are waiting.', shut: 'Back to the tiled wall. Nice and quiet.',
    // the friend's table
    yours: (name) => `Your ${name}.`, from: (by, name) => `${by || 'A friend'} made you a ${name}.`, holdCup: 'Hold the cup to drink.', tapFood: { toast: 'Tap the toast to eat.', eggs: 'Tap the eggs to eat.', both: 'Tap the food to eat.' },
    cold: 'Cold! Just what this weather needs.', hot: 'Careful, still hot.', shiok: 'Shiok! That means really, really good.', onlyIce: 'All gone. Only the ice is left. Now the food.', dry: 'Not one drop left. Now the food.',
    toast: { 4: 'Crunch! The green jam is kaya: coconut, egg and pandan.', 3: 'Cold butter, hot toast. Best.', 1: 'One more bite.', 0: 'Toast finished. Crumbs don’t count.' }, eggs: { 3: 'Soft-boiled, with dark soy sauce and white pepper.', 2: 'Some people drink it straight from the dish.', 0: 'Eggs finished.' },
    card: (by) => `${by || 'Your friend'} left you a card. Pick it up.`,
    allGoneMine: 'All gone. Shiok! Another one?', allGone: (by) => `All gone. Shiok! Now make one back${by ? ` for ${by}` : ''}?`,
  },

  // Buttons, labels and headings. Keys that also appear as data-t in index.html fill that element.
  ui: {
    modes: 'How do you want to play?', diy: 'DIY', order: 'Pick a name', drinkSoFar: 'The drink so far', counter: 'The counter', shelves: 'Shelves', again: 'Pour away and start over', yourDrink: 'Your drink', close: 'Close', language: 'Language',
    viewName: 'Background', view: (open) => (open ? 'Background: the kopi shop. Press for the tiled wall.' : 'Background: the tiled wall. Press to see your customers.'),
    viewTable: (open) => (open ? 'Background: the street outside. Press for the tiled wall.' : 'Background: the tiled wall. Press to look out of the window.'),
    musicName: 'Music', soundName: 'Sound',
    music: (on) => `Music is ${on ? 'on' : 'off'}. Press to turn it ${on ? 'off' : 'on'}.`, sound: (on) => `Sound is ${on ? 'on' : 'off'}. Press to turn it ${on ? 'off' : 'on'}.`, helpLabel: 'How to play, and what the words mean',
    hint: 'Hint', serve: 'Serve', tie: 'Tie the bag', brew: { kopi: 'Brew the kopi', teh: 'Brew the teh' },
    stopHere: 'Stop here', fullMark: 'Full', marks: { po: 'weak', normal: 'Normal', gau: 'strong', dilo: 'no water' },
    tabs: { cups: 'Cups', milk: 'Milk', pots: 'Drinks', extra: 'Extras', finish: 'Stir', sides: 'Food' },
    items: { cup: 'Kopi cup', classic: 'Classic cup', mug: 'Glass mug', tall: 'Tall glass', bag: 'Takeaway bag', condensed: 'Condensed milk', evap: 'Evaporated milk', sugar: 'Sugar', kopi: 'Kopi (coffee)', teh: 'Teh (tea)', milo: 'Milo', water: 'Hot water', ice: 'Ice', butter: 'Butter', ginger: 'Ginger', spoon: 'Teaspoon', jug: 'Pulling mug', towel: 'Towel', toast: 'Kaya toast', eggs: 'Soft eggs' },
    itemHelp: (name) => `${name}. Drag to use, or press to do one measure.`,
    drink: 'Hold to drink', biteToast: 'Bite toast', eatEggs: 'Eat eggs', makeBack: (by) => (by ? `Make one back for ${by}` : 'Make one back'), another: 'Make another', own: 'Make my own', info: 'What’s in it?',
    menuTitle: 'Pick a name', menuLede: 'Choose one, say it your way, or build it. Then follow the clues to make it. No need to know the lingo: everything has English.', sayIt: 'Say it like you order it', sample: 'kopi c siew dai peng', called: 'What people call out', build: (n) => `Or build any of ${n} names`, make: 'Make this', any: 'Surprise me',
    unknown: (w) => `Uncle doesn’t know “${w}”, but heard the rest.`, startWith: 'Start with kopi (coffee), teh (tea) or Milo.',
    rows: { base: 'Drink', milk: 'Milk', sweet: 'Sugar', body: 'Strength', extra: 'Extras' }, justName: ['Just the name', 'condensed milk'], normalSweet: ['Say nothing', 'normal sweet'], normalBody: ['Say nothing', 'normal strength'],
    cardWords: 'Write on the card', cardBlank: 'This cup is for you.', forYou: 'For you', cardBy: (by) => `from ${by || 'a friend'}`, cardHelp: (by) => `A card from ${by || 'a friend'}. Pick it up to read it.`, putBack: 'Put it back',
    holdSave: 'Press and hold the picture to save it.', sign: 'Sign your cup', yourName: 'Your name', share: 'Share', copy: 'Copy link', copied: 'Copied', copyFailed: 'Copy failed', save: 'Save picture', taste: 'Drink it yourself', makeThis: 'Make this one',
    perfect: 'Not one mistake. Uncle is offering you a job.', fine: 'Can. Customer is happy.', wobbly: 'A few wrong turns, but the drink is right.', youMade: 'Uncle says you’ve made a', friendMade: (by) => `${by || 'A friend'} made you a`,
    firstDone: (left) => `First one done. Only ${left} names to go.`, tally: (k, all) => `That’s ${k} different names so far, out of ${all}.`,
    foods: { toast: 'kaya toast', eggs: 'soft-boiled eggs' }, and: ' and ', message: (name, what, food) => `I made you a ${name} (${what.charAt(0).toLowerCase()}${what.slice(1).replace(/\.$/, '')})${food ? ` with ${food}` : ''}. Come and drink it:`,
    poster: (name) => `Poster of a ${name}`, madeBy: (by) => (by ? `made by ${by}` : 'made at the counter'),
    helpTitle: 'How to play', wordsTitle: 'What the words mean', wordsLede: 'Say them in this order: drink, milk, extras, sweetness, strength, ice, takeaway. Mix it up and Uncle will still understand.',
    how: [
      ['Move things like you would at a real stall.', 'Drag a pot over the cup and it tips. Move away and it stops. Miss, and it spills. The towel is there for that.'],
      ['DIY:', 'make anything. The sign lights up with what you’ve made.'],
      ['Pick a name:', 'choose a drink, then follow one clue at a time.'],
      ['Send it to a friend.', 'They can hold the cup to drink it, and tap the toast or eggs to eat them.'],
      ['In a hurry?', 'Tap anything and it does one measure by itself.'],
      ['Music:', 'tap the note at the top to turn it off or on. The speaker beside it silences everything.'],
      ['Background:', 'tap the picture button to lift the tiled wall and see your customers.'],
    ],
  },
};

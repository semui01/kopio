// 日本語. Same shape as en.js, see the notes there. Extra here: read, how each kopi word sounds, shown in the help list and on the card.
// The reading runs on into the note, 「ガウ」は…, or stops first when the note is a sentence of its own (stop: 「ユエンヤン・マイロ」。…).
// A native speaker is checking these. The lines they have corrected are kept word for word in tests/words.test.mjs.
const spoons = ['', 'スプーン1杯', 'スプーン2杯', 'スプーン3杯'];
const skip = (q) => ({ o: 'O はミルクなし、kosong は砂糖なし。', c: 'Kosong は砂糖なし。' })[q.none] || '';
const strength = (q) => ({ po: 'Po は薄め：', gau: 'Gau は濃いめ：', dilo: 'Di lo はお湯なし：' })[q.s.body] || '';

export default {
  code: 'ja', name: '日本語', locale: 'ja-JP',
  face: '"Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif', heavy: '"Kopio JP"',   // fonts: for sentences, after Rubik; for the sign and headings
  idle: 'シンガポールのコーヒー', second: false,

  words: {
    kopi: { read: 'コピ', mean: 'コーヒー', gloss: 'コーヒー。何も言わなければ、甘い練乳入り。' },
    teh: { read: 'テ', mean: '紅茶', gloss: '紅茶。何も言わなければ、甘い練乳入り。' },
    yuanyang: { read: 'ユエンヤン', mean: 'コーヒー＋紅茶', stop: true, gloss: 'コーヒーと紅茶を一杯に。', more: '名前はオシドリから。見た目のちがう二羽のペアだから。' },
    milo: { read: 'マイロ', mean: '麦芽ココア', gloss: '麦芽ココア。日本でもおなじみのミロ。', more: '年配の人は Tak Giu（ボールを蹴る）と呼ぶ。缶にサッカー選手の絵があったから。' },
    neslo: { read: 'ネスロ', mean: 'コーヒー＋ミロ', stop: true, gloss: 'コーヒーとミロを一杯に。', more: '半分ネスカフェ、半分ミロ。だから Neslo。' },
    tehmilo: { read: 'テ・マイロ', mean: '紅茶＋ミロ', stop: true, gloss: '紅茶とミロを一杯に。' },
    yymilo: { read: 'ユエンヤン・マイロ', mean: 'コーヒー＋紅茶＋ミロ', stop: true, gloss: 'コーヒーと紅茶にミロまで入れちゃった。なかなか大胆だね。' },
    o: { read: 'オー', mean: 'ミルクなし', gloss: '福建語で「黒」という意味。ミルクなし。' },
    c: { read: 'シー', mean: 'エバミルク', gloss: 'エバミルク（無糖練乳）。さらっと注げるほう。', more: 'C は昔のブランド、カーネーションの頭文字だと言う人が多い。' },
    dino: { read: 'ダイナソー', mean: 'アイス、粉の山', stop: true, gloss: 'アイスの上に、ミロの粉を山盛りに。' },
    halia: { read: 'ハリア', mean: 'しょうが', gloss: 'マレー語で「しょうが」という意味。' },
    guyou: { read: 'グーユー', mean: 'バター', gloss: '福建語で「バター」という意味。昔ながらの飲み方。' },
    tarik: { read: 'タリック', mean: '泡立て', gloss: 'マレー語で「引っぱる」という意味。高いところから注いで泡立てる。' },
    kosong: { read: 'コソン', mean: '砂糖なし', gloss: 'マレー語で「ゼロ」という意味。砂糖なし。' },
    siewdai: { read: 'シウダイ', mean: '甘さひかえめ', gloss: '甘さひかえめ。' },
    gahdai: { read: 'ガーダイ', mean: '甘さ多め', gloss: '甘さ多め。' },
    po: { read: 'ポー', mean: '薄め', gloss: '福建語で「薄い」という意味。お湯は多め。' },
    gau: { read: 'ガウ', mean: '濃いめ', gloss: '福建語で「濃い」という意味。お湯は少なめ。' },
    dilo: { read: 'ディロ', mean: 'お湯なし', gloss: '福建語で「まっすぐ落とす」という意味。ポットから直接、お湯は一滴もなし。' },
    peng: { read: 'ペン', mean: 'アイス', gloss: '福建語で「氷」という意味。氷入り。' },
    tapau: { read: 'タパオ', mean: '持ち帰り', gloss: 'お持ち帰り。' },
  },

  describe(s) {
    const brew = { neslo: 'コーヒー', tehmilo: '紅茶', yymilo: 'コーヒーと紅茶' }[s.base];
    if (brew) {   // Milo added to something: one sentence for what it is, then the rest in a few words
      const cold = s.peng || s.dino, rest = [s.milk === 'o' && 'ミルクなし', (s.milk !== 'milk' || s.sweet !== 'normal') && { kosong: '砂糖なし', siewdai: '甘さひかえめ', normal: '砂糖入り', gahdai: '甘さ多め' }[s.sweet], s.halia && 'しょうが入り', s.guyou && 'バター入り', s.dino && 'ミロの粉を山盛り', s.tapau && '持ち帰り'].filter(Boolean);
      const how = { normal: '', po: '薄めの', gau: cold ? '濃厚で' : '濃厚な', dilo: 'お湯なしの' }[s.body] + (cold ? '冷たい' : '');
      return `${{ milk: '練乳入りの', o: '', c: 'エバミルク入りの' }[s.milk]}${brew}にミロを${s.tarik ? '加えて泡立てた' : '加えた'}${how && '、' + how}一杯。${rest.length ? rest.join('、') + '。' : ''}`;
    }
    const base = { kopi: 'コーヒー', teh: '紅茶', yuanyang: 'コーヒーと紅茶', milo: 'ミロ' }[s.base], a = [{ milk: `練乳入りの${base}`, o: `${base}、ミルクなし`, c: `エバミルク入りの${base}` }[s.milk]];
    if (s.milk !== 'milk' || s.sweet !== 'normal') a.push({ kosong: '砂糖なし', siewdai: '甘さひかえめ', normal: '砂糖入り', gahdai: '甘さ多め' }[s.sweet]);
    if (s.halia) a.push('しょうが入り'); if (s.guyou) a.push('バター入り'); if (s.body !== 'normal') a.push({ po: '薄め', gau: '濃いめ', dilo: 'お湯なし' }[s.body]); if (s.tarik) a.push('泡立て');
    if (s.dino) a.push('アイス、ミロの粉を山盛り'); else if (s.peng) a.push('アイス'); if (s.tapau) a.push('持ち帰り'); return a.join('、') + '。';
  },

  clue: {
    vessel: ({ s }) => (s.tapau ? 'Ta pau は持ち帰り。飲みものが入って、指一本で持てるのは？' : s.dino ? 'Dinosaur（恐竜）はアイスで背が高い。どのグラス？' : s.peng ? 'Peng はアイス。氷の入る場所がいるね。どのグラス？' : 'Peng（アイス）でも ta pau（持ち帰り）でもない。ならホットだ。どのカップ？'),
    cond: ({ s }) => ({ siewdai: 'Siew dai は甘さひかえめ。とろっと甘いミルクをスプーン1杯だけ。', normal: 'O でも C でもない？なら、とろっと甘いミルクをスプーン2杯。', gahdai: 'Gah dai は甘さ多め。とろっと甘いミルクをスプーン3杯。' })[s.sweet],
    sugar: ({ s }) => (s.milk === 'o' ? 'O はミルクなし。' : 'C のミルクは最後。') + { siewdai: 'Siew dai は甘さひかえめ：白いのをスプーン1杯。', normal: 'まず甘さから：白いのをスプーン2杯。', gahdai: 'Gah dai は甘さ多め：白いのをスプーン3杯。' }[s.sweet],
    halia: () => 'Halia：ぴりっとして、土の中で育つもの。',
    milo: (q) => (q.malt ? (q.none ? `${skip(q)}茶色い粉だけ。` : '子どもたちが大好きな茶色い粉。') + strength(q) + `${spoons[q.mn]}。` : (q.none ? skip(q) : { neslo: 'Neslo はコーヒーとミロ。', tehmilo: 'これは紅茶とミロ。', yymilo: 'コーヒーと紅茶とミロ。' }[q.s.base]) + 'まず茶色い粉をスプーン1杯。'),
    brew: (q) => {
      if (q.pots.length === 2) return q.none ? `${skip(q)}まずコーヒーを半分、黒いほうを線まで。` : q.s.base === 'yuanyang' ? 'Yuan yang は半分コーヒー、半分紅茶。まず黒いほうを線まで。' : '次はコーヒー。黒いほうを線まで。';
      const what = { kopi: '次は黒いの。', neslo: '次はコーヒー、黒いの。', teh: '次は赤いの。', tehmilo: '次は紅茶、赤いの。' }[q.s.base], how = { po: '半分より少なく。', gau: '少しだけ余白を。', dilo: 'いっぱいまで。', normal: q.none ? '線で止める。' : '線で止める。だいたい3分の2。' }[q.s.body];
      return `${skip(q)}${what}${strength(q)}${how}`;
    },
    brew2: (q) => '次は紅茶を半分、赤いほう。' + (strength(q) ? strength(q) + { po: '同じ量だけ。', gau: '少しだけ余白を。', dilo: 'いっぱいまで。' }[q.s.body] : 'さっきと同じ量。'),
    water: ({ s, malt }) => (malt ? '粉を起こすのは、熱くて透明なもの。線まで。' : { po: '薄めだから、熱くて透明なのをたっぷり。線まで。', normal: 'このままだと濃すぎる。熱くて透明なのを線まで。', gau: '濃いめだったよね？熱くて透明なのは、ほんの少し。' }[s.body]),
    evap: () => 'いよいよ C：エバミルク、さらっとしたほう。ほんのひと注ぎ。',
    guyou: ({ s }) => `Gu you：金色で、とろける。そう、${{ kopi: 'コーヒー', teh: '紅茶', milo: 'ミロ' }[s.base] || 'カップ'}に入れる。`,
    stir: ({ s, n, mn }) => (mn ? '粉だらけ。よく混ぜて。' : s.milk === 'c' && !n ? 'ミルクが浮いたまま。よく混ぜて。' : '甘いのが底で寝てる。起こしてあげて。'),
    tarik: () => 'Tarik は「引っぱる」。マグにくんで、高く上げて、注ぐ。3回。',
    ice: ({ s }) => (s.dino ? '恐竜といえば氷河時代。大きくひとすくい。' : 'まだ熱い！Peng はアイス。'),
    dino: () => 'いよいよ恐竜：粉をもうひとさじ、氷の上に。混ぜないで！',
    tie: () => 'このままじゃ歩けない。口をしばって。',
    serve: () => 'いい感じ。トーストや卵をつけてもいいよ。できたらお客さんへ。',
  },
  hint: {
    vessel: ({ s }) => (s.tapau ? '赤いひものついたビニール袋。' : s.peng ? '背の高いグラス。ガラスマグでもOK。' : '花柄のカップ。ガラスマグでもOK。'),
    cond: ({ n }) => `練乳、サイチョウの絵の赤い缶。${spoons[n]}。`,
    sugar: ({ n }) => `砂糖、白いボウル。${spoons[n]}。`,
    halia: () => 'しょうが。何枚か入れて。',
    milo: ({ mn }) => `ミロ、サッカー猫の緑の缶。${spoons[mn]}。`,
    brew: ({ pots }) => (pots[0] === 'kopi' ? 'コーヒー、銀色のポット。線で止める。' : '紅茶、青いふちの白いポット。線で止める。'),
    brew2: () => '紅茶、青いふちの白いポット。',
    water: () => 'お湯、緑のやかん。線まで。',
    evap: () => 'エバミルク、カワウソの絵の青い缶。',
    guyou: () => 'バター。ひとかけ入れて。',
    stir: () => 'スプーンで、ぐるぐる混ぜて。',
    tarik: () => '銀色のマグ。下げてくんで、高く上げて注ぐ。',
    ice: () => '氷をひとすくい。',
    dino: () => 'もう一度ミロ、緑の缶。上にスプーン1杯。',
    tie: () => '赤いひもを上に引っぱって。',
    serve: () => '「お出しする」を押して。',
  },

  no: {
    haveOne: 'カップはもうあるよ。まずこれを仕上げて。', properCup: 'お客さんは店内で飲むよ。ちゃんとしたカップで。', walkOff: 'お客さんは持ち帰り。そのカップは返してもらわないと。', tooSmall: '小さすぎる。氷はどこに入れるの？', hotGlass: 'それはアイス用。熱いのを入れると、やけどするよ。', needVessel: 'まずは入れものがいるね。',
    oNoMilk: 'O はミルクなし。練乳は缶のままで。', thickNotC: 'それはとろっとしたほう。C はさらっとした、青い缶。', enoughMilk: (n) => `ミルクはもう十分。これ以上だと${n === 1 ? 'ふつうの甘さになる' : '甘すぎる'}。`,
    kosong: 'Kosong は砂糖なし！戻して。', milkSweet: 'いらないよ。練乳がもう甘い。', enoughSugar: '砂糖はもう十分。',
    o: 'O はミルクなし。', evapForC: 'それは C 用。これには、とろっとした練乳を。', evapEnough: 'ミルクはもう十分。', evapLast: 'まだだよ。このミルクは最後。',
    noMilo: (name) => `これにミロは入らない。注文は ${name}。`, hillLast: 'まだだよ。粉の山は最後。', miloEnough: 'ミロはもう十分。', waitMilo: '待って。ミロの前に入れるものがある。',
    thatsKopi: (name) => `それはコーヒー。注文は ${name}。`, kopiEnough: 'コーヒーはもう十分。', waitKopi: '待って。コーヒーの前に入れるものがある。',
    thatsTeh: (name) => `それは紅茶。注文は ${name}。`, coffeeFirst: '先にコーヒー、それから紅茶。', tehEnough: '紅茶はもう十分。', waitTeh: '待って。紅茶の前に入れるものがある。',
    noWater: 'Di lo はお湯なし！一滴もだめ。', waterAfter: (first) => `お湯は${{ kopi: 'コーヒー', teh: '紅茶', milo: '粉' }[first]}のあと。`, waterEnough: 'お湯はもう十分。',
    iceEnd: 'まだだよ。氷は最後。', notIced: 'Peng（アイス）とは言ってない。これはホット。',
    oneSlab: 'ひとかけで十分。', butterTop: 'まだだよ。バターは最後にのせる。', noButter: 'バターは gu you のとき。注文にないよ。', gingerEnough: 'しょうがはもう十分。', notYet: 'まだだよ。', noGinger: 'しょうがは halia のとき。注文にないよ。',
    nothingYet: 'まだ混ぜるものがないよ。', nothingToStir: '混ぜるものは入ってないよ。', dontStir: '恐竜は混ぜないで。粉の山が沈んじゃう。', stirred: 'もう混ざってる。これ以上やると穴があくよ。', finishFirst: 'まだだよ。先に全部入れて。',
    pullEnough: 'もう十分、引っぱった。', pullLater: 'まだだよ。飲みものができてから。', noPull: 'Tarik（泡立て）とは言ってない。いらないよ。', notThat: 'それじゃないよ。',
  },

  say: {
    setting: '開店準備中…', cantOpen: 'お店を開けられなかった。通信を確認して、もう一度開いて。', pouring: '注いでいます…',
    firstBrew: 'まずいれよう。布フィルターを3回、上げて下げて。', orderBrew: '注文だよ！まずいれよう。布フィルターを3回、上げて下げて。', bitMore: 'もう少し。線まで。', keepGoing: 'その調子。上げて、下げて。', brewFirst: '先にいれよう。布のフィルターを上げ下げして。', hintBrew: 'フィルターを上に引いて、下ろす。緑のボタンでもOK。',
    dips: ['', '1回。あと2回。', 'いい香り。あと1回。', 'これこれ。'],
    takeCup: '次はカップ。どれでもいいよ。', needCup: '先にカップを。', upToYou: 'ミルクから？砂糖から？いきなりポット？お好きにどうぞ。',
    placed: { cup: '定番の花柄カップ。さあ、何か入れて。', classic: '昔ながらの、ぽってり厚手のカップ。さあ、何か入れて。', mug: 'ガラスマグ、中がよく見える。さあ、何か入れて。', tall: '背の高いグラスはアイス用。さあ、何か入れて。', bag: 'Ta pau は持ち帰り。入れたら、ひもを引いてしばって。' },
    spoons: ['', '1杯。今は siew dai（甘さひかえめ）。', '2杯。これがふつうの甘さ。', '3杯。Gah dai、甘さ多め。甘党だね？', '4杯！アリまで並びはじめるよ。'],
    milo: ['', 'ミロを1杯。', 'ミロを2杯。次はお湯だね。', '3杯。Gau、濃いめ。', 'いっそ缶ごと入れちゃう？'],
    word: (en, w) => `「${w.read}」${w.stop ? '。' : 'は'}${w.gloss}`, mixed: 'よく混ざった。チリン、チリン。', tied: 'しばった。指にかけて、いってらっしゃい。', normalNow: 'ふつうの濃さになった。これは何も言わなくていい。', oDrops: '練乳が入ったから、O は消える。',
    isTied: 'もうしばってある。何も入らないよ。', drinkFirst: '先に飲みものを入れて。', permit: 'これ以上高くするなら、建築許可がいるよ。', pullLater: '先に飲みものを作ってから、引っぱる。',
    stopFull: 'ストップ！もういっぱい。', stop: 'ストップ、ストップ！もう十分。', spilled: 'あーあ、こぼれた。ふきんは棚にあるよ。',
    full: 'もういっぱい！あふれてるよ。', stillFull: 'あーあ、まだいっぱい！ふきんを使って。', noRoom: (what, again) => `${again ? 'まだ' : 'もう'}いっぱい！${what}は入らない。`, pushed: (what) => `まだいっぱい！${what}の分だけあふれた。`,
    things: { kopi: 'コーヒー', teh: '紅茶', water: 'お湯', evap: 'エバミルク', condensed: '練乳', milo: 'ミロ', ice: '氷', more: 'これ以上' },
    higher: 'もっと高く！マグを上げて、落とす。', pulls: ['', '1回。泡を見て。もう1回。', '2回。これぞ tarik。', '3回。ふわふわの泡。'],
    food: { toast: 'カヤトースト。これで朝ごはん。', eggs: '半熟卵に、黒しょうゆと白こしょう。正解。' }, addFood: 'いい感じ！トーストや卵をつけるか、「お出しする」を押して。',
    orderUp: 'できあがり！', served: 'お出ししました！カウンターはきれいに。次のカップをどうぞ。',
    seated: '窓ぎわの席だよ。ごゆっくり。', lifted: 'ほら、お客さんが待ってるよ。', shut: 'タイルの壁に戻ったよ。静かだね。',
    yours: (name) => `あなたの ${name}。`, from: (by, name) => `${by ? `${by} さん` : '友だち'}から ${name} が届いたよ。`, holdCup: 'カップを長押しで飲める。', tapFood: { toast: 'トーストはタップ。', eggs: '卵はタップ。', both: '食べものはタップ。' },
    cold: '冷たい！この暑さにぴったり。', hot: '気をつけて、まだ熱いよ。', shiok: 'Shiok（シオッ）！「最高！」って意味。', onlyIce: '飲みほした。残りは氷だけ。次は食べもの。', dry: '一滴も残ってない。次は食べもの。',
    toast: { 4: 'サクッ！緑のジャムはカヤ。ココナッツと卵とパンダンの葉。', 3: '冷たいバターに、熱いトースト。最高。', 1: 'あとひと口。', 0: 'トースト完食。パンくずは数えない。' }, eggs: { 3: '半熟卵に、黒しょうゆと白こしょう。', 2: 'お皿から直接飲む人もいるよ。', 0: '卵、完食。' },
    card: (by) => `${by ? `${by} さん` : '友だち'}からカードが届いてるよ。手に取ってみて。`,
    allGoneMine: '全部なくなった。Shiok！もう1杯？', allGone: (by) => `全部なくなった。Shiok！${by ? `${by} さんに` : ''}お返しする？`,
  },

  ui: {
    modes: 'どうやって遊ぶ？', diy: '自由に作る', order: '注文', drinkSoFar: 'いまの一杯', counter: 'カウンター', shelves: '棚', again: '捨てて、最初から', yourDrink: 'あなたの飲みもの', close: '閉じる', language: '言語',
    viewName: '背景', view: (open) => (open ? '背景：お店の中。押すとタイルの壁に戻る。' : '背景：タイルの壁。押すとお客さんが見える。'),
    viewTable: (open) => (open ? '背景：窓の外の街。押すとタイルの壁に戻る。' : '背景：タイルの壁。押すと窓の外が見える。'),
    musicName: '音楽', soundName: '音',
    music: (on) => `音楽は${on ? 'オン' : 'オフ'}。押すと${on ? 'オフ' : 'オン'}。`, sound: (on) => `音は${on ? 'オン' : 'オフ'}。押すと${on ? 'オフ' : 'オン'}。`, helpLabel: '遊び方と、言葉の意味',
    hint: 'ヒント', serve: 'お出しする', tie: '袋をしばる', brew: { kopi: 'コーヒーをいれる', teh: '紅茶をいれる' },
    stopHere: 'ここまで', fullMark: '満杯', marks: { po: '薄め', normal: 'ふつう', gau: '濃いめ', dilo: 'お湯なし' },
    tabs: { cups: 'カップ', milk: 'ミルク', pots: '飲みもの', extra: '追加', finish: '混ぜる', sides: '食べもの' },
    items: { cup: 'コピ\u200bカップ', classic: 'レトロ\u200bカップ', mug: 'ガラス\u200bマグ', tall: 'トール\u200bグラス', bag: '持ち帰り\u200b袋', condensed: '練乳', evap: 'エバ\u200bミルク', sugar: '砂糖', kopi: 'Kopi コーヒー', teh: 'Teh 紅茶', milo: 'Milo ミロ', water: 'お湯', ice: '氷', butter: 'バター', ginger: 'しょうが', spoon: 'スプーン', jug: '泡立て\u200bマグ', towel: 'ふきん', toast: 'カヤ\u200bトースト', eggs: '半熟卵' },   // \u200b marks where a tag may break onto a second line
    itemHelp: (name) => `${name}。ドラッグして使うか、押すと1回分入る。`,
    drink: '長押しで飲む', biteToast: 'トースト', eatEggs: '半熟卵', makeBack: (by) => (by ? `${by} さんにお返し` : 'お返しを作る'), another: 'もう1杯作る', own: '自分で作る', info: '中身は？',
    menuTitle: '注文をえらぶ', menuLede: '選んでも、いつもの言い方で打っても、自分で組み立ててもOK。あとはヒントどおりに作るだけ。言葉を知らなくても、全部に日本語つき。', sayIt: '注文する言い方で打つ', sample: 'kopi c peng、アイスコーヒー', called: 'よく聞く注文', build: (n) => `自分で組み立てる（全${n}通り）`, make: 'これを作る', any: 'おまかせ',
    unknown: (w) => `「${w}」はわからないけど、あとは聞きとれたよ。`, startWith: 'まず kopi（コーヒー）、teh（紅茶）、Milo（ミロ）のどれか。',
    rows: { base: '飲みもの', milk: 'ミルク', sweet: '甘さ', body: '濃さ', extra: '追加' }, justName: ['名前だけ', '練乳入り'], normalSweet: ['何も言わない', 'ふつうの甘さ'], normalBody: ['何も言わない', 'ふつうの濃さ'],
    cardWords: 'カードにひとこと', cardBlank: 'この一杯を、あなたに。', forYou: 'あなたへ', cardBy: (by) => (by ? `${by} より` : '友だちより'), cardHelp: (by) => `${by ? `${by} さん` : '友だち'}からのカード。手に取って読んでね。`, putBack: 'テーブルに戻す',
    holdSave: '画像を長押しすると保存できます。', sign: '名前を入れる', yourName: 'あなたの名前', share: '共有', copy: 'リンクをコピー', copied: 'コピーした', copyFailed: 'コピーできない', save: '画像を保存', taste: '自分で飲む', makeThis: 'これを作る',
    perfect: 'ミスひとつなし。おじさんがスカウトしたいって。', fine: 'いいね。お客さんも満足。', wobbly: '少し寄り道したけど、飲みものは正解。', youMade: 'おじさんいわく、これは', friendMade: (by) => `${by ? `${by} さん` : '友だち'}からの`,
    firstDone: (left) => `最初の1杯、完成。残りはたったの${left}通り。`, tally: (k, all) => `これまでに${k}通り。全部で${all}通り。`,
    foods: { toast: 'カヤトースト', eggs: '半熟卵' }, and: 'と', message: (name, what, food) => `${name}（${what.replace(/。$/, '')}）をいれたよ。${food ? `${food}つき。` : ''}飲みに来て：`,
    poster: (name) => `${name} のポスター`, madeBy: (by) => (by ? `${by} 作` : 'カウンターにて'),
    helpTitle: '遊び方', wordsTitle: '言葉の意味', wordsLede: '言う順番は、飲みもの、ミルク、追加、甘さ、濃さ、氷、持ち帰り。順番がちがっても、おじさんには通じるよ。',
    how: [
      ['本物の屋台のように、手を動かして。', 'ポットをカップの上に運ぶと注がれて、離すと止まる。外すとこぼれる。ふきんはそのため。'],
      ['自由に作る：', '何を作ってもOK。できたものの名前が看板に光る。'],
      ['注文：', '飲みものを選んで、ヒントをひとつずつ。'],
      ['友だちに送る。', '友だちはカップを長押しで飲めて、トーストや卵はタップで食べられる。'],
      ['お急ぎなら、', 'タップするだけで、1回分入る。'],
      ['音楽：', '上の音符でオンとオフ。となりのスピーカーは、全部を消音。'],
      ['背景：', '絵のボタンを押すとタイルの壁が上がって、お客さんが見える。'],
    ],
  },
};

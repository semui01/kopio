// 中文 (Simplified, the way it is said in Singapore: 炼奶, 淡奶, 牛油, 打包, 安哥). Same shape as en.js, see the notes there.
const spoons = ['', '一勺', '两勺', '三勺'];
const skip = (q) => ({ o: 'O：不加奶。Kosong：无糖。', c: 'Kosong 就是无糖。' })[q.none] || '';
const strength = (q) => (q.none ? { po: 'Po：淡，', gau: 'Gau：浓，', dilo: 'Di lo：不加水，' } : { po: 'Po 就是淡：', gau: 'Gau 就是浓：', dilo: 'Di lo 就是不加水：' })[q.s.body] || '';

export default {
  code: 'zh', name: '中文', locale: 'zh-SG',
  face: '"PingFang SC", "Noto Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif', heavy: '"Kopio Han"',   // fonts: for sentences, after Rubik; for the sign and headings
  idle: '新加坡咖啡', second: false,

  words: {
    kopi: { mean: '咖啡', gloss: '咖啡。没有特别说，就会加甜甜的炼奶。' },
    teh: { mean: '茶', gloss: '茶。没有特别说，就会加甜甜的炼奶。' },
    yuanyang: { mean: '咖啡加茶', gloss: '咖啡和茶，混在一杯。', more: '名字来自鸳鸯，长得不太一样的一对。' },
    milo: { mean: '巧克力麦芽', gloss: '巧克力麦芽饮料，中文叫美禄。', more: '老一辈叫它 Tak Giu，就是“踢球”，因为罐子上画着足球员。' },
    neslo: { mean: '咖啡加美禄', gloss: '咖啡和美禄，混在一杯。', more: '一半 Nescafé，一半 Milo，名字就是这样来的。' },
    tehmilo: { mean: '茶加美禄', gloss: '茶和美禄，混在一杯。' },
    yymilo: { mean: '咖啡、茶加美禄', gloss: '咖啡、茶和美禄，全部混在一杯。勇敢。' },
    o: { mean: '不加奶', gloss: '福建话的“乌”，就是黑。不加奶。' },
    c: { mean: '加淡奶', gloss: '加淡奶，稀稀的、可以倒的那种。', more: '很多人说 C 就是 Carnation，以前那个淡奶牌子。' },
    dino: { mean: '加冰，撒粉', gloss: '加冰，上面再堆一座美禄粉小山。' },
    halia: { mean: '加姜', gloss: '马来话的“姜”。' },
    guyou: { mean: '加牛油', gloss: '福建话的“牛油”，也叫黄油。老一辈的喝法。' },
    tarik: { mean: '拉出泡沫', gloss: '马来话的“拉”。从高处倒下来，拉出泡沫。' },
    kosong: { mean: '无糖', gloss: '马来话的“零”。不加糖。' },
    siewdai: { mean: '少甜', gloss: '不要那么甜。' },
    gahdai: { mean: '加甜', gloss: '要更甜。' },
    po: { mean: '淡', gloss: '福建话的“薄”。水多一点。' },
    gau: { mean: '浓', gloss: '福建话的“厚”。水少一点。' },
    dilo: { mean: '不加水', gloss: '福建话的“直落”：从壶里直接倒，一滴水也不加。' },
    peng: { mean: '加冰', gloss: '福建话的“冰”。加冰块。' },
    tapau: { mean: '打包', gloss: '打包带走。' },
  },

  describe(s) {
    const base = { kopi: '咖啡', teh: '茶', yuanyang: '咖啡混茶', milo: '美禄', neslo: '咖啡混美禄', tehmilo: '茶混美禄', yymilo: '咖啡、茶混美禄' }[s.base], a = [base + { milk: '加炼奶', o: '，不加奶', c: '加淡奶' }[s.milk]];
    if (s.milk !== 'milk' || s.sweet !== 'normal') a.push({ kosong: '无糖', siewdai: '少甜', normal: '加糖', gahdai: '加甜' }[s.sweet]);
    if (s.halia) a.push('加姜'); if (s.guyou) a.push('加牛油'); if (s.body !== 'normal') a.push({ po: '淡', gau: '浓', dilo: '不加水' }[s.body]); if (s.tarik) a.push('拉出泡沫');
    if (s.dino) a.push('加冰，上面再撒美禄粉'); else if (s.peng) a.push('加冰'); if (s.tapau) a.push('打包'); return a.join('，') + '。';
  },

  clue: {
    vessel: ({ s }) => (s.tapau ? 'Ta pau 就是打包。什么东西能装饮料，还能挂在一根手指上？' : s.dino ? 'Dinosaur（恐龙）又冰又高。用哪个杯子？' : s.peng ? 'Peng 就是加冰，冰块要有地方放。用哪个杯子？' : '没说 peng（加冰），也没说 ta pau（打包），那就是热的。用哪个杯子？'),
    cond: ({ s }) => ({ siewdai: 'Siew dai 就是少甜。又浓又黏的甜奶，一勺就好。', normal: '没说 O，也没说 C？那就是又浓又黏的甜奶。两勺。', gahdai: 'Gah dai 就是加甜。又浓又黏的甜奶，三勺。' })[s.sweet],
    sugar: ({ s }) => (s.milk === 'o' ? 'O 就是不加奶。' : 'C 的奶最后才放。') + { siewdai: 'Siew dai：少甜，一勺白白的。', normal: '先放甜的：两勺白白的。', gahdai: 'Gah dai：加甜，三勺白白的。' }[s.sweet],
    halia: () => 'Halia：有点辣，长在泥土里。',
    milo: (q) => (q.malt ? (q.none ? `${skip(q)}只要棕色的粉。` : '每个小学生都爱的棕色粉。') + strength(q) + `${spoons[q.mn]}。` : (q.none ? skip(q) : { neslo: 'Neslo 是咖啡混美禄。', tehmilo: '这杯是茶混美禄。', yymilo: '咖啡、茶混美禄。' }[q.s.base]) + '先放一勺棕色的粉。'),
    brew: (q) => {
      if (q.pots.length === 2) return q.none ? `${skip(q)}先倒咖啡那一半：黑的，到线为止。` : q.s.base === 'yuanyang' ? 'Yuan yang：一半咖啡，一半茶。先倒黑的，到线为止。' : '轮到咖啡：黑的那个，到线为止。';
      const what = { kopi: '现在倒黑的。', neslo: '现在倒咖啡，黑的。', teh: '现在倒红的。', tehmilo: '现在倒茶，红的。' }[q.s.base], how = { po: '不到一半。', gau: '留一点点空位。', dilo: '倒到满。', normal: q.none ? '到线为止。' : '到线为止，大约三分之二。' }[q.s.body];
      return `${skip(q)}${what}${strength(q)}${how}`;
    },
    brew2: (q) => '再倒茶那一半，红的。' + (strength(q) ? strength(q) + { po: '一样多就好。', gau: '留一点点空位。', dilo: '倒到满。' }[q.s.body] : '跟刚才一样多。'),
    water: ({ s, malt }) => (malt ? '用又热又透明的东西把粉冲开，加到线。' : { po: '要淡，就多加又热又透明的东西，加到线。', normal: '这样太浓了。加又热又透明的东西，加到线。', gau: '记得要浓？又热又透明的，加一点点就好。' }[s.body]),
    evap: () => '轮到 C 了：淡奶，稀稀的那种。倒一小下就好。',
    guyou: ({ s }) => `Gu you：金黄色，会融化。没错，就是放进${{ kopi: '咖啡', teh: '茶', milo: '美禄' }[s.base] || '杯子'}里。`,
    stir: ({ s, n, mn }) => (mn ? '到处都是粉，把它搅匀。' : s.milk === 'c' && !n ? '奶还浮在上面，把它搅匀。' : '甜的都睡在杯底，把它叫醒。'),
    tarik: () => 'Tarik 就是拉。钢杯装满，举得高高的，倒下来。三次。',
    ice: ({ s }) => (s.dino ? '恐龙住在冰河时代。来一大勺。' : '还很烫！Peng 就是加冰。'),
    dino: () => '恐龙来了：再舀一勺粉，堆在冰上。不要搅！',
    tie: () => '这样怎么走路？把口绑起来。',
    serve: () => '看起来对了。想加吐司或鸡蛋也可以，然后叫客人。',
  },
  hint: {
    vessel: ({ s }) => (s.tapau ? '有红绳子的塑料袋。' : s.peng ? '高玻璃杯。矮的玻璃杯也可以。' : '有花的咖啡杯。玻璃杯也可以。'),
    cond: ({ n }) => `炼奶，画着犀鸟的红罐子。${spoons[n]}。`,
    sugar: ({ n }) => `糖，白色的碗。${spoons[n]}。`,
    halia: () => '姜。放几片进去。',
    milo: ({ mn }) => `美禄，画着踢球小猫的绿罐子。${spoons[mn]}。`,
    brew: ({ pots }) => (pots[0] === 'kopi' ? '咖啡，不锈钢的壶。到线就停。' : '茶，蓝边的白壶。到线就停。'),
    brew2: () => '茶，蓝边的白壶。',
    water: () => '热水，绿色的水壶。加到线。',
    evap: () => '淡奶，画着水獭的蓝罐子。',
    guyou: () => '牛油。放一块进去。',
    stir: () => '拿茶匙，一圈一圈地搅。',
    tarik: () => '不锈钢杯。放低装满，举高再倒。',
    ice: () => '一勺冰块。',
    dino: () => '还是美禄，绿罐子。上面放一勺。',
    tie: () => '把红绳子往上拉。',
    serve: () => '按“端给客人”。',
  },

  no: {
    haveOne: '已经有杯子了。先把这杯做完。', properCup: '客人就坐在那里。给他们好好的杯子。', walkOff: '客人要带走，这个杯子可是要还的。', tooSmall: '太小了。冰块要放哪里？', hotGlass: '那个是装冰饮的，热的会烫手。', needVessel: '要先有东西来装。',
    oNoMilk: 'O 就是不加奶。炼奶留在罐子里。', thickNotC: '那个是浓的。C 是稀的，蓝罐子。', enoughMilk: (n) => `奶够了。再加就${n === 1 ? '变成正常甜了' : '太甜了'}。`,
    kosong: 'Kosong 就是无糖！放回去。', milkSweet: '不用。炼奶本来就甜。', enoughSugar: '糖够了。',
    o: 'O 就是不加奶。', evapForC: '那个是给 C 用的。这杯要浓的炼奶。', evapEnough: '奶够了。', evapLast: '还没到。这个奶最后才放。',
    noMilo: (name) => `这杯没有美禄。客人点的是 ${name}。`, hillLast: '还没到。粉山最后才堆。', miloEnough: '美禄够了。', waitMilo: '等一下。放美禄之前，还有别的。',
    thatsKopi: (name) => `那是咖啡。客人点的是 ${name}。`, kopiEnough: '咖啡够了。', waitKopi: '等一下。倒咖啡之前，还有别的。',
    thatsTeh: (name) => `那是茶。客人点的是 ${name}。`, coffeeFirst: '先倒咖啡，再倒茶。', tehEnough: '茶够了。', waitTeh: '等一下。倒茶之前，还有别的。',
    noWater: 'Di lo 就是不加水！一滴也不行。', waterAfter: (first) => `先放${{ kopi: '咖啡', teh: '茶', milo: '粉' }[first]}，再加水。`, waterEnough: '水够了。',
    iceEnd: '还没到。冰块最后才放。', notIced: '没人说 peng（加冰）。这杯是热的。',
    oneSlab: '一块就够了。', butterTop: '还没到。牛油最后放在上面。', noButter: '点 gu you 才放牛油。客人没说。', gingerEnough: '姜够了。', notYet: '还没到。', noGinger: '点 halia 才放姜。客人没说。',
    nothingYet: '还没有东西可以搅。', nothingToStir: '里面没有要搅的。', dontStir: '恐龙不能搅，粉山会沉下去。', stirred: '已经搅匀了。再搅就要穿洞了。', finishFirst: '还没到。先把东西放齐。',
    pullEnough: '拉够了。', pullLater: '还没到。先做好饮料，再来拉。', noPull: '客人没说 tarik（拉）。不用。', notThat: '不是那个。',
  },

  say: {
    setting: '正在开摊…', cantOpen: '摊子开不了。看看网络，再重新打开。', pouring: '正在倒…',
    firstBrew: '先冲泡：把布袋上下拉三次。', orderBrew: '有人点单了！先冲泡：把布袋上下拉三次。', bitMore: '再加一点，加到线为止。', keepGoing: '继续。上，下。', brewFirst: '先冲泡。把布袋上下拉。', hintBrew: '把布袋往上拉，再放下去。也可以按绿色的按钮。',
    dips: ['', '一次了。还有两次。', '好香。再一次。', '就是这个味道。'],
    takeCup: '现在拿个杯子，哪个都行。', needCup: '先拿个杯子。', upToYou: '先放奶、先放糖，还是直接倒？随你。',
    placed: { cup: '兰花杯。现在放点东西进去。', classic: '老咖啡店的厚瓷杯，很有古早味。现在放点东西进去。', mug: '玻璃杯，里面看得清清楚楚。现在放点东西进去。', tall: '高玻璃杯，是做冰饮的。现在放点东西进去。', bag: 'Ta pau 就是打包。装好了，拉绳子绑起来。' },
    spoons: ['', '一勺。现在是 siew dai（少甜）。', '两勺。这就是正常甜。', '三勺。Gah dai，加甜。这么爱甜啊？', '四勺！连蚂蚁都来排队了。'],
    milo: ['', '一勺美禄。', '两勺美禄。现在要加热水。', '三勺。Gau：浓。', '整罐倒进去也可以啦。'],
    word: (en, w) => `${en}：${w.gloss}`, mixed: '搅匀了。叮，叮，叮。', tied: '绑好了。挂在手指上就可以走。', normalNow: '现在是正常浓度，不用特别说。', oDrops: '加了炼奶，就不叫 O 了。',
    isTied: '已经绑好了，放不进去了。', drinkFirst: '先装饮料。', permit: '再高就要申请建筑准证了。', pullLater: '先做好饮料，再来拉。',
    stopFull: '停！满了。', stop: '停停停！够了。', spilled: '哎哟，洒出来了。毛巾在架子上。',
    full: '已经满了！溢出来了。', stillFull: '哎哟，还是满的！用毛巾擦吧。', noRoom: (what, again) => `${again ? '还是满的' : '已经满了'}！${what}放不下。`, pushed: (what) => `还是满的！${what}把饮料挤出来了。`,
    things: { kopi: '咖啡', teh: '茶', water: '热水', evap: '淡奶', condensed: '炼奶', milo: '美禄', ice: '冰块', more: '别的' },
    higher: '再高一点！举起来，让它流下来。', pulls: ['', '拉一次。看那些泡泡。再来。', '两次。这才是 tarik。', '三次。泡沫真漂亮。'],
    food: { toast: '咖椰吐司。这才叫早餐。', eggs: '半生熟蛋，加黑酱油和白胡椒。正确。' }, addFood: '看起来不错！可以加吐司或鸡蛋，或者按“端给客人”。',
    orderUp: '好了！', served: '端出去了！柜台收拾干净了。拿个杯子做下一杯。',
    seated: '靠窗的位子。慢慢喝。', lifted: '看到了吧，客人都在等。', shut: '换回瓷砖墙。安静多了。',
    yours: (name) => `你的 ${name}。`, from: (by, name) => `${by ? by + ' ' : '朋友'}请你喝 ${name}。`, holdCup: '按住杯子就能喝。', tapFood: { toast: '点吐司，咬一口。', eggs: '点鸡蛋，吃一口。', both: '点吃的，咬一口。' },
    cold: '好冰！这种天气就要喝这个。', hot: '小心，还很烫。', shiok: 'Shiok！就是超级爽的意思。', onlyIce: '喝完了，只剩冰块。轮到吃的了。', dry: '一滴不剩。轮到吃的了。',
    toast: { 4: '咔嚓！绿色的酱是咖椰：椰浆、鸡蛋和班兰叶。', 3: '冰牛油配热吐司，最棒。', 1: '再一口。', 0: '吐司吃完了。面包屑不算。' }, eggs: { 3: '半生熟蛋，加了黑酱油和白胡椒。', 2: '有人直接端起来喝。', 0: '鸡蛋吃完了。' },
    card: (by) => `${by ? by + ' ' : '朋友'}留了张卡片给你。拿起来看看。`,
    allGoneMine: '全部吃完喝完。Shiok！再来一杯？', allGone: (by) => `全部吃完喝完。Shiok！${by ? `回请 ${by} 一杯` : '回请一杯'}？`,
  },

  ui: {
    modes: '想怎么玩？', diy: '自己调', order: '点单', drinkSoFar: '目前这一杯', counter: '柜台', shelves: '架子', again: '倒掉，重新来过', yourDrink: '你的饮料', close: '关闭', language: '语言',
    viewName: '背景', view: (open) => (open ? '背景：咖啡店。按一下换回瓷砖墙。' : '背景：瓷砖墙。按一下就能看到客人。'),
    viewTable: (open) => (open ? '背景：窗外的街景。按一下换回瓷砖墙。' : '背景：瓷砖墙。按一下看看窗外。'),
    musicName: '音乐', soundName: '声音',
    music: (on) => `音乐${on ? '开着' : '关着'}。按一下${on ? '关掉' : '打开'}。`, sound: (on) => `声音${on ? '开着' : '关着'}。按一下${on ? '关掉' : '打开'}。`, helpLabel: '怎么玩，还有词语的意思',
    hint: '提示', serve: '端给客人', tie: '绑袋子', brew: { kopi: '泡咖啡', teh: '泡茶' },
    stopHere: '到这里', fullMark: '满', marks: { po: '淡', normal: '正常', gau: '浓', dilo: '不加水' },
    tabs: { cups: '杯子', milk: '奶', pots: '饮料', extra: '加料', finish: '搅拌', sides: '吃的' },
    items: { cup: '咖啡杯', classic: '古早杯', mug: '玻璃杯', tall: '高玻璃杯', bag: '打包袋', condensed: '炼奶', evap: '淡奶', sugar: '糖', kopi: 'Kopi 咖啡', teh: 'Teh 茶', milo: 'Milo 美禄', water: '热水', ice: '冰块', butter: '牛油', ginger: '姜', spoon: '茶匙', jug: '拉茶杯', towel: '毛巾', toast: '咖椰吐司', eggs: '半生熟蛋' },
    itemHelp: (name) => `${name}。拖过来用，或者按一下，自动放一份。`,
    drink: '按住喝', biteToast: '咬吐司', eatEggs: '吃鸡蛋', makeBack: (by) => (by ? `回请 ${by} 一杯` : '回请一杯'), another: '再做一杯', own: '自己做一杯', info: '里面有什么？',
    menuTitle: '点一杯', menuLede: '选一杯，照你平时的叫法打，或者自己配。然后跟着提示做。不懂行话也没关系，全部都有中文。', sayIt: '照你平时的叫法打', sample: 'kopi c peng，或 咖啡 少甜 冰', called: '大家常点的', build: (n) => `或者自己配，一共 ${n} 种`, make: '做这杯', any: '随便来一杯',
    unknown: (w) => `安哥没听过“${w}”，其他的都听懂了。`, startWith: '先说 kopi（咖啡）、teh（茶）或 Milo（美禄）。',
    rows: { base: '饮料', milk: '奶', sweet: '甜度', body: '浓度', extra: '其他' }, justName: ['只说名字', '加炼奶'], normalSweet: ['什么都不说', '正常甜'], normalBody: ['什么都不说', '正常浓度'],
    cardWords: '在卡片上写几句', cardBlank: '这杯是给你的。', forYou: '给你', cardBy: (by) => (by ? `来自 ${by}` : '来自朋友'), cardHelp: (by) => `${by ? by + ' ' : '朋友'}给你的卡片。拿起来看看。`, putBack: '放回桌上',
    holdSave: '长按图片就能保存。', sign: '写上你的名字', yourName: '你的名字', share: '分享', copy: '复制链接', copied: '已复制', copyFailed: '复制失败', save: '保存图片', taste: '自己喝掉', makeThis: '做这杯',
    perfect: '一个错都没有。安哥想请你来上班。', fine: '可以。客人很满意。', wobbly: '绕了一点路，不过饮料是对的。', youMade: '安哥说，你做的是', friendMade: (by) => `${by ? by + ' ' : '朋友'}请你喝`,
    firstDone: (left) => `第一杯完成。只剩 ${left} 种了。`, tally: (k, all) => `你已经做过 ${k} 种，一共有 ${all} 种。`,
    foods: { toast: '咖椰吐司', eggs: '半生熟蛋' }, and: '和', message: (name, what, food) => `请你喝一杯 ${name}（${what.replace(/。$/, '')}）${food ? `，还有${food}` : ''}。快来喝：`,
    poster: (name) => `${name} 的海报`, madeBy: (by) => (by ? `${by} 做的` : '柜台现做'),
    helpTitle: '怎么玩', wordsTitle: '这些词是什么意思', wordsLede: '点的时候，照这个顺序说：饮料、奶、加料、甜度、浓度、冰、打包。说乱了，安哥也听得懂。',
    how: [
      ['就像在真的咖啡摊一样动手。', '把壶拖到杯子上面，它就会倒；移开就停。没对准会洒出来，毛巾就是用来擦的。'],
      ['自己调：', '做什么都行。招牌会亮出你做的是什么。'],
      ['点单：', '选一杯，跟着提示一步一步做。'],
      ['送给朋友。', '朋友按住杯子就能喝，点一下吐司或鸡蛋就能吃。'],
      ['赶时间？', '点一下任何东西，它会自动放一份。'],
      ['音乐：', '点上面的音符，可以关掉或打开。旁边的喇叭会让全部静音。'],
      ['背景：', '点图片按钮，把瓷砖墙拉上去，就能看到客人。'],
    ],
  },
};

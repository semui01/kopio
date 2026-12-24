// Prints the Chinese or Japanese characters the sign and the headings need, for cutting the heavy fonts down to size (see README).   usage: node art/glyphs.mjs zh|ja
import { TOKENS } from '../js/lingo.js'; import { PACKS } from '../js/speak.js';
const W = PACKS[process.argv[2]], text = [W.idle, W.ui.menuTitle, W.ui.helpTitle, W.ui.wordsTitle, ...Object.values(W.words).map((w) => w.mean)]; if (W.code === 'zh') text.push('新加坡咖啡', '文', ...Object.values(TOKENS).map((t) => t.zh));
console.log([...new Set(text.join(''))].sort().join(''));

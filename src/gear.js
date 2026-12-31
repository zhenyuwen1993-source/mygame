'use strict';
/* ============================================================ 位面、防具套装、异界武器。加新装备只改这里 ============================================================ */
const WORLD = {
  ember: { n: '灰烬荒原', y: '旧历 412 年 · 开放世界', d: '骸骨遍地的荒原，地牢入口藏在各处。击败五方领主，解开祭坛封印。', c: 0xff9a3a, ic: 'sw3', lv: n => `第 ${n} 层`, sd: 0 },
  cyber: { n: '霓虹 3027', y: '公元 3027 年 · 开放世界', d: '一整座永夜巨城。穿街过巷，闯进封锁区，最后强攻城市中枢。', c: 0x38e8ff, ic: 'cy7', lv: n => `第 ${n} 城区`, sd: 104729 },
  xian: { n: '九州仙域', y: '修仙界 · 开放世界', d: '一整片可以自由行走的山河。御剑飞行，闯秘境，斩五方妖王，登台渡劫破境。', c: 0x7af0b0, ic: 'xi3', lv: n => `第 ${n} 重天`, sd: 224737 },
};
const REALM = ['练气', '筑基', '金丹', '元婴', '化神', '炼虚', '合体', '大乘', '渡劫', '真仙'];
const realmN = n => REALM[Math.min(REALM.length - 1, n)] + (n >= REALM.length ? ' +' + (n - REALM.length + 1) : '');

/* ---------- 部位：基础属性随等级和稀有度成长 ---------- */
const SLOT = {
  head: { n: '头部', st: { armor: 2, hp: 8 } }, body: { n: '衣甲', st: { armor: 4, hp: 14 } }, hand: { n: '护手', st: { as: 4, crit: 2 } }, feet: { n: '鞋子', st: { ms: 5, armor: 1 } },
  neck: { n: '项链', st: { skill: 7, regen: .4 } }, ring: { n: '戒指', st: { dmg: 6, critd: 6 } }, cloak: { n: '披风', st: { cdr: 3, luck: 6 } }, belt: { n: '腰带', st: { hp: 12, armor: 1 } },
};
const SLOTS = Object.keys(SLOT), NOUN = {
  ember: ['战盔', '胸甲', '护手', '战靴', '项链', '指环', '披风', '腰带'], cyber: ['目镜', '装甲', '义手', '磁浮靴', '神经颈环', '数据戒', '光翼', '能源腰带'], xian: ['发冠', '法袍', '护腕', '云履', '玉佩', '灵戒', '披帛', '束腰'],
};
const AART = {
  head: { ember: ['....GG.....', '...AGGB....', '..AAGGBB...', '.AAAGGBBB..', '.AABGGBBC..', '.AABBBBBC..', '.GGGGGGGG..', '.AJJCCJJC..', '.AABCCBCC..', '.AAB..BCC..', '..AB..BC...'], cyber: ['...ABBBB...', '..ABBBBBC..', '.ABBBBBBCG.', '.ABBBBBCCG.', '.JJJJJJJJG.', '.JJJJJJJJC.', '.CBBBBBCC..', '..CBBBCC...', '...CCCC....'], xian: ['.....J.....', '....GJG....', '.G..GAG..G.', '.GG.GAG.GG.', '..GGAJAGG..', '..GBBABBG..', '..GGGGGGG..', '.CCCCCCCCC.', 'C.........C'] },
  body: { ember: ['.GG.....GG.', 'GAAB...ABBG', 'AAABBABBBBC', '.AAABBBBBC.', '.AAGGJGGBC.', '..AABJBBC..', '..AAGGGBC..', '..AABBBBC..', '..GGGGGGG..', '..AB.B.BC..'], cyber: ['.AA.....BB.', 'AABB.J.BBCC', 'ABJBBJBBJBC', '.AJBBJBBJC.', '.ABJJJJJBC.', '..ABBJBBC..', '..AJBBBJC..', '..ABJJJBC..', '..CCCCCCC..', '..AB...BC..'], xian: ['...AG.GB...', '.AAAGGGBBB.', 'AAAAGAGBBBB', 'AABAAGBBCBB', 'AB.AAGBB.CB', '...GGJGG...', '...AABBB...', '..AAABBBC..', '..AAABBBC..', '.AAAABBBBC.', '.GGGGGGGGG.'] },
  hand: { ember: ['..A.A.A....', '.AABABAB...', '.AABBBBB.A.', '.AABBBBBAB.', '.ABBJBBBB..', '..ABBBBC...', '..GGGGGG...', '..ABBBBC...', '..ABBBBC...', '..GGGGGG...'] },
  feet: { ember: ['..GGG......', '..ABC......', '..ABC......', '..ABC......', '..AGC......', '..ABBC.....', '..ABBBBC...', '..AABBBBC..', '..CCCCCCC..'], cyber: ['..AAB......', '..AJB......', '..ABC......', '..AJC......', '..ABBBB....', '..AJJBBBB..', '..ABBBBBBB.', '..JJJJJJJJ.'], xian: ['..AAA......', '..ABB......', '..ABB....G.', '..AGGB..GG.', '..AABBBBG..', '..AABBBBB..', '..GGGGGGG..'] },
  neck: { ember: ['..G.....G..', '.G.......G.', '.G.......G.', '.G.......G.', '..G.....G..', '...G...G...', '....GGG....', '....AJB....', '...AJJJB...', '....BJC....', '.....C.....'] },
  ring: { ember: ['....JJ.....', '...AJJB....', '...AJJB....', '...GGGG....', '..GG..GG...', '..G....G...', '..G....G...', '..GG..GG...', '...GGGG....'] },
  cloak: { ember: ['...GGGGG...', '..ABGJGBC..', '..ABBBBBC..', '..ABBCBBC..', '.AABBCBBCC.', '.AABBCBBBC.', '.AABCCBBBC.', 'AAABCBBBCCC', 'AABBCBBBBCC', 'GG.GGG.GGGG'], cyber: ['...GGG.....', '..GJJJG....', '.JJGGGJJ...', '.JAJ.JAJ...', 'JAJ...JAJ..', 'JAJ...JAJ..', 'JBJ...JBJ..', 'JB.....BJ..', 'J.......J..'], xian: ['.AA...BB...', 'ABBAABBBB..', 'AB.GJG..BB.', 'AB......BB.', 'ABB....BB..', '.AB....BB..', '.ABB..BB...', '..AB..BBG..', '..GG...G...'] },
  belt: { ember: ['...GGGG....', 'CCGGJJGGCCC', 'ABGJJJJGABB', 'CCGGJJGGCCC', '...GGGG....', '....A..A...'] },
};
const AR = {}, SETS = {};
/* p = [亮, 中, 暗, 饰边, 发光]；bn = 集齐 2 / 4 / 6 件的加成 */
const setd = (id, n, w, q, p, bn, ds) => {
  const pal = { A: p[0], B: p[1], C: p[2], G: p[3], J: p[4] }; SETS[id] = { id, n, w, q, bn, pal };
  SLOTS.forEach((s, i) => { AR[id + '_' + s] = { id: id + '_' + s, k: 'a', s, set: id, w, q, n: n + NOUN[w][i], pal, grid: AART[s][w] || AART[s].ember, ds }; });
};
setd('trav', '旅人', 'ember', 0, [0xc09a68, 0x94703f, 0x5e4528, 0xb8a888, 0x9ac0a0], { 2: { hp: 15 }, 4: { gold: 20 }, 6: { ms: 8 } }, '补丁比布多，但它走过很远的路。');
setd('guard', '卫兵', 'ember', 1, [0xdfe8f2, 0x9aa8bc, 0x566378, 0xc79a4a, 0x5aa0ff], { 2: { armor: 4 }, 4: { hp: 40 }, 6: { thorn: 25 } }, '内侧刻着一行小字：换班请准时。');
setd('wolf', '霜狼', 'ember', 2, [0xf0fbff, 0x8cc4e4, 0x3a6a9c, 0xd8ecf8, 0x6ff0ff], { 2: { chill: 12 }, 4: { critd: 30 }, 6: { as: 18 } }, '北境的狼群仍在寻找它的主人。');
setd('cinder', '烬火', 'ember', 3, [0xffb060, 0xb8402a, 0x5a1c20, 0xffc84a, 0xff7a22], { 2: { burn: 15 }, 4: { dmg: 20 }, 6: { aoe: 25 } }, '从没有人见过它冷却的样子。');
setd('solar', '日冕', 'ember', 4, [0xfffbe0, 0xf0c050, 0xb8741a, 0xffffff, 0xffe070], { 2: { dmg: 15 }, 4: { crit: 12 }, 6: { proj: 1 } }, '穿上它的人，影子会朝着太阳。');
setd('street', '街头', 'cyber', 1, [0x8a90a8, 0x4a5068, 0x262a3c, 0xff4a9a, 0xff4a9a], { 2: { ms: 6 }, 4: { crit: 8 }, 6: { as: 15 } }, '下城区二手市场，不讲价，不退货。');
setd('neon', '霓虹行者', 'cyber', 2, [0x5a6a9a, 0x2c3560, 0x161a38, 0x38e8ff, 0x38e8ff], { 2: { shock: 15 }, 4: { cdr: 12 }, 6: { proj: 1 } }, '它发光，不是为了好看。好吧，就是。');
setd('titan', '泰坦义体', 'cyber', 3, [0xf4f4f8, 0xb8bcc8, 0x5a5e70, 0xff8a1a, 0xffa030], { 2: { armor: 8 }, 4: { shield: 50 }, 6: { thorn: 60, dmg: 20 } }, '出厂编号 07，质保期还有九百年。');
setd('zero', '零号协议', 'cyber', 4, [0x5a4a7a, 0x241c3a, 0x0e0a1c, 0xc83aff, 0xff3af0], { 2: { cdr: 12 }, 4: { crit: 15, critd: 40 }, 6: { dash: 1, as: 25 } }, '该物品不存在于任何数据库。');
setd('outer', '外门弟子', 'xian', 1, [0xf4f0e4, 0xc8ccc0, 0x7a8a88, 0x5a8a9a, 0x8ad0c0], { 2: { regen: 1.5 }, 4: { skill: 15 }, 6: { xp: 20 } }, '领口绣着编号，洗衣服时不容易拿错。');
setd('cloud', '青云', 'xian', 2, [0xe0fff4, 0x5cc0a8, 0x24706c, 0xf0f8f0, 0x8affd8], { 2: { ms: 8 }, 4: { skill: 25 }, 6: { cdr: 18 } }, '山风一吹，衣角自己会找方向。');
setd('astral', '玄天剑仙', 'xian', 3, [0xffffff, 0xd4dcf4, 0x7484c0, 0xe0b850, 0x8ac0ff], { 2: { crit: 10 }, 4: { aoe: 20 }, 6: { dmg: 35 } }, '一剑霜寒十四州，衣不染尘。');
setd('dao', '太虚道君', 'xian', 4, [0xa88ae8, 0x4a3490, 0x1c1450, 0xffd860, 0xffe890], { 2: { skill: 30 }, 4: { hpp: 20, regen: 3 }, 6: { proj: 1, skill: 40 } }, '袖中有乾坤，也有半块没吃完的桂花糕。');
STN.shield = ['护盾', ''];

/* ---------- 异界武器：只在对应位面掉落，可以带走 ---------- */
Object.assign(ART, {
  swordbeam: ['.........JJJ', '........JJJ.', '.......JJJ..', '......JJJ...', '.....JJJ....', '....JJJ.....', '...JJJ......', '..AJJ.......', '.GAA........', '.HGG........', 'HHG.........', 'HH..........'],
  swordjian: ['..........AA', '.........AAB', '........AJB.', '.......AJB..', '......AJB...', '.....AJB....', '....AJB.....', '.G.AJB......', '.GGAB.......', '..GGG.......', '.HH.GG......', 'JJ..........'],
  axesaw: ['.....J.J.J..', '....ABABABJ.', '...JBBBBBBA.', '..J.ABBBCBJ.', '....BBBCBBA.', '...GBBCBBJ..', '..GGGCBBA...', '.HGJGGBJ....', '.HHGGG......', '..HH.G......', '.HH.........', 'HH..........'],
  gunsmg: ['.........AA.', '........ABJ.', '..J....ABBA.', '..GG..ABBJ..', '..GAGABBC...', '...GBBBJ.G..', '...GBJBC.GG.', '..HHGBC.GG..', '.HHH.GG.....', '.HH...G.....', 'HH..........', '............'],
  orbgourd: ['............', '.....H......', '.....HG.....', '....AAB.....', '...AABBC....', '...ABBBC....', '....GGG.....', '..AAABBB....', '.AAJBBBBC...', '.AABBJBBC...', '.ABBBBBCC...', '..BBBCCC....'],
  staffwhisk: ['.......A.A.A', '......AAAAA.', '.....AAAAAA.', '.....AABAA..', '....GAABA...', '....GGA.A...', '...HGG......', '...HG.......', '..HH........', '.HH.........', 'HH..........', 'J...........'],
});
const NEON = WP(0xc8f8ff, 0x6a7898, 0x343c58, 0x38e8ff, 0x20243a, 0x38e8ff), HOT = WP(0xffd0f0, 0x8a4a80, 0x44204a, 0xff4a9a, 0x20182c, 0xff4ac0), HAZ = WP(0xffe8a0, 0xf0a020, 0x8a5010, 0x3a3e50, 0x20222e, 0xffc030), VOIDN = WP(0xf0c8ff, 0x5a3a8a, 0x241440, 0xc83aff, 0x181024, 0xff3af0),
  JADE = WP(0xeafff4, 0x7ad8b0, 0x2e8a70, 0xe8d090, 0x4a3a2a, 0x8affd0), PEACH = WP(0xffd8c0, 0xc88a60, 0x8a5438, 0xe06a7a, 0x5a3424, 0xffa0b0), SKY = WP(0xffffff, 0xc0d8ff, 0x6a88d0, 0xe0b850, 0x3a3a6a, 0x8ac8ff), PURPLE = WP(0xf0d0ff, 0x9a5ad0, 0x4a2480, 0xffd050, 0x3a2030, 0xffe890);
const wdw = (w, ...a) => { wdef(...a); W[a[0]].w = w; };
wdw('cyber', 'cy1', '警用制式手枪', 'gun', 1, NEON, 'gun', 0, '上一任主人忘了关保险。'); wdw('cyber', 'cy0', '震荡警棍', 'hammer', 1, NEON, 'hammer', 'shock', '“请配合调查。”');
wdw('cyber', 'cy2', '脉冲冲锋枪', 'gun', 2, HOT, 'gunsmg', 'shock', '弹匣里装的是电费账单。'); wdw('cyber', 'cy3', '单分子匕首', 'dagger', 2, NEON, 'dagger2', 0, '切东西的时候，东西自己不知道。', 0, { crit: 8 }); wdw('cyber', 'cy4', '数据权杖', 'staff', 2, NEON, 'staff2', 'shock', '管理员权限，试用版。');
wdw('cyber', 'cy5', '激光太刀', 'sword', 3, HOT, 'swordbeam', 'fire', '嗡——', 0, { as: 14 }); wdw('cyber', 'cy6', '链锯·咆哮', 'axe', 3, HAZ, 'axesaw', 0, '请远离长发、围巾和邻居。', 0, { as: 20, ls: 2 }); wdw('cyber', 'cy8', '磁轨复合弓', 'bow', 3, NEON, 'bow2', 'shock', '箭还没出声，已经到了。', 0, { critd: 35 });
wdw('cyber', 'cy7', '歼星者·原型', 'gun', 4, VOIDN, 'gunsmg', 'fire', '说明书第一页：不要在行星表面使用。', { k: 'blast', n: '每发弹丸命中都会引发爆炸' }); wdw('cyber', 'cy9', '量子核心·薛定谔', 'orb', 4, VOIDN, 'orb', 'shock', '打开之前，你既中奖又没中奖。', { k: 'omni', n: '额外发射 2 枚法球，元素随机变换' });
wdw('xian', 'xi0', '桃木剑', 'sword', 1, PEACH, 'swordjian', 0, '驱邪，也能搅面糊。'); wdw('xian', 'xi1', '青竹弓', 'bow', 1, JADE, 'bow', 0, '砍竹子的时候，竹子叹了口气。');
wdw('xian', 'xi2', '白玉拂尘', 'staff', 2, JADE, 'staffwhisk', 'ice', '扫去尘埃，顺便扫去敌人。'); wdw('xian', 'xi4', '降魔杵', 'hammer', 2, GOLD, 'hammer', 'fire', '讲道理用的另一种工具。'); wdw('xian', 'xi5', '峨眉刺', 'dagger', 2, JADE, 'dagger', 'poison', '蜀中女侠寄卖。');
wdw('xian', 'xi3', '青锋飞剑', 'sword', 3, SKY, 'swordjian', 'ice', '它认主，但也认路。', 0, { crit: 8, as: 10 }); wdw('xian', 'xi6', '紫金葫芦', 'orb', 3, PURPLE, 'orbgourd', 'fire', '我叫你一声，你敢答应吗？', 0, { skill: 15 }); wdw('xian', 'xi7', '开山巨斧', 'axe', 3, HAZ, 'axe2', 0, '那座山至今没有长回来。', 0, { aoe: 20 }); wdw('xian', 'xi8', '五雷符笔', 'staff', 3, PURPLE, 'staff', 'shock', '字越丑，雷越大。', 0, { shock: 18 });
wdw('xian', 'xi9', '诛仙', 'sword', 4, BLOOD, 'swordjian', 'shock', '剑出，满天神佛皆低眉。', { k: 'wave', n: '每次挥砍都会斩出贯穿一切的剑气' }); wdw('xian', 'xia', '落日神弓', 'bow', 4, GOLD, 'bow2', 'fire', '天上原本有十个太阳。', { k: 'split', n: '箭矢命中后分裂为 3 道追踪流光' }); wdw('xian', 'xib', '太极阴阳镜', 'orb', 4, SKY, 'orb', 'ice', '照见众生，也照见昨晚没睡好的你。', { k: 'omni', n: '额外发射 2 枚法球，元素随机变换' });

/* ---------- 异界卷轴与遗物 ---------- */
GLYPH.orbital = ['..J..', '..J..', 'J.J.J', '.JJJ.', '..J..']; GLYPH.wanjian = ['J.J.J', 'J.J.J', 'J.J.J', '.JJJ.', '..J..'];
sdef('orbital', '轨道打击', 4, 'fire', 13, l => `呼叫卫星，连续 ${4 + l} 道光柱轰击敌群`); SC.orbital.w = 'cyber';
sdef('wanjian', '万剑归宗', 4, 'holy', 12, l => `召出 ${14 + l * 4} 把飞剑追踪敌人`); SC.wanjian.w = 'xian';
const rdw = (w, ...a) => { rdef(...a); RL[a[0]].w = w; };
rdw('cyber', 'chip', '神经加速芯片', 2, { as: 10, cdr: 6 }, '攻速 +10%，卷轴冷却 -6%', ['.s.s.s.s', 'ssssssss', '.sGGGGs.', 'ssGcCGss', '.sGCcGs.', 'ssGGGGss', '.ssssss.', 's.s.s.s.']);
rdw('cyber', 'core', '反应堆核心', 3, { shield: 40, skill: 12 }, '获得 40 点可再生护盾，卷轴伤害 +12%', ['..SSSS..', '.SccccS.', 'ScCwwCcS', 'ScwwwwcS', 'ScwwwwcS', 'ScCwwCcS', '.SccccS.', '..SSSS..']);
rdw('xian', 'pill', '九转金丹', 3, { hpp: 15, regen: 2 }, '生命上限 +15%，每秒回复 +2', ['..yyyy..', '.yYYyyo.', 'yYwYyyoo', 'yYYyyyoo', 'yyyyyyoo', 'yyyyyooo', '.oyoooo.', '..oooo..']);
rdw('xian', 'talis', '雷击木符', 2, { shock: 20, luck: 12 }, '攻击有 20% 几率感电，幸运 +12', ['.yyyyyy.', '.yrrrry.', '.yyryyy.', '.yrrrry.', '.yyyryy.', '.yrryry.', '.yyyryy.', '.y.yy.y.']);
CATALOG.length = 0; CATALOG.push(...Object.values(W), ...Object.values(AR), ...Object.values(SC), ...Object.values(RL));

/* ---------- 防具数值 ---------- */
const FLATK = { hp: 1, armor: 1, regen: 1, thorn: 1, luck: 1 }, AFFA = Object.keys(AFF).filter(k => k !== 'proj');
function abase(it) { const d = AR[it.id], o = {}, l = it.lv - 1; for (const k in SLOT[d.s].st) { const v = SLOT[d.s].st[k] * [1, 1.15, 1.35, 1.6, 1.9][d.q] * (FLATK[k] ? 1 + .1 * l : 1 + .03 * Math.min(25, l)) * (1 + it.enh * .08) * (it.anc ? 1.2 : 1); o[k] = v < 5 ? Math.round(v * 10) / 10 : Math.round(v); } return o; }
function setCount(arm) { const n = {}; for (const s of SLOTS) if (arm[s]) { const k = AR[arm[s].id].set; n[k] = (n[k] || 0) + 1; } return n; }
/* 位面共鸣：身上的装备来自越多位面越强，鼓励混搭 */
const RESO = { 2: { dmg: 8, hp: 15 }, 3: { dmg: 20, hp: 40, luck: 15 } };
const resoN = p => new Set([...p.eq.filter(Boolean).map(i => W[i.id].w || 'ember'), ...SLOTS.filter(s => p.arm[s]).map(s => AR[p.arm[s].id].w)]).size;

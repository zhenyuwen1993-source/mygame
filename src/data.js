'use strict';
/* ============================================================ 稀有度 / 元素 ============================================================ */
const RAR = [
  { n: '普通', c: 0xb9c2cc, m: 1, aff: 0 }, { n: '魔法', c: 0x4fa3ff, m: 1.14, aff: 1 }, { n: '稀有', c: 0xffd84a, m: 1.32, aff: 2 },
  { n: '史诗', c: 0xc45bff, m: 1.55, aff: 3 }, { n: '传说', c: 0xff7a1f, m: 1.85, aff: 4 },
];
const css = c => '#' + c.toString(16).padStart(6, '0');
const EC = { fire: 0xff7a22, ice: 0x6fe0ff, shock: 0xffe95c, poison: 0x8be03a, holy: 0xffe9a8, void: 0xb05cff, phys: 0xffffff };
const EN = { fire: '火焰', ice: '冰霜', shock: '闪电', poison: '剧毒' };

/* ============================================================ 像素图（既是图标，也是 3D 挤出模型） ============================================================ */
const ART = {
  sword: ['.........AAB', '........AABC', '.......AABC.', '......AABC..', '.....AABC...', '.J..AABC....', '.GGAABC.....', '..GGBC......', '..HGG.......', '.HH.GJ......', 'HH..........', 'J...........'],
  sword2: ['..........A.', '........AABC', '.....A.AJBC.', '......AJBC..', '.....AJBCA..', 'G...AJBC....', 'GG.AJBC.....', '.GGJBC......', '..GGC.......', '.HHGGG......', 'HH..GGG.....', 'J...........'],
  axe: ['.....AA.....', '....ABBA.HH.', '...ABBBBHH..', '...ABBBHHB..', '...ABBHHBBA.', '....AHHBBBA.', '....HHBBBA..', '...HH.ABA...', '..HH........', '.HH.........', 'GH..........', 'G...........'],
  axe2: ['...AAA......', '..ABBBA..HJ.', '.ABCBBBBHH..', '.ABBCBBHHBA.', '.ABBBJHHBBBA', '..AB.HHCBBBA', '....HH.BCBBA', '...HH..BBBA.', '..HH...AAA..', '.HH.........', 'GH..........', 'JG..........'],
  dagger: ['............', '............', '........AAB.', '.......AABC.', '......AABC..', '..J..AABC...', '..GGAABC....', '...GGBC.....', '...HGG......', '..HH.GJ.....', '.GH.........', '............'],
  dagger2: ['............', '.......AAA..', '......ABBCA.', '.....ABC.CA.', '....ABC.....', '..J.ABC.....', '..GGABC.....', '...GGBC.....', '...HGGG.....', '..HH..J.....', '.JH.........', '............'],
  hammer: ['.....ABB....', '....AABBB...', '...AABBBCJ..', '..AABBBCCB..', '..ABBBGCBBB.', '...BBGHGBBC.', '....BHHBBC..', '....HH.BC...', '...HH.......', '..HH........', '.HH.........', 'GG..........'],
  hammer2: ['....ABBB....', '...AJJBBB...', '..AJJBBBCC..', '.ABBBBBCCBB.', '.BBBBBGGBBBB', '.CBBBGHGBJJB', '..CCGHHBJJB.', '....HHCBBB..', '...HH..CC...', '..HH........', '.HH.........', 'JG..........'],
  bow: ['.GAAA.......', '.S..BAA.....', '.S....BA....', '..S....BA...', '..S.....HA..', '...S....HHA.', '...S....BHA.', '....S....BA.', '.....SS..BA.', '.......SSBA.', '.........SG.', '............'],
  bow2: ['JGAAAA..A...', '.SGBBAAA....', '.S...BBAA...', '..S....BAA..', '..S.....HAA.', '...S....JHA.', '...S....HBAA', '....S....BA.', '.....SS..BAA', '.......SSGBA', '.........SG.', '..........J.'],
  gun: ['............', '.........AJ.', '........ABB.', '.......ABBC.', '..G...ABBC..', '..GG.ABBC...', '...GGHBC....', '...HHGG.....', '..HHH.G.....', '.HHH........', '.HH.........', '............'],
  gun2: ['.........AJA', '........ABJJ', '.......ABBBA', '..J...ABBBC.', '..GG.AGBBC..', '...GAGBBC...', '...HGBBC....', '..HHHGG.....', '.HHHJ.G.....', '.HH.........', 'HH..........', '............'],
  staff: ['.......AAA..', '......AJJJA.', '......AJJJA.', '....G.AJJJA.', '....GG.AAA..', '.....GGG....', '.....HGG....', '....HH.G....', '...HH.......', '..HH........', '.HH.........', 'GH..........'],
  staff2: ['....A...A...', '...A.....A..', '...A.JJJ.A..', '...AJJCJJA..', '....JCCCJ...', '....JJCJJ...', '.....JJJA...', '....HHAA....', '...HH.......', '..HG........', '.HH.........', 'GH..........'],
  orb: ['............', '....AAAA....', '..AAJJJBA...', '.GAJAAJJBG..', '.GJJAAJJBG..', '.GJJJJJJCG..', '.GBJJJJBCG..', '..GBBBCCG...', '...GGGGG....', '....HHH.....', '...GHHHG....', '............'],
  scroll: ['............', '.HHHHHHHHHH.', 'HBBBBBBBBBBH', '.CAAAAAAAAC.', '..A.....AA..', '..A.....AA..', '..A.....AA..', '..A.....AA..', '..A.....AA..', '.CAAAAAAAAC.', 'HBBBBBBBBBBH', '.HHHHHHHHHH.'],
};
/* 卷轴符文 5x5，嵌入 scroll 中心 */
const GLYPH = {
  meteor: ['...J.', '..JJ.', '.JJ..', 'JJJ..', 'JJ...'], nova: ['J.J.J', '.JJJ.', 'JJ.JJ', '.JJJ.', 'J.J.J'], chain: ['..JJJ', '.JJ..', 'JJJJ.', '..JJ.', '.J...'],
  blades: ['J...J', '.J.J.', '..J..', '.J.J.', 'JJ.JJ'], summon: ['.JJJ.', 'J.J.J', 'JJJJJ', '.JJJ.', '.J.J.'], hole: ['.JJJ.', 'J...J', 'J.J.J', 'J..J.', '.J...'],
  stop: ['JJJJJ', '.J.J.', '..J..', '.JJJ.', 'JJJJJ'], heal: ['..J..', '..J..', 'JJJJJ', '..J..', '..J..'], mist: ['.JJ..', 'JJJJ.', '..JJJ', 'JJJJ.', '.JJJ.'],
  storm: ['J.J.J', 'J.J.J', '.JJJ.', '..J..', '..J..'], breath: ['J....', 'JJ..J', 'JJJJ.', 'JJ..J', 'J....'], clone: ['.J.J.', 'JJJJJ', '.J.J.', 'JJJJJ', 'J.J.J'],
};
const WP = (A, B, C, G, H, J) => ({ A, B, C, G, H, J, S: 0xe8e8f0 });
const IRON = WP(0xe6edf5, 0xa9b6c6, 0x66748a, 0x9a7440, 0x5a3a24, 0xc7a24b), RUST = WP(0xc9b8a4, 0x94806f, 0x5e4e46, 0x6f6152, 0x4a3326, 0x8a7a60),
  FROST = WP(0xf0ffff, 0x8fe4ff, 0x3f93d8, 0xcfe6f5, 0x2c4b7a, 0x5cf0ff), FLAME = WP(0xffe27a, 0xff8a2a, 0xc93a1a, 0x8a2f22, 0x3a1c20, 0xffd23a),
  VOLT = WP(0xffffd0, 0xffe04a, 0xc49020, 0x54609a, 0x2e2a52, 0x7fd8ff), VENOM = WP(0xe4ff9a, 0x86d83a, 0x3c8a2e, 0x6d4a86, 0x35264a, 0xc8ff4a),
  NIGHT = WP(0xe2d2ff, 0xa27ae8, 0x5a3aa8, 0x3a3258, 0x211c36, 0xff5cc8), BLOOD = WP(0xffb0a4, 0xe03a44, 0x8a1830, 0x4a4450, 0x2a1a22, 0xff4a5a),
  GOLD = WP(0xfffbd8, 0xffcf4a, 0xd88a1a, 0xf4f0ff, 0x7a2a3a, 0x4affea), ABYSS = WP(0xff9af0, 0x8a3ae0, 0x2c1466, 0xffb03a, 0x1a1230, 0xff5a2a), ARC = WP(0xd8f4ff, 0x6ab8f0, 0x3a62b8, 0xc9a24a, 0x4a3560, 0x8affff),
  WOOD = WP(0xb98a52, 0x8a5f36, 0x5e3d22, 0x7a6a50, 0x5a3c22, 0x9ad0c0), STEEL = WP(0xd4deea, 0x8794ab, 0x505c78, 0xb48a48, 0x5e3524, 0xe05040);

/* ============================================================ 武器：8 类 × 5 稀有度 = 40 把 ============================================================ */
const WT = {
  sword: { n: '长剑', d: 15, r: 2.1, rg: 2.5, arc: 1.15, kb: 3, melee: 1, tip: '攻守均衡的扇形斩击' },
  axe: { n: '巨斧', d: 27, r: 1.2, rg: 2.8, arc: 2.2, kb: 5, melee: 1, tip: '缓慢而宽阔的横扫' },
  dagger: { n: '匕首', d: 8.5, r: 4, rg: 2.1, arc: .9, kb: 1, melee: 1, tip: '极快，暴击率 +12%', st: { crit: 12 } },
  hammer: { n: '战锤', d: 36, r: .95, rg: 2.3, arc: 1, kb: 6, melee: 1, slam: 1.9, tip: '砸地范围伤害并击晕' },
  bow: { n: '长弓', d: 15, r: 1.8, rg: 10, tip: '箭矢可穿透 1 个敌人' },
  gun: { n: '火铳', d: 6.6, r: 1.25, rg: 6, pel: 5, kb: 3, tip: '近距离散射 5 发弹丸' },
  staff: { n: '法杖', d: 17, r: 1.35, rg: 9, tip: '发射会爆炸的魔弹' },
  orb: { n: '法球', d: 12, r: 1.75, rg: 8.5, tip: '追踪飞弹，在敌人间弹射' },
};
const W = {}; const wdef = (id, n, t, q, pal, art, el, ds, fx, st) => W[id] = { id, k: 'w', n, t, q, pal, art, el, ds, fx, st: st || {} };
wdef('sw0', '生锈铁剑', 'sword', 0, RUST, 'sword', 0, '至少它还算是把剑。');
wdef('sw1', '卫兵长剑', 'sword', 1, IRON, 'sword', 0, '矿镇守卫的制式佩剑。');
wdef('sw2', '寒霜之刃', 'sword', 2, FROST, 'sword2', 'ice', '剑身永远覆着一层薄霜。');
wdef('sw3', '炽焰誓约', 'sword', 3, FLAME, 'sword', 'fire', '誓言燃尽之前，剑不会熄灭。', 0, { as: 12 });
wdef('sw4', '日冕·破晓', 'sword', 4, GOLD, 'sword2', 'fire', '黎明，被锻成了剑的形状。', { k: 'wave', n: '每次挥砍都会斩出贯穿一切的日冕剑气' });
wdef('ax0', '伐木斧', 'axe', 0, RUST, 'axe', 0, '曾经只砍过树。');
wdef('ax1', '蛮族战斧', 'axe', 1, STEEL, 'axe', 0, '北境部落的见面礼。');
wdef('ax2', '雷纹巨斧', 'axe', 2, VOLT, 'axe', 'shock', '斧刃上的纹路会在雨夜发光。');
wdef('ax3', '噬血狂牙', 'axe', 3, BLOOD, 'axe2', 0, '它渴了。', 0, { ls: 3, as: 10 });
wdef('ax4', '裂世者', 'axe', 4, ABYSS, 'axe2', 'fire', '大地的伤疤都记得它的名字。', { k: 'quake', n: '每第 3 次攻击释放向外扩散的裂地冲击波' });
wdef('da0', '剔骨小刀', 'dagger', 0, RUST, 'dagger', 0, '厨房里顺来的。');
wdef('da1', '夜行匕首', 'dagger', 1, IRON, 'dagger', 0, '轻得像一句谎话。');
wdef('da2', '毒蛇之吻', 'dagger', 2, VENOM, 'dagger2', 'poison', '伤口不疼，才最可怕。');
wdef('da3', '月影双刺', 'dagger', 3, NIGHT, 'dagger2', 'ice', '月光照不到的地方，它在。', 0, { crit: 10, critd: 30 });
wdef('da4', '千影·无相', 'dagger', 4, ABYSS, 'dagger', 'poison', '每道影子都是一把刀。', { k: 'shades', n: '击杀敌人时放出 3 把追踪影刃' });
wdef('ha0', '石匠锤', 'hammer', 0, RUST, 'hammer', 0, '敲石头的，敲头也行。');
wdef('ha1', '钢铁战锤', 'hammer', 1, STEEL, 'hammer', 0, '简单，沉重，有效。');
wdef('ha2', '熔岩重锤', 'hammer', 2, FLAME, 'hammer', 'fire', '锤头里封着一小块火山。');
wdef('ha3', '寒铁审判', 'hammer', 3, FROST, 'hammer2', 'ice', '审判落下时，连回声都会结冰。', 0, { aoe: 20 });
wdef('ha4', '天罚·雷霆', 'hammer', 4, VOLT, 'hammer2', 'shock', '举起它的人，天空会低头。', { k: 'smite', n: '每次砸地召唤 3 道天雷轰击附近敌人' });
wdef('bo0', '猎人短弓', 'bow', 0, WOOD, 'bow', 0, '弓弦有点松。');
wdef('bo1', '精灵长弓', 'bow', 1, WP(0xc8f0a0, 0x7ab85a, 0x3f7a42, 0xe0c060, 0x6a4a2a, 0x8affc0), 'bow', 0, '木头还在悄悄发芽。');
wdef('bo2', '蚀骨毒弓', 'bow', 2, VENOM, 'bow', 'poison', '箭头不用擦。真的，别擦。');
wdef('bo3', '风暴之弦', 'bow', 3, VOLT, 'bow2', 'shock', '拉开的是一整片雷云。', 0, { as: 15 });
wdef('bo4', '星落·流光', 'bow', 4, ARC, 'bow2', 'ice', '许愿吧，然后躲开。', { k: 'split', n: '箭矢命中后分裂为 3 道追踪星光' });
wdef('gu0', '走私火铳', 'gun', 0, RUST, 'gun', 0, '炸膛概率：未知。');
wdef('gu1', '矮人霰弹枪', 'gun', 1, STEEL, 'gun', 0, '矮人管这叫"讲道理"。');
wdef('gu2', '冰霜喷射者', 'gun', 2, FROST, 'gun', 'ice', '夏天的时候格外受欢迎。');
wdef('gu3', '烈焰咆哮', 'gun', 3, FLAME, 'gun2', 'fire', '请勿在室内使用。', 0, { proj: 1 });
wdef('gu4', '龙息·末日', 'gun', 4, ABYSS, 'gun2', 'fire', '枪膛里睡着一条真正的龙。', { k: 'blast', n: '每发弹丸命中都会引发爆炸' });
wdef('st0', '学徒木杖', 'staff', 0, WOOD, 'staff', 0, '上面刻着"考试加油"。');
wdef('st1', '秘法之杖', 'staff', 1, ARC, 'staff', 0, '嗡嗡作响，像在背咒语。');
wdef('st2', '荆棘法杖', 'staff', 2, VENOM, 'staff', 'poison', '它偶尔会咬自己的主人。');
wdef('st3', '极光权杖', 'staff', 3, FROST, 'staff2', 'ice', '极夜最后一缕光。', 0, { skill: 20 });
wdef('st4', '黑日·吞星', 'staff', 4, ABYSS, 'staff2', 'fire', '光也逃不出它的胃口。', { k: 'sun', n: '魔弹爆炸处留下吸附敌人的微型黑日' });
wdef('or0', '玻璃法球', 'orb', 0, WP(0xd8e8e8, 0x94b0b8, 0x5e7a86, 0x7a6a50, 0x5a3c22, 0xb8dcdc), 'orb', 0, '集市上三个铜板买的。');
wdef('or1', '星辉法球', 'orb', 1, ARC, 'orb', 0, '能看见今晚的星图。');
wdef('or2', '雷暴之眼', 'orb', 2, VOLT, 'orb', 'shock', '它一直在看着你。');
wdef('or3', '炼狱之瞳', 'orb', 3, FLAME, 'orb', 'fire', '别和它对视超过三秒。', 0, { crit: 10, skill: 10 });
wdef('or4', '万象·归一', 'orb', 4, ABYSS, 'orb', 'shock', '一即是全，全即是揍你。', { k: 'omni', n: '额外发射 2 枚法球，元素随机变换' });

/* 词缀 */
const AFF = {
  dmg: ['伤害', 6, 14, '%'], as: ['攻击速度', 5, 11, '%'], crit: ['暴击率', 3, 7, '%'], critd: ['暴击伤害', 12, 28, '%'], hp: ['生命上限', 12, 30, ''], ms: ['移动速度', 3, 7, '%'], ls: ['生命偷取', .6, 1.6, '%'],
  luck: ['幸运', 6, 14, ''], cdr: ['冷却缩减', 4, 9, '%'], aoe: ['范围', 6, 14, '%'], skill: ['卷轴伤害', 8, 18, '%'], elite: ['对精英伤害', 8, 20, '%'], gold: ['金币获取', 10, 24, '%'], burn: ['点燃几率', 6, 14, '%'], chill: ['冰缓几率', 6, 14, '%'], shock: ['感电几率', 6, 14, '%'], armor: ['护甲', 3, 8, ''], proj: ['额外投射物', 1, 1, ''],
};
const STN = { ...Object.fromEntries(Object.entries(AFF).map(([k, v]) => [k, [v[0], v[3]]])), venom: ['中毒几率', '%'], regen: ['每秒回复', ''], xp: ['经验获取', '%'], thorn: ['荆棘反伤', ''], pickR: ['拾取范围', '%'], hpp: ['生命上限', '%'] };

/* ============================================================ 卷轴 12 种（主动技能，重复拾取升级，最高 5 级） ============================================================ */
const SC = {}; const sdef = (id, n, q, el, cd, d) => SC[id] = { id: 's_' + id, k: 's', key: id, n, q, el, cd, d, c: EC[el] };
sdef('chain', '闪电链', 1, 'shock', 4, l => `闪电在 ${5 + l * 2} 个敌人间跳跃`);
sdef('breath', '龙息术', 1, 'fire', 5.5, l => `向前喷吐烈焰，灼烧扇形区域 ${(1 + l * .2).toFixed(1)} 秒`);
sdef('nova', '霜环', 1, 'ice', 7, l => `半径 ${(3.6 + l * .4).toFixed(1)} 的寒冰爆发，冻结敌人`);
sdef('mist', '瘟疫之雾', 1, 'poison', 9, l => `毒云持续 5 秒，叠加中毒`);
sdef('meteor', '陨星火雨', 2, 'fire', 9, l => `召唤 ${5 + l * 2} 颗陨石轰炸敌群`);
sdef('blades', '剑刃风暴', 2, 'phys', 11, l => `${3 + l} 把灵剑环绕你旋转 7 秒`);
sdef('heal', '圣光祷言', 2, 'holy', 16, l => `回复 ${20 + l * 6}% 生命并灼伤周围敌人`);
sdef('clone', '影分身', 2, 'void', 12, l => `留下诱饵吸引仇恨，随后剧烈爆炸`);
sdef('storm', '天罚雷暴', 3, 'shock', 11, l => `连续降下 ${8 + l * 3} 道落雷`);
sdef('summon', '亡者军团', 3, 'poison', 15, l => `召唤 ${2 + l} 名骷髅战士作战 14 秒`);
sdef('hole', '虚空奇点', 4, 'void', 14, l => `黑洞吞噬敌人 2.5 秒后坍缩爆炸`);
sdef('stop', '时之沙', 4, 'holy', 19, l => `冻结时间 ${(2 + l * .5).toFixed(1)} 秒，只有你能行动`);
const SCOL = { fire: [0xffb060, 0xd84a20], ice: [0xb0f0ff, 0x3a80d0], shock: [0xffee90, 0xc89020], poison: [0xc0f080, 0x4a9a30], holy: [0xfff0c0, 0xd0a040], void: [0xd0a0ff, 0x6a30c0], phys: [0xe0e8f0, 0x7080a0] };

/* ============================================================ 遗物 24 件（被动，可叠加） ============================================================ */
const PAL = { r: 0xf0484c, R: 0x9a1f34, o: 0xff9a3a, y: 0xffd84a, Y: 0xfff4b8, g: 0x7ad84a, G: 0x2f7d3a, b: 0x4a90f0, B: 0x2a3f8a, c: 0x5ce8f0, C: 0xc8ffff, p: 0xb266ff, P: 0x5a2a9a, m: 0xff7ac0, w: 0xffffff, s: 0xb8c4d4, S: 0x6a7690, k: 0x2a2636, n: 0xa06a3c, N: 0x5e3a22, t: 0xe8d8b0, T: 0xb09a70 };
const RL = {}; const rdef = (id, n, q, st, d, a) => RL[id] = { id: 'r_' + id, k: 'r', key: id, n, q, st, d, a };
rdef('ruby', '赤血石', 0, { hp: 25 }, '生命上限 +25', ['..rrrr..', '.rwwrrR.', 'rwrrrrRR', 'rrrrrrRR', '.rrrrRR.', '..rrRR..', '...RR...']);
rdef('boots', '疾风靴', 0, { ms: 8 }, '移动速度 +8%', ['.nnn....', '.nnn.ww.', '.nnnwww.', '.nnnnw..', '.nnnnnn.', '.NNNNNNN', '.N...NN.']);
rdef('clover', '四叶草', 1, { luck: 18 }, '幸运 +18，更容易掉落好东西', ['.gg.gg..', 'gGggGgg.', 'gggGggg.', '.ggGgg..', 'gGggGgg.', 'ggG.ggg.', '..GG....', '...GG...']);
rdef('magnet', '吸金石', 0, { pickR: 60, gold: 20 }, '拾取范围 +60%，金币 +20%', ['rrr..rrr', 'rrr..rrr', 'RRr..rRR', 'RRr..rRR', 'RRrrrrRR', '.RRRRRR.', '..RRRR..'].map((r, i) => i < 2 ? r.replace(/r/g, 's') : r));
rdef('fang', '吸血獠牙', 2, { ls: 2 }, '生命偷取 +2%', ['tttttttt', '.wt..wt.', '.wt..wt.', '.wt..wt.', '.wt..wt.', '..w...w.', '..r...r.']);
rdef('ember', '余烬之心', 1, { burn: 18 }, '攻击有 18% 几率点燃', ['...o....', '..oo..o.', '.oyo.oo.', '.oyyoyo.', 'royYyyor', 'royYYyor', '.rooyor.', '..rrrr..']);
rdef('rime', '永冻霜晶', 1, { chill: 18 }, '攻击有 18% 几率冰缓，叠满冻结', ['...C....', '.b.Cc.b.', '..bCcb..', 'CCCwcccc', '..bccb..', '.b.cc.b.', '...c....']);
rdef('drum', '雷鸣鼓', 1, { shock: 18 }, '攻击有 18% 几率感电并连锁', ['.yyyyyy.', 'yttttttn', 'nyyyyyyn', 'nbybbybn', 'nybyybyn', 'nyyyyyyn', '.nnnnnn.']);
rdef('vial', '腐毒瓶', 1, { venom: 18 }, '攻击有 18% 几率使敌人中毒', ['..nnn...', '..sws...', '..sws...', '.sggws..', 'sggggws.', 'sgGgggs.', 'sGGggGs.', '.sssss..']);
rdef('keg', '火药桶', 2, { boom: 1 }, '敌人死亡时 25% 几率爆炸', ['...y....', '..o.....', '.nnNnn..', 'ssssssS.', 'nnNrNnN.', 'nnrrrnN.', 'ssssssS.', '.nnNnN..']);
rdef('thorn', '荆棘冠', 1, { thorn: 18, armor: 4 }, '护甲 +4，受击反弹伤害', ['g..g..g.', 'G.gG.gG.', 'GGgGGgGG', 'nGnnGnnG', 'nnGnnGnn', 'NNNNNNNN']);
rdef('prism', '分光棱镜', 4, { proj: 1 }, '投射物 +1（近战改为范围 +15%）', ['...ww...', '...wC...', '..wcCb..', '..wcCb..', '.wccCbb.', '.wccCbp.', 'rroyggbp']);
rdef('glass', '时光沙漏', 2, { cdr: 12 }, '卷轴冷却 -12%', ['yyyyyyyy', '.sYYYYs.', '..sYYs..', '...ss...', '..s.Ys..', '.s.YY.s.', '.sYYYYs.', 'yyyyyyyy']);
rdef('lens', '鹰眼镜片', 1, { crit: 9 }, '暴击率 +9%', ['..yyyy..', '.yCCcby.', 'yCwCccby', 'yCCcccby', '.ycccby.', '..yyyyn.', '......nn', '.......n']);
rdef('skull', '处刑者颅骨', 2, { critd: 40 }, '暴击伤害 +40%', ['.tttttt.', 'tttttttT', 'tkkttkkT', 'tkrttkrT', 'tttkkttT', '.tttttT.', '.tTtTtT.']);
rdef('plume', '凤凰羽', 4, { revive: 1 }, '死亡时复活一次（消耗）', ['......yy', '....oyYy', '...oyYyo', '..oyYyr.', '.royyor.', '.ryoor..', '.R......', 'R.......']);
rdef('scale', '黄金天平', 3, { greed: 1 }, '每持有 100 金币伤害 +2%（最高 40%）', ['...yy...', 'yyyyyyyy', 'y..yy..y', 'y..yy.yy', 'yy.yy.oo', 'oo.yy...', '...yy...', '..yyyy..']);
rdef('aegis', '守护者符盾', 2, { shield: 30 }, '获得可再生护盾（30 点）', ['ssssssss', 'sbbYYbbs', 'sbbYYbbs', 'sYYYYYYs', 'sbbYYbbs', '.sbYYbs.', '..sbbs..', '...ss...']);
rdef('dice', '命运骰子', 3, { luck: 10, dice: 1 }, '宝箱 +1 件掉落（最多 +2），幸运 +10', ['.wwwwww.', 'wwwwwwws', 'wkwwwkws', 'wwwwwwws', 'wwwkwwws', 'wwwwwwws', 'wkwwwkws', '.ssssss.']);
rdef('mask', '狂战面具', 3, { rage: 1 }, '生命越低伤害越高（最高 +60%）', ['R.rrrr.R', 'RrrrrrrR', 'rkkrrkkr', 'rrykykrr'.slice(0, 8), 'rrrrrrrr', 'rwkwkwkr', '.rrrrrr.', '..R..R..']);
rdef('giant', '巨人药剂', 2, { aoe: 18, hp: 15 }, '范围 +18%，生命上限 +15', ['...nn...', '..sssS..', '...sS...', '..smms..', '.smmmms.', 'smwmmmms', 'smmmmmms', '.ssssss.']);
rdef('blade', '断首之刃', 2, { open: 1 }, '对生命高于 80% 的敌人伤害 +35%', ['nnnnnnnn', 'n.ssss.n', 'n.sswsSn', 'n.swsS.n', 'n.wsS..n', 'n.S....n', 'n......n', 'NNNNNNNN']);
rdef('lamp', '幽魂灯', 3, { wisp: 1 }, '获得一只环绕你并自动攻击的幽魂', ['...yy...', '..y..y..', '.yyyyyy.', '.ycCcCy.', '.ycwwcy.', '.ycCccy.', '.yyyyyy.', '..yyyy..']);
rdef('tome', '智慧之书', 1, { xp: 20 }, '经验获取 +20%', ['.pppppp.', 'ppppppPt', 'ppyypPPt', 'pyppypPt', 'ppyyppPt', 'ppppppPt', '.PPPPPPt', '..tttttt']);

/* ---------- 铁匠定制武器：外观由 AI 或本地规则给出，数值永远由游戏掷出 ---------- */
const FX_OF = { sword: ['wave', 'quake', 'shades'], axe: ['quake', 'wave', 'shades'], dagger: ['shades', 'wave'], hammer: ['smite', 'quake'], bow: ['split', 'blast', 'shades'], gun: ['blast', 'shades'], staff: ['sun', 'shades'], orb: ['omni', 'shades'] };
const FX_N = Object.fromEntries(Object.values(W).filter(w => w.fx).map(w => [w.fx.k, w.fx.n]));
const safeTxt = (s, n) => String(s ?? '').replace(/[<>&"'`\\\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
function cleanCus(c) {
  if (!c || !Object.hasOwn(WT, c.t) || ![0, 1, 2, 3, 4].includes(c.q) || !Array.isArray(c.pal) || c.pal.length !== 6 || !c.pal.every(v => Number.isInteger(v) && v >= 0 && v <= 0xffffff)) return null;
  const n = safeTxt(c.n, 10); if (!n) return null; let art = null;
  if (Array.isArray(c.art) && c.art.length === 12) { art = c.art.map(r => String(r).replace(/[^ABCGHJ.]/g, '.').slice(0, 12).padEnd(12, '.')); const k = art.join('').replace(/\./g, '').length; if (k < 14 || k > 110) art = null; }
  return { n, ds: safeTxt(c.ds, 40), t: c.t, q: c.q, el: EN[c.el] ? c.el : 0, fx: c.q === 4 ? (FX_OF[c.t].includes(c.fx) ? c.fx : FX_OF[c.t][0]) : 0, pal: c.pal.slice(), art, ai: c.ai ? 1 : 0 };
}
/* 把定制外观注册成武器定义，读档和导入后都要重新注册 */
function regCus(it) {
  if (!it || !it.cus) return true; if (!/^ai_\w{1,30}$/.test(it.id) || !(it.cus = cleanCus(it.cus))) return false; const c = it.cus;
  W[it.id] = { id: it.id, k: 'w', n: c.n, t: c.t, q: c.q, pal: WP(...c.pal), art: c.t === 'dagger' ? 'dagger' : c.t, grid: c.art, el: c.el, ds: c.ds, fx: c.fx ? { k: c.fx, n: FX_N[c.fx] } : 0, st: {}, cus: 1, ai: c.ai }; delete _runs[it.id]; delete _icons[it.id]; return true;
}

const CATALOG = [...Object.values(W), ...Object.values(SC), ...Object.values(RL)];

/* ---------- 图标 / 模型 ---------- */
function artOf(def) {
  if (def.k === 'w') return { g: def.grid || ART[def.art], p: def.pal, em: def.q >= 3 || def.el ? 'J' : '' };
  if (def.k === 'r') return { g: def.a, p: PAL, em: '' }; if (def.k === 'a') return { g: def.grid, p: def.pal, em: 'J' };
  const [a, b] = SCOL[def.el], gl = GLYPH[def.key]; const g = ART.scroll.map((r, y) => y >= 4 && y <= 8 ? r.slice(0, 3) + gl[y - 4].replace(/\./g, 'A') + r.slice(8) : r);
  return { g, p: { A: 0xf4e6c4, B: b, C: 0xc9ae7e, H: 0x6a4428, J: b, S: a }, em: 'J' };
}
const _runs = {}, _icons = {};
function runs(def) {
  if (_runs[def.id]) return _runs[def.id];
  const { g, p, em } = artOf(def), o = [], h = g.length, w = Math.max(...g.map(r => r.length));
  g.forEach((r, y) => { for (let x = 0; x < r.length;) { const ch = r[x]; let n = 1; while (r[x + n] === ch) n++; if (ch !== '.') o.push([x + n / 2, h - y - .5, n, p[ch] ?? 0xff00ff, em.includes(ch) ? .7 : 0]); x += n; } });
  return _runs[def.id] = { o, w, h };
}
function icon(def) {
  if (_icons[def.id]) return _icons[def.id];
  const { g, p } = artOf(def), h = g.length, w = Math.max(...g.map(r => r.length)), N = 14, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), ox = (N - w) >> 1, oy = (N - h) >> 1;
  const at = (i, j) => g[j] && g[j][i] && g[j][i] !== '.';
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    if (at(i, j)) { x.fillStyle = css(p[g[j][i]] ?? 0xff00ff); x.fillRect(i + ox, j + oy, 1, 1); }
    else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { x.fillStyle = '#120d18'; x.fillRect(i + ox, j + oy, 1, 1); }
  }
  return _icons[def.id] = c.toDataURL();
}
/* 在节点 M 处绘制挤出模型，s 为像素大小；grip = 握把锚点 */
function drawArt(M, def, s, gx, gy, em = 0) { const { o } = runs(def); for (const [x, y, n, c, e] of o) R.box(M, (x - gx) * s, (y - gy) * s, 0, n * s, s, s * 1.5, c, Math.max(e, em), 4); }

/* ============================================================ 天赋（升级三选一） ============================================================ */
const TL = [
  { id: 'str', n: '蛮力', i: '⚔', st: { dmg: 12 } }, { id: 'haste', n: '迅捷', i: '➶', st: { as: 10 } }, { id: 'vit', n: '体魄', i: '♥', st: { hp: 25 } },
  { id: 'crit', n: '会心', i: '✦', st: { crit: 6 } }, { id: 'critd', n: '致命', i: '✸', st: { critd: 25 } }, { id: 'run', n: '轻盈', i: '➤', st: { ms: 7 } },
  { id: 'vamp', n: '嗜血', i: '♦', st: { ls: 1 } }, { id: 'luck', n: '幸运儿', i: '♣', st: { luck: 14 } }, { id: 'spell', n: '博学', i: '✎', st: { skill: 18 } },
  { id: 'cdr', n: '专注', i: '⧗', st: { cdr: 8 } }, { id: 'aoe', n: '延展', i: '◎', st: { aoe: 12 } }, { id: 'armor', n: '铁皮', i: '⛨', st: { armor: 6 } },
  { id: 'burn', n: '纵火者', i: '♨', st: { burn: 14 } }, { id: 'chill', n: '寒意', i: '❄', st: { chill: 14 } }, { id: 'shock', n: '导体', i: 'ϟ', st: { shock: 14 } }, { id: 'venom', n: '毒师', i: '☠', st: { venom: 14 } },
  { id: 'elite', n: '猎首', i: '♛', st: { elite: 18 } }, { id: 'regen', n: '再生', i: '✚', st: { regen: 1.2 } },
];
const TLX = [
  { id: 'multi', n: '分裂投射', i: '⋔', q: 4, max: 2, st: { proj: 1 }, d: '投射物 +1（近战改为范围 +15%）' },
  { id: 'dash2', n: '残影步', i: '»', q: 3, max: 2, st: { dash: 1 }, d: '闪避次数 +1，闪避时留下灼烧残影' },
  { id: 'exec', n: '处决', i: '☨', q: 4, max: 1, st: { exec: 12 }, d: '直接斩杀生命低于 12% 的非首领敌人' },
  { id: 'frenzy', n: '杀戮狂热', i: '✹', q: 3, max: 1, st: { frenzy: 1 }, d: '每 10 连杀伤害 +4%（最高 40%）' },
  { id: 'echo', n: '卷轴回响', i: '∞', q: 4, max: 1, st: { echo: 1 }, d: '施放卷轴有 30% 几率不进入冷却' },
];
const TQ = [[0, 1, '普通'], [2, 1.6, '稀有'], [3, 2.4, '史诗']];

/* ============================================================ 角色 ============================================================ */
const HERO = {
  /* 编号 war/ran/mag/leek 写在存档里，不要改。an 是两个可切换的形象，pv 是专属被动（逻辑在 game.js） */
  war: { n: '社畜打工人', cls: '牛马', an: ['牛', '马'], w: 'sw0', s: 'blades', st: { hp: 30, armor: 5, meleeD: 12 }, d: '生命 +30 · 护甲 +5 · 近战伤害 +12%', pv: ['加班', '血越少伤害越高，最多 +35%'], col: { hair: 0x3a2a26, main: 0xe4eaf2, dark: 0x343f58, trim: 0x2f6ad8, cape: 0x4a5a78 } },
  ran: { n: '无业游民', cls: '猪狗', an: ['猪', '狗'], w: 'bo0', s: 'mist', st: { crit: 8, ms: 8, dash: 1 }, d: '暴击 +8% · 移速 +8% · 闪避次数 +1', pv: ['躺平', '站着不动时，每秒回复 2% 生命'], col: { hair: 0x5a4034, main: 0x4f9a6a, dark: 0x3a6ab0, trim: 0xf0a040, cape: 0xd8503a } },
  mag: { n: '阿谀奉承之辈', cls: '鸡鸭', an: ['鸡', '鸭'], w: 'st0', s: 'meteor', st: { skill: 25, cdr: 10 }, d: '卷轴伤害 +25% · 冷却 -10%', pv: ['捧杀', '对精英和首领伤害 +20%，商店八折'], col: { hair: 0x2a2230, main: 0x6a3a8a, dark: 0x3a2450, trim: 0xf0b840, cape: 0xc83a4a } },
  leek: { n: '被收割者', cls: '韭菜', an: ['韭菜', '韭黄'], w: 'or0', s: 'clone', st: { gold: 25, luck: 12, regen: 1 }, d: '金币 +25% · 幸运 +12 · 每秒回复 +1', pv: ['割了还会长', '每层一次，倒下后长回来，但被割走一半金币'], col: { hair: 0x3f9a3a, main: 0xf4efe6, dark: 0x46608a, trim: 0xe0403a, cape: 0x3f9a3a } },
};
/* 永久升级 */
const META = [
  { id: 'hp', n: '不灭之躯', i: '♥', d: '生命上限 +10', max: 10, st: { hp: 10 } }, { id: 'dmg', n: '锋锐之魂', i: '⚔', d: '伤害 +4%', max: 10, st: { dmg: 4 } }, { id: 'luck', n: '命运眷顾', i: '♣', d: '幸运 +5', max: 10, st: { luck: 5 } },
  { id: 'xp', n: '老兵记忆', i: '✎', d: '经验 +6%', max: 8, st: { xp: 6 } }, { id: 'gold', n: '商人血脉', i: '$', d: '起始金币 +40，金币 +5%', max: 8, st: { gold: 5 } }, { id: 'pot', n: '药剂行囊', i: '✚', d: '药水上限 +1', max: 3, st: {} },
];
const metaCost = (l) => 20 + l * 25;

/* ============================================================ 怪物 ============================================================ */
const EN_T = {
  slime: { n: '史莱姆', hp: 24, d: 7, sp: 2, r: .42, xp: 3, ai: 'hop' }, skel: { n: '骷髅兵', hp: 32, d: 10, sp: 2.5, r: .36, xp: 4, ai: 'melee', rg: 1.25, wu: .42 },
  archer: { n: '骷髅射手', hp: 22, d: 9, sp: 2.1, r: .34, xp: 5, ai: 'shoot', rg: 7.5, wu: .6 }, bat: { n: '蝙蝠', hp: 13, d: 6, sp: 3.9, r: .3, xp: 3, ai: 'bat', fly: 1 },
  bomber: { n: '爆破地精', hp: 18, d: 24, sp: 3.4, r: .34, xp: 5, ai: 'bomb' }, brute: { n: '食人魔', hp: 105, d: 22, sp: 1.6, r: .62, xp: 14, ai: 'slam', rg: 2, wu: .9 },
  mage: { n: '邪术师', hp: 28, d: 14, sp: 1.8, r: .36, xp: 7, ai: 'cast', rg: 8, wu: .7 }, spider: { n: '晶刺蛛', hp: 20, d: 8, sp: 3.6, r: .4, xp: 4, ai: 'leap', rg: 4.2, wu: .45 },
  thief: { n: '藏宝地精', hp: 90, d: 0, sp: 4.1, r: .38, xp: 20, ai: 'flee' },
};
const BOSS = [
  { id: 'king', n: '骸骨君王', t: '墓穴的看守者', hp: 900, d: 18, r: .95, sp: 2.1, atk: ['charge', 'fan', 'summon', 'slam'] },
  { id: 'golem', n: '熔炉巨像', t: '永不熄灭的怒火', hp: 1100, d: 20, r: 1.15, sp: 1.7, atk: ['slam', 'rain', 'ring', 'lines'] },
  { id: 'queen', n: '霜织女王', t: '冰窟深处的低语', hp: 1000, d: 19, r: 1.05, sp: 2.6, atk: ['leapb', 'fan', 'summon', 'spiral'] },
  { id: 'eye', n: '虚空之眼', t: '它看见了你的一切', hp: 1150, d: 21, r: 1.05, sp: 2, atk: ['spiral', 'lines', 'ring', 'rain'] },
];
const ELITE = { swift: ['迅捷', 0x7af0ff], giant: ['巨型', 0xff9a5a], flame: ['烈焰', 0xff5a2a], frost: ['冰霜', 0x7ac8ff], split: ['分裂', 0x9aff6a] };

/* ============================================================ 场景主题 ============================================================ */
const BIOME = [
  { n: '遗忘墓穴', fl: [0x6a7284, 0x5d6678, 0x747a88], wl: 0x707c94, tr: 0x8b7a5a, pit: 0x2fc7b0, pe: .5, torch: 0xffa040, deco: 'crypt', mobs: ['skel', 'slime', 'bat', 'archer'], add: ['brute', 'bomber'], tint: 0x7ad06a,
    env: { ambHi: [.17, .23, .33], ambLo: [.06, .08, .14], sun: [.2, .32, .46], fog: [.008, .016, .03], gradeLo: [.88, 1.02, 1.12], gradeHi: [1.08, 1, .9] } },
  { n: '余烬熔炉', fl: [0x6e5850, 0x62504c, 0x7a6052], wl: 0x8a6656, tr: 0xb07a3a, pit: 0xff6a1e, pe: 1, torch: 0xff7a2a, deco: 'forge', mobs: ['bomber', 'skel', 'slime', 'brute'], add: ['mage', 'archer'], tint: 0xff7a3a,
    env: { ambHi: [.27, .19, .18], ambLo: [.17, .07, .05], sun: [.34, .24, .2], fog: [.03, .01, .006], gradeLo: [1.04, .96, .98], gradeHi: [1.08, 1, .88] } },
  { n: '霜语冰窟', fl: [0x7aa0b8, 0x6c92ae, 0x8ab0c4], wl: 0x86b4d0, tr: 0xd0ecf8, pit: 0x3a9aff, pe: .7, torch: 0x7ae0ff, deco: 'ice', mobs: ['spider', 'archer', 'slime', 'bat'], add: ['mage', 'brute'], tint: 0x8adcff,
    env: { ambHi: [.2, .28, .38], ambLo: [.08, .12, .22], sun: [.26, .36, .46], fog: [.012, .03, .05], gradeLo: [.9, 1, 1.12], gradeHi: [1.02, 1.01, .97] } },
  { n: '虚空圣所', fl: [0x5c4e7c, 0x524672, 0x685690], wl: 0x6a5696, tr: 0xe0b050, pit: 0xb040ff, pe: 1, torch: 0xe070ff, deco: 'void', mobs: ['mage', 'spider', 'skel', 'bat'], add: ['brute', 'bomber', 'archer'], tint: 0xc070ff,
    env: { ambHi: [.23, .18, .36], ambLo: [.13, .06, .2], sun: [.3, .24, .44], fog: [.018, .008, .035], gradeLo: [1, .94, 1.1], gradeHi: [1.08, 1, .94] } },
];

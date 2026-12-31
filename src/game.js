'use strict';
/* ============================================================ 存档 ============================================================ */
const SAVE_K = 'emberloot.v1', RUN_K = 'emberloot.run';
const Meta = Object.assign({ codex: {}, embers: 0, up: {}, best: 0, runs: 0, kills: 0, heir: null, set: { sfx: true, mus: true, auto: true, autocast: false, sell: 0, shake: true }, daily: {}, tut: 0 }, (() => { try { return JSON.parse(localStorage.getItem(SAVE_K)) || {}; } catch { return {}; } })());
const saveMeta = () => { try { localStorage.setItem(SAVE_K, JSON.stringify(Meta)); } catch { } };
const defOf = it => it.k === 'w' ? W[it.id] : it.k === 's' ? SC[it.key] : RL[it.key];
const codexN = () => Object.keys(Meta.codex).length;

/* ============================================================ 状态 ============================================================ */
const G = { mode: 'title', t: 0, floor: 1, map: null, en: [], pr: [], dr: [], pt: [], nums: [], zones: [], clouds: [], slashes: [], bolts: [], rings: [], allies: [], later: [], shake: 0, hs: 0, slow: 0, combo: 0, comboT: 0, stopT: 0, vig: 0, flow: null, flowT: 0, bossE: null, stat: null };
let P = null, S = {};
const cell = (x, z) => G.map.at(Math.floor(x), Math.floor(z));
const solid = (x, z) => cell(x, z) !== 1; const blocksShot = (x, z) => { const v = cell(x, z); return v === 0 || v === 2 || v === 4; };
const later = (t, fn) => G.later.push({ t, fn });

/* ============================================================ 物品 ============================================================ */
let uid = 1;
function rollRar(b = 1) { const l = b * (1 + (S.luck || 0) / (100 + (S.luck || 0) * .5)), r = Math.random(); if (r < .005 * l) return 4; if (r < .032 * l) return 3; if (r < .15 * l) return 2; if (r < .5 * Math.max(1, l * .7)) return 1; return 0; }
function mkWeapon(q, lv, type, id) {
  const pool = Object.values(W).filter(w => !w.cus && w.q === q && (!type || w.t === type)), d = id ? W[id] : pick(pool), it = { k: 'w', id: d.id, lv: Math.max(1, lv), enh: 0, aff: [], u: uid++ + '' + Date.now() % 1e5 };
  if (d.q >= 2 && Math.random() < .05) it.anc = 1; const n = RAR[d.q].aff + (it.anc ? 1 : 0), keys = Object.keys(AFF);
  while (it.aff.length < n) { const k = pick(keys); if (it.aff.some(a => a[0] === k) || k === 'proj' && (d.q < 3 || Math.random() < .5)) continue; const a = AFF[k], sc = k === 'proj' ? 1 : (1 + d.q * .12) * (it.anc ? 1.4 : 1), v = rand(a[1], a[2]) * sc; it.aff.push([k, k === 'ls' ? Math.round(v * 10) / 10 : Math.round(v)]); }
  return it;
}
/* 定制武器：词缀种类优先按主题，数值和普通武器用同一套范围 */
function mkCustom(raw, q, lv) {
  const u = uid++ + '' + Date.now() % 1e9, cus = cleanCus({ ...raw, q }); if (!cus) return null; const it = { ...mkWeapon(q, lv, cus.t), id: 'ai_' + u, u, cus }; const want = (raw.aff || []).filter(k => AFF[k] && k !== 'proj').slice(0, it.aff.length);
  want.forEach((k, i) => { if (it.aff.some(a => a[0] === k)) return; const j = it.aff.findIndex(a => !want.includes(a[0])); if (j < 0) return; const a = AFF[k], v = rand(a[1], a[2]) * (1 + q * .12) * (it.anc ? 1.4 : 1); it.aff[j] = [k, k === 'ls' ? Math.round(v * 10) / 10 : Math.round(v)]; }); regCus(it); return it;
}
/* 本地工艺：断网、没有服务或额度用完时，用关键词拼出一把 */
function localSmith(txt) {
  const has = r => r.test(txt), t = has(/弓|弦|箭/) ? 'bow' : has(/枪|炮|铳|喷|射/) ? 'gun' : has(/锤|锅|砖|棒|铲|桶/) ? 'hammer' : has(/斧|锯|琴|吉他/) ? 'axe' : has(/匕|针|叉|筷|笔|牙|爪/) ? 'dagger' : has(/杖|伞|棍|魔法/) ? 'staff' : has(/球|灯|眼|瓜|蛋|书/) ? 'orb' : has(/剑|刀|勺|鱼/) ? 'sword' : pick(Object.keys(WT));
  const el = has(/火|辣|烧|炎|焰|热|熔/) ? 'fire' : has(/冰|冷|雪|霜|冻|凉/) ? 'ice' : has(/雷|电|闪/) ? 'shock' : has(/毒|臭|酸|腐|蘑菇/) ? 'poison' : 0, p = { fire: FLAME, ice: FROST, shock: VOLT, poison: VENOM }[el] || pick([NIGHT, BLOOD, GOLD, ABYSS, ARC]);
  const n = safeTxt(txt, 40).replace(/[，。！？、,.!?\s]/g, '').replace(/^(一把|一个|一根|我想要|我要|来一把|给我)+/, ''), src = pick(Object.values(W).filter(w => w.t === t && !w.cus && w.q > 1));
  return { n: n.length > 8 ? n.slice(-8) : n || '无名之器', ds: pick(['铁匠盯着图纸看了很久，说：行吧。', '出炉时，铁匠自己也没忍住笑。', '说明书上只有一行字：别问。', '听说灵感来自某位顾客的胡言乱语。']), t, el, fx: pick(FX_OF[t]), aff: el ? [{ fire: 'burn', ice: 'chill', shock: 'shock', poison: 'dmg' }[el]] : [], pal: ['A', 'B', 'C', 'G', 'H', 'J'].map(k => p[k]), art: ART[src.art], ai: 0 };
}
const allItems = (p, fs) => [...p.eq, ...p.bag, ...(fs ? [...fs.dr.map(d => d.it), ...fs.objs.flatMap(o => (o.stock || []).map(s => s.it))] : [])].filter(Boolean);
const wdmg = it => { const d = W[it.id]; return WT[d.t].d * RAR[d.q].m * (it.anc ? 1.15 : 1) * Math.pow(1.14, it.lv - 1) * (1 + it.enh * .1); };
const wpow = it => { const d = W[it.id], t = WT[d.t]; let v = wdmg(it) * t.r * (t.pel || 1) * (t.melee ? 1.15 : 1); const wt = { dmg: 1, as: 1, crit: .7, critd: .25, ls: 5, aoe: .4, skill: .4, elite: .3, proj: 30, burn: .35, chill: .25, shock: .4, hp: .25, cdr: .5, ms: .5, armor: .8 }; let m = 0; for (const [k, a] of it.aff) m += (wt[k] || .15) * a; for (const k in d.st) m += (wt[k] || .15) * d.st[k]; return Math.round(v * (1 + m / 100) * (d.fx ? 1.35 : 1) * (d.el ? 1.12 : 1)); };
const iname = it => { const d = defOf(it); return (it.anc ? '远古·' : '') + d.n + (it.enh ? ' +' + it.enh : '') + (it.k === 's' && it.lv > 1 ? ' Lv' + it.lv : ''); };
const rollScroll = (b = 1) => { const q = Math.max(1, rollRar(b * 2.2)); const c = Object.values(SC).filter(s => s.q <= q); const w = c.map(s => s.q === q ? 4 : 1); let r = Math.random() * w.reduce((a, v) => a + v, 0); for (let i = 0; i < c.length; i++) if ((r -= w[i]) <= 0) return { k: 's', key: c[i].key, lv: 1 }; return { k: 's', key: 'chain', lv: 1 }; };
const rollRelic = (b = 1) => { let q = rollRar(b * 1.8); const c = Object.values(RL).filter(s => s.q === q); return { k: 'r', key: pick(c).key }; };
function salvage(it) { const d = defOf(it), g = Math.round((3 + (it.lv || 1) * .8) * [1, 2, 4, 9, 22][d.q] * (1 + (S.gold || 0) / 100)); P.gold += g; return g; }

/* ============================================================ 属性 ============================================================ */
const curW = () => P.eq[P.cur] || P.eq[1 - P.cur];
function calc() {
  S = { dmg: 0, as: 0, crit: 5, critd: 60, hp: 100, hpp: 0, ms: 0, ls: 0, luck: 0, cdr: 0, aoe: 0, skill: 0, elite: 0, gold: 0, xp: 0, burn: 0, chill: 0, shock: 0, venom: 0, armor: 0, regen: .5, proj: 0, dash: 1, thorn: 0, pickR: 0, shield: 0, meleeD: 0 };
  const add = (st, m = 1) => { for (const k in st) S[k] = (S[k] || 0) + st[k] * m; };
  add(HERO[P.hero].st); add({ hp: 10, dmg: 3 }, P.lv - 1); add(P.tal); for (const k in P.rel) add(RL[k].st, P.rel[k]);
  for (const m of META) add(m.st, Meta.up[m.id] || 0); add({ dmg: .5, hp: 1 }, codexN()); for (const k in P.bless) add(P.bless[k]);
  const w = curW(), d = W[w.id]; add(d.st); add(WT[d.t].st || {}); for (const [k, v] of w.aff) S[k] = (S[k] || 0) + v;
  S.cdr = Math.min(60, S.cdr); S.mhp = Math.round(S.hp * (1 + S.hpp / 100)); if (P.hp > S.mhp) P.hp = S.mhp; if (WT[d.t].melee) { S.dmg += S.meleeD; S.aoe += S.proj * 15; }
  S.wd = wdmg(w); S.rate = WT[d.t].r * (1 + S.as / 100); S.ar = Math.sqrt(1 + S.aoe / 100); S.power = S.wd * WT[d.t].r * (WT[d.t].pel || 1) * .5;
}
const addTal = st => { for (const k in st) P.tal[k] = Math.round(((P.tal[k] || 0) + st[k]) * 10) / 10; };
const potMax = () => 3 + (Meta.up.pot || 0);

/* ============================================================ 流程 ============================================================ */
function newRun(hero, o = {}) {
  const h = HERO[hero];
  P = { hero, lv: 1, xp: 0, hp: 999, shield: 0, gold: (Meta.up.gold || 0) * 40, pot: 2, eq: [mkWeapon(0, 1, 0, h.w), null], cur: 0, bag: [], scr: [{ key: h.s, lv: 1, cd: 0 }, null, null, null], rel: {}, tal: {}, talN: {}, bless: {}, x: 0, z: 0, yaw: 0, ph: 0, mv: 0, atkT: 0, anim: -1, dashN: 1, dashT: 0, dashR: 0, inv: 0, hitN: 0, shT: 0, pend: 0, insp: Meta.aiN ? 0 : 1 };
  G.run = { seed: o.seed || Math.floor(Math.random() * 1e9), daily: o.daily || 0, kills: 0, elites: 0, bosses: 0, time: 0, dmgMax: 0, comboMax: 0, legs: 0, found: [], newC: 0, dealt: 0 };
  if (o.heir && Meta.heir) { const w = { ...Meta.heir, lv: 1, enh: 0 }; P.eq[1] = P.eq[0]; P.eq[0] = w; }
  codex('w', h.w); codex('s', 's_' + h.s); Meta.runs++; saveMeta(); calc(); P.hp = S.mhp; enterFloor(1);
}
/* 本层进度：地图由种子重建，只记录与初始状态的差异 */
function floorState() {
  const m = G.map, alive = new Set(G.en.filter(e => !e.dead && e.sid !== undefined).map(e => e.sid)), props = new Set(m.props.map(p => p.pi));
  return { sidN: G.sidN, dead: [...Array(G.sidN).keys()].filter(i => !alive.has(i)), broken: [...Array(m.propN).keys()].filter(i => !props.has(i)), x: P.x, z: P.z, seen: m.seen.join(''),
    objs: m.objs.filter(o => o.k !== 'portal').map(o => ({ q: o.q, used: !!o.used, looted: o.looted, stock: o.stock, opts: o.opts })), dr: G.dr.filter(d => !d.dead).map(d => ({ it: d.it, q: d.q, x: d.x, z: d.z })) };
}
function restoreFloor(f) {
  const m = G.map; if (!f || f.sidN !== G.sidN || f.objs.length !== m.objs.length) return false; const dead = new Set(f.dead), br = new Set(f.broken);
  G.en = G.en.filter(e => !dead.has(e.sid)); if (!G.en.includes(G.bossE)) G.bossE = null; m.props = m.props.filter(p => !br.has(p.pi)); for (let i = 0; i < m.seen.length; i++) m.seen[i] = +f.seen[i] || 0;
  m.objs.forEach((o, i) => { Object.assign(o, f.objs[i]); if ((o.k === 'chest' || o.k === 'cursed') && o.used) { if (o.looted) o.open = 1; else o.used = false; } }); // 开到一半的箱子重新来过
  G.dr = f.dr.map(d => ({ ...d, y: .2, vx: 0, vy: 0, vz: 0, t: 0, ph: rand(6) })); if (cell(f.x, f.z) === 1) { P.x = f.x; P.z = f.z; } if (!G.en.some(e => e.guard || e.boss)) openPortal(); return true;
}
function saveRun() { if (!G.live || !P || P.hp <= 0) return false; try { const { blades, ...p } = P; localStorage.setItem(RUN_K, JSON.stringify({ P: p, floor: G.floor, run: G.run, fs: floorState() })); return true; } catch { return false; } }
const autoSave = () => { if (saveRun()) saveMeta(); };
const loadRun = () => { try { return JSON.parse(localStorage.getItem(RUN_K)); } catch { return null; } };
function resume() { const r = loadRun(); if (!r) return; allItems(r.P, r.fs).forEach(regCus); P = r.P; if (P.insp === undefined) P.insp = Meta.aiN ? 0 : 1; G.run = r.run; calc(); enterFloor(r.floor, true, r.fs); }
function enterFloor(n, noSave, fs) {
  G.floor = n; for (const k of ['en', 'pr', 'dr', 'pt', 'nums', 'zones', 'clouds', 'slashes', 'bolts', 'rings', 'later']) G[k] = []; G.bossE = G.curse = G.decoy = G.breath = G.near = null; P.blades = null; G.stopT = 0; G.combo = 0;
  const r = mulberry(G.run.seed + n * 7919); G.map = genDungeon(n, r); const st = G.map.start; P.x = st.cx + .5; P.z = st.cz + .5; P.yaw = .785; G.pet = { x: P.x + 1, z: P.z, yaw: 0, ph: 0, mv: 0, carry: null, cT: 0 };
  G.cx = P.x; G.cz = P.z; P.kx = P.kz = 0; P.anim = -1; P.dashT = 0; G.allies = G.allies.filter(a => a.wisp); syncWisps(); G.flowT = 0;
  spawnFloor(r); G.en.forEach((e, i) => { e.sid = i; }); G.sidN = G.en.length; G.map.props.forEach((p, i) => { p.pi = i; }); G.map.propN = G.map.props.length;
  if (restoreFloor(fs)) { P.inv = 2; G.cx = P.x; G.cz = P.z; G.pet.x = P.x; G.pet.z = P.z; } else { P.hp = Math.min(S.mhp, P.hp + S.mhp * .25); P.shield = S.shield; } G.live = true; G.saveT = 0; G.mode = 'play'; Snd.mood(G.bossE ? 2 : 1); if (!noSave) saveRun(); calcFlow(); UI.floor(); UI.hud(true);
}
const eScale = f => 1.2 * Math.pow(1.47, f - 1) * (1 + Math.max(0, f - 8) * .06), dScale = f => 1.15 * Math.pow(1.19, f - 1);
function mkEnemy(k, x, z, o = {}) {
  const t = EN_T[k], f = G.floor, B = G.map.B, e = { k, x, z, y: t.fly ? 1.1 : 0, yaw: rand(TAU), r: t.r, ai: t.ai, sp: t.sp * rand(.9, 1.1), dmg: t.d * dScale(f), xp: t.xp * (1 + f * .3), sc: rand(.94, 1.08), ph: rand(6), s0: rand(9), mv: 0, t: rand(.3, 1.6), flash: 0, kx: 0, kz: 0, act: 0, chill: 0, frz: 0, burn: 0, burnD: 0, psn: 0, psnN: 0, shk: 0, stun: 0, fly: t.fly, awake: !!o.awake, spawn: o.rise ? .7 : 0, n: t.n, c: B.tint, c2: mix({ bat: 0x5a4668, brute: 0x7a9a5a, mage: 0x5a3a7a, spider: 0x6ab0d8 }[k] || 0x888888, B.tint, .3) };
  e.mhp = t.hp * eScale(f) * rand(.92, 1.08); if (o.elite) { e.elite = o.elite; e.n = ELITE[o.elite][0] + '·' + t.n; e.mhp *= o.guard ? 6.5 : 5; e.dmg *= 1.35; e.xp *= 6; e.sc *= o.elite === 'giant' ? 1.7 : 1.35; e.r *= o.elite === 'giant' ? 1.5 : 1.25; if (o.elite === 'swift') e.sp *= 1.5; if (o.elite === 'giant') e.mhp *= 1.5; }
  if (o.guard) e.guard = 1; e.hp = e.mhp; if (o.small) { e.sc *= .65; e.mhp *= .35; e.hp = e.mhp; e.xp *= .3; e.noLoot = 1; } G.en.push(e); return e;
}
function mkBoss() {
  const i = Math.floor((G.floor - 1) / 5) % 4, b = BOSS[i], o = G.map.exit, e = { k: b.id, boss: 1, elite: 'boss', def: b, x: o.cx + .5, z: o.cz - 3, y: 0, yaw: .785, r: b.r, ai: 'boss', sp: b.sp, dmg: b.d * dScale(G.floor), xp: 60 * (1 + G.floor * .3), sc: b.id === 'king' ? 2.3 : b.id === 'golem' ? 1.75 : b.id === 'queen' ? 1.55 : 1.75, ph: 0, s0: 0, mv: 0, t: 2, flash: 0, kx: 0, kz: 0, act: 0, chill: 0, frz: 0, burn: 0, burnD: 0, psn: 0, psnN: 0, shk: 0, stun: 0, awake: false, spawn: 0, n: b.n, c: 0, c2: 0x6ab8e8, ai2: 0 };
  e.mhp = e.hp = b.hp * eScale(G.floor) * 2.3; G.en.push(e); G.bossE = e;
}
function spawnFloor(r) {
  const m = G.map, f = G.floor; if (m.boss) { mkBoss(); return; } const mobs = m.B.mobs.concat(f % 5 >= 2 || f > 5 ? m.B.add : []);
  for (const o of m.rooms) {
    if (o.kind === 'start') continue; const n = Math.min(20, Math.round(8 + f * .55 + r() * 4)), main = pick(mobs, r), sec = pick(mobs, r); let c = 0;
    const spot = () => { for (let i = 0; i < 40; i++) { const x = o.x + 1.5 + r() * (o.w - 3), z = o.z + 1.5 + r() * (o.h - 3); if (cell(x, z) === 1 && !m.objs.some(b => hyp(b.x - x, b.z - z) < 1.3)) return [x, z]; } return [o.cx + .5, o.cz + .5]; };
    let heavy = 0; while (c < n) { let k = r() < .55 ? main : r() < .7 ? sec : pick(mobs, r); if (k === 'brute' && heavy++ > 1) k = 'slime'; if (k === 'mage' && heavy++ > 3) k = 'skel'; const [x, z] = spot(); mkEnemy(k, x, z).room = o; c += k === 'brute' ? 2 : 1; }
    if (o.kind === 'exit') { const [x, z] = [o.cx + .5, o.cz + .5]; mkEnemy(pick(['brute', 'skel', 'mage', 'spider'], r), x, z, { elite: pick(Object.keys(ELITE), r), guard: 1 }).room = o; }
    else if (r() < .3 + f * .015) { const [x, z] = spot(); mkEnemy(main, x, z, { elite: pick(Object.keys(ELITE), r) }).room = o; }
  }
  if (r() < .3 && f > 1) { const o = pick(m.rooms.slice(1), r); mkEnemy('thief', o.cx + .5, o.cz + .5); }
}

/* ============================================================ 流场寻路 ============================================================ */
function field(x, z, max = 9999) { const g = G.map.g, d = new Int16Array(GN * GN).fill(-1), s = Math.floor(z) * GN + Math.floor(x), q = [s]; d[s] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; if (d[c] >= max) break; for (const k of [1, -1, GN, -GN]) if (d[c + k] < 0 && g[c + k] === 1) { d[c + k] = d[c] + 1; q.push(c + k); } } return d; }
const calcFlow = () => { G.flow = field(P.x, P.z, 40); };
function flowDir(d, x, z) { const cx = Math.floor(x), cz = Math.floor(z); let b = d[cz * GN + cx], bx = 0, bz = 0; if (b < 0) b = 9999; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const v = d[(cz + j) * GN + cx + i]; if (v < 0 || i && j && (d[cz * GN + cx + i] < 0 || d[(cz + j) * GN + cx] < 0)) continue; if (v < b) { b = v; bx = cx + i + .5 - x; bz = cz + j + .5 - z; } } const l = hyp(bx, bz) || 1; return [bx / l, bz / l]; }
function los(x0, z0, x1, z1) { const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d * 2.5); for (let i = 1; i < n; i++) if (solid(lerp(x0, x1, i / n), lerp(z0, z1, i / n))) return false; return true; }
function moveC(o, dx, dz, r) { const h = (x, z) => solid(x - r, z - r) || solid(x + r, z - r) || solid(x - r, z + r) || solid(x + r, z + r); let ok = true; if (r > .2 && h(o.x, o.z)) r = Math.max(.12, r - .12), h(o.x, o.z) && (r = .1); if (!h(o.x + dx, o.z)) o.x += dx; else ok = false; if (!h(o.x, o.z + dz)) o.z += dz; else ok = false; return ok; }

/* ============================================================ 特效 ============================================================ */
function spark(x, y, z, c, n = 6, sp = 3, up = 2, sz = .09, life = .5, g = 9) { for (let i = 0; i < n && G.pt.length < 700; i++) { const a = rand(TAU), v = rand(.3, 1) * sp; G.pt.push({ x, y, z, vx: Math.cos(a) * v, vy: rand(.4, 1.2) * up, vz: Math.sin(a) * v, l: life * rand(.6, 1.2), m: life, s: sz * rand(.7, 1.4), c, g }); } }
function chunk(x, y, z, c, n, sp = 3.5) { for (let i = 0; i < n && G.pt.length < 700; i++) { const a = rand(TAU), v = rand(.3, 1) * sp; G.pt.push({ x: x + rand(-.2, .2), y: y + rand(-.2, .3), z: z + rand(-.2, .2), vx: Math.cos(a) * v, vy: rand(2, 5), vz: Math.sin(a) * v, l: rand(.5, 1), m: 1, s: rand(.09, .2), c: shade(c, rand(.7, 1.15)), g: 15, solid: 1, a: rand(6) }); } }
const ring = (x, z, r, c, l = .35, w = .35) => G.rings.push({ x, z, r, c, t: 0, l, w });
const shake = v => { if (Meta.set.shake) G.shake = Math.min(.55, Math.max(G.shake, v)); };
const num = (x, y, z, v, c, s = 1) => { if (G.nums.length > 70) G.nums.shift(); G.nums.push({ x: x + rand(-.25, .25), y, z, v, c, s, t: 0 }); };
const bolt = (a, b, c = 0xffe95c) => { const p = [a], n = Math.max(2, Math.ceil(hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .55)); for (let i = 1; i < n; i++) p.push([lerp(a[0], b[0], i / n) + rand(-.2, .2), lerp(a[1], b[1], i / n) + rand(-.2, .2), lerp(a[2], b[2], i / n) + rand(-.2, .2)]); p.push(b); G.bolts.push({ p, c, t: .16 }); };
function boom(x, z, r, dmg, el, o = {}) { const c = EC[el] || 0xffb040; ring(x, z, r, c); spark(x, .4, z, c, Math.min(18, 6 + r * 4), r * 2.6, 3.4, .13, .5); G.flashL = { x, z, c, t: .18, r: r * 3.2 }; Snd.play(el === 'ice' ? 'ice' : 'boom', .07); shake(.06 + r * .03); if (dmg) for (const e of G.en) if (!e.dead && hyp(e.x - x, e.z - z) < r + e.r) hit(e, dmg, { el, kb: o.kb ?? 3, fx: x, fz: z, sec: 1, skill: o.skill }); breakProps(x, z, r); }
function strike(x, z, dmg, o = {}) { bolt([x + rand(-.6, .6), 8, z + rand(-.6, .6)], [x, 0, z], 0xffffa0); boom(x, z, 1.1 * S.ar, dmg, 'shock', { kb: 1, ...o }); Snd.play('zap'); }

/* ============================================================ 伤害 ============================================================ */
function hit(e, base, o = {}) {
  if (e.dead || e.spawn > .3) return; let d = base * (1 + S.dmg / 100) * rand(.9, 1.1); if (o.skill) d *= 1 + S.skill / 100; if (e.elite) d *= 1 + S.elite / 100;
  if (P.rel.blade && e.hp > e.mhp * .8) d *= 1 + .35 * P.rel.blade; if (P.rel.mask) d *= 1 + .6 * P.rel.mask * (1 - P.hp / S.mhp); if (P.rel.scale) d *= 1 + Math.min(.4, Math.floor(P.gold / 100) * .02) * P.rel.scale; if (S.frenzy) d *= 1 + Math.min(.4, Math.floor(G.combo / 10) * .04);
  if (e.shk > 0) d *= 1.2; if (e.frz > 0) d *= 1.25; const cr = Math.random() * 100 < S.crit + (e.frz > 0 ? 15 : 0); if (cr) d *= 1 + S.critd / 100;
  /* 元素：武器/技能固有 + 几率触发 */
  const els = []; if (o.el && EN[o.el] && (o.skill || Math.random() < .55)) els.push(o.el); if (!o.sec) { if (Math.random() * 100 < S.burn) els.push('fire'); if (Math.random() * 100 < S.chill) els.push('ice'); if (Math.random() * 100 < S.shock) els.push('shock'); if (Math.random() * 100 < S.venom) els.push('poison'); }
  for (const el of els) {
    if (el === 'fire') { if (e.psn > 0) { e.psn = 0; react(e, '毒爆', d * .8, 0xa0f040); } else if (e.frz > 0) { e.frz = 0; e.chill = 0; react(e, '融爆', d * 1.2, 0xffb060); } e.burn = 3; e.burnD = Math.max(e.burnD, d * .3); }
    else if (el === 'ice') { e.chT = 3; if (e.frzI > 0) continue; e.chill++; if (e.chill >= (e.boss ? 10 : 4)) { e.chill = 0; e.frz = e.boss ? .8 : 1.6; e.frzI = e.boss ? 9 : 5 + G.floor * .15; spark(e.x, .7, e.z, 0x9af0ff, 8, 2.5); Snd.play('ice'); } }
    else if (el === 'shock') { e.shk = 3; if (!o.chain) { let n = 0; for (const q of G.en) if (q !== e && !q.dead && q.awake && hyp(q.x - e.x, q.z - e.z) < 3.4 && n++ < 2) { bolt([e.x, .7, e.z], [q.x, .7, q.z]); hit(q, base * .35, { sec: 1, chain: 1 }); } if (n) Snd.play('zap'); } }
    else { e.psn = 4; e.psnN = Math.min(12, e.psnN + 1); e.psnD = Math.max(e.psnD || 0, d * .09); }
  }
  e.awake = true; e.hp -= d; e.flash = .12; G.run.dealt += d; if (d > G.run.dmgMax) G.run.dmgMax = d; hitNum(e, d, cr ? 0xffd040 : o.el && EC[o.el] || 0xffffff, cr); Snd.play(cr ? 'crit' : 'hit', .05); spark(e.x, .7, e.z, cr ? 0xffe060 : 0xffffff, cr ? 6 : 2, 3.4, 2.4, .08, .3); if (cr && !o.sec) { shake(.07); G.hs = Math.max(G.hs, .03); }
  if (o.kb && !e.boss) { const fx = o.fx ?? P.x, fz = o.fz ?? P.z, l = hyp(e.x - fx, e.z - fz) || 1, k = o.kb * (e.elite ? .35 : 1) * (e.k === 'brute' ? .4 : 1); e.kx += (e.x - fx) / l * k; e.kz += (e.z - fz) / l * k; } if (o.stun && !e.boss) e.stun = Math.max(e.stun, o.stun);
  if (S.ls && !o.sec) { const q = Math.min(d * S.ls / 100, S.mhp * .02, G.leech); G.leech -= q; heal(q, 1); }; if (S.exec && !e.boss && e.hp > 0 && e.hp < e.mhp * .12) { e.hp = 0; num(e.x, 1.6, e.z, '处决', 0xff4060); }
  if (e.hp <= 0) kill(e);
}
/* 短时间内同一目标的伤害合并显示，避免刷屏 */
function hitNum(e, d, c, cr) { const n = e.hn; if (n && n.t < .16 && G.nums.includes(n)) { n.v = Math.round(n.v + d); if (cr) { n.s = 2; n.c = c; } return; } num(e.x, 1.1 * e.sc + e.y, e.z, Math.round(d), c, cr ? 2 : 1); e.hn = G.nums[G.nums.length - 1]; }
function react(e, n, d, c) { num(e.x, 1.8, e.z, n, c); const x = e.x, z = e.z; later(.01, () => boom(x, z, 1.9 * S.ar, d / (1 + S.dmg / 100), 0, {})); }
function heal(v, quiet) { if (P.hp <= 0) return; const b = P.hp; P.hp = Math.min(S.mhp, P.hp + v); if (!quiet && P.hp - b >= 1) num(P.x, 1.8, P.z, '+' + Math.round(P.hp - b), 0x7aff7a); }
function kill(e) {
  if (e.dead) return; e.dead = true; e.hp = 0; G.run.kills++; Meta.kills++; G.combo++; G.comboT = 3.5; G.run.comboMax = Math.max(G.run.comboMax, G.combo); if (G.combo % 25 === 0) UI.combo(G.combo);
  const c = { skel: 0xe6dcc0, archer: 0xcfd0b0, slime: e.c, bomber: 0x7aa83a, thief: 0xe0b040, king: 0xe6dcc0, golem: 0x6a5a58, eye: 0x8a4aaa }[e.k] || e.c2 || 0x888888; chunk(e.x, .6 + e.y, e.z, c, e.boss ? 60 : e.elite ? 22 : 9, e.boss ? 7 : 3.6); spark(e.x, .6, e.z, 0xffe0a0, 4, 2.5, 3); Snd.play('kill', .05); gainXP(e.xp);
  if (P.rel.keg && Math.random() < 1 - Math.pow(.75, P.rel.keg)) { const x = e.x, z = e.z; later(.06, () => boom(x, z, 1.8 * S.ar, S.power * .5, 'fire')); } const w = W[curW().id];
  if (w.fx && w.fx.k === 'shades') for (let i = 0; i < 3; i++) shot({ x: e.x, z: e.z, a: rand(TAU), sp: 8, dmg: S.wd * .8, el: 'poison', kind: 'shade', home: 1, life: 1.6, sec: 1 });
  if (e.elite === 'split' && !e.boss) for (let i = 0; i < 4; i++) mkEnemy(e.k, e.x + rand(-.4, .4), e.z + rand(-.4, .4), { awake: 1, small: 1 });
  if (e.boss) { G.run.bosses++; G.slow = 1.6; shake(.5); Snd.play('boom'); Snd.play('drop4'); G.zones = []; G.pr = G.pr.filter(p => p.team); for (const q of G.en) if (!q.dead && q !== e) later(rand(.2, .9), () => kill(q)); for (let i = 0; i < 6; i++) later(i * .12, () => ring(e.x + rand(-1, 1), e.z + rand(-1, 1), 3, 0xffd060, .5)); G.bossE = null; UI.banner('首领击破', e.n + ' 倒下了'); Snd.mood(1); later(.8, openPortal); heal(S.mhp * .4); }
  else if (e.elite) { G.run.elites++; G.hs = .09; shake(.22); ring(e.x, e.z, 2.5, 0xffd060, .45); if (e.guard) { UI.banner('守门者已倒下', '传送门开启了'); later(.6, openPortal); } } if (!e.noLoot) loot(e);
}
function openPortal() { const o = G.map.exit; if (G.map.objs.some(b => b.k === 'portal')) return; let x = o.cx + .5, z = o.cz + .5; if (cell(x, z) !== 1) for (let i = 0; i < 9; i++) if (cell(o.x + 3.5 + i, o.z + 3.5) === 1) { x = o.x + 3.5 + i; z = o.z + 3.5; break; } G.map.objs.push({ k: 'portal', x, z }); Snd.play('portal'); }
function hurt(d, e, pierce) {
  if (P.inv > 0 || P.dashT > 0 || G.mode !== 'play' || P.hp <= 0) return; d *= 100 / (100 + S.armor * 3); d = Math.min(d, S.mhp * .45); if (P.shield > 0) { const a = Math.min(P.shield, d); P.shield -= a; d -= a; } P.shT = 5; P.hp -= d; P.inv = .3; P.hitF = .15; G.vig = .7; shake(.16); Snd.play('hurt'); if (d > 0) num(P.x, 1.7, P.z, '-' + Math.round(d), 0xff5050, 1); chunk(P.x, .8, P.z, 0xc02a3a, 4, 2.4);
  if (S.thorn && e && !e.dead) hit(e, S.thorn * dScale(G.floor), { sec: 1 }); if (P.hp <= 0) { if (P.rel.plume) { P.rel.plume--; if (!P.rel.plume) delete P.rel.plume; calc(); P.hp = S.mhp * .6; P.inv = 2.5; boom(P.x, P.z, 5, S.power * 4, 'fire', { kb: 9 }); UI.banner('凤凰涅槃', '羽毛燃尽，你重新站了起来'); Snd.play('drop4'); return; } die(); }
}
function die() { P.hp = 0; G.live = false; G.mode = 'dying'; G.dieT = 0; G.slow = 1.2; Snd.play('die'); Snd.mood(0); localStorage.removeItem(RUN_K); }
const xpNeed = l => Math.round(70 + 34 * Math.pow(l, 1.45));
function gainXP(v) { P.xp += v * (1 + S.xp / 100); while (P.xp >= xpNeed(P.lv)) { P.xp -= xpNeed(P.lv); P.lv++; P.pend++; calc(); P.hp = Math.min(S.mhp, P.hp + S.mhp * .35); ring(P.x, P.z, 3.4, 0xffe080, .6); G.beamL = 1; Snd.play('level'); for (const e of G.en) if (!e.boss && hyp(e.x - P.x, e.z - P.z) < 3.4) { const l = hyp(e.x - P.x, e.z - P.z) || 1; e.kx += (e.x - P.x) / l * 8; e.kz += (e.z - P.z) / l * 8; } P.pendT = .5; } }

/* ============================================================ 掉落 ============================================================ */
function drop(it, x, z) { const a = rand(TAU), v = rand(1, 2.4); let q = it.k === 'coin' || it.k === 'heart' || it.k === 'pot' ? -1 : defOf(it).q; G.dr.push({ it, q, x, y: .6, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(4, 6), t: 0, ph: rand(6) }); if (q === 4) { Snd.play('drop4'); G.slow = Math.max(G.slow, .7); shake(.25); G.run.legs++; ring(x, z, 4, 0xff8a2a, .7); UI.legend(it); } else if (q === 3) Snd.play('drop3'); else if (q === 2) Snd.play('drop2'); }
function coins(x, z, n, v) { for (let i = 0; i < n; i++) drop({ k: 'coin', v: Math.max(1, Math.round(v * rand(.7, 1.3))) }, x, z); }
function loot(e) {
  const f = G.floor, l = 1 + S.luck / 400, x = e.x, z = e.z, cv = 2 + f * .5;
  if (e.boss || e.guard && Math.random() < .12) { P.insp = (P.insp || 0) + 1; later(1.2, () => UI.toast('获得灵感余烬 ×1', 0xff9a3a, 0, '去铁砧，打造一把你想象中的武器')); }
  if (e.boss) { coins(x, z, 16, cv * 2); for (let i = 0; i < 3; i++) drop(mkWeapon(Math.max(2, rollRar(i ? 3 : 7)), f + 1), x, z); if (Math.random() < .25) drop(mkWeapon(4, f + 1), x, z); drop(rollScroll(3), x, z); drop(rollRelic(4), x, z); drop({ k: 'pot' }, x, z); return; }
  if (e.k === 'thief') { coins(x, z, 14, cv * 2.5); drop(mkWeapon(Math.max(2, rollRar(6)), f), x, z); drop(rollRelic(3), x, z); UI.toast('藏宝地精的宝藏归你了！', 0xffd84a); return; }
  if (e.elite) { coins(x, z, 6, cv * 1.4); drop(mkWeapon(Math.max(1, rollRar(2.2)), f), x, z); if (Math.random() < .3 * l) drop(Math.random() < .5 ? rollScroll(1.6) : rollRelic(1.6), x, z); if (Math.random() < .3) drop({ k: 'pot' }, x, z); return; }
  const r = Math.random(); if (r < .06 * l) drop(mkWeapon(rollRar(1), f), x, z); else if (r < .074 * l) drop(rollScroll(1), x, z); else if (r < .078 * l) drop(rollRelic(1), x, z); if (Math.random() < .34) coins(x, z, 1, cv); if (Math.random() < .035) drop({ k: 'heart' }, x, z);
}
function codex(k, id) { const n = !Meta.codex[id]; Meta.codex[id] = (Meta.codex[id] || 0) + 1; if (n) { if (G.run) G.run.newC++; saveMeta(); } return n; }
function take(d) {
  const it = d.it; if (it.k === 'coin') { P.gold += Math.round(it.v * (1 + S.gold / 100)); Snd.play('coin', .06); return; } if (it.k === 'heart') { heal(S.mhp * .15); Snd.play('heart'); return; } if (it.k === 'pot') { if (P.pot < potMax()) P.pot++; else heal(S.mhp * .3); Snd.play('heart'); UI.hud(); return; }
  gain(it);
}
function gain(it) {
  const df = defOf(it), isNew = !df.cus && codex(it.k, df.id); Snd.play('pick'); if (df.q >= 3) G.run.found.push({ id: df.id, n: iname(it), q: df.q }); if (isNew) calc(); UI.isNew = isNew;
  if (it.k === 'r') { P.rel[it.key] = (P.rel[it.key] || 0) + 1; const b = S.mhp; calc(); if (S.mhp > b) P.hp += S.mhp - b; syncWisps(); UI.got(it); }
  else if (it.k === 's') { const h = P.scr.find(s => s && s.key === it.key); if (h) { if (h.lv < 5) { h.lv = Math.min(5, h.lv + it.lv); UI.toast(`${df.n} 升至 Lv${h.lv}`, df.c, icon(df)); } else { UI.toast(`${df.n} 已满级，换取 ${salvage(it)} 金币`, 0xffd84a); } } else { const i = P.scr.indexOf(null); if (i >= 0) { P.scr[i] = { key: it.key, lv: it.lv, cd: 0 }; UI.got(it); } else toBag(it); } }
  else { if (!P.eq[1 - P.cur]) { P.eq[1 - P.cur] = it; UI.got(it); } else if (df.q < Meta.set.sell && wpow(it) <= wpow(curW()) * 1.05) { UI.toast(`自动分解 ${df.n} → ${salvage(it)} 金币`, 0x9a9aa8); } else { toBag(it); if (wpow(it) > wpow(curW())) { if (G.bot) equip(it); else UI.better(it); } else UI.got(it); } } UI.hud();
}
function toBag(it) { if (P.bag.length >= 24) { const i = P.bag.reduce((b, v, j) => { const s = v => v.k === 'w' ? wpow(v) : 1e4; return s(v) < s(P.bag[b]) ? j : b; }, 0), o = P.bag.splice(i, 1)[0]; UI.toast(`背包已满，分解 ${iname(o)} → ${salvage(o)} 金币`, 0x9a9aa8); } P.bag.push(it); }
function equip(it, slot = P.cur) { const i = P.bag.indexOf(it); if (i < 0) return; const o = P.eq[slot]; if (o) P.bag[i] = o; else P.bag.splice(i, 1); P.eq[slot] = it; calc(); Snd.play('forge'); UI.hud(); }
function openChest(o) { o.used = true; Snd.play('chest'); shake(.1); ring(o.x, o.z, 2, 0xffe080, .5); const b = [1.2, 2, 3.6][o.q || 0], n = 1 + (o.q || 0) + Math.min(2, P.rel.dice || 0); later(.25, () => { o.looted = 1; coins(o.x, o.z, 6 + (o.q || 0) * 4, 3 + G.floor * .6); for (let i = 0; i < n; i++) { const r = Math.random(); drop(r < .58 ? mkWeapon(Math.max(o.q || 0, rollRar(b)), G.floor) : r < .82 ? rollScroll(b) : rollRelic(b), o.x, o.z); } }); }
function cursed(o) { o.used = true; UI.banner('诅咒宝箱', '击败所有守卫，赢取宝藏'); Snd.play('boss'); shake(.3); const list = []; for (let i = 0; i < 12 + Math.min(10, G.floor); i++) { const a = i / 12 * TAU, r = rand(2.6, 4.2); let x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (solid(x, z)) { x = o.x + rand(-1, 1); z = o.z + rand(-1, 1); } list.push(mkEnemy(pick(G.map.B.mobs), x, z, { awake: 1, rise: 1, elite: i === 0 ? pick(Object.keys(ELITE)) : 0 })); } G.curse = { o, list }; }

/* ============================================================ 玩家攻击 ============================================================ */
function shot(o) { G.pr.push({ x: o.x, z: o.z, y: o.y ?? .75, vx: Math.sin(o.a) * o.sp, vz: Math.cos(o.a) * o.sp, sp: o.sp, dmg: o.dmg, el: o.el, kind: o.kind, team: o.team ?? 1, l: o.life ?? 1.2, r: o.r ?? .22, pc: o.pierce || 0, bn: o.bounce || 0, ex: o.ex || 0, home: o.home, fx: o.fx, kb: o.kb ?? 1.5, hs: new Set(), sec: o.sec, skill: o.skill, src: o.src, c: o.c }); }
function nearest(x, z, r, skip) { let b = null, bd = r; for (const e of G.en) { if (e.dead || e.spawn > .3 || skip && skip.has(e)) continue; const d = hyp(e.x - x, e.z - z) - e.r; if (d < bd && (e.awake || d < 7)) { bd = d; b = e; } } return b; }
function nearLos(r) { let b = null, bd = r; for (const e of G.en) { if (e.dead || e.spawn > .3) continue; const d = hyp(e.x - P.x, e.z - P.z) - e.r; if (d < bd && (d < 1.5 || los(P.x, P.z, e.x, e.z))) { bd = d; b = e; } } if (!b) for (const p of G.map.props) { const d = hyp(p.x - P.x, p.z - P.z); if (d < Math.min(r, 1.7)) { b = p; break; } } return b; }
function attack(yaw) {
  const w = curW(), d = W[w.id], t = WT[d.t], el = d.el, fx = d.fx && d.fx.k; P.yaw = yaw; P.atkT = 1 / S.rate; P.anim = 0; P.animD = Math.min(.42, P.atkT * .95); P.flip = !P.flip; P.hitN++; const dmg = S.wd, sn = Math.sin(yaw), cs = Math.cos(yaw), col = el ? EC[el] : 0xe8f0ff;
  if (t.melee) {
    Snd.play(d.t === 'axe' || d.t === 'hammer' ? 'heavy' : 'swing'); const R0 = t.rg * S.ar;
    if (t.slam) later(.13, () => { const x = P.x + sn * 1.35, z = P.z + cs * 1.35, r = t.slam * S.ar; ring(x, z, r, col, .32, .5); chunk(x, .1, z, 0x7a7484, 7, 3); shake(.13); Snd.play('boom'); for (const e of [...G.en]) if (!e.dead && hyp(e.x - x, e.z - z) < r + e.r) hit(e, dmg, { el, kb: t.kb, stun: .55 }); breakProps(x, z, r); if (fx === 'smite') { let n = 0; for (const e of G.en) if (!e.dead && e.awake && hyp(e.x - x, e.z - z) < 6 && n < 3) { n++; const q = e; later(n * .07, () => strike(q.x, q.z, dmg * .55)); } } });
    else { G.slashes.push({ yaw, r: R0, arc: t.arc, t: 0, l: d.t === 'dagger' ? .14 : .2, c: col, d: P.flip ? 1 : -1 }); later(.05, () => { let any = 0; for (const e of [...G.en]) { if (e.dead) continue; const dx = e.x - P.x, dz = e.z - P.z, ds = hyp(dx, dz); if (ds < R0 + e.r && (ds < .9 || Math.abs(angDiff(Math.atan2(dx, dz), yaw)) < t.arc + .2)) { hit(e, dmg, { el, kb: t.kb }); any = 1; } } breakProps(P.x + sn * R0 * .5, P.z + cs * R0 * .5, R0 * .75); if (any) shake(d.t === 'axe' ? .08 : .04); }); }
    if (fx === 'wave') shot({ x: P.x + sn * .6, z: P.z + cs * .6, a: yaw, sp: 13, dmg: dmg * .75, el, kind: 'wave', pierce: 99, life: .75, r: .85 * S.ar, sec: 1 });
    if (fx === 'quake' && P.hitN % 3 === 0) { shake(.2); for (let i = 0; i < 3; i++) later(.08 + i * .13, () => { const r = (2 + i * 1.5) * S.ar; ring(P.x, P.z, r, 0xff7a3a, .4, .3); Snd.play('boom'); for (const e of [...G.en]) if (!e.dead && Math.abs(hyp(e.x - P.x, e.z - P.z) - r + .7) < 1.1) hit(e, dmg * .7, { el, kb: 4, sec: 1 }); }); }
    return;
  }
  const n = 1 + S.proj, x = P.x + sn * .55, z = P.z + cs * .55, fan = (c, s, f) => { for (let i = 0; i < c; i++) f(yaw + (i - (c - 1) / 2) * s, i); };
  if (d.t === 'bow') { Snd.play('bow'); fan(n, .16, a => shot({ x, z, a, sp: 17, dmg, el, kind: 'arrow', pierce: 1, fx, c: col })); }
  else if (d.t === 'gun') { Snd.play('gun'); shake(.07); P.kx -= sn * 2; P.kz -= cs * 2; spark(x + sn * .4, .85, z + cs * .4, 0xffc060, 6, 3, 1.5); G.flashL = { x, z, c: 0xffb050, t: .07, r: 5 }; fan(t.pel + S.proj * 2, .115, a => shot({ x, z, a: a + rand(-.04, .04), sp: rand(15, 18), dmg, el, kind: 'pellet', life: .42, fx, kb: 2, c: col })); }
  else if (d.t === 'staff') { Snd.play('cast'); fan(n, .24, a => shot({ x, z, a, sp: 11, dmg, el, kind: 'bolt', ex: 1.45 * S.ar, fx, c: el ? col : 0x8ab8ff })); }
  else { Snd.play('cast'); fan(n + (fx === 'omni' ? 2 : 0), .5, (a, i) => { const q = fx === 'omni' ? pick(['fire', 'ice', 'shock', 'poison']) : el; shot({ x, z, a, sp: 9.5, dmg, el: q, kind: 'orb', bounce: 2, home: 1, life: 1.8, c: q ? EC[q] : 0xa0d8ff }); }); }
}
function breakProps(x, z, r) { for (const p of G.map.props) if (!p.dead && hyp(p.x - x, p.z - z) < r + .35) { p.dead = 1; chunk(p.x, .4, p.z, 0x8a5a32, 9, 3); Snd.play('kill'); const q = Math.random(); if (q < .45) coins(p.x, p.z, 2, 1.5 + G.floor * .3); else if (q < .53) drop({ k: 'heart' }, p.x, p.z); else if (q < .57) drop(mkWeapon(rollRar(1), G.floor), p.x, p.z); else if (q < .58) drop({ k: 'pot' }, p.x, p.z); } G.map.props = G.map.props.filter(p => !p.dead); }

/* ============================================================ 卷轴技能 ============================================================ */
function cast(i) {
  const s = P.scr[i]; if (!s || s.cd > 0 || G.mode !== 'play') return false; const d = SC[s.key], l = s.lv, pw = S.power * (1 + (l - 1) * .28), tg = nearest(P.x, P.z, 11), aim = In.mouse && !tg ? In.aim : tg ? [tg.x, tg.z] : [P.x + Math.sin(P.yaw) * 3, P.z + Math.cos(P.yaw) * 3], sk = { skill: 1 };
  s.cd = d.cd * (1 - S.cdr / 100); s.cm = s.cd; if (S.echo && Math.random() < .3) { s.cd = .3; num(P.x, 2.2, P.z, '回响', 0xd090ff); } spark(P.x, 1, P.z, d.c, 10, 3, 3); ring(P.x, P.z, 1.3, d.c, .3); Snd.play('cast'); P.anim = 0; P.animD = .3;
  ({
    chain() { let c = tg, f = [P.x, .9, P.z]; const seen = new Set(); if (!c) return; for (let n = 0; n < 5 + l * 2 && c; n++) { const q = c, p = f; later(n * .05, () => { bolt(p, [q.x, .7, q.z], 0xfff080); spark(q.x, .7, q.z, 0xfff080, 5); Snd.play('zap'); hit(q, pw * 2.4, { el: 'shock', ...sk, sec: 1, chain: 1 }); }); seen.add(c); f = [c.x, .7, c.z]; c = nearest(c.x, c.z, 5, seen); } },
    breath() { const T = 1 + l * .2; G.breath = { t: T, tk: 0, pw: pw * .85, yaw: tg ? Math.atan2(tg.x - P.x, tg.z - P.z) : P.yaw }; Snd.play('boom'); },
    nova() { const r = (3.6 + l * .4) * S.ar; ring(P.x, P.z, r, 0x8af0ff, .5, .5); ring(P.x, P.z, r * .7, 0xd0ffff, .4); spark(P.x, .3, P.z, 0xb0f4ff, 30, r * 2, 2.6, .13, .6); Snd.play('ice'); shake(.18); for (const e of [...G.en]) if (!e.dead && hyp(e.x - P.x, e.z - P.z) < r + e.r) { e.frz = e.boss ? .8 : 1.8 + l * .2; hit(e, pw * 2.6, { el: 'ice', ...sk, sec: 1 }); } },
    mist() { cloud(aim[0], aim[1], 2.6 * S.ar, 5, 0x8be03a, .5, e => { hit(e, pw * .55, { el: 'poison', ...sk, sec: 1 }); }); },
    meteor() { for (let n = 0; n < 5 + l * 2; n++) { const q = pick(G.en.filter(e => !e.dead && e.awake && hyp(e.x - P.x, e.z - P.z) < 9)); const x = (q ? q.x : aim[0]) + rand(-1.2, 1.2), z = (q ? q.z : aim[1]) + rand(-1.2, 1.2); later(n * .13, () => { G.zones.push({ x, z, r: 1.5 * S.ar, t: 0, m: .5, c: 0xff8a3a, team: 1, met: 1, fn: () => boom(x, z, 1.5 * S.ar, pw * 2.1, 'fire', sk) }); }); } },
    blades() { P.blades = { t: 7, n: 3 + l, pw: pw * .7, h: new Map() }; },
    heal() { heal(S.mhp * (.2 + l * .06)); ring(P.x, P.z, 3.2, 0xffe9a8, .5); G.beamL = 1; Snd.play('heart'); for (const e of [...G.en]) if (!e.dead && hyp(e.x - P.x, e.z - P.z) < 3.4) hit(e, pw * 1.8, { el: 'fire', ...sk, sec: 1, kb: 6 }); },
    clone() { G.decoy = { x: P.x, z: P.z, t: 3, yaw: P.yaw, pw }; },
    storm() { for (let n = 0; n < 8 + l * 3; n++) later(n * .11, () => { const q = pick(G.en.filter(e => !e.dead && e.awake && hyp(e.x - P.x, e.z - P.z) < 9)); strike(q ? q.x : P.x + rand(-5, 5), q ? q.z : P.z + rand(-5, 5), pw * 1.7, sk); }); },
    summon() { for (let n = 0; n < 2 + l; n++) { const a = n / (2 + l) * TAU, x = P.x + Math.cos(a) * 1.1, z = P.z + Math.sin(a) * 1.1; G.allies.push({ x: solid(x, z) ? P.x : x, z: solid(x, z) ? P.z : z, yaw: a, t: 14, at: rand(.4), pw: pw * .9, ph: 0, mv: 0, s0: n, act: 0, r: .3 }); chunk(x, .1, z, 0x6a7a5a, 6, 2); } },
    hole() { const x = aim[0], z = aim[1], r = (3.4 + l * .2) * S.ar; G.clouds.push({ hole: 1, x, z, r, t: 2.5, tk: 0, iv: .25, c: 0xb05cff, fn: e => hit(e, pw * .4, { ...sk, sec: 1 }), end: () => { boom(x, z, r, pw * 4.5, 0, { ...sk, kb: 7 }); ring(x, z, r * 1.2, 0xd090ff, .6, .5); shake(.35); } }); Snd.play('portal'); },
    stop() { G.stopT = 2 + l * .5; ring(P.x, P.z, 9, 0xfff0c0, .8, .15); Snd.play('portal'); },
  })[s.key](); UI.hud(); return true;
}
const cloud = (x, z, r, t, c, iv, fn, team = 1) => G.clouds.push({ x, z, r, t, c, tk: 0, iv, fn, team });
function syncWisps() { const n = P.rel.lamp || 0, h = G.allies.filter(a => a.wisp).length; for (let i = h; i < n; i++) G.allies.push({ wisp: 1, i, x: P.x, z: P.z, at: 1 }); G.allies = G.allies.filter(a => !a.wisp || a.i < n); }
function dash() { if (P.dashN <= 0 || P.dashT > 0 || G.mode !== 'play') return; let [dx, dz] = In.dir(); if (!dx && !dz) { dx = Math.sin(P.yaw); dz = Math.cos(P.yaw); } P.dashN--; P.dashT = .2; P.dx = dx; P.dz = dz; P.inv = Math.max(P.inv, .28); Snd.play('dash'); chunk(P.x, .1, P.z, 0x9a90a0, 4, 2); if (P.tal.dash) { const x = P.x, z = P.z; cloud(x, z, 1.3, 1.5, 0xff8a3a, .4, e => hit(e, S.power * .5, { el: 'fire', sec: 1 })); } }
function potion() { if (P.pot <= 0 || P.hp >= S.mhp || G.mode !== 'play') { Snd.play('no'); return; } P.pot--; heal(S.mhp * .45); Snd.play('heart'); spark(P.x, .6, P.z, 0xff6a7a, 14, 1.6, 4); UI.hud(); }
function swap() { if (!P.eq[1 - P.cur] || G.mode !== 'play') return; P.cur = 1 - P.cur; calc(); P.atkT = Math.min(P.atkT, .1); Snd.play('pick'); UI.hud(); }
function interact() { const o = G.near; if (!o || G.mode !== 'play') return; if (o.k === 'portal') { const rest = G.dr.filter(d => d.q >= 0); if (rest.length) { G.dr = G.dr.filter(d => d.q < 0); rest.forEach(d => gain(d.it)); UI.toast(`煤球叼来了剩下的 ${rest.length} 件战利品`, 0xffb060); } Snd.play('portal'); P.pend ? UI.level() : UI.fade(() => enterFloor(G.floor + 1)); } else if (o.k === 'shop') UI.shop(o); else if (o.k === 'forge') UI.forge(o); else if (o.k === 'shrine') UI.shrine(o); else if (o.k === 'cursed') cursed(o); }

/* ============================================================ 敌人 AI ============================================================ */
function eShot(e, a, sp, k = 'bone', dm = 1, o = {}) { shot({ x: e.x + Math.sin(a) * (e.r + .2), z: e.z + Math.cos(a) * (e.r + .2), a, sp, dmg: e.dmg * dm, kind: k, team: 0, life: o.life || 3.2, r: o.r || .24, c: o.c || 0xff6a4a, src: e }); }
const tele = (x, z, r, m, fn, c = 0xff3a2a, o = {}) => G.zones.push({ x, z, r, t: 0, m, c, fn, ...o });
const inP = (x, z, r) => hyp(P.x - x, P.z - z) < r + .3;
function eMelee(e, r, k = 1) { if (inP(e.x, e.z, r)) hurt(e.dmg * k, e); }
function updEnemy(e, dt) {
  if (e.spawn > 0) { e.spawn -= dt; return; } if (e.flash > 0) e.flash -= dt; if (!e.awake) { const d = hyp(P.x - e.x, P.z - e.z), fd = G.flow[Math.floor(e.z) * GN + Math.floor(e.x)]; if (d < (e.boss ? 11 : 8.5) && fd >= 0 && fd < 15) { e.awake = true; if (e.boss) { UI.banner(e.n, e.def.t, 1); Snd.play('boss'); shake(.3); } else if (e.room) for (const q of G.en) if (q.room === e.room && hyp(q.x - e.x, q.z - e.z) < 5) q.awake = true; } return; }
  /* 状态 */
  if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = .5; dot(e, e.burnD * .5, 0xff9a4a); spark(e.x, .7, e.z, 0xff8a2a, 2, 1, 3); } if (e.burn <= 0) e.burnD = 0; } if (e.dead) return;
  if (e.psn > 0) { e.psn -= dt; e.pt = (e.pt || 0) - dt; if (e.pt <= 0) { e.pt = .5; dot(e, e.psnD * e.psnN, 0x9ae84a); spark(e.x, .7, e.z, 0x8be03a, 2, .8, 2); } if (e.psn <= 0) e.psnN = e.psnD = 0; } if (e.dead) return;
  if (e.shk > 0) e.shk -= dt; if (e.frzI > 0) e.frzI -= dt; if (e.chT > 0) { e.chT -= dt; if (e.chT <= 0) e.chill = 0; }
  e.kx *= Math.exp(-9 * dt); e.kz *= Math.exp(-9 * dt); if (Math.abs(e.kx) + Math.abs(e.kz) > .05) moveC(e, e.kx * dt, e.kz * dt, e.r * .8);
  if (e.frz > 0) { e.frz -= dt; e.mv = 0; return; } if (e.stun > 0) { e.stun -= dt; e.mv = 0; e.act = 0; return; }
  const slow = e.chT > 0 ? .6 : 1, en = dt * slow * (1 + Math.min(.45, G.floor * .025)); let T = P; if (G.decoy && !e.boss && hyp(G.decoy.x - e.x, G.decoy.z - e.z) < 9) T = G.decoy; else if (G.allies.length && !e.boss) for (const a of G.allies) if (!a.wisp && hyp(a.x - e.x, a.z - e.z) < 1.8) { T = a; break; }
  const dx = T.x - e.x, dz = T.z - e.z, d = hyp(dx, dz) || .01, see = d < 11 && los(e.x, e.z, T.x, T.z); const fv = G.flow[Math.floor(e.z) * GN + Math.floor(e.x)]; if (d > 22 && !e.boss) { e.awake = false; e.act = 0; return; } e.t -= en; let vx = 0, vz = 0; const go = (s = 1) => { let u; if (see || e.fly) u = [dx / d, dz / d]; else u = fv >= 0 ? flowDir(G.flow, e.x, e.z) : [0, 0]; vx = u[0] * e.sp * s; vz = u[1] * e.sp * s; }, face = () => { e.yaw += angDiff(Math.atan2(dx, dz), e.yaw) * Math.min(1, en * 9); };
  const ty = EN_T[e.k], rg = (ty && ty.rg || 1) * (e.sc > 1.3 ? 1.3 : 1);
  switch (e.ai) {
    case 'hop': face(); e.hp0 = (e.hp0 || 0) + en; { const c = (e.hp0 * 1.15 + e.s0) % 1; if (c < .5) { go(2.1); e.y = Math.sin(c * TAU) * .55; e.sq = -.4; } else { e.y = 0; e.sq = c < .65 ? 1 : .2; } } if (e.t <= 0 && d < e.r + .75) { e.t = 1; T === P && hurt(e.dmg, e); } break;
    case 'melee': if (e.act > 0) { e.act -= en; if (e.act <= 0) { e.t = rand(.6, 1.1); if (d < rg + .35 && T === P) hurt(e.dmg, e); } } else { face(); if (d < rg && see) { if (e.t <= 0) e.act = ty.wu; } else go(); } break;
    case 'shoot': face(); if (e.act > 0) { e.act -= en; if (e.act <= 0) { e.t = rand(1.6, 2.6); const a = Math.atan2(dx, dz); (e.elite ? [-.2, 0, .2] : [0]).forEach(q => eShot(e, a + q, 7, 'bone', 1, { c: 0xffe0a0 })); Snd.play('bow', .1); } } else if (d < 3.2 && see) { go(-1); } else if (d > rg || !see) go(); else if (e.t <= 0) e.act = ty.wu; break;
    case 'bat': { face(); if (e.act > 0) { e.act -= en; vx = e.ax * 8.5; vz = e.az * 8.5; e.y = .7; if (inP(e.x, e.z, e.r + .1)) hurt(e.dmg, e); } else { e.y += (1.1 + Math.sin(G.t * 4 + e.s0) * .15 - e.y) * .1; const w = Math.sin(G.t * 2 + e.s0 * 3); if (d > 2.6) go(1); vx += -dz / d * w * 2.4; vz += dx / d * w * 2.4; if (d < 3.4 && e.t <= 0) { e.act = .42; e.ax = dx / d; e.az = dz / d; e.t = rand(1.4, 2.4); } } break; }
    case 'bomb': if (e.act > 0) { e.act -= en; if (e.act <= 0) { boomE(e.x, e.z, 1.9, e.dmg, 0xff7a2a); e.noLoot = 0; kill(e); return; } } else { face(); go(); if (d < 1.3) { e.act = .65; tele(e.x, e.z, 1.9, .65, 0, 0xff5a2a, { fol: e }); } } break;
    case 'slam': if (e.act > 0) { e.act -= en; if (e.act <= 0) { e.t = rand(1.2, 2); } } else { face(); if (d < rg + .3 && e.t <= 0 && see) { e.act = ty.wu; const x = e.x + dx / d * 1.3 * e.sc, z = e.z + dz / d * 1.3 * e.sc, r = 1.7 * e.sc; tele(x, z, r, ty.wu, () => { if (!e.dead && e.frz <= 0 && e.stun <= 0) boomE(x, z, r, e.dmg, 0xc8a070); }); } else if (d > rg * .8) go(); } break;
    case 'cast': face(); if (e.act > 0) { e.act -= en; if (e.act <= 0) { e.t = rand(2.4, 3.6); if (Math.random() < .5) { for (let i = 0; i < 3; i++) { const x = P.x + (i ? rand(-1.6, 1.6) : 0), z = P.z + (i ? rand(-1.6, 1.6) : 0); if (!solid(x, z)) tele(x, z, 1.25, .95 + i * .15, () => boomE(x, z, 1.25, e.dmg, 0xe050ff), 0xe050ff); } } else { const a = Math.atan2(dx, dz); for (const q of [-.35, 0, .35]) eShot(e, a + q, 5, 'hex', .8, { c: 0xf060ff, r: .3 }); } Snd.play('cast', .1); } } else if (d < 3.5 && see) go(-1); else if (d > rg || !see) go(); else if (e.t <= 0) e.act = ty.wu; break;
    case 'leap': if (e.lp > 0) { e.lp -= en; vx = e.ax; vz = e.az; e.y = Math.sin((1 - e.lp / .4) * Math.PI) * .9; if (e.lp <= 0) { e.y = 0; eMelee(e, .85 * e.sc); ring(e.x, e.z, .8, 0x9ae8ff, .2); e.t = rand(1, 2); } } else if (e.act > 0) { e.act -= en; if (e.act <= 0) { e.lp = .4; const q = Math.min(d, 4.5) / .4; e.ax = dx / d * q; e.az = dz / d * q; } } else { face(); if (d < rg && see && e.t <= 0) e.act = ty.wu; else if (d > 1.1) go(d < 3 ? .6 : 1); } break;
    case 'flee': e.lifeT = (e.lifeT || 22) - en; if (Math.random() < en * 3) drop({ k: 'coin', v: 1 + G.floor * .3 }, e.x, e.z); { let bx = 0, bz = 0, b = -1; const cx = Math.floor(e.x), cz = Math.floor(e.z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const v = G.flow[(cz + j) * GN + cx + i]; if (v > b) { b = v; bx = cx + i + .5 - e.x; bz = cz + j + .5 - e.z; } } const l = hyp(bx, bz) || 1; const s = d < 6 ? 1 : .4; vx = bx / l * e.sp * s; vz = bz / l * e.sp * s; } e.yaw = Math.atan2(vx, vz); if (e.lifeT <= 0) { e.dead = 1; ring(e.x, e.z, 2, 0xffd040, .5); UI.toast('藏宝地精溜走了……', 0x9a9aa8); } break;
    case 'boss': [vx, vz] = bossAI(e, en, dx, dz, d, go, () => [vx, vz], face); break;
  }
  if (e.elite && !e.boss) { e.et = (e.et ?? 2) - en; if (e.et <= 0) { if (e.elite === 'flame') { e.et = 1.1; const x = e.x, z = e.z; G.clouds.push({ x, z, r: .9, t: 3, tk: 0, iv: .5, c: 0xff5a2a, team: 0, dmg: e.dmg * .4 }); } else if (e.elite === 'frost') { e.et = 4; for (let i = 0; i < 8; i++) eShot(e, i / 8 * TAU + e.s0, 4, 'ice', .6, { c: 0x8adcff }); } else e.et = 3; } }
  const sp = hyp(vx, vz); e.mv += ((sp > .3 ? 1 : 0) - e.mv) * Math.min(1, dt * 10); e.ph += dt * (4 + sp * 2.6); if (sp > .01) { const ok = moveC(e, vx * en, vz * en, Math.min(e.r * .8, .7)); if (!ok && see && !e.fly && fv > 0) { const u = flowDir(G.flow, e.x, e.z); moveC(e, u[0] * e.sp * en * .7, u[1] * e.sp * en * .7, .3); } }
}
function dot(e, d, c) { d *= 1; e.hp -= d; G.run.dealt += d; if (d >= 1) num(e.x, 1 * e.sc, e.z, Math.round(d), c); if (e.hp <= 0) kill(e); }
function boomE(x, z, r, d, c) { ring(x, z, r, c, .35, .5); spark(x, .3, z, c, 14, r * 2.4, 3, .12); chunk(x, .1, z, 0x6a6070, 5); Snd.play('boom'); shake(.13); G.flashL = { x, z, c, t: .15, r: r * 3 }; if (inP(x, z, r)) hurt(d); }
function bossAI(e, dt, dx, dz, d, go, gv, face) {
  const rage = e.hp < e.mhp * .5, k = rage ? .72 : 1; if (rage && !e.rg) { e.rg = 1; UI.banner(e.n + ' 狂暴了', '攻击更快、更猛烈', 1); ring(e.x, e.z, 5, 0xff3a3a, .7); shake(.3); Snd.play('boss'); }
  if (e.dashT > 0) { e.dashT -= dt; if (inP(e.x, e.z, e.r + .2)) hurt(e.dmg * 1.2, e); spark(e.x, .2, e.z, 0xffa060, 1, 1); return [e.ax, e.az]; }
  if (e.act > 0) { e.act -= dt; return [0, 0]; } face(); if (e.t > 0) { if (d > 2.2) go(rage ? 1.25 : 1); if (d < e.r + .7 && (e.ct = (e.ct || 0) - dt) <= 0) { e.ct = .9; hurt(e.dmg * .7, e); } return gv(); }
  e.ai2 = (e.ai2 + 1 + (Math.random() < .3 ? 1 : 0)) % e.def.atk.length; const A = e.def.atk[e.ai2], a = Math.atan2(dx, dz); const wt = (t, n) => { e.act = t; e.t = n * k; };
  if (A === 'charge') { const n = rage ? 3 : 2; for (let i = 0; i < n; i++) later(i * 1.05, () => { if (e.dead) return; const q = Math.atan2(P.x - e.x, P.z - e.z); e.yaw = q; e.act = .6; tele(e.x + Math.sin(q) * 4, e.z + Math.cos(q) * 4, 0, .58, () => { if (e.dead) return; e.act = 0; e.dashT = .42; e.ax = Math.sin(q) * 19; e.az = Math.cos(q) * 19; Snd.play('dash'); }, 0xff3a2a, { line: 8, w: 2, yaw: q }); }); wt(.6, n * 1.05 + .8); }
  else if (A === 'fan') { const n = rage ? 4 : 3; for (let i = 0; i < n; i++) later(.4 + i * .42, () => { if (e.dead) return; const q = Math.atan2(P.x - e.x, P.z - e.z), m = 5 + (i % 2); for (let j = 0; j < m; j++) eShot(e, q + (j - (m - 1) / 2) * .24, 7, e.k === 'queen' ? 'ice' : 'bone', .8, { c: e.k === 'queen' ? 0x8adcff : 0x8affd0, r: .3 }); Snd.play('bow'); }); wt(.4 + n * .42, 1.6); }
  else if (A === 'summon') { Snd.play('boss'); for (let i = 0; i < (rage ? 6 : 4); i++) { const q = rand(TAU), x = e.x + Math.cos(q) * 2.6, z = e.z + Math.sin(q) * 2.6; if (!solid(x, z) && G.en.filter(v => !v.dead).length < 16) { const m = mkEnemy(e.k === 'queen' ? 'spider' : 'skel', x, z, { awake: 1, rise: 1 }); m.noLoot = Math.random() < .7; chunk(x, .1, z, 0x7a7484, 6); } } wt(.8, 2.2); }
  else if (A === 'slam') { const x = e.x + dx / d * 1.8, z = e.z + dz / d * 1.8; for (let i = 0; i < (rage ? 4 : 3); i++) { const px = x + dx / d * i * 2.3, pz = z + dz / d * i * 2.3; tele(px, pz, 2.1, .8 + i * .17, () => boomE(px, pz, 2.1, e.dmg * 1.2, 0xffa060)); } wt(.9, 1.5); }
  else if (A === 'rain') { for (let i = 0; i < (rage ? 14 : 9); i++) later(i * .16, () => { if (e.dead) return; const x = P.x + rand(-2.6, 2.6) * (i % 3 ? 1 : 0), z = P.z + rand(-2.6, 2.6) * (i % 3 ? 1 : 0); if (!solid(x, z)) tele(x, z, 1.35, .85, () => boomE(x, z, 1.35, e.dmg, e.k === 'eye' ? 0xd060ff : 0xff7a2a), e.k === 'eye' ? 0xd060ff : 0xff5a2a, { met: 1 }); }); wt(1, 2.4); }
  else if (A === 'ring') { for (let w = 0; w < (rage ? 3 : 2); w++) later(.5 + w * .7, () => { if (e.dead) return; const n = 18, gp = Math.floor(rand(n)); for (let i = 0; i < n; i++) if ((i - gp + n) % n > 2) eShot(e, i / n * TAU + w * .17, 5, 'hex', .85, { c: e.k === 'eye' ? 0xe070ff : 0xff8a3a, r: .3, life: 4 }); Snd.play('cast'); ring(e.x, e.z, 2, 0xffa060); }); wt(.6, 2.6); }
  else if (A === 'lines') { const n = rage ? 8 : 6, o = rand(TAU); for (let i = 0; i < n; i++) { const q = o + i / n * TAU; tele(e.x + Math.sin(q) * 5, e.z + Math.cos(q) * 5, 0, 1, () => { if (e.dead) return; bolt([e.x, .5, e.z], [e.x + Math.sin(q) * 10, .5, e.z + Math.cos(q) * 10], 0xff70f0); const rx = P.x - e.x, rz = P.z - e.z, al = rx * Math.sin(q) + rz * Math.cos(q), pr = Math.abs(rx * Math.cos(q) - rz * Math.sin(q)); if (al > 0 && al < 10 && pr < .75) hurt(e.dmg * 1.1, e); Snd.play('zap'); shake(.1); }, 0xff40c0, { line: 10, w: 1.3, yaw: q }); } wt(1.1, 1.3); }
  else if (A === 'spiral') { const n = rage ? 46 : 32, o = rand(TAU); for (let i = 0; i < n; i++) later(.4 + i * .055, () => { if (e.dead) return; for (const s of rage ? [0, 2.09, 4.19] : [0, Math.PI]) eShot(e, o + i * .33 + s, 5, 'hex', .7, { c: e.k === 'eye' ? 0xe070ff : 0x8adcff, life: 3.4 }); }); wt(.4 + n * .055, 1.4); }
  else if (A === 'leapb') { for (let i = 0; i < 2; i++) later(i * 1.15, () => { if (e.dead) return; const x = P.x, z = P.z; e.act = .85; tele(x, z, 2.3, .85, () => { if (e.dead) return; e.x = x; e.z = z; e.y = 0; boomE(x, z, 2.3, e.dmg * 1.2, 0x8ae8ff); for (let j = 0; j < 8; j++) eShot(e, j / 8 * TAU, 5, 'ice', .6, { c: 0x8adcff }); }, 0x6ad0ff); }); wt(.85, 2.6); }
  return [0, 0];
}

/* ============================================================ 输入 ============================================================ */
const In = { k: {}, mouse: false, aim: [0, 0], mx: 0, my: 0, jx: 0, jz: 0, dir() { if (G.bot) return Bot.dir; let sx = 0, sy = 0; const k = In.k; if (k.KeyW || k.ArrowUp) sy++; if (k.KeyS || k.ArrowDown) sy--; if (k.KeyA || k.ArrowLeft) sx--; if (k.KeyD || k.ArrowRight) sx++; if (In.jx || In.jz) { sx = In.jx; sy = In.jz; } if (!sx && !sy) return [0, 0]; const l = Math.max(1, hyp(sx, sy)), q = Math.SQRT1_2; return [(sx * q - sy * q) / l, (-sx * q - sy * q) / l]; } };

/* 自动测试机器人：?bot */
const Bot = { dir: [0, 0], t: 0, f: null, upd(dt) {
  Bot.t -= dt; const e = nearLos(12); if (P.hp < S.mhp * .4) potion(); for (let i = 0; i < 4; i++) if (e && e.mhp) cast(i); const w = WT[W[curW().id].t]; const dg = G.zones.find(z => !z.team && !z.line && hyp(z.x - P.x, z.z - P.z) < z.r + .4); if (dg) { const l = hyp(P.x - dg.x, P.z - dg.z) || 1; Bot.dir = [(P.x - dg.x) / l, (P.z - dg.z) / l]; if (Math.random() < .1) dash(); return; }
  if (G.run.kills !== Bot.k) { Bot.k = G.run.kills; Bot.kt = G.t; } if (e && e.mhp && !(G.t - Bot.kt > 9 && G.t % 6 < 3 && !G.bossE)) { const dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz), want = w.melee ? 1.3 : 5; const s = d > want + .4 ? 1 : d < want - .8 ? -1 : 0; const o = Math.sin(G.t * .7) > 0 ? .7 : -.7; Bot.dir = [dx / d * s - dz / d * o, dz / d * s + dx / d * o]; return; }
  if (Bot.t <= 0) { Bot.t = .4; const T = G.map.objs.find(o => !o.used && (o.k === 'chest') && !o.skip) || G.en.filter(q => !q.dead).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0] || G.map.objs.find(o => o.k === 'portal'); if (T) { Bot.f = field(T.x, T.z); if (G.near && G.near.k === 'portal' && T.k === 'portal') interact(); } } if (Bot.f) Bot.dir = flowDir(Bot.f, P.x, P.z);
} };

/* ============================================================ 主更新 ============================================================ */
function update(dt) {
  G.run.time += dt; G.saveT += dt; if (G.saveT > 5 && !G.bot) { G.saveT = 0; autoSave(); } G.leech = Math.min(S.mhp * .07, (G.leech || 0) + S.mhp * .07 * dt); if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; } if (G.stopT > 0) G.stopT -= dt;
  for (const l of G.later) l.t -= dt; const due = G.later.filter(l => l.t <= 0); if (due.length) { G.later = G.later.filter(l => l.t > 0); for (const l of due) l.fn(); if (G.mode !== 'play') return; }
  G.flowT -= dt; if (G.flowT <= 0) { G.flowT = .22; calcFlow(); const cx = Math.floor(P.x), cz = Math.floor(P.z); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j < 66) { const x = cx + i, z = cz + j; if (x >= 0 && z >= 0 && x < GN && z < GN) G.map.seen[z * GN + x] = 1; } }
  if (P.pend > 0 && (P.pendT = (P.pendT || 0) - dt) <= 0) { UI.level(); if (G.mode !== 'play') return; }
  if (G.bot) Bot.upd(dt);
  /* 玩家 */
  let [mx, mz] = In.dir(); P.inv -= dt; P.atkT -= dt; if (P.hitF > 0) P.hitF -= dt; if (P.dashN < S.dash) { P.dashR += dt; if (P.dashR > 1.5) { P.dashR = 0; P.dashN++; } } P.hp = Math.min(S.mhp, P.hp + S.regen * dt); if (S.shield) { P.shT -= dt; if (P.shT <= 0) P.shield = Math.min(S.shield, P.shield + S.shield * dt * .5); }
  const sp = 4.7 * (1 + S.ms / 100), mv = hyp(mx, mz) > .1; P.kx *= Math.exp(-10 * dt); P.kz *= Math.exp(-10 * dt); if (P.dashT > 0) { P.dashT -= dt; moveC(P, P.dx * 17 * dt, P.dz * 17 * dt, .3); if (Math.random() < .7) G.pt.push({ x: P.x, y: rand(.2, 1.2), z: P.z, vx: 0, vy: .3, vz: 0, l: .3, m: .3, s: .2, c: HERO[P.hero].col.cape, g: 0 }); } else moveC(P, (mx * sp + P.kx) * dt, (mz * sp + P.kz) * dt, .3);
  P.mv += ((mv ? 1 : 0) - P.mv) * Math.min(1, dt * 14); P.ph += dt * 12.5 * (1 + S.ms / 200) * P.mv; if (P.anim >= 0) { P.anim += dt / P.animD; if (P.anim >= 1) P.anim = -1; }
  const wt = WT[W[curW().id].t], rg = wt.rg * (wt.melee ? S.ar * .92 : 1); let ay = null; if (In.buf > 0) In.buf -= dt; const man = In.k.KeyJ || In.buf > 0;
  if (In.mouse || In.buf > 0 && In.bufA) { const a = In.mouse ? In.aim : In.bufA; ay = Math.atan2(a[0] - P.x, a[1] - P.z); }
  else if (Meta.set.auto || G.bot || man) { const e = nearLos(rg + .1); if (e) ay = Math.atan2(e.x - P.x, e.z - P.z); else if (man) ay = mv ? Math.atan2(mx, mz) : P.yaw; }
  if (P.dashT <= 0) { if (ay !== null) { if (P.atkT <= 0) { attack(ay); In.buf = 0; In.bufA = null; } else P.yaw += angDiff(ay, P.yaw) * Math.min(1, dt * 16); } else if (mv) P.yaw += angDiff(Math.atan2(mx, mz), P.yaw) * Math.min(1, dt * 16); }
  for (let i = 0; i < 4; i++) { const s = P.scr[i]; if (s && s.cd > 0) s.cd -= dt; else if (s && Meta.set.autocast && nearest(P.x, P.z, 6)) { if (s.key !== 'heal' || P.hp < S.mhp * .7) cast(i); } }
  if (P.blades) { const b = P.blades; b.t -= dt; for (let i = 0; i < b.n; i++) { const a = G.t * 4.2 + i / b.n * TAU, x = P.x + Math.cos(a) * 2.1 * S.ar, z = P.z + Math.sin(a) * 2.1 * S.ar; for (const e of [...G.en]) if (!e.dead && hyp(e.x - x, e.z - z) < .55 + e.r && !(b.h.get(e) > G.t)) { b.h.set(e, G.t + .33); hit(e, b.pw, { skill: 1, sec: 1, kb: 2 }); } } if (b.t <= 0) P.blades = null; }
  if (G.breath) { const b = G.breath; b.t -= dt; b.tk -= dt; const tg = nearest(P.x, P.z, 6); if (tg) b.yaw += angDiff(Math.atan2(tg.x - P.x, tg.z - P.z), b.yaw) * dt * 6; for (let i = 0; i < 4; i++) { const a = b.yaw + rand(-.42, .42), v = rand(7, 11); G.pt.push({ x: P.x + Math.sin(a) * .5, y: .9, z: P.z + Math.cos(a) * .5, vx: Math.sin(a) * v, vy: rand(-.6, .8), vz: Math.cos(a) * v, l: .45, m: .45, s: rand(.18, .34), c: pick([0xff6a1a, 0xffb040, 0xff3a1a]), g: -1, gr: 1 }); } if (b.tk <= 0) { b.tk = .15; for (const e of [...G.en]) { const dx = e.x - P.x, dz = e.z - P.z; if (!e.dead && hyp(dx, dz) < 4.6 * S.ar + e.r && Math.abs(angDiff(Math.atan2(dx, dz), b.yaw)) < .55) hit(e, b.pw, { el: 'fire', skill: 1, sec: 1, kb: 1 }); } breakProps(P.x + Math.sin(b.yaw) * 2, P.z + Math.cos(b.yaw) * 2, 1.4); Snd.play('dash', .1); } if (b.t <= 0) G.breath = null; }
  if (G.decoy) { G.decoy.t -= dt; if (G.decoy.t <= 0) { const q = G.decoy; G.decoy = null; boom(q.x, q.z, 3 * S.ar, q.pw * 4.2, 0, { skill: 1, kb: 6 }); } }
  /* 敌人（时停时跳过） */
  if (G.stopT <= 0) { for (const e of [...G.en]) if (!e.dead) updEnemy(e, dt); const aw = G.en.filter(e => e.awake && !e.dead && !e.boss); for (let i = 0; i < aw.length; i++) for (let j = i + 1; j < aw.length; j++) { const a = aw[i], b = aw[j], dx = b.x - a.x, dz = b.z - a.z, m = (a.r + b.r) * .95, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > .0001) { const d = Math.sqrt(d2), p = (m - d) * .25; moveC(a, -dx / d * p, -dz / d * p, .25); moveC(b, dx / d * p, dz / d * p, .25); } } }
  G.en = G.en.filter(e => !e.dead); if (G.curse && !G.curse.list.some(e => G.en.includes(e))) { const o = G.curse.o; G.curse = null; o.q = 2; openChest(o); UI.banner('诅咒解除', '宝藏属于你了'); }
  /* 盟友 */
  for (const a of G.allies) { if (a.wisp) { const an = G.t * 1.8 + a.i * 2.1; a.x = P.x + Math.cos(an) * 1.2; a.z = P.z + Math.sin(an) * 1.2; a.at -= dt; if (a.at <= 0) { const e = nearest(a.x, a.z, 7); if (e) { a.at = .8; shot({ x: a.x, z: a.z, y: 1.2, a: Math.atan2(e.x - a.x, e.z - a.z), sp: 11, dmg: S.power * .55, kind: 'orb', home: 1, sec: 1, c: 0x8affff }); } } continue; } a.t -= dt; a.at -= dt; if (a.act > 0) a.act -= dt; const e = nearest(a.x, a.z, 9), T = e || P, dx = T.x - a.x, dz = T.z - a.z, d = hyp(dx, dz) || .01; a.yaw = Math.atan2(dx, dz); const st = e ? e.r + .7 : 1.6; a.mv = d > st ? 1 : 0; if (d > st) { a.ph += dt * 13; if (!moveC(a, dx / d * 4.6 * dt, dz / d * 4.6 * dt, .25) && d > 12) { a.x = P.x; a.z = P.z; } } else if (e && a.at <= 0) { a.at = .7; a.act = .3; later(.12, () => hit(e, a.pw, { skill: 1, sec: 1, kb: 2, el: 'poison' })); } } G.allies = G.allies.filter(a => a.wisp || a.t > 0);
  /* 弹道 */
  for (const p of G.pr) {
    if (!p.team && G.stopT > 0) continue; p.l -= dt; if (p.home) { const e = nearest(p.x, p.z, 6, p.hs); if (e) { const a = Math.atan2(p.vx, p.vz) + clamp(angDiff(Math.atan2(e.x - p.x, e.z - p.z), Math.atan2(p.vx, p.vz)), -9 * dt, 9 * dt); p.vx = Math.sin(a) * p.sp; p.vz = Math.cos(a) * p.sp; } } p.x += p.vx * dt; p.z += p.vz * dt; if (blocksShot(p.x, p.z)) { p.l = 0; spark(p.x, p.y, p.z, p.c || 0xffffff, 3, 2); if (p.ex) boom(p.x - p.vx * .03, p.z - p.vz * .03, p.ex, p.dmg, p.el); continue; }
    if (p.team) { for (const e of G.en) { if (e.dead || p.hs.has(e) || e.spawn > .3 || hyp(e.x - p.x, e.z - p.z) > e.r + p.r) continue; p.hs.add(e); if (p.ex) { const f = nova => boom(p.x, p.z, p.ex, p.dmg, p.el, { kb: 2 }); f(); if (p.fx === 'sun' && G.clouds.filter(c => c.sun).length < 4) G.clouds.push({ hole: 1, sun: 1, x: p.x, z: p.z, r: 2.4 * S.ar, t: 1.3, tk: 0, iv: .3, c: 0xff7a3a, fn: q => hit(q, p.dmg * .3, { sec: 1, el: 'fire' }) }); p.l = 0; break; } hit(e, p.dmg, { el: p.el, kb: p.kb, fx: p.x - p.vx * .1, fz: p.z - p.vz * .1, sec: p.sec, skill: p.skill }); if (p.fx === 'split') for (let i = 0; i < 3; i++) shot({ x: p.x, z: p.z, a: Math.atan2(p.vx, p.vz) + (i - 1) * .9, sp: 12, dmg: p.dmg * .4, el: 'ice', kind: 'orb', home: 1, life: .9, sec: 1, c: 0xa0f0ff }); if (p.fx === 'blast') boom(p.x, p.z, 1.2 * S.ar, p.dmg * .45, 'fire', { kb: 1 }); if (p.bn > 0) { p.bn--; p.l = Math.max(p.l, .7); const q = nearest(p.x, p.z, 5, p.hs); if (q) { const a = Math.atan2(q.x - p.x, q.z - p.z); p.vx = Math.sin(a) * p.sp; p.vz = Math.cos(a) * p.sp; } else p.l = 0; } else if (p.pc > 0) p.pc--; else p.l = 0; if (p.l <= 0) break; } if (p.kind !== 'wave' && p.l > 0) for (const b of G.map.props) if (hyp(b.x - p.x, b.z - p.z) < .5) { breakProps(p.x, p.z, .3); p.l = 0; if (p.ex) boom(p.x, p.z, p.ex, p.dmg, p.el); break; } }
    else if (hyp(P.x - p.x, P.z - p.z) < p.r + .28 && P.dashT <= 0) { p.l = 0; hurt(p.dmg, p.src); }
  } G.pr = G.pr.filter(p => p.l > 0);
  for (const z of G.zones) { if (!z.team && G.stopT > 0) continue; z.t += dt; if (z.fol) { if (z.fol.dead) z.t = 99; z.x = z.fol.x; z.z = z.fol.z; } if (z.t >= z.m && !z.dn) { z.dn = 1; z.fn && z.fn(); } } G.zones = G.zones.filter(z => !z.dn);
  for (const c of G.clouds) { c.t -= dt; c.tk -= dt; if (c.hole) for (const e of G.en) if (!e.boss) { const dx = c.x - e.x, dz = c.z - e.z, d = hyp(dx, dz); if (d < c.r * 1.3 && d > .3) moveC(e, dx / d * 5 * dt, dz / d * 5 * dt, .25); } if (c.tk <= 0) { c.tk = c.iv; if (c.team === 0) { if (inP(c.x, c.z, c.r - .2)) hurt(c.dmg); } else for (const e of [...G.en]) if (!e.dead && hyp(e.x - c.x, e.z - c.z) < c.r + e.r) c.fn(e); } if (c.t <= 0 && c.end) c.end(); } G.clouds = G.clouds.filter(c => c.t > 0);
  /* 掉落物 */
  const mr = 2.6 * (1 + S.pickR / 100); for (const d of G.dr) { d.t += dt; d.vy -= 16 * dt; d.y += d.vy * dt; if (d.y < .18) { d.y = .18; d.vy = d.vy < -3 ? -d.vy * .35 : 0; d.vx *= .5; d.vz *= .5; } moveC(d, d.vx * dt, d.vz * dt, .12); const l = hyp(P.x - d.x, P.z - d.z); if (d.t > .45) { const it = d.q >= 0; if (l < (it ? mr * .6 : mr) || d.mag) { if (!it && !(d.it.k === 'heart' && P.hp >= S.mhp)) d.mag = 1; if (d.it.k === 'heart' && P.hp >= S.mhp) { d.mag = 0; continue; } const v = Math.min(l, 11 * dt); d.x += (P.x - d.x) / (l || 1) * v; d.z += (P.z - d.z) / (l || 1) * v; if (l < .55) { d.dead = 1; take(d); if (G.mode !== 'play') break; } } } } G.dr = G.dr.filter(d => !d.dead);
  /* 宠物煤球：自动叼战利品 */
  { const p = G.pet, T = G.dr.filter(d => d.q >= 0 && d.t > .7 && hyp(d.x - p.x, d.z - p.z) < 7 && hyp(d.x - P.x, d.z - P.z) < 9).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0], tx = T ? T.x : P.x, tz = T ? T.z : P.z, d = hyp(tx - p.x, tz - p.z); if (p.cT > 0) { p.cT -= dt; if (p.cT <= 0) p.carry = null; } if (d > (T ? .4 : 1.5)) { const u = los(p.x, p.z, tx, tz) ? [(tx - p.x) / d, (tz - p.z) / d] : flowDir(G.flow, p.x, p.z); const v = T ? 7 : d > 4 ? 7 : 4.4; moveC(p, u[0] * v * dt, u[1] * v * dt, .15); p.yaw += angDiff(Math.atan2(u[0], u[1]), p.yaw) * Math.min(1, dt * 12); p.mv = 1; p.ph += dt * 15; } else p.mv = 0; if (T && d < .55) { T.dead = 1; p.carry = defOf(T.it); p.cT = .8; take(T); G.dr = G.dr.filter(x => !x.dead); } if (hyp(P.x - p.x, P.z - p.z) > 13) { p.x = P.x; p.z = P.z; } }
  /* 交互 */
  G.near = null; let nd = 2; for (const o of G.map.objs) { const d = hyp(o.x - P.x, o.z - P.z); if (o.k === 'chest' && !o.used && d < 1.3) openChest(o); if (o.used && o.k !== 'shop' && o.k !== 'forge') { if (o.k === 'chest' || o.k === 'cursed') o.open = Math.min(1, (o.open || 0) + dt * 5); continue; } if (o.k !== 'chest' && d < nd) { nd = d; G.near = o; } }
}
function updFx(dt) {
  for (const p of G.pt) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) { p.y = .05; p.vy *= -.35; p.vx *= .7; p.vz *= .7; } } G.pt = G.pt.filter(p => p.l > 0); for (const n of G.nums) n.t += dt; G.nums = G.nums.filter(n => n.t < .85); for (const s of G.slashes) s.t += dt; G.slashes = G.slashes.filter(s => s.t < s.l); for (const s of G.rings) s.t += dt; G.rings = G.rings.filter(s => s.t < s.l); for (const b of G.bolts) b.t -= dt; G.bolts = G.bolts.filter(b => b.t > 0); if (G.flashL) { G.flashL.t -= dt; if (G.flashL.t <= 0) G.flashL = null; } G.shake = Math.max(0, G.shake - dt * 1.5); G.vig = Math.max(0, G.vig - dt * 1.8); if (G.beamL > 0) G.beamL = Math.max(0, G.beamL - dt * 1.5);
}

/* ============================================================ 渲染 ============================================================ */
const PRC = { arrow: 0xe8d8a0, bone: 0xe8e0c0 };
function render() {
  const t = G.t, m = G.map; R.begin(t); const sx = G.shake ? rand(-1, 1) * G.shake : 0, sz = G.shake ? rand(-1, 1) * G.shake : 0; R.lookAt(G.cx + sx, .6, G.cz + sz); const vis = (o, r = 19) => hyp(o.x - G.cx, o.z - G.cz) < r;
  /* 玩家灯光 */
  const w = curW(), wd = W[w.id]; R.light(P.x, 1.9, P.z, 7.5, 0xffd8a0, 1.35, 1); if (wd.el) R.light(P.x + Math.sin(P.yaw) * .6, 1, P.z + Math.cos(P.yaw) * .6, 3.4, EC[wd.el], .9); if (G.flashL) R.light(G.flashL.x, 1, G.flashL.z, G.flashL.r, G.flashL.c, 1.7 * Math.min(1, G.flashL.t * 8));
  const dying = G.mode === 'dying' || G.mode === 'dead'; R.flash = P.hitF > 0 ? .7 : 0; if (P.inv > 1 && Math.sin(t * 30) > 0) R.flash = .4; drawHero({ x: P.x, z: P.z, yaw: P.yaw, hero: P.hero, ph: P.ph, mv: P.mv, atk: P.anim, flip: P.flip, wdef: wd, dash: P.dashT > 0, t, gear: G.mode === 'title' ? null : gearOf(P), dead: dying ? Math.min(1, G.dieT * 2) : 0 }); R.flash = 0; R.flat(3, P.x, .03, P.z, 1.1, 1.1, 0, 0xffe0a0, .28, .22);
  if (G.beamL) R.beam(P.x, P.z, 6, 1.2, 0xffe080, G.beamL); if (P.shield > 0) R.glow(P.x, .8, P.z, 2.2, 0x6ab8ff, .16 + .1 * Math.sin(t * 4)); if (G.pet) drawPet(G.pet, t);
  if (P.blades) for (let i = 0; i < P.blades.n; i++) { const a = t * 4.2 + i / P.blades.n * TAU, r = 2.1 * S.ar, M = R.node(R.ID, P.x + Math.cos(a) * r, .8, P.z + Math.sin(a) * r, 1.57, -a, 0); R.fxBox(M, 0, 0, 0, .14, 1, .06, 0xa0d8ff, .9); R.fxBox(M, 0, -.35, 0, .4, .08, .08, 0xffe0a0, .9); }
  if (G.decoy) { R.tint = 0xa050ff; R.tintK = .75; drawHero({ x: G.decoy.x, z: G.decoy.z, yaw: G.decoy.yaw, hero: P.hero, ph: 0, mv: 0, atk: -1, wdef: wd, t, gear: gearOf(P) }); R.tint = null; R.flat(1, G.decoy.x, .04, G.decoy.z, 6 * S.ar, 6 * S.ar, 0, 0xb05cff, .25, 1 - G.decoy.t / 3); }
  for (const a of G.allies) if (a.wisp) { R.glow(a.x, 1.2 + Math.sin(t * 3 + a.i) * .1, a.z, .9, 0x8affff, .8); R.fxBox(R.node(R.ID, a.x, 1.2 + Math.sin(t * 3 + a.i) * .1, a.z, t, t), 0, 0, 0, .2, .2, .2, 0xd0ffff, 1); } else { R.flash = 0; MOB.skel(a, R.node(R.ID, a.x, 0, a.z, 0, a.yaw, 0, .85), t, { c: 0x9ae8c0, eye: 0x60ffa0 }); }
  /* 敌人 */
  for (const e of G.en) {
    if (!vis(e)) continue; const sc = e.sc, y = e.y - (e.spawn > 0 ? e.spawn * 1.8 : 0); let jx = 0; if (e.stun > 0) jx = Math.sin(t * 30) * .05; R.flash = e.flash > 0 ? .75 : 0; if (e.frz > 0) { R.tint = 0x7ad8ff; R.tintK = .65; } else if (e.burn > 0 && Math.sin(t * 20) > .3) { R.tint = 0xff7a2a; R.tintK = .3; } else if (e.psn > 0) { R.tint = 0x7ad02a; R.tintK = .3; } else if (e.elite && !e.boss) { R.tint = ELITE[e.elite][1]; R.tintK = .32; }
    const M = R.node(R.ID, e.x + jx, y, e.z, 0, e.yaw, 0, sc); (MOB[e.k])(e, M, t); R.flash = 0; R.tint = null; if (e.frz > 0) R.box(R.node(R.ID, e.x, .1, e.z, .1, e.s0), 0, .16, 0, e.r * 2.2, .34, e.r * 2.2, 0xa0ecff, .25, 6); if (e.elite && !e.boss) { const c = ELITE[e.elite][1]; R.flat(3, e.x, .04, e.z, e.r * 4.4, e.r * 4.4, 0, c, .8, .2); R.light(e.x, 1.2, e.z, 3.4, c, .8); } if (e.shk > 0 && Math.random() < .15) bolt([e.x - .3, rand(.3, 1), e.z], [e.x + .3, rand(.3, 1), e.z]); if (e.boss) R.light(e.x, 2, e.z, 6, e.k === 'golem' ? 0xff7a2a : e.k === 'eye' ? 0xd060ff : 0x8ad8ff, 1.3);
  }
  for (const o of m.objs) if (vis(o, 21)) drawObj(o, t); for (const p of m.props) if (vis(p)) drawProp(p);
  /* 掉落 */
  for (const d of G.dr) {
    if (!vis(d)) continue; const y = d.y + (d.vy === 0 ? Math.sin(t * 3 + d.ph) * .05 : 0), k = d.it.k; if (k === 'coin') { const M = R.node(R.ID, d.x, y, d.z, 0, t * 5 + d.ph); R.box(M, 0, 0, 0, .2, .2, .07, 0xffc83a, .5, 4); } else if (k === 'heart' || k === 'pot') { const M = R.node(R.ID, d.x, y + .1, d.z, 0, t * 2); if (k === 'heart') { R.box(M, -.09, .1, 0, .16, .16, .14, 0xff3a5a, .5); R.box(M, .09, .1, 0, .16, .16, .14, 0xff3a5a, .5); R.box(M, 0, 0, 0, .22, .14, .14, 0xff3a5a, .5); R.box(M, 0, -.09, 0, .1, .08, .12, 0xd02a4a, .5); } else { R.box(M, 0, .02, 0, .26, .26, .26, 0xff3a5a, .5); R.box(M, 0, .2, 0, .12, .12, .12, 0xc8d8e8); R.box(M, 0, .29, 0, .15, .06, .15, 0x9a6a3a); } R.glow(d.x, y + .1, d.z, .9, 0xff5a7a, .3); }
    else { const df = defOf(d.it), c = RAR[d.q].c; drawArt(R.node(R.ID, d.x, y + .42, d.z, 0, t * 1.6 + d.ph), df, .062, k === 'r' ? 4 : 6, k === 'r' ? 4 : 6, .12); R.flat(3, d.x, .03, d.z, 1, 1, 0, c, .5, .35); if (d.q >= 1) R.glow(d.x, y + .4, d.z, 1 + d.q * .3, c, .14 + d.q * .06); if (d.q >= 2) R.beam(d.x, d.z, 2 + d.q * 1.3, .16 + d.q * .06, c, .4 + d.q * .15, d.ph); if (d.q === 4) { R.beam(d.x, d.z, 9, .7, c, .45, 1); R.flat(6, d.x, .04, d.z, 2.2, 2.2, t, c, .5); if (Math.random() < .3) spark(d.x + rand(-.5, .5), .2, d.z + rand(-.5, .5), 0xffb050, 1, .3, 3, .08, .8, 0); } if (d.q >= 3) R.light(d.x, .8, d.z, 4, c, 1.6); }
  }
  /* 弹道 */
  for (const p of G.pr) {
    if (!vis(p)) continue; const a = Math.atan2(p.vx, p.vz), c = p.c || EC[p.el] || PRC[p.kind] || 0xffffff, M = R.node(R.ID, p.x, p.y, p.z, 0, a);
    if (p.kind === 'arrow' || p.kind === 'bone') { R.box(M, 0, 0, 0, .06, .06, .62, p.kind === 'bone' ? 0xe8e0c0 : 0xc8a870, .3); R.box(M, 0, 0, .34, .12, .1, .14, c, .9); R.fxBox(M, 0, 0, -.5, .06, .06, .8, c, .4); } else if (p.kind === 'pellet') { R.fxBox(M, 0, 0, 0, .1, .1, .4, c === 0xe8f0ff ? 0xffd080 : c, 1); } else if (p.kind === 'wave') { const k = p.r * 2.1; R.flat(5, p.x - Math.sin(a) * k * .45, .7, p.z - Math.cos(a) * k * .45, k, k, a, 0xffc050, 1, 1.25, 1, .8); R.flat(5, p.x - Math.sin(a) * k * .5, .5, p.z - Math.cos(a) * k * .5, k * .9, k * .9, a, 0xff7a2a, .8, 1.25, -1, .8); } else if (p.kind === 'shade') { R.fxBox(M, 0, 0, 0, .1, .04, .6, 0xc080ff, 1); R.fxBox(M, 0, 0, -.5, .05, .03, .6, 0x8040d0, .7); }
    else { const s = p.ex ? .34 : p.kind === 'hex' ? .28 : .22; R.box(R.node(M, 0, 0, 0, t * 6, 0, t * 5), 0, 0, 0, s, s, s, mix(c, 0xffffff, .45), 1); R.glow(p.x, p.y, p.z, s * 4, c, .7); R.fxBox(M, 0, 0, -.35, s * .5, s * .5, .5, c, .5); if (Math.random() < .3) G.pt.push({ x: p.x, y: p.y, z: p.z, vx: rand(-.5, .5), vy: rand(.5), vz: rand(-.5, .5), l: .3, m: .3, s: .1, c, g: 0 }); } if (R.lightRoom > 8 && p.kind !== 'pellet') R.light(p.x, p.y, p.z, 2.8, c, .8);
  }
  for (const z of G.zones) { const k = Math.min(1, z.t / z.m); if (z.line) R.flat(7, z.x, .05, z.z, z.w, z.line, z.yaw, z.c, .75, k); else R.flat(1, z.x, .05, z.z, z.r * 2, z.r * 2, 0, z.c, z.team ? .35 : .85, k); if (z.met) { const h = (1 - k) * 9, M = R.node(R.ID, z.x + h * .35, h + .3, z.z - h * .2, t * 5, t * 3); R.box(M, 0, 0, 0, .5, .5, .5, 0x6a3a2a, .4, 5); R.glow(z.x + h * .35, h + .3, z.z - h * .2, 1.8, z.c, .9); if (Math.random() < .5) G.pt.push({ x: z.x + h * .35, y: h + .3, z: z.z - h * .2, vx: 0, vy: 1, vz: 0, l: .35, m: .35, s: .2, c: 0xff9a3a, g: 0 }); } }
  for (const c of G.clouds) { const k = Math.min(1, c.t * 2); if (c.hole) { R.flat(6, c.x, .3, c.z, c.r * 2, c.r * 2, -t * 3, c.c, (c.sun ? .3 : .6) * k, 1, 1, c.sun ? .2 : .5); R.box(R.node(R.ID, c.x, .9, c.z, t, t * 2), 0, 0, 0, .7, .7, .7, 0x08020f); R.glow(c.x, .9, c.z, 3, c.c, .8); R.light(c.x, 1, c.z, 5, c.c, c.sun ? .6 : 1.5); } else { R.flat(8, c.x, .06, c.z, c.r * 2, c.r * 2, 0, c.c, .55 * k); if (Math.random() < .4) { const a = rand(TAU), r = rand(c.r); G.pt.push({ x: c.x + Math.cos(a) * r, y: .1, z: c.z + Math.sin(a) * r, vx: 0, vy: rand(.8, 1.8), vz: 0, l: .6, m: .6, s: .14, c: c.c, g: 0 }); } if (R.lightRoom > 8) R.light(c.x, .5, c.z, c.r * 1.8, c.c, .9 * k); } }
  for (const s of G.slashes) { const k = s.t / s.l, a = 1 - k * k; R.flat(5, P.x, .72, P.z, s.r * 2.15, s.r * 2.15, s.yaw + s.d * lerp(-.5, .35, k), s.c, a * .95, s.arc, s.d, .45); R.flat(5, P.x, .5, P.z, s.r * 1.7, s.r * 1.7, s.yaw + s.d * lerp(-.7, .2, k), s.c, a * .35, s.arc * .8, s.d, .2); } for (const r of G.rings) { const k = 1 - Math.pow(1 - r.t / r.l, 3), q = r.r * 2 * (.3 + .7 * k); R.flat(3, r.x, .08, r.z, q, q, 0, r.c, 1.2 * (1 - r.t / r.l), r.w, 1, .7); }
  for (const b of G.bolts) for (let i = 1; i < b.p.length; i++) { const a = b.p[i - 1], c = b.p[i], dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = hyp(dx, dy, dz), M = R.node(R.ID, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, -Math.asin(dy / (l || 1)), Math.atan2(dx, dz)); R.fxBox(M, 0, 0, 0, .07, .07, l, b.c, 1, 1); R.fxBox(M, 0, 0, 0, .2, .2, l, b.c, .25, .5); }
  for (const p of G.pt) { const s = p.s * (p.gr ? 1.6 - p.l / p.m : Math.min(1, p.l / p.m * 1.6)); if (p.solid) R.box(R.node(R.ID, p.x, p.y, p.z, p.a + p.l * 5, p.a), 0, 0, 0, s, s, s, p.c); else R.fxBox(R.ID, p.x, p.y, p.z, s, s, s, p.c, Math.min(1, p.l / p.m * 1.5)); }
  for (const f of m.flames) if (vis(f)) { for (let i = 0; i < 3; i++) { const k = (t * 1.7 + i / 3 + f.x * .37) % 1; R.fxBox(R.node(R.ID, f.x + Math.sin(t * 6 + i * 2 + f.x) * .04, f.y + k * .42, f.z, 0, t * 3 + i), 0, 0, 0, .2 * f.s * (1 - k), .2 * f.s, .2 * f.s * (1 - k), k < .4 ? 0xffe080 : f.c, 1); } R.glow(f.x, f.y + .15, f.z, 1.7 * f.s, f.c, .4); }
  /* 漂浮余烬 */
  if (Math.random() < .25) G.pt.push({ x: G.cx + rand(-9, 9), y: rand(.2, 2), z: G.cz + rand(-9, 9), vx: rand(-.3, .3), vy: rand(.2, .6), vz: rand(-.3, .3), l: 2.4, m: 2.4, s: .06, c: m.B.torch, g: 0 });
  const ls = m.lights.filter(l => vis(l, 17)).sort((a, b) => hyp(a.x - G.cx, a.z - G.cz) - hyp(b.x - G.cx, b.z - G.cz)); for (const l of ls) { if (!R.lightRoom) break; R.light(l.x, l.y, l.z, l.r, l.c, l.k * (l.f ? .9 + .1 * Math.sin(t * 11 + l.x * 5) * Math.sin(t * 7 + l.z) : .9 + .1 * Math.sin(t * 2 + l.x))); }
  const low = P.hp < S.mhp * .3 ? .35 + .2 * Math.sin(t * 6) : 0; R.setVignette(Math.max(G.vig, low), [.7, .05, .08]); R.setSat(G.stopT > 0 ? .25 : dying ? .4 : 1); R.render(G.cx, G.cz); UI.overlay();
}

'use strict';
/* ============================================================ 异界：赛博城区（房间式）与修仙界（开放大地图） ============================================================ */
Object.assign(EN_T, {
  cop: { n: '巡逻机兵', hp: 32, d: 10, sp: 2.6, r: .36, xp: 4, ai: 'melee', rg: 1.25, wu: .42 }, gunner: { n: '街区枪手', hp: 22, d: 9, sp: 2.1, r: .34, xp: 5, ai: 'shoot', rg: 7.5, wu: .6 },
  drone: { n: '监视无人机', hp: 13, d: 6, sp: 3.9, r: .3, xp: 3, ai: 'bat', fly: 1 }, roller: { n: '自爆滚球', hp: 18, d: 24, sp: 3.4, r: .34, xp: 5, ai: 'bomb' }, mech: { n: '重装机甲', hp: 105, d: 22, sp: 1.6, r: .62, xp: 14, ai: 'slam', rg: 2, wu: .9 },
  hacker: { n: '入侵者', hp: 28, d: 14, sp: 1.8, r: .36, xp: 7, ai: 'cast', rg: 8, wu: .7 }, strider: { n: '机械猎蛛', hp: 20, d: 8, sp: 3.6, r: .4, xp: 4, ai: 'leap', rg: 4.2, wu: .45 },
  fox: { n: '妖狐', hp: 21, d: 8, sp: 3.7, r: .38, xp: 4, ai: 'leap', rg: 4.2, wu: .45 }, jiang: { n: '僵尸', hp: 36, d: 11, sp: 2.2, r: .36, xp: 4, ai: 'melee', rg: 1.25, wu: .45 }, crane: { n: '铁羽妖鹤', hp: 14, d: 6, sp: 4, r: .32, xp: 3, ai: 'bat', fly: 1 },
  toad: { n: '吞月蟾', hp: 28, d: 8, sp: 2.1, r: .44, xp: 3, ai: 'hop' }, stone: { n: '山魈石魔', hp: 110, d: 22, sp: 1.6, r: .62, xp: 14, ai: 'slam', rg: 2, wu: .9 }, sect: { n: '邪修', hp: 28, d: 14, sp: 1.8, r: .36, xp: 7, ai: 'cast', rg: 8, wu: .7 }, puppet: { n: '御剑傀儡', hp: 23, d: 9, sp: 2.1, r: .34, xp: 5, ai: 'shoot', rg: 7.5, wu: .6 },
});
const WBOSS = {
  cyber: [{ id: 'titan', n: '泰坦-07', t: '封锁协议已启动', hp: 1000, d: 19, r: 1.1, sp: 1.9, atk: ['slam', 'fan', 'charge', 'rain'] }, { id: 'core', n: '城市主脑', t: '你的存在是一个错误', hp: 1050, d: 20, r: 1.05, sp: 1.9, atk: ['spiral', 'lines', 'ring', 'summon'] }],
  xian: [{ id: 'dragon', n: '雷劫蛟龙', t: '天威之下，皆为蝼蚁', hp: 1000, d: 19, r: 1.05, sp: 2.4, atk: ['lines', 'rain', 'charge', 'ring'] }, { id: 'nine', n: '九尾天狐', t: '你看见的，都是我想让你看见的', hp: 950, d: 19, r: 1, sp: 2.8, atk: ['leapb', 'fan', 'spiral', 'summon'] }],
};
const CITY = [
  { n: '雨夜街区', fl: [0x3a3e54, 0x34384c, 0x42465e], wl: 0x424a68, tr: 0x38e8ff, t2: 0xff4a9a, pit: 0x20b8ff, pe: 1, torch: 0x38e8ff, deco: 'cyber', mobs: ['cop', 'gunner', 'drone', 'roller'], add: ['mech', 'strider'], gd: ['mech', 'cop', 'hacker', 'strider'], lite: 'cop', mote: 'rain', tint: 0x38e8ff, env: { ambHi: [.2, .22, .38], ambLo: [.12, .06, .2], sun: [.2, .24, .44], fog: [.014, .012, .045], gradeLo: [.94, .96, 1.14], gradeHi: [1.06, .98, 1.04] } },
  { n: '第零工厂', fl: [0x4a4a50, 0x424248, 0x54545c], wl: 0x54586a, tr: 0xffa030, t2: 0x38e8ff, pit: 0x7aff4a, pe: 1, torch: 0xffa030, deco: 'cyber', mobs: ['roller', 'cop', 'strider', 'gunner'], add: ['mech', 'hacker'], gd: ['mech', 'cop', 'hacker', 'strider'], lite: 'cop', mote: 'rain', tint: 0xffa030, env: { ambHi: [.24, .22, .26], ambLo: [.12, .08, .08], sun: [.3, .26, .28], fog: [.03, .018, .012], gradeLo: [1, .98, 1.02], gradeHi: [1.08, 1.02, .9] } },
  { n: '数据深层', fl: [0x322a50, 0x2c2446, 0x3a305c], wl: 0x3c3266, tr: 0xd04aff, t2: 0x4affc0, pit: 0xff3af0, pe: 1, torch: 0xd04aff, deco: 'cyber', mobs: ['hacker', 'drone', 'strider', 'cop'], add: ['mech', 'roller', 'gunner'], gd: ['mech', 'cop', 'hacker', 'strider'], lite: 'cop', mote: 'rain', tint: 0xd04aff, env: { ambHi: [.22, .18, .38], ambLo: [.16, .05, .24], sun: [.26, .2, .44], fog: [.03, .006, .05], gradeLo: [1, .94, 1.12], gradeHi: [1.06, .98, 1.02] } },
];
/* 五方地域 + 中原。g 地面，t 树：peach 桃 bamboo 竹 pine 雪松 dead 焦木 lotus 泽树 round 杂树 */
const LAND = [
  { n: '中原', g: [0x6a9a4a, 0x629044, 0x74a452], rk: 0x7a8070, t: 'round', mobs: ['toad', 'jiang', 'puppet', 'crane'] },
  { n: '桃花坞', g: [0x86a45a, 0x92a864, 0xa8a878], rk: 0x9a8088, t: 'peach', mobs: ['fox', 'crane', 'toad', 'puppet'], lord: ['fox', '桃坞狐姬'] },
  { n: '竹海', g: [0x4a8a4a, 0x428044, 0x549654], rk: 0x5a7a68, t: 'bamboo', mobs: ['puppet', 'jiang', 'toad', 'sect'], lord: ['puppet', '竹海剑傀'] },
  { n: '寒山雪岭', g: [0xd4e2ec, 0xc6d8e6, 0xe2ecf4], rk: 0x8a9cb0, t: 'pine', mobs: ['crane', 'stone', 'fox', 'jiang'], lord: ['crane', '寒山鹤王'] },
  { n: '赤炎荒原', g: [0xa8683e, 0x9c5e38, 0xb47446], rk: 0x8a4a34, t: 'dead', mobs: ['stone', 'toad', 'sect', 'jiang'], lord: ['stone', '赤炎山君'] },
  { n: '幽冥泽', g: [0x5a6a5c, 0x526254, 0x647060], rk: 0x4e5268, t: 'lotus', mobs: ['sect', 'jiang', 'toad', 'crane'], lord: ['sect', '幽冥鬼道人'] },
];
const JIUZHOU = { n: '九州', fl: LAND[0].g, wl: 0x7a8070, tr: 0xe0b850, pit: 0x3a9ac0, pe: .15, torch: 0xffb060, deco: 'xian', mobs: ['fox', 'jiang', 'toad', 'puppet'], add: [], gd: ['stone'], mote: 'petal', tint: 0x8ac87a, env: { ambHi: [.44, .48, .54], ambLo: [.26, .27, .3], sun: [.82, .74, .56], fog: [.3, .4, .44], gradeLo: [.96, 1, 1.05], gradeHi: [1.05, 1.02, .94] } };

const genMap = (w, floor, r) => w === 'xian' ? genLand(floor, r) : genDungeon(floor, r, w === 'cyber' ? CITY[Math.floor((floor - 1) / 5) % CITY.length] : null);
/* 高的东西不能挡住它身后的路：按身后（-x,-z 方向）空地的远近限制高度 */
const riseOf = (isF, x, z, max) => { for (let k = 1; k <= max; k++) if (isF(x - k, z - k) || isF(x - k, z) || isF(x, z - k) || isF(x - k, z - k + 1) || isF(x - k + 1, z - k)) return k; return max + 1; };

/* ---------- 赛博城区外观 ---------- */
function buildCity(m, r) {
  const { at, B } = m, S = [], b = (x, y, z, sx, sy, sz, c, e = 0, st = 0) => S.push([null, x, y, z, sx, sy, sz, c, e, st]), isF = (x, z) => { const v = at(x, z); return v === 1 || v === 3 || v === 4; }, H = (x, z) => { const q = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return q - Math.floor(q); }; let tc = 0;
  for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) {
    const v = at(x, z), cx = x + .5, cz = z + .5;
    if (v === 1 || v === 4) { b(cx, -.15, cz, 1, .3, 1, shade(pick(B.fl, r), .92 + r() * .16), 0, (x >> 1) + (z >> 1) & 1 ? 1 : 4); if (v === 1) { const q = r(); if (q < .05) b(cx, .012, cz, .08, .02, 1, B.tr, .8); else if (q < .08) b(cx, .012, cz, 1, .02, .08, B.t2, .8); else if (q < .11) b(cx, .01, cz, .8, .02, .7, 0x1c2036, .05, 4); else if (q < .12) { b(cx, .015, cz, .6, .03, .6, 0x20222e, 0, 4); b(cx, .035, cz, .4, .02, .06, 0x6a7088); } } }
    if (v === 3) { b(cx, -.3, cz, 1, .2, 1, B.pit, B.pe, 5); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + i, z + j) !== 3) b(cx + i * .47, -.02, cz + j * .47, i ? .12 : 1.04, .2, j ? .12 : 1.04, 0xe0a020, .1, 4); if ((x + z) % 3 === 0) m.lights.push({ x: cx, y: .4, z: cz, r: 4.2, c: B.pit, k: 1.2, f: 0 }); }
    if (v === 4) { const c = H(x, z) < .5 ? B.tr : B.t2; b(cx, .14, cz, .9, .3, .9, 0x2a2e40, 0, 4); b(cx, .95, cz, .5, 1.5, .5, 0x4a5270, 0, 4); for (const y of [.5, .95, 1.4]) b(cx, y, cz, .56, .1, .56, c, .9); b(cx, 1.75, cz, .8, .14, .8, 0x2a2e40, 0, 4); m.lights.push({ x: cx, y: 1.9, z: cz, r: 6.2, c, k: 1.9, f: 0 }); }
    if (v !== 0 && v !== 2) continue;
    const d = riseOf(isF, x, z, 7), near = isF(x + 1, z) || isF(x, z + 1) || isF(x + 1, z + 1); if (v === 0) { let ok = false; for (let k = 1; k <= 6 && !ok; k++) ok = isF(x + k, z) || isF(x, z + k) || isF(x + k, z + k); if (!ok) continue; }
    const bx = x >> 2, bz = z >> 2, hh = H(bx, bz), h = Math.min(.45 + Math.max(0, d - 2) * .95, 2.3 + hh * 5), c = shade(mix(B.wl, 0x1c2038, hh * .6), .9 + r() * .12); if (h < .5) { b(cx, h / 2 - .15, cz, 1, h + .3, 1, shade(B.wl, .7), 0, 4); b(cx, h + .03, cz, 1.02, .07, 1.02, shade(B.wl, .5), 0, 4); for (const [i, j] of [[-1, 0], [0, -1]]) if (at(x + i, z + j) === 1) b(cx + i * .47, h + .07, cz + j * .47, i ? .1 : 1.04, .05, j ? .1 : 1.04, H(bx, bz + 9) < .5 ? B.tr : B.t2, .8); continue; }
    b(cx, h / 2 - .15, cz, 1, h + .3, 1, c, 0, 4); b(cx, h + .04, cz, 1.03, .1, 1.03, shade(c, .6), 0, 4);
    const fz = at(x, z + 1) !== 2 && at(x, z + 1) !== 0 || H(x >> 2, (z + 1) >> 2) !== hh, fx = at(x + 1, z) !== 2 && at(x + 1, z) !== 0 || H((x + 1) >> 2, z >> 2) !== hh;
    for (let y = .75; y < h - .3; y += .62) { if (fz && r() < .55) b(cx, y, cz + .505, .52, .26, .03, r() < .7 ? 0xffd890 : r() < .5 ? B.tr : B.t2, r() < .3 ? .15 : .6); if (fx && r() < .55) b(cx + .505, y, cz, .03, .26, .52, r() < .7 ? 0xffd890 : r() < .5 ? B.tr : B.t2, r() < .3 ? .15 : .6); }
    if (near && (at(x, z + 1) === 1) !== (at(x + 1, z) === 1)) { tc++; const f = at(x + 1, z) === 1, c2 = tc % 2 ? B.tr : B.t2; b(cx + (f ? .53 : 0), .12, cz + (f ? 0 : .53), f ? .05 : 1.02, .07, f ? 1.02 : .05, c2, .9); if (tc % 5 === 2 && h > 1.8) { b(cx + (f ? .62 : 0), 1.5, cz + (f ? 0 : .62), f ? .1 : .72, .95, f ? .72 : .1, 0x161828, 0, 4); for (let i = 0; i < 3; i++) b(cx + (f ? .69 : 0), 1.78 - i * .27, cz + (f ? 0 : .69), f ? .03 : .5 - (i % 2) * .16, .12, f ? .5 - (i % 2) * .16 : .03, c2, 1); m.lights.push({ x: cx + (f ? 1.2 : 0), y: 1.5, z: cz + (f ? 0 : 1.2), r: 6.4, c: c2, k: 2, f: 0 }); } }
  }
  for (const o of m.objs) if (['shop', 'forge', 'shrine'].includes(o.k)) { b(o.x, .014, o.z, 3.4, .03, 2.6, 0x1a1c2c, 0, 4); for (const s of [-1, 1]) { b(o.x, .03, o.z + s * 1.25, 3.4, .03, .07, B.tr, .9); b(o.x + s * 1.66, .03, o.z, .07, .03, 2.5, B.t2, .9); } }
  R.setStatic(S); Object.assign(R.env, B.env);
}

/* ---------- 修仙界：一整张大地图 ---------- */
const GROUND = 1, ROAD = 2, SHORE = 3, BRIDGE = 4, PLAZA = 5, HOUSE = 6, SKY_ISLE = 7;
function genLand(floor, r) {
  GN = 152; const g = new Uint8Array(GN * GN), kd = new Uint8Array(GN * GN), rg = new Uint8Array(GN * GN), c0 = GN / 2, B = JIUZHOU, at = (x, z) => x < 0 || z < 0 || x >= GN || z >= GN ? 0 : g[z * GN + x];
  const pt = new Float32Array(4096).map(() => r()), nv = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, h = z - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (a, b) => pt[(a * 73 + b * 151) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }, fbm = (x, z) => nv(x, z) * .6 + nv(x * 2.1 + 40, z * 2.1 + 17) * .28 + nv(x * 4.3 + 9, z * 4.3 + 71) * .12;
  const rot = r() * TAU, order = [1, 2, 3, 4, 5].sort(() => r() - .5);
  for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) {
    const i = z * GN + x, dx = x - c0, dz = z - c0, d = hyp(dx, dz), a = ((Math.atan2(dz, dx) + rot + (nv(x * .07 + 300, z * .07) - .5) * .5) % TAU + TAU) % TAU; rg[i] = d < 21 + nv(x * .15, z * .15) * 6 ? 0 : order[Math.floor(a / TAU * 5) % 5];
    const edge = clamp((d - 58) / 14, 0, 1), e = fbm(x * .062, z * .062) + edge * .5, w = fbm(x * .038 + 90, z * .038 + 50), lake = rg[i] === 5 ? .035 : .018; let v = 1, k = GROUND;
    if (d > 73) v = 0; else if (e > .665) v = 2; else if (Math.abs(w - .5) < lake || w < .27) v = 3; else if (Math.abs(w - .5) < lake + .012 || w < .29) k = SHORE; g[i] = v; kd[i] = k;
  }
  const disc = (x, z, R0, k) => { for (let j = -R0; j <= R0; j++) for (let i = -R0; i <= R0; i++) if (i * i + j * j <= R0 * R0 + 1) { const q = (z + j) * GN + x + i; g[q] = 1; kd[q] = k; } };
  const road = (x0, z0, x1, z1) => { const n = Math.ceil(hyp(x1 - x0, z1 - z0) * 1.6), sd = r() * 9, am = 3 + r() * 3; for (let i = 0; i <= n; i++) { const t = i / n, o = Math.sin(t * Math.PI) * Math.sin(t * 7 + sd) * am, l = hyp(x1 - x0, z1 - z0), x = Math.round(lerp(x0, x1, t) - (z1 - z0) / l * o), z = Math.round(lerp(z0, z1, t) + (x1 - x0) / l * o); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = (z + b) * GN + x + a; if (kd[q] >= PLAZA) continue; if (g[q] === 3 || kd[q] === BRIDGE) kd[q] = BRIDGE; else kd[q] = ROAD; g[q] = 1; } } };
  const C = Math.floor(c0), lairs = [], nodeAt = (an, d) => [Math.round(c0 + Math.cos(an) * d), Math.round(c0 + Math.sin(an) * d)];
  for (let i = 0; i < 5; i++) { const an = (i + .5) / 5 * TAU - rot, [x, z] = nodeAt(an, 46 + r() * 6); lairs.push({ x, z, land: order[i] }); }
  const aA = (Math.floor(r() * 5)) / 5 * TAU - rot, [ax, az] = nodeAt(aA, 30); disc(C, C, 9, PLAZA); disc(ax, az, 8, PLAZA); for (const l of lairs) disc(l.x, l.z, 7, GROUND); for (const l of lairs) road(C, C, l.x, l.z); road(C, C, ax, az);
  const objs = [{ k: 'shop', x: C + .5, z: C - 4.5 }, { k: 'forge', x: C - 5.5, z: C + 1.5 }, { k: 'shrine', x: C + 5.5, z: C + 2.5 }, { k: 'altar', x: ax + .5, z: az + .5 }].map(o => ({ ...o, used: false }));
  const houses = [[C - 9, C - 8, 4, 3], [C + 5, C - 9, 4, 3], [C - 10, C - 3, 3, 3]]; for (const [x, z, w, h] of houses) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { g[(z + j) * GN + x + i] = 2; kd[(z + j) * GN + x + i] = HOUSE; }
  /* 从村镇出发能走到哪里；走不到的地方需要御剑 */
  const D = new Int16Array(GN * GN).fill(-1), q = [(C + 3) * GN + C]; D[q[0]] = 0; for (let i = 0; i < q.length; i++) for (const k of [1, -1, GN, -GN]) { const c = q[i] + k; if (D[c] < 0 && g[c] === 1) { D[c] = D[q[i]] + 1; q.push(c); } }
  const land = q.filter(c => D[c] > 0 && kd[c] <= SHORE), isle = []; for (let i = 0; i < g.length; i++) if (g[i] === 1 && D[i] < 0) isle.push(i); const xy = c => [c % GN, Math.floor(c / GN)], farO = (x, z, d) => objs.every(o => hyp(o.x - x, o.z - z) > d), away = (x, z, d) => hyp(x - C, z - C) > d;
  const put = (k, n, d, src, o = {}) => { for (let t = 0, c = 0; t < 900 && c < n && src.length; t++) { const [x, z] = xy(pick(src, r)); if (!away(x, z, 13) || !farO(x, z, d) || hyp(x - ax, z - az) < 11) continue; objs.push({ k, x: x + .5, z: z + .5, used: false, ...(typeof o === 'function' ? o() : o) }); c++; } };
  put('chest', 4, 4, isle, { q: 2 }); put('chest', 11, 9, land, () => ({ q: r() < .2 ? 2 : r() < .5 ? 1 : 0 })); put('cursed', 3, 9, land); put('herb', 6, 4, isle); put('herb', 20, 6, land); for (const l of lairs) objs.push({ k: 'chest', q: 1, x: l.x + 4.5, z: l.z - 3.5, used: false });
  const camps = []; for (let t = 0; t < 1500 && camps.length < 40; t++) { const [x, z] = xy(pick(land, r)); if (!away(x, z, 17) || hyp(x - ax, z - az) < 13 || lairs.some(l => hyp(l.x - x, l.z - z) < 11) || camps.some(c => hyp(c.x - x, c.z - z) < 8.5)) continue; camps.push({ x, z, land: rg[z * GN + x] }); }
  /* 树：占一格，挡路但不封路 */
  const trees = []; for (let z = 3; z < GN - 3; z++) for (let x = 3; x < GN - 3; x++) { const i = z * GN + x; if (g[i] !== 1 || kd[i] !== GROUND || r() > (rg[i] ? .085 : .04) * (nv(x * .16 + 7, z * .16) > .5 ? 1.7 : .4)) continue; if (!farO(x + .5, z + .5, 2.2) || lairs.some(l => hyp(l.x - x, l.z - z) < 7.5)) continue; let ok = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && g[i + a + b * GN] !== 1) ok = false; if (!ok) continue; g[i] = T_PILLAR; trees.push([x, z, rg[i]]); }
  /* 去掉飞也飞不到的宝箱和灵草（被树石完全围住） */
  const fl = new Uint8Array(GN * GN), fq = [(C + 3) * GN + C]; fl[fq[0]] = 1; for (let i = 0; i < fq.length; i++) for (const k of [1, -1, GN, -GN]) { const c = fq[i] + k; if (!fl[c] && g[c] !== undefined && g[c] !== 0 && g[c] !== 2) { fl[c] = 1; fq.push(c); } }
  for (let i = objs.length - 1; i > 3; i--) if (!fl[Math.floor(objs[i].z) * GN + Math.floor(objs[i].x)]) objs.splice(i, 1);
  const props = []; for (const [a, b] of [[-7, 5], [-6, 6], [6, -3], [7, -2], [2, 8]]) props.push({ x: C + a + .5, z: C + b + .5, k: a % 2 ? 'barrel' : 'crate', rot: r(), hp: 1 });
  const room = (x, z) => ({ x: x - 7, z: z - 7, w: 14, h: 14, cx: x, cz: z, kind: 'open' }), map = { g, kd, rg, at, open: 1, B, bi: 0, boss: false, floor, objs, props, trees, houses, lairs, camps, rooms: [room(C, C)], lights: [], flames: [], seen: new Uint8Array(GN * GN), start: room(C, C + 3), exit: room(ax, az + 3), altar: objs[3] };
  buildLand(map, r); return map;
}
function buildLand(m, r) {
  const { at, kd, rg, g } = m, S = [], b = (x, y, z, sx, sy, sz, c, e = 0, st = 0) => S.push([null, x, y, z, sx, sy, sz, c, e, st]), rb = (x, y, z, yaw, rx, rz) => R.node(R.ID, x, y, z, rx || 0, yaw || 0, rz || 0).slice(), isF = (x, z) => { const v = at(x, z); return v === 1 || v === 3 || v === 4; };
  for (let z = 1; z < GN - 1; z++) for (let x = 1; x < GN - 1; x++) {
    const i = z * GN + x, v = g[i], k = kd[i], L = LAND[rg[i]], cx = x + .5, cz = z + .5, j = .93 + r() * .14; if (!v) continue;
    if (v === 1 || v === 4) {
      if (k === BRIDGE) { b(cx, -.1, cz, 1, .16, 1, shade(0x9a6438, j), 0, 3); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + a, z + c) === 3) { b(cx + a * .46, .2, cz + c * .46, .1, .5, .1, 0xb03a34); b(cx + a * .46, .42, cz + c * .46, a ? .08 : 1, .08, c ? .08 : 1, 0xc84a3e); } continue; }
      const c = k === ROAD ? pick([0xb09a70, 0xa89268, 0xb8a47c], r) : k === SHORE ? 0xd0bc84 : k === PLAZA ? pick([0xa8a89c, 0x9c9c92, 0xb4b4a8], r) : pick(L.g, r); b(cx, -.15, cz, 1, .3, 1, shade(c, j), 0, k === PLAZA ? 1 : 8);
      if (k === GROUND && v === 1) { const q = r(); if (q < .12) { const gc = shade(L.g[0], .78); for (let n = 0; n < 3; n++) S.push([rb(cx + rand(-.35, .35), .09, cz + rand(-.35, .35), r() * 3, rand(-.3, .3)), 0, 0, 0, .05, .2 + r() * .1, .05, gc]); } else if (q < .16) { b(cx, .05, cz, .05, .12, .05, 0x4a8a3a); b(cx, .13, cz, .13, .06, .13, pick([0xff9ac0, 0xffe070, 0xffffff, 0xc090ff], r), .12); } else if (q < .175) b(cx, .06, cz, .34, .2, .28, L.rk, 0, 8); else if (q < .2 && rg[i] === 1) b(cx, .012, cz, .7, .02, .6, 0xffb8d0, .05, 8); else if (q < .2 && rg[i] === 4) S.push([rb(cx, .01, cz, r() * 3), 0, 0, 0, .07, .02, .9, 0xff6a1e, .8]); }
    } else if (v === 3) { const lava = rg[i] === 4, c = lava ? 0xe0602a : rg[i] === 3 ? 0x9ad0ea : rg[i] === 5 ? 0x4a8a80 : 0x3a92bc; b(cx, -.32, cz, 1, .2, 1, c, lava ? .7 : .12, 5); if (!lava && rg[i] !== 3 && r() < .05) { b(cx, -.2, cz, .5, .03, .45, 0x4a9a4a); if (r() < .5) b(cx + .1, -.13, cz, .16, .12, .16, 0xffb0cc, .2); } if (lava && (x * 3 + z) % 11 === 0) m.lights.push({ x: cx, y: .4, z: cz, r: 4.4, c: 0xff7a2a, k: 1, f: 0 }); }
    else if (k !== HOUSE) {
      let deep = 0; for (let n = 1; n <= 7; n++) { if (isF(x + n, z) || isF(x, z + n) || isF(x + n, z + n)) break; deep = n; } if (deep >= 7) continue; const d = riseOf(isF, x, z, 9), n = Math.sin(x * .7) * Math.cos(z * .9) * .5 + r() * .5, h = Math.max(.5, Math.min(.5 + (d - 1) * .72, 1 + deep * .9 + n * 1.2, 6.5)), snow = rg[i] === 3 || h > 4.6;
      b(cx, h / 2 - .15, cz, 1, h + .3, 1, shade(L.rk, .82 + r() * .2), 0, 8); b(cx, h + .05, cz, 1.03, .14, 1.03, snow ? 0xf0f6fc : shade(rg[i] === 4 ? 0xb0603a : L.g[1], j), 0, 8); if (h > 1.4 && r() < .3) b(cx + .1, h * .55, cz + .1, 1.08, .3, 1.08, shade(L.rk, 1.1), 0, 8);
    }
  }
  /* 树 */
  for (const [x, z, l] of m.trees) {
    const cx = x + .5, cz = z + .5, t = LAND[l].t, s = .85 + r() * .35;
    if (t === 'bamboo') { for (let n = 0; n < 4; n++) { const a = cx + rand(-.38, .38), c = cz + rand(-.38, .38), h = 1.7 + r() * .9; S.push([rb(a, h / 2, c, r(), rand(-.06, .06), rand(-.06, .06)), 0, 0, 0, .11, h, .11, 0x6ab04a, 0, 3]); b(a, h * .8, c, .5, .1, .5, 0x4a9a3e, 0, 8); b(a, h, c, .34, .1, .34, 0x7ac858, 0, 8); } }
    else if (t === 'pine') { b(cx, .3, cz, .2, .7, .2, 0x5a4030, 0, 3); for (let n = 0; n < 4; n++) { const w = (1.15 - n * .25) * s, y = .65 + n * .4; b(cx, y, cz, w, .3, w, shade(0x3a6a5a, 1 + n * .08), 0, 8); b(cx, y + .17, cz, w * .9, .07, w * .9, 0xf0f6fc, 0, 8); } }
    else if (t === 'dead') { S.push([rb(cx, .6, cz, r() * 3, .08, .1), 0, 0, 0, .2, 1.3, .2, 0x3a2a26, 0, 3]); for (let n = 0; n < 3; n++) S.push([rb(cx, .9 + n * .15, cz, n * 2 + r(), .9), 0, .25, 0, .08, .6, .08, 0x3a2a26, 0, 3]); if (r() < .4) b(cx, .1, cz, .3, .08, .3, 0xff7a2a, .8); }
    else { const f = t === 'peach' ? [0xffb0cc, 0xf890b4, 0xffd0de] : t === 'lotus' ? [0x5a7a6a, 0x4a6a60, 0x6a8a70] : [0x5a9a44, 0x4a8a3c, 0x72b052]; b(cx, .5, cz, .24, 1.1, .24, t === 'lotus' ? 0x3e3a40 : 0x6a4630, 0, 3); for (let n = 0; n < 5; n++) { const a = n * 1.3 + r(), q = n ? .34 : 0, w = (.55 + r() * .3) * s; b(cx + Math.cos(a) * q, 1.15 + r() * .5 + (n ? 0 : .3), cz + Math.sin(a) * q, w, w * .75, w, f[n % 3], 0, 8); } if (t === 'peach') for (let n = 0; n < 4; n++) b(cx + rand(-.9, .9), .012, cz + rand(-.9, .9), .14, .02, .14, 0xffc0d4, .1); }
  }
  /* 村舍 */
  for (const [x, z, w, h] of m.houses) { const cx = x + w / 2, cz = z + h / 2; b(cx, .1, cz, w, .3, h, 0x8a8a84, 0, 1); b(cx, .85, cz, w - .5, 1.3, h - .5, 0xe8dcc0); for (const a of [-1, 1]) for (const c of [-1, 1]) b(cx + a * (w / 2 - .25), .85, cz + c * (h / 2 - .25), .16, 1.3, .16, 0x9a3a30, 0, 3); b(cx, .7, cz + h / 2 - .22, .7, 1, .06, 0x6a3a28, 0, 3); for (const a of [-1, 1]) b(cx + a * w * .3, .95, cz + h / 2 - .22, .5, .5, .06, 0xffd890, .5); for (const c of [-.6, .3]) b(cx + w / 2 - .22, .95, cz + c, .06, .5, .5, 0xffd890, .5); for (let n = 0; n < 4; n++) b(cx, 1.55 + n * .2, cz, w + .5 - n * .75, .22, h + .5 - n * .7, n % 2 ? 0x3e5a68 : 0x34505e, 0, 3); b(cx, 2.36, cz, w - 2, .12, .16, 0xe0b850); m.flames.push({ x: cx - w * .3, y: 1.22, z: cz + h / 2 + .1, c: 0xffa040, s: .5 }); m.lights.push({ x: cx, y: 1.2, z: cz + h / 2 + .6, r: 5.5, c: 0xffb060, k: 1, f: 1 }); }
  for (const o of m.objs) if (['shop', 'forge', 'shrine'].includes(o.k)) { b(o.x, .012, o.z, 3.4, .03, 2.6, 0x9a3a34, 0, 8); b(o.x, .02, o.z, 3, .03, 2.2, 0xd0a850, 0, 8); }
  { const o = m.altar; b(o.x, .02, o.z, 9, .05, 9, 0xc8ccd4, 0, 1); b(o.x, .05, o.z, 6.6, .05, 6.6, 0xe4e6ea, 0, 1); for (const a of [-1, 1]) for (const c of [-1, 1]) { b(o.x + a * 4, .6, o.z + c * 4, .5, 1.3, .5, 0xd8dae0, 0, 2); b(o.x + a * 4, 1.3, o.z + c * 4, .7, .16, .7, 0xe0b850, .1, 4); m.flames.push({ x: o.x + a * 4, y: 1.45, z: o.z + c * 4, c: 0x6ac8ff, s: .9 }); m.lights.push({ x: o.x + a * 4, y: 1.7, z: o.z + c * 4, r: 5, c: 0x6ac8ff, k: 1.2, f: 1 }); } }
  for (const l of m.lairs) { const c = [0, 0xff7ab0, 0x6ae070, 0x9adcff, 0xff7a2a, 0xb070ff][l.land]; for (let n = 0; n < 6; n++) { const a = n / 6 * TAU, x = l.x + .5 + Math.cos(a) * 6, z = l.z + .5 + Math.sin(a) * 6; b(x, .35, z, .4, 1, .3, LAND[l.land].rk, 0, 8); b(x, .6, z + .16, .16, .3, .03, c, 1); } m.lights.push({ x: l.x + .5, y: 1.4, z: l.z + .5, r: 9, c, k: 1.4, f: 0 }); }
  R.setStatic(S); Object.assign(R.env, m.B.env);
}
const lordsLeft = () => G.en.filter(e => e.lord && !e.dead).length, NEED = 3, slainN = () => G.map.open ? G.map.lairs.length - lordsLeft() : 0;
function spawnLand(r) {
  const m = G.map; const at = (x, z, d) => { for (let i = 0; i < 25; i++) { const a = r() * TAU, q = r() * d, X = x + .5 + Math.cos(a) * q, Z = z + .5 + Math.sin(a) * q; if (cell(X, Z) === 1) return [X, Z]; } return [x + .5, z + .5]; };
  for (const c of m.camps) { const mobs = LAND[c.land].mobs, main = pick(mobs, r), n = 4 + Math.floor(r() * 4), room = { camp: 1 }; for (let i = 0; i < n; i++) { const k = r() < .6 ? main : pick(mobs, r), [x, z] = at(c.x, c.z, 3.2); if (k === 'stone' && i > 1) continue; mkEnemy(k, x, z).room = room; } if (r() < .28) { const [x, z] = at(c.x, c.z, 2); mkEnemy(main, x, z, { elite: pick(Object.keys(ELITE), r) }).room = room; } }
  m.lairs.forEach((l, i) => { const [k, n] = LAND[l.land].lord, room = { lair: i }, e = mkEnemy(k, l.x + .5, l.z + .5, { elite: ['split', 'swift', 'frost', 'flame', 'giant'][l.land - 1], lord: 1 }); e.n = n; e.room = room; e.lord = l.land; for (let j = 0; j < 5; j++) { const [x, z] = at(l.x, l.z, 5); mkEnemy(pick(LAND[l.land].mobs.filter(q => q !== 'stone'), r), x, z).room = room; } });
}

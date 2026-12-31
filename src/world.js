'use strict';
/* ============================================================ 地牢生成 ============================================================ */
let GN = 72; // 地图边长，开放世界更大
const T_VOID = 0, T_FLOOR = 1, T_WALL = 2, T_PIT = 3, T_PILLAR = 4;
function genDungeon(floor, r, B0, boss = false) {
  GN = 72; const bi = Math.floor((floor - 1) / 5) % 4, B = B0 || BIOME[bi], city = B.deco === 'cyber';
  const g = new Uint8Array(GN * GN), at = (x, z) => x < 0 || z < 0 || x >= GN || z >= GN ? 0 : g[z * GN + x], set = (x, z, v) => { if (x > 1 && z > 1 && x < GN - 2 && z < GN - 2) g[z * GN + x] = v; };
  const ri = (a, b) => a + Math.floor(r() * (b - a + 1)), rooms = [], links = [];
  const mk = (x, z, w, h) => ({ x, z, w, h, cx: x + (w >> 1), cz: z + (h >> 1), kind: 'mob', awake: false });
  if (boss) { rooms.push(mk(33, 48, 7, 7), mk(25, 20, 23, 23)); links.push([0, 1]); }
  else {
    rooms.push(mk(32, 32, 8, 8)); const n = B0 ? Math.min(5 + Math.floor(floor / 6), 7) : Math.min(6 + Math.floor(floor / 4), 9);
    for (let tries = 0; rooms.length < n && tries < 600; tries++) {
      const bI = ri(0, rooms.length - 1), b = rooms[bI], w = ri(9, 14), h = ri(9, 14), d = ri(0, 3), gap = ri(3, 5), j = ri(-4, 4); let x, z;
      if (d === 0) { x = b.x + b.w + gap; z = b.cz - (h >> 1) + j; } else if (d === 1) { x = b.x - gap - w; z = b.cz - (h >> 1) + j; } else if (d === 2) { z = b.z + b.h + gap; x = b.cx - (w >> 1) + j; } else { z = b.z - gap - h; x = b.cx - (w >> 1) + j; }
      if (x < 4 || z < 4 || x + w > GN - 5 || z + h > GN - 5) continue;
      if (rooms.some(o => x < o.x + o.w + 3 && x + w + 3 > o.x && z < o.z + o.h + 3 && z + h + 3 > o.z)) continue;
      rooms.push(mk(x, z, w, h)); links.push([bI, rooms.length - 1]);
    }
    let best = null; // 额外连一条近路形成环
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { if (links.some(l => l[0] === i && l[1] === j)) continue; const d = hyp(rooms[i].cx - rooms[j].cx, rooms[i].cz - rooms[j].cz); if (!best || d < best[2]) best = [i, j, d]; }
    if (best) links.push(best);
  }
  for (const o of rooms) { const c = o.w > 9 && r() < .5 ? 2 : 1; for (let z = 0; z < o.h; z++) for (let x = 0; x < o.w; x++) { const ex = Math.min(x, o.w - 1 - x), ez = Math.min(z, o.h - 1 - z); if (ex + ez < c) continue; set(o.x + x, o.z + z, 1); } }
  for (const [a, b] of links) {
    let x = rooms[a].cx, z = rooms[a].cz; const tx = rooms[b].cx, tz = rooms[b].cz; const hf = r() < .5;
    const st = () => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!at(x + i, z + j)) set(x + i, z + j, 1); };
    const gx = () => { while (x !== tx) { x += Math.sign(tx - x); st(); } }, gz = () => { while (z !== tz) { z += Math.sign(tz - z); st(); } };
    if (hf) { gx(); gz(); } else { gz(); gx(); }
  }
  /* BFS 距离，决定出口房 */
  const bfs = (sx, sz) => { const d = new Int16Array(GN * GN).fill(-1), q = [sz * GN + sx]; d[q[0]] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; for (const k of [1, -1, GN, -GN]) if (d[c + k] < 0 && g[c + k] === 1) { d[c + k] = d[c] + 1; q.push(c + k); } } return d; };
  const D = bfs(rooms[0].cx, rooms[0].cz); rooms.forEach(o => o.dist = D[o.cz * GN + o.cx]); rooms[0].kind = 'start';
  const far = rooms.slice(1).sort((a, b) => b.dist - a.dist); far[0].kind = boss ? 'boss' : 'exit';
  const props = [], objs = [];
  if (!boss) {
    const rest = far.slice(1).sort(() => r() - .5);
    const sp = floor % 5 === 4 ? ['shop', 'forge', 'shrine'] : [['shop', 'forge'], ['shrine', 'forge'], ['shop', 'shrine']][floor % 3];
    sp.forEach((k, i) => { if (rest[i]) { const o = rest[i]; objs.push({ k, x: o.cx + .5, z: o.z + 2.5, used: false }); o.special = k; } });
    const nc = 2 + (r() < .5 ? 1 : 0); for (let i = 0; i < nc; i++) { const o = i === 0 ? far[0] : pick(rest, r); objs.push({ k: 'chest', q: r() < .16 + floor * .01 ? 2 : r() < .4 ? 1 : 0, x: o.x + 2.5 + ri(0, o.w - 5), z: o.z + 2.5 + ri(0, o.h - 5), used: false }); }
    if (r() < .55) { const o = pick(rest, r); objs.push({ k: 'cursed', x: o.cx + .5, z: o.cz + .5, used: false, room: o }); o.nopit = 1; }
  }
  /* 岩浆池/水池、立柱 */
  for (const o of rooms) {
    if (o.kind === 'start') continue; const nearObj = (x, z) => objs.some(b => hyp(b.x - x - .5, b.z - z - .5) < 1.9);
    const stamp = (x0, z0, w, h, v) => { for (let z = z0; z < z0 + h; z++) for (let x = x0; x < x0 + w; x++) if (at(x, z) === 1 && !nearObj(x, z)) set(x, z, v); };
    if (o.kind === 'boss') { for (const [a, b] of [[4, 4], [18, 4], [4, 18], [18, 18]]) set(o.x + a, o.z + b, T_PILLAR); stamp(o.x + 1, o.z + 10, 1, 3, 3); stamp(o.x + 21, o.z + 10, 1, 3, 3); continue; }
    const t = r();
    if (t < .4 && o.w >= 11 && o.h >= 11 && !o.nopit && o.kind !== 'exit') stamp(o.cx - 1, o.cz - 1, ri(2, 3), ri(2, 3), T_PIT);
    else if (t < .8 && o.w >= 9) { for (const [a, b] of [[2, 2], [o.w - 3, 2], [2, o.h - 3], [o.w - 3, o.h - 3]]) if (r() < .8 && !nearObj(o.x + a, o.z + b)) set(o.x + a, o.z + b, T_PILLAR); }
    else if (o.kind !== 'exit') { stamp(o.x + 1, o.z + 1, 2, ri(1, 3), T_PIT); if (r() < .5) stamp(o.x + o.w - 3, o.z + o.h - 2, 2, 1, T_PIT); }
  }
  /* 安全校验：所有房间与物件可达，否则填平阻挡 */
  const D2 = bfs(rooms[0].cx, rooms[0].cz);
  if (rooms.some(o => { let ok = false; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (D2[(o.cz + j) * GN + o.cx + i] >= 0) ok = true; return !ok; }) || objs.some(o => D2[Math.floor(o.z) * GN + Math.floor(o.x)] < 0)) for (let i = 0; i < g.length; i++) if (g[i] > 2) g[i] = 1;
  for (let z = 1; z < GN - 1; z++) for (let x = 1; x < GN - 1; x++) if (!g[z * GN + x]) { let n = false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const v = at(x + i, z + j); if (v && v !== 2) n = true; } if (n) g[z * GN + x] = 2; }
  const free = (x, z) => at(x, z) === 1 && !objs.some(b => hyp(b.x - x - .5, b.z - z - .5) < 1.6) && !props.some(b => Math.floor(b.x) === x && Math.floor(b.z) === z);
  for (const o of rooms) { const n = o.kind === 'boss' ? 0 : ri(2, 6); for (let i = 0; i < n; i++) { const e = r() < .5, x = e ? (r() < .5 ? o.x + 1 : o.x + o.w - 2) : ri(o.x + 1, o.x + o.w - 2), z = e ? ri(o.z + 1, o.z + o.h - 2) : (r() < .5 ? o.z + 1 : o.z + o.h - 2); if (free(x, z)) props.push({ x: x + .5, z: z + .5, k: r() < .6 ? 'barrel' : 'crate', rot: r() * 1.5, hp: 1 }); } }
  const map = { g, at, rooms, objs, props, B, bi, boss, floor, lights: [], flames: [], seen: new Uint8Array(GN * GN), start: rooms[0], exit: far[0] };
  if (city) buildCity(map, r); else buildStatic(map, r); return map;
}

function shade(c, k) { return clamp(Math.round((c >> 16 & 255) * k), 0, 255) << 16 | clamp(Math.round((c >> 8 & 255) * k), 0, 255) << 8 | clamp(Math.round((c & 255) * k), 0, 255); }
function mix(a, b, t) { const q = s => Math.round(lerp(a >> s & 255, b >> s & 255, t)); return q(16) << 16 | q(8) << 8 | q(0); }

function buildStatic(m, r) {
  const { at, B } = m, S = [], b = (x, y, z, sx, sy, sz, c, e = 0, st = 0) => S.push([null, x, y, z, sx, sy, sz, c, e, st]); const rb = (x, y, z, yaw, rx, rz) => R.node(R.ID, x, y, z, rx || 0, yaw || 0, rz || 0).slice();
  const isF = (x, z) => { const v = at(x, z); return v && v !== 2; }; let tc = 0;
  for (let z = 0; z < GN; z++) for (let x = 0; x < GN; x++) {
    const v = at(x, z), cx = x + .5, cz = z + .5; if (!v) continue;
    if (v === 1 || v === 4) {
      b(cx, -.15, cz, 1, .3, 1, shade(pick(B.fl, r), .92 + r() * .16), 0, 1);
      if (v === 1) {
        const q = r();
        if (B.deco === 'crypt') { if (q < .05) b(cx, .02, cz, .7, .05, .5, 0x4a7a4a, 0, 8); else if (q < .075) { b(cx, .05, cz, .3, .08, .08, 0xd8ceb0); b(cx + .1, .05, cz + .15, .08, .08, .26, 0xd8ceb0); } }
        else if (B.deco === 'forge') { if (q < .07) { const M = rb(cx, .005, cz, r() * 3); S.push([M, 0, 0, 0, .06, .02, .9, 0xff6a1e, .9, 0], [M, .14, 0, .1, .26, .02, .05, 0xff8a2e, .9, 0]); } else if (q < .1) b(cx, .06, cz, .24, .14, .2, 0x3a302e, 0, 8); }
        else if (B.deco === 'ice') { if (q < .09) b(cx, .02, cz, .9, .05, .8, 0xd8ecf8, 0, 8); else if (q < .115) { for (let i = 0; i < 3; i++) S.push([rb(cx + rand(-.2, .2), .16, cz + rand(-.2, .2), r() * 3, .25, .2), 0, 0, 0, .13, .5 - i * .1, .13, 0x9aeaff, .5, 6]); } }
        else { if (q < .06) { const M = rb(cx, .005, cz, Math.floor(r() * 4) * .785); S.push([M, 0, 0, 0, .5, .02, .06, 0xc060ff, .8, 0], [M, .22, 0, .12, .06, .02, .3, 0xc060ff, .8, 0]); } else if (q < .08) S.push([rb(cx, .22, cz, r() * 3, .3, .2), 0, 0, 0, .16, .6, .16, 0xb060ff, .6, 6]); }
      }
    }
    if (v === 3) { b(cx, -.3, cz, 1, .2, 1, B.pit, B.pe, 5); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + i, z + j) !== 3) b(cx + i * .47, -.04, cz + j * .47, i ? .14 : 1.04, .22, j ? .14 : 1.04, shade(B.wl, .8), 0, 0); if ((x + z) % 3 === 0) m.lights.push({ x: cx, y: .4, z: cz, r: 4.2, c: B.pit, k: 1.25, f: 0 }); }
    if (v === 4) {
      b(cx, .12, cz, .96, .24, .96, shade(B.wl, .8), 0, 0); b(cx, .95, cz, .62, 1.6, .62, B.wl, 0, 2); b(cx, 1.78, cz, .86, .18, .86, shade(B.wl, 1.1)); b(cx, .3, cz, .72, .12, .72, B.tr, 0, 4);
      b(cx, 1.92, cz, .4, .12, .4, 0x3a3038, 0, 4); m.flames.push({ x: cx, y: 2.05, z: cz, c: B.torch, s: 1.2 }); m.lights.push({ x: cx, y: 2.3, z: cz, r: 6.5, c: B.torch, k: 2.1, f: 1 });
    }
    if (v === 2) {
      const low = isF(x - 1, z) || isF(x, z - 1) || isF(x - 1, z - 1) || isF(x - 2, z - 1) || isF(x - 1, z - 2) || isF(x - 2, z - 2), h = low ? .42 : 2.1 + (r() < .12 ? -.3 : 0);
      b(cx, h / 2 - .15, cz, 1, h + .3, 1, shade(B.wl, .9 + r() * .15), 0, 2); b(cx, h + .04, cz, 1.04, .12, 1.04, shade(B.wl, low ? .7 : .55), 0, 0);
      if (!low) {
        const fz = isF(x, z + 1), fx = isF(x + 1, z); b(cx + (fx ? .06 : 0), .1, cz + (fz ? .06 : 0), 1.04, .3, 1.04, shade(B.wl, .6)); b(cx + (fx ? .04 : 0), 1.62, cz + (fz ? .04 : 0), 1.03, .1, 1.03, B.tr, 0, 4);
        if (fz !== fx) { tc++;
          const ox = fx ? .62 : 0, oz = fz ? .62 : 0;
          if (tc % 6 === 2) { b(cx + ox * .95, 1.05, cz + oz * .95, .12, .4, .12, 0x4a3426, 0, 3); b(cx + ox, 1.27, cz + oz, .24, .1, .24, 0x5a5060, 0, 4); m.flames.push({ x: cx + ox, y: 1.38, z: cz + oz, c: B.torch, s: 1 }); m.lights.push({ x: cx + ox * 1.5, y: 1.55, z: cz + oz * 1.5, r: 6.8, c: B.torch, k: 2.2, f: 1 }); }
          else if (tc % 11 === 6) { const c = [0x8a2a3a, 0x9a3a1a, 0x2a5a9a, 0x5a2a8a][m.bi]; b(cx + ox * .88, .98, cz + oz * .88, fx ? .05 : .6, 1.05, fz ? .05 : .6, c); b(cx + ox * .92, 1.05, cz + oz * .92, fx ? .05 : .26, .3, fz ? .05 : .26, B.tr, .15); b(cx + ox * .88, 1.52, cz + oz * .88, fx ? .09 : .72, .08, fz ? .09 : .72, B.tr, 0, 4); }
          else if (tc % 13 === 9) { b(cx + ox * 1.1, .45, cz + oz * 1.1, fx ? .4 : .9, .9, fz ? .4 : .9, 0x5a3a24, 0, 3); for (let i = 0; i < 5; i++) b(cx + ox * 1.2 + (fz ? -.32 + i * .16 : 0), .98, cz + oz * 1.2 + (fx ? -.32 + i * .16 : 0), .12, .2 + r() * .12, .12, pick([0x8a3a3a, 0x3a6a8a, 0x6a8a3a, 0xa8803a], r)); }
        }
      }
    }
  }
  for (const o of m.objs) if (['shop', 'forge', 'shrine'].includes(o.k)) { const c = o.k === 'shop' ? 0x8a2f3a : o.k === 'forge' ? 0x5a4238 : 0x34508a; b(o.x, .012, o.z, 3.4, .03, 2.6, c, 0, 8); b(o.x, .02, o.z, 3, .03, 2.2, shade(c, 1.35), 0, 8); }
  R.setStatic(S); Object.assign(R.env, B.env);
}

/* ============================================================ 模型 ============================================================ */
const SKIN = 0xf0c09a;
function drawPet(p, t) {
  const hop = Math.abs(Math.sin(p.ph)) * .16 * p.mv, M = R.node(R.ID, p.x, hop, p.z, 0, p.yaw, 0, .8), c = 0xff8a3a, d = 0xc8541e;
  for (const [a, b] of [[-.12, .16], [.12, .16], [-.12, -.16], [.12, -.16]]) R.box(M, a, .08, b + Math.sin(p.ph + a * 9 + b * 9) * .06 * p.mv, .1, .18, .1, d);
  R.box(M, 0, .28, 0, .32, .28, .5, c); R.box(M, 0, .2, .05, .26, .16, .42, 0xffe0b0); const h = R.node(M, 0, .44, .28, Math.sin(t * 2) * .06); R.box(h, 0, .06, 0, .38, .3, .3, c); R.box(h, 0, -.01, .19, .16, .13, .14, 0xffe0b0); R.box(h, 0, .03, .27, .06, .05, .03, 0x2a1a20);
  for (const q of [-1, 1]) { R.box(h, q * .14, .27, -.03, .1, .18, .08, d); R.box(h, q * .1, .1, .155, .05, .08, .02, 0x1c1626); }
  const tl = R.node(M, 0, .34, -.25, -.7 + Math.sin(t * 6) * .12, Math.sin(t * 5) * .4); R.box(tl, 0, .02, -.16, .16, .16, .36, c); R.box(tl, 0, .04, -.38, .2, .2, .18, 0xffd060, .9); R.glow(p.x - Math.sin(p.yaw) * .42, .55 + hop, p.z - Math.cos(p.yaw) * .42, .8, 0xffa040, .35);
  if (p.carry) drawArt(R.node(M, 0, .75, .1, 0, t * 3), p.carry, .045, 6, 0);
}
function drawChest(o, t) { const q = o.q || 0, cu = o.k === 'cursed', c = cu ? 0x4a2a5a : [0x8a5a30, 0x4a6a9a, 0xb87a20][q], tr = cu ? 0xff40a0 : [0x9a9aa8, 0xd8e4f4, 0xffe060][q], op = o.open || 0, M = R.node(R.ID, o.x, 0, o.z, 0, .785); R.box(M, 0, .25, 0, .9, .5, .6, c, 0, 3); for (const s of [-1, 1]) R.box(M, s * .36, .26, 0, .1, .54, .64, tr, 0, 4); const l = R.node(M, 0, .5, -.3, -op * 1.9); R.box(l, 0, .13, .3, .94, .26, .64, shade(c, 1.15), 0, 3); for (const s of [-1, 1]) R.box(l, s * .36, .14, .3, .1, .29, .67, tr, 0, 4); R.box(l, 0, .02, .63, .16, .2, .06, tr, cu ? 1 : .4, 4); if (op > .5) R.box(M, 0, .49, 0, .76, .04, .46, 0xffe080, 1.5); else { R.glow(o.x, .5, o.z, 2 + Math.sin(t * 3) * .2, tr, q || cu ? .35 : .16); } }
function drawObj(o, t) {
  if (o.k === 'cursed' && G.map.B.deco === 'cyber') return drawTerm(o, t); if (o.k === 'herb') return drawHerb(o, t); if (o.k === 'altar') return drawAltar(o, t); if (o.k === 'gate') return drawGate(o, t); if (o.k === 'back') { R.flat(6, o.x, .05, o.z, 2, 2, t, 0x7ac8ff, .8, 1, 1, .7); R.beam(o.x, o.z, 3.4, 1, 0x7ac8ff, .35, 0); return R.light(o.x, 1, o.z, 4, 0x7ac8ff, 1.2); } if (o.k === 'chest' || o.k === 'cursed') return drawChest(o, t); const x = o.x, z = o.z, M = R.node(R.ID, x, 0, z);
  if (o.k === 'shop') { R.box(M, 0, .4, .5, 2, .16, .7, 0x8a5a30, 0, 3); for (const s of [-1, 1]) { R.box(M, s * .85, .2, .5, .14, .4, .5, 0x5a3a24, 0, 3); R.box(M, s * 1.05, .95, -.3, .1, 1.9, .1, 0x5a3a24, 0, 3); } for (let i = 0; i < 6; i++) R.box(R.node(M, -1.05 + i * .42, 1.95, -.05, .35), 0, 0, 0, .42, .07, 1.1, i % 2 ? 0xf0e0c0 : 0xd04a3a); const b = R.node(M, 0, 0, -.15, 0, Math.sin(t) * .2); R.box(b, 0, .55, 0, .5, .7, .36, 0x3a6a5a); R.box(b, 0, 1.08, 0, .4, .36, .36, 0x9ad070); R.box(b, 0, 1.2, 0, .6, .07, .56, 0x6a4a2a); R.box(b, 0, 1.3, 0, .34, .18, .34, 0x6a4a2a); for (const s of [-1, 1]) R.box(b, s * .1, 1.08, .185, .06, .09, .03, 0x1c1626); drawArt(R.node(M, -.6, .52, .5, 0, t), W.sw3, .045, 6, 0); drawArt(R.node(M, 0, .52, .5, 0, t + 1), SC.nova, .045, 6, 0); drawArt(R.node(M, .6, .52, .5, 0, t + 2), RL.ruby, .05, 4, 0); R.light(x, 1.5, z + 1, 5, 0xffd080, 1.6); }
  else if (o.k === 'forge') { R.box(M, .1, .2, .3, .6, .4, .5, 0x5a3a24, 0, 3); R.box(M, .1, .5, .3, .9, .22, .46, 0x6a7288, 0, 4); R.box(M, .68, .54, .3, .36, .12, .24, 0x7a8298, 0, 4); R.box(M, -1.1, .45, -.3, 1, .9, .9, 0x4a4048, 0, 2); R.box(M, -1.1, .35, .17, .56, .4, .06, 0xff7a1e, 1.4, 5); R.box(M, -1.1, 1.3, -.4, .5, 1, .5, 0x3a3238, 0, 2); R.light(x - 1, .7, z + .7, 5.5, 0xff7a2a, 2 + Math.sin(t * 9) * .2); if (Math.random() < .2) spark(x - 1.1, 1.9, z - .4, 0xff9a3a, 1, .5, 1.5); }
  else if (o.k === 'shrine') { R.box(M, 0, .1, 0, 1.4, .2, 1.4, 0x6a7a9a, 0, 0); R.box(M, 0, .4, 0, .7, .5, .7, 0x5a6a8a, 0, 2); R.box(M, 0, .7, 0, .9, .12, .9, 0xe0c060, 0, 4); const c = o.used ? 0x4a5468 : 0x6affea; const q = R.node(M, 0, 1.25 + Math.sin(t * 2) * .08, 0, .6, t, .6); R.box(q, 0, 0, 0, .36, .36, .36, c, o.used ? 0 : 1, 6); if (!o.used) { R.glow(x, 1.25, z, 2, c, .5); R.light(x, 1.4, z, 5, c, 1.8); } }
  else if (o.k === 'portal') { const c = 0xff9a3a, p = o.gr = Math.min(1, (o.gr || 0) + .02); R.flat(6, x, .05, z, 2.8 * p, 2.8 * p, t, c, .9, 1, 1, .7); R.beam(x, z, 5, 1.6 * p, c, .5, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.box(M, Math.cos(a) * 1.5, .16, Math.sin(a) * 1.5, .3, .34, .3, 0x7a7488, 0, 0); R.box(M, Math.cos(a) * 1.5, .38, Math.sin(a) * 1.5, .14, .1, .14, c, 1); } R.light(x, 1.2, z, 7, c, 2.6); }
}
function drawProp(p) { const M = R.node(R.ID, p.x, 0, p.z, 0, p.rot); if (p.k === 'barrel') { R.box(M, 0, .36, 0, .54, .7, .54, 0x8a5a32, 0, 3); R.box(M, 0, .36, 0, .62, .36, .62, 0x95643a, 0, 3); R.box(M, 0, .14, 0, .6, .07, .6, 0x6a7080, 0, 4); R.box(M, 0, .58, 0, .6, .07, .6, 0x6a7080, 0, 4); } else { R.box(M, 0, .32, 0, .62, .62, .62, 0x9a6c3c, 0, 3); for (const s of [-1, 1]) for (const q of [-1, 1]) R.box(M, s * .29, .32, q * .29, .1, .68, .1, 0x6a4626); } }

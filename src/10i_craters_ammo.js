// ============================================================
// 1) Pixel craters: explosions bite round, jagged holes into thick ground. Collision follows the
//    hole shape (sampled per pixel inside touched tiles), the rim is scorched, rubble settles inside,
//    and spikes / platforms left without support crumble.
// 2) Ammo for every weapon: found in crates and on enemies, bought in the shop.
// ============================================================
const HOLE_PROTECT = new Set(['exit', 'checkpoint', 'chest', 'door', 'terminal', 'bossgate', 'anchor', 'arena', 'fragment']);
function holeR(h, a) { return h.r + Math.sin(a * 3 + h.seed) * 1.6 + Math.sin(a * 7 + h.seed * 2) * 1.1 + Math.sin(a * 13 + h.seed * 3) * 0.6; }
function inHole(h, x, y) { const dx = x - h.x, dy = y - h.y; const d2 = dx * dx + dy * dy; if (d2 > (h.r + 4) * (h.r + 4)) return false; if (d2 < (h.r - 4) * (h.r - 4)) return true; return Math.sqrt(d2) < holeR(h, Math.atan2(dy, dx)); }
function pxInHoles(lv, x, y) { const list = lv.holeCells && lv.holeCells.get(Math.floor(x / TS) + ',' + Math.floor(y / TS)); if (!list) return false; for (const h of list) if (inHole(h, x, y)) return true; return false; }
Level.prototype.solidPx = function (x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (!this.solidAt(tx, ty)) return false; return !pxInHoles(this, x, y); };
const _rectHitsHole = Level.prototype.rectHits;
Level.prototype.rectHits = function (x, y, w, h, body) {
  if (!this.holeCells || !this.holeCells.size) return _rectHitsHole.call(this, x, y, w, h, body);
  const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 0.001) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 0.001) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!this.solidAt(tx, ty)) continue;
    const list = this.holeCells.get(tx + ',' + ty); if (!list) return true;
    // sample the overlap of the rect and this tile on a 2px grid
    const ax = Math.max(x, tx * TS), bx = Math.min(x + w, tx * TS + TS) - 0.01, ay = Math.max(y, ty * TS), by = Math.min(y + h, ty * TS + TS) - 0.01;
    for (let py = ay; py <= by + 0.001; py += Math.min(2, Math.max(0.5, by - ay))) { for (let qx = ax; qx <= bx + 0.001; qx += Math.min(2, Math.max(0.5, bx - ax))) { let inside = false; for (const hh of list) if (inHole(hh, qx, py)) { inside = true; break; } if (!inside) return true; if (bx - ax < 0.6) break; } if (by - ay < 0.6) break; }
  }
  for (const s of this.solids) { if (s.top || s === body || !s.active) continue; if (x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y) return true; }
  return false;
};
// craters
G.crater = function (x, y, r) {
  const lv = this.lv; if (!lv) return;
  if (!lv.holeCells) { lv.holeCells = new Map(); lv.holes = []; lv.protect = new Set(); for (const e of this.ents) if (HOLE_PROTECT.has(e.type)) { const x0 = Math.floor(e.x / TS) - 1, x1 = Math.floor((e.x + e.w) / TS) + 1, yb = Math.floor((e.y + e.h + 1) / TS); for (let tx = x0; tx <= x1; tx++) for (let ty = yb - 2; ty <= yb + 1; ty++) lv.protect.add(tx + ',' + ty); } }
  r = r * (0.9 + Math.random() * 0.25);
  const h = { x, y: y + r * 0.25, r, seed: Math.random() * 100, t: 0, rubble: [] };
  const x0 = Math.floor((h.x - h.r - 4) / TS), x1 = Math.floor((h.x + h.r + 4) / TS), y0 = Math.floor((h.y - h.r - 4) / TS), y1 = Math.floor((h.y + h.r + 4) / TS);
  const cells = []; h.tops = {};
  for (let tx = x0; tx <= x1; tx++) { let ty = Math.floor(h.y / TS); if (!lv.solidAt(tx, ty)) { while (ty < lv.h && !lv.solidAt(tx, ty)) ty++; } else { while (ty > 0 && lv.solidAt(tx, ty - 1)) ty--; } h.tops[tx] = ty * TS; }
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 1 || tx >= lv.w - 1 || ty < 1 || ty >= lv.h - 2) continue;
    const t = lv.t(tx, ty); if (!(t === TILE.SOLID || t === TILE.ICE || t === TILE.BREAK)) continue;
    if (lv.protect.has(tx + ',' + ty)) continue;
    if (!(lv.solidAt(tx, ty + 1) && lv.solidAt(tx, ty + 2))) continue; // thin platforms never break
    // does the hole touch this tile?
    let touch = false, all = true; for (const [qx, qy] of [[0, 0], [15.9, 0], [0, 15.9], [15.9, 15.9], [8, 8], [8, 0], [0, 8], [15.9, 8], [8, 15.9]]) { const ins = inHole(h, tx * TS + qx, ty * TS + qy); touch = touch || ins; all = all && ins; }
    if (!touch && dist(tx * TS + 8, ty * TS + 8, h.x, h.y) > h.r + 8) continue;
    if (all) { lv.setT(tx, ty, TILE.AIR); }
    cells.push([tx, ty]); const k = tx + ',' + ty; if (!lv.holeCells.has(k)) lv.holeCells.set(k, []); lv.holeCells.get(k).push(h);
  }
  if (!cells.length) { (lv.scorch2 = lv.scorch2 || []).push({ x, y, r: r * 0.8, t: 0 }); return; }
  h.cells = cells; lv.holes.push(h);
  // tiles left floating crumble: spikes, one-way girders, conveyors over the hole
  for (let ty = y0 - 1; ty <= y1; ty++) for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
    const t = lv.t(tx, ty); if (!(t === TILE.SPIKE || t === TILE.CSPIKE || t === TILE.ONEWAY || t === TILE.CONVL || t === TILE.CONVR)) continue;
    const below = !lv.solidPx(tx * TS + 4, ty * TS + 17) && !lv.solidPx(tx * TS + 12, ty * TS + 17);
    if (t === TILE.SPIKE && (below || pxInHoles(lv, tx * TS + 8, ty * TS + 15))) { lv.setT(tx, ty, TILE.AIR); Parts.debris(tx * TS + 8, ty * TS + 10, 4, '#9aa0a8'); }
  }
  // rubble that settles in the bowl
  for (let k = 0; k < 9; k++) { const rx = h.x + (Math.random() - 0.5) * h.r * 1.5; let ry = h.y - h.r; while (ry < h.y + h.r + 20 && !lv.solidPx(rx, ry)) ry++; if (ry < h.y + h.r + 18) h.rubble.push([rx, ry - 1, 1 + (Math.random() * 2.5 | 0), Math.random() < 0.5]); }
  for (let k = 0; k < 12; k++) Parts.add({ x: h.x + rnd(-h.r, h.r) * 0.6, y: h.y - rnd(0, h.r * 0.6), vx: rnd(-140, 140), vy: rnd(-260, -80), life: 1 + Math.random(), max: 2, col: Math.random() < 0.5 ? lv.wd.pal.tile : lv.wd.pal.tileDark, g: 700, size: 1 + (Math.random() < 0.4 ? 1 : 0), bounce: true });
  for (let k = 0; k < 5; k++) FX.smoke(h.x + rnd(-h.r, h.r) * 0.7, h.y - rnd(0, h.r), rnd(-14, 14), -rnd(8, 20), 2 + Math.random() * 1.5, 120);
  // decor props caught in the blast
  if (lv.decor) { lv.decor.mid = lv.decor.mid.filter(p => { const px2 = p.x + (p.spr ? p.spr.width / 2 : 0), py2 = p.y + (p.spr ? p.spr.height / 2 : 0); if (!p.hang && dist(px2, py2, x, y) < r + 10) { Parts.debris(px2, py2, 8, '#6a6058'); return false; } return true; }); lv.decor.lights = lv.decor.lights.filter(L2 => dist(L2.x, L2.y, x, y) > r + 10); }
  WX.surfCache = {}; WX.puddles = WX.puddles.filter(p => Math.abs(p.x - h.x) > h.r + p.w / 2 + 4 || Math.abs(p.y - h.y) > h.r + 10);
  Audio2.noise(0.45, 0.16, 'lowpass', 500, 70);
};
// draw: erase the hole shapes from the ground (only inside the affected tiles), then scorch the rim
ART.drawScorch = function (ctx, lv, cam) {
  if (!lv.holes || !lv.holes.length) return;
  for (const h of lv.holes) {
    if (h.x + h.r + 20 < cam.x || h.x - h.r - 20 > cam.x + W || h.y + h.r + 20 < cam.y || h.y - h.r - 20 > cam.y + H) { h.t += 1 / 60; continue; } h.t += 1 / 60; const NP = h.small ? 14 : 40;
    const cx = h.x - cam.x, cy = h.y - cam.y;
    ctx.save(); ctx.beginPath(); for (const [tx, ty] of h.cells) ctx.rect(tx * TS - cam.x, ty * TS - cam.y, TS, TS); ctx.clip();
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath();
    for (let i = 0; i <= NP; i++) { const a = i / NP * Math.PI * 2, rr = holeR(h, a); const px = Math.round(cx + Math.cos(a) * rr), py = Math.round(cy + Math.sin(a) * rr); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.fill();
    // back wall of the crater (dark soil) below the original ground line
    ctx.globalCompositeOperation = 'source-over'; ctx.beginPath();
    for (let i = 0; i <= NP; i++) { const a = i / NP * Math.PI * 2, rr = holeR(h, a); const px = Math.round(cx + Math.cos(a) * rr), py = Math.round(cy + Math.sin(a) * rr); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.save(); ctx.clip();
    for (const k in h.tops) { const tx = +k, top = h.tops[k] - cam.y; ctx.fillStyle = lv.wd.pal.tileDark; ctx.fillRect(tx * TS - cam.x, top, TS, 400); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(tx * TS - cam.x, top, TS, 400); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(tx * TS - cam.x, top, TS, 3); }
    if (!h.small) ctx.fillStyle = 'rgba(255,255,255,0.06)'; if (!h.small) for (let i = 0; i < 18; i++) { const a = h.seed * 7 + i * 2.39, rr = (i * 0.37 % 1) * h.r; const px = Math.round(cx + Math.cos(a) * rr), py = Math.round(cy + Math.sin(a) * rr); const tp = h.tops[Math.floor((px + cam.x) / TS)]; if (tp != null && py + cam.y > tp + 2) ctx.fillRect(px, py, 2, 1); }
    ctx.restore();
    // burnt rim on what's left
    if (h.small) { ctx.restore(); continue; }
    ctx.globalCompositeOperation = 'source-atop';
    const gr = ctx.createRadialGradient(cx, cy, h.r - 2, cx, cy, h.r + 9); gr.addColorStop(0, 'rgba(12,8,6,0.85)'); gr.addColorStop(0.35, 'rgba(20,12,8,0.55)'); gr.addColorStop(1, 'rgba(20,12,8,0)');
    ctx.fillStyle = gr; ctx.fillRect(cx - h.r - 12, cy - h.r - 12, h.r * 2 + 24, h.r * 2 + 24);
    if (h.t < 4) { const g2 = ctx.createRadialGradient(cx, cy, h.r - 3, cx, cy, h.r + 3); g2.addColorStop(0, 'rgba(255,120,40,0)'); g2.addColorStop(0.5, 'rgba(255,120,40,' + (0.6 * (1 - h.t / 4)) + ')'); g2.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g2; ctx.fillRect(cx - h.r - 6, cy - h.r - 6, h.r * 2 + 12, h.r * 2 + 12); }
    ctx.restore();
    // jagged inner edge pixels so the cut doesn't look smooth
    ctx.fillStyle = shade(lv.wd.pal.tileDark, -0.25);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + h.seed; const rr = holeR(h, a) - 1; const px = Math.round(cx + Math.cos(a) * rr), py = Math.round(cy + Math.sin(a) * rr); if (lv.solidPx(px + cam.x + Math.cos(a) * 2, py + cam.y + Math.sin(a) * 2)) ctx.fillRect(px, py, 1 + (i % 3 === 0 ? 1 : 0), 1); }
    for (const rb of h.rubble) { const x = Math.round(rb[0] - cam.x), y = Math.round(rb[1] - cam.y); ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 1, y - rb[2] + 1, rb[2] + 2, rb[2]); ctx.fillStyle = rb[3] ? lv.wd.pal.tile : lv.wd.pal.tileTop; ctx.fillRect(x, y - rb[2] + 1, rb[2], rb[2] - 1 || 1); }
  }
};
// ============================================================ AMMO
const AMMO = { pistol: { start: 60, max: 150, pack: 40, price: 15, col: '#e0c070' }, shotgun: { start: 10, max: 32, pack: 8, price: 25, col: '#d04a3a' }, smg: { start: 90, max: 300, pack: 90, price: 30, col: '#e0b850' }, launcher: { start: 4, max: 16, pack: 3, price: 40, col: '#ff9a3a' }, laser: { start: 25, max: 120, pack: 30, price: 45, col: '#ff5a8a' } };
function ammoMax(id) { const lv = ((Save.data.gunLv || {})[id]) || 0; return Math.round(AMMO[id].max * (1 + 0.25 * lv)); }
function ammoOf(id) { const a = Save.data.ammo || (Save.data.ammo = {}); if (a[id] == null) a[id] = AMMO[id].start; return a[id]; }
function useAmmo(id, n) { ammoOf(id); Save.data.ammo[id] = Math.max(0, Save.data.ammo[id] - n); }
function addAmmo(id, n) { ammoOf(id); Save.data.ammo[id] = Math.min(ammoMax(id), Save.data.ammo[id] + n); }
function outOfAmmo(g) {
  Audio2.tone('square', 220, 160, 0.06, 0.05); if (!HUSE.emptyT || HUSE.emptyT <= 0) { HUSE.emptyT = 0.8; Parts.text(G.player.cx, G.player.y - 6, L({ fr: 'VIDE !', en: 'EMPTY!' }), '#ff8a7a'); }
  // auto switch to the next weapon that still has ammo
  const i0 = GUNS.indexOf(g); for (let k = 1; k < GUNS.length; k++) { const i = (i0 + k) % GUNS.length; if (ammoOf(GUNS[i].id) >= 1) { equipGun(i); break; } }
}
const _updAmmo = G.update; G.update = function (dt) { HUSE.emptyT = Math.max(0, (HUSE.emptyT || 0) - dt); return _updAmmo.call(this, dt); };
// ammo pickup
class AmmoBox extends Ent {
  constructor(x, y, gun, n, burst) { super('ammo', x - 4, y - 4, 8, 6); this.gun = gun; this.n = n; this.alwaysUpdate = true; this.life = 0; if (burst) { this.vx = rnd(-70, 70); this.vy = rnd(-200, -110); } }
  update(dt) { this.t += dt; this.life += dt; this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL); this.vx *= 0.97; moveBody(G.lv, this, dt); const p = G.player; if (this.life > 0.3 && overlap(this, p) && !p.dead) this.collect(); if (this.life > 40 || this.y > G.lv.ph + 30) this.dead = true; }
  collect() { this.dead = true; const before = ammoOf(this.gun); addAmmo(this.gun, this.n); const got = Math.round(ammoOf(this.gun) - before); Audio2.sfx('pickup'); Audio2.noise(0.05, 0.08, 'highpass', 3000); Parts.text(this.cx, this.y - 4, '+' + got + ' ' + L(GUNS.find(g => g.id === this.gun).name), AMMO[this.gun].col); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y) + (Math.sin(this.t * 4) > 0.9 ? -1 : 0);
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 1, y - 1, 10, 8); ctx.fillStyle = '#3e4a3a'; ctx.fillRect(x, y, 8, 6); ctx.fillStyle = '#5a6a52'; ctx.fillRect(x, y, 8, 1);
    ctx.fillStyle = AMMO[this.gun].col; ctx.fillRect(x + 2, y + 2, 4, 2); ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 2, y + 2, 1, 1);
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 8, '255,220,120', 0.3); }
}
function dropAmmo(x, y, burst, mult) { // weighted toward weapons that are running low
  const ids = GUNS.map(g => g.id); const w = ids.map(id => 1.2 - ammoOf(id) / ammoMax(id)); let s = w.reduce((a, b) => a + b, 0), r = Math.random() * s, i = 0; for (; i < ids.length - 1; i++) { r -= w[i]; if (r <= 0) break; }
  const id = ids[i]; G.ents.push(new AmmoBox(x, y, id, Math.max(1, Math.round(AMMO[id].pack * (mult || 1))), burst));
}
// crates: wooden ones sometimes, ammo crates (green, stencilled) always
const _crateHurt = Crate.prototype.hurt;
Crate.prototype.hurt = function (d) { const was = this.dead; _crateHurt.call(this, d); if (this.dead && !was) { if (this.ammoCrate) { dropAmmo(this.cx, this.cy, true); dropAmmo(this.cx, this.cy, true, 0.6); } else if (Math.random() < 0.55) dropAmmo(this.cx, this.cy, true, 0.7); } };
const _crateDraw = Crate.prototype.draw;
Crate.prototype.draw = function (ctx, cam) {
  if (!this.ammoCrate) return _crateDraw.call(this, ctx, cam);
  const x = Math.round(this.x - cam.x) - 1, y = Math.round(this.y - cam.y) - 1; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 1, y + 13, 12, 1);
  ctx.fillStyle = '#0b0d12'; ctx.fillRect(x, y, 14, 13); ctx.fillStyle = '#3e5236'; ctx.fillRect(x + 1, y + 1, 12, 11); ctx.fillStyle = '#5a7450'; ctx.fillRect(x + 1, y + 1, 12, 2); ctx.fillStyle = '#2a3824'; ctx.fillRect(x + 1, y + 10, 12, 2);
  ctx.fillStyle = '#e0c070'; ctx.fillRect(x + 4, y + 5, 2, 4); ctx.fillRect(x + 7, y + 5, 2, 4); ctx.fillStyle = '#c04a2a'; ctx.fillRect(x + 4, y + 4, 2, 1); ctx.fillRect(x + 7, y + 4, 2, 1);
};
const _crateLight = Crate.prototype.light; Crate.prototype.light = function (ctx, cam) { if (this.ammoCrate) glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 10, '255,220,120', 0.18 + Math.sin(this.t * 3) * 0.06); };
// enemies sometimes carry ammo
const _killAmmo = Enemy.prototype.kill;
Enemy.prototype.kill = function () { const r = _killAmmo.apply(this, arguments); if (Math.random() < (this.type === 'titan' ? 1 : 0.18)) dropAmmo(this.cx, this.cy, true, this.type === 'titan' ? 1 : 0.4); return r; };
// level generation: ammo crates along the way (separate RNG, layout untouched)
const _genAmmo = generateLevel;
generateLevel = function (wi, li, ng) {
  const d = _genAmmo(wi, li, ng); const R4 = mulberry(777 + wi * 13 + li * 5);
  const solid = (x, y) => { const t = d.tiles[y * d.w + x]; return t === TILE.SOLID || t === TILE.ICE; };
  for (const e of d.ents) if (e.t === 'crate' && R4() < 0.4) e.ammo = true;
  const step = li === 5 ? 12 : 26;
  for (let tx = 8; tx < d.w - 6; tx += step + Math.floor(R4() * 10)) { for (let y = 2; y < d.h - 1; y++) if (solid(tx, y) && !solid(tx, y - 1) && !solid(tx, y - 2) && d.tiles[(y - 1) * d.w + tx] === TILE.AIR) { d.ents.push({ t: 'crate', tx, ty: y - 1, ammo: true }); break; } }
  return d;
};
const _spawnAmmo = spawnEntity;
spawnEntity = function (e) { const o = _spawnAmmo(e); if (o && e.t === 'crate' && e.ammo) o.ammoCrate = true; return o; };

// ---------- HUD: ammo on the weapon card and in the wheel ----------
const _uiAmmo = G.drawUI;
G.drawUI = function () {
  _uiAmmo.call(this); const g = curGun(); const a = Math.floor(ammoOf(g.id)), m = ammoMax(g.id); const bx = W - 96, by = H - 26;
  UI.panel(bx - 40, by, 38, 20, 'rgba(8,12,18,0.78)', a < 1 ? '#ff6a5a' : 'rgba(226,68,46,0.35)', 5);
  UI.text(String(a), bx - 21, by + 8, 10, a < 1 ? '#ff8a7a' : a < m * 0.2 ? '#ffb24a' : '#ffffff', 'center', 'mono'); UI.text('/' + m, bx - 21, by + 16, 5.5, 'rgba(180,220,235,0.7)', 'center', 'mono');
  if (HUSE.wheelOpen) { const cx = W / 2, cy = H / 2; for (let i = 0; i < GUNS.length; i++) { const ang = -Math.PI / 2 + i * Math.PI * 2 / GUNS.length, x = cx + Math.cos(ang) * 58, y = cy + Math.sin(ang) * 58; const n = Math.floor(ammoOf(GUNS[i].id)); UI.text(n + '', x + 30, y - 9, 6, n < 1 ? '#ff8a7a' : '#ffe08a', 'right', 900); } }
};

// ---------- shop: ammo tab ----------
SHOP.ammo = GUNS.map(g => ({ id: 'ammo_' + g.id, ammo: g.id, name: { fr: 'Munitions : ' + g.name.fr, en: 'Ammo: ' + g.name.en }, desc: { fr: '+' + AMMO[g.id].pack + ' munitions', en: '+' + AMMO[g.id].pack + ' rounds' }, cost: AMMO[g.id].price })).concat([{ id: 'ammo_all', ammo: 'all', name: { fr: 'Caisse complète', en: 'Full crate' }, desc: { fr: 'Remplit toutes les armes au maximum', en: 'Fills every weapon to the max' }, cost: 140 }]);
(function () {
  const S = SCENES.shop; const _list = S.list, _price = S.price, _level = S.level, _buy = S.buy, _draw = S.draw, _upd = S.update;
  S.list = function () { return this.tab === 3 ? SHOP.ammo : _list.call(this); };
  S.price = function (it) { if (this.tab !== 3) return _price.call(this, it); if (it.ammo === 'all') return GUNS.every(g => ammoOf(g.id) >= ammoMax(g.id)) ? null : it.cost; return ammoOf(it.ammo) >= ammoMax(it.ammo) ? null : it.cost; };
  S.level = function (it) { return this.tab === 3 ? 0 : _level.call(this, it); };
  S.buy = function () {
    if (this.tab !== 3) return _buy.call(this); const it = this.list()[this.idx]; const p = this.price(it);
    if (p == null) return this.say(L({ fr: 'Déjà plein', en: 'Already full' }), false); if ((Save.data.coins || 0) < p) return this.say(L({ fr: 'Pas assez de pièces', en: 'Not enough coins' }), false);
    Save.data.coins -= p; if (it.ammo === 'all') for (const g of GUNS) addAmmo(g.id, 9999); else addAmmo(it.ammo, AMMO[it.ammo].pack); Save.write(); this.say(L({ fr: 'Rechargé !', en: 'Reloaded!' }), true);
  };
  S.update = function (dt) {
    // 4 tabs instead of 3
    if (Input.hit('left') || Input.hit('right')) { const d = Input.hit('left') ? 3 : 1; this.tab = (this.tab + d) % 4; this.idx = 0; Audio2.sfx('menu'); Input.pressed.clear(); }
    const mx = Input.mouse.x, my = Input.mouse.y; if (Input.mouse.clicked) for (let i = 0; i < 4; i++) { const x = 150 + i * 77; if (mx > x && mx < x + 73 && my > 26 && my < 42) { this.tab = i; this.idx = 0; Audio2.sfx('menu'); Input.mouse.clicked = false; } }
    return _upd.call(this, dt);
  };
  S.draw = function () {
    _draw.call(this); UI.begin();
    // redraw the tab row with 4 tabs
    UI.rect(146, 24, 312, 20, 'rgba(10,14,20,1)');
    const tabs = [L({ fr: 'Armes', en: 'Weapons' }), L({ fr: 'Robot', en: 'Robot' }), L({ fr: 'Peintures', en: 'Paint' }), L({ fr: 'Munitions', en: 'Ammo' })];
    tabs.forEach((s, i) => { const x = 150 + i * 77; UI.rect(x, 26, 73, 16, i === this.tab ? 'rgba(255,210,90,0.25)' : 'rgba(6,12,18,0.8)', i === this.tab ? '#ffd45c' : 'rgba(140,200,220,0.3)', 4); UI.text(s, x + 36.5, 34, 7, i === this.tab ? '#fff' : '#9bc', 'center', 800); });
    if (this.tab === 3) this.list().forEach((it, i) => { if (it.ammo === 'all') return; const y = 52 + i * 26; const a = Math.floor(ammoOf(it.ammo)), m = ammoMax(it.ammo); UI.rect(300, y + 7, 60, 4, 'rgba(60,70,80,0.6)', null, 1); UI.rect(300, y + 7, 60 * a / m, 4, AMMO[it.ammo].col, null, 1); UI.text(a + '/' + m, 330, y + 17, 5.5, '#cde', 'center', 700); });
    UI.end();
  };
})();

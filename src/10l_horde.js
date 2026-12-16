// ============================================================
// HORDE MODE (Helldivers spirit)
//  · every level is one long FLAT battlefield: no pits, steel girders to climb on, crates,
//    two checkpoints, three fragments, and an extraction zone at the end;
//  · enemy reinforcements land in drop pods (red flare first, then the pod digs a crater)
//    and get more frequent the longer you stay;
//  · reaching the end calls the EXTRACTION: hold out until the shuttle lands;
//  · two stratagems: orbital strike (V) and supply drop (B), thrown like a beacon.
// Boss arenas keep their layout, with the floor filled where it had a pit.
// ============================================================
const HORDE = { on: false, next: 0, heat: 0, drops: [], pods: [], beacons: [], strikes: [], extract: null, exit: null, tips: 0, cd: { orbital: 0, supply: 0 } };
const STRAT = {
  orbital: { key: 'KeyV', name: { fr: 'Frappe orbitale', en: 'Orbital strike' }, cd: 30, col: '255,70,50' },
  supply: { key: 'KeyB', name: { fr: 'Ravitaillement', en: 'Resupply' }, cd: 45, col: '90,200,255' }
};

// ---------------- level layout ----------------
function hordeLevel(wi, li) {
  const R = mulberry(5000 + wi * 97 + li * 13), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const wd = WORLDS[wi], gy = 13, len = 190 + li * 16 + wi * 6, maxW = len + 18;
  const tiles = new Uint8Array(maxW * LH), ents = [];
  const set = (x, y, v) => { if (x >= 0 && x < maxW && y >= 0 && y < LH) tiles[y * maxW + x] = v; };
  const ent = (t, tx, ty, p) => { const e = Object.assign({ t, tx, ty }, p || {}); ents.push(e); return e; };
  for (let x = 0; x < maxW; x++) for (let y = gy; y < LH; y++) set(x, y, y === gy && wd.feature === 'ice' && R() < 0.4 ? TILE.ICE : TILE.SOLID);
  for (let y = 0; y < LH; y++) set(maxW - 1, y, TILE.SOLID);
  ent('start', 3, gy - 1);
  const cps = [Math.round(len * 0.36), Math.round(len * 0.68)];
  for (const c of cps) { ent('checkpoint', c, gy - 1); ent('health', c + 2, gy - 1); }
  // cover and high ground: girders (one-way, enemies walk underneath), crates
  const girders = [];
  let x = 14;
  while (x < len - 6) {
    if (cps.some(c => Math.abs(c - x) < 5)) { x += 6; continue; }
    const k = R();
    if (k < 0.5) {
      const w = ri(4, 7), h = ri(3, 4); for (let i = 0; i < w; i++) set(x + i, gy - h, TILE.ONEWAY); girders.push({ x, w, y: gy - h });
      if (R() < 0.35) { const w2 = ri(3, 5), x2 = x + ri(0, Math.max(0, w - 3)); for (let i = 0; i < w2; i++) set(x2 + i, gy - h - 3, TILE.ONEWAY); girders.push({ x: x2, w: w2, y: gy - h - 3 }); }
      x += w;
    } else if (k < 0.8) { ent('crate', x, gy - 1, { ammo: R() < 0.45 }); if (R() < 0.5) ent('crate', x + 1, gy - 1, { ammo: R() < 0.3 }); x += 2; }
    x += ri(7, 14);
  }
  // fragments: up on a girder when there is one around, else hovering above the ground
  [0.22, 0.52, 0.84].forEach((f, idx) => {
    const fx = Math.round(len * f), gd = girders.filter(g => Math.abs(g.x + g.w / 2 - fx) < 14).sort((a, b) => a.y - b.y)[0];
    if (gd) ent('fragment', gd.x + (gd.w >> 1), gd.y - 1, { idx }); else ent('fragment', fx, gy - 3, { idx });
  });
  // a couple of chests on the high girders
  girders.filter(g => g.y < gy - 4).slice(0, 2).forEach(g => ent('chest', g.x + 1, g.y - 1, { tier: 1 }));
  // patrols along the way (the drop pods bring the rest)
  const pool = hordePool(wi, false), diff = Math.min(1, li / 4 * 0.6 + wi / 7 * 0.5);
  for (let px = 28; px < len - 12; px += ri(18, 26)) {
    const n = 1 + ri(0, 1 + Math.round(diff * 2));
    for (let i = 0; i < n; i++) {
      const t = pool[Math.floor(R() * pool.length)], tx = px + ri(-3, 3);
      if (t === 'turret' || t === 'sniper') { const gd = girders.find(g => tx >= g.x - 3 && tx <= g.x + g.w + 3); if (gd) { ent(t, gd.x + ri(0, gd.w - 1), gd.y - 1); continue; } }
      ent(t, tx, (t === 'drone' || t === 'swarm') ? gy - ri(4, 6) : gy - 1);
    }
  }
  ent('exit', len + 10, gy - 1, { hidden: true, extraction: true });
  return finalize(tiles, maxW, maxW, ents, wi, li);
}
function hordePool(wi, titan) {
  const base = WORLDS[wi].enemies.filter(e => e !== 'titan');
  return base.concat(typeof EXTRA_ENEMIES !== 'undefined' ? EXTRA_ENEMIES[wi] : [], titan && WORLDS[wi].enemies.includes('titan') ? ['titan'] : []);
}
const _genHordeL = generateLevel;
generateLevel = function (wi, li, ng) {
  if (li !== 5) return hordeLevel(wi, li);
  const d = _genHordeL(wi, li, ng);
  // boss arenas: fill any pit in the floor (the leviathan's)
  for (let x = 1; x < d.w - 1; x++) for (let y = 14; y < d.h; y++) if (d.tiles[y * d.w + x] === TILE.AIR && d.tiles[13 * d.w + x] !== TILE.SOLID) d.tiles[y * d.w + x] = TILE.SOLID;
  return d;
};

// ---------------- enemies that come for you ----------------
const _seeHorde = Enemy.prototype.seePlayer;
Enemy.prototype.seePlayer = function (range, vr) {
  if (!this.horde) return _seeHorde.call(this, range, vr);
  const p = G.player; if (p.dead) return false;
  return Math.abs(p.cx - this.cx) < Math.max(range, 420) && Math.abs(p.cy - this.cy) < Math.max(vr || 60, 160);
};
const _killHorde = Enemy.prototype.kill;
Enemy.prototype.kill = function () {
  // pods bring a lot of robots: they carry less scrap each
  if (this.horde && Math.random() < 0.55) { const dl = dropLoot; dropLoot = () => {}; try { return _killHorde.apply(this, arguments); } finally { dropLoot = dl; } }
  return _killHorde.apply(this, arguments);
};
function groundBelow(x) { const lv = G.lv; let ty = 0; const tx = Math.floor(x / TS); while (ty < lv.h && !lv.solidAt(tx, ty) && lv.t(tx, ty) !== TILE.ONEWAY) ty++; let y = ty * TS; while (y > 0 && lv.solidPx(x, y - 1)) y--; return y; }
function alive() { const p = G.player; let n = 0; for (const e of G.ents) if (e.enemy && !e.dead && Math.abs(e.cx - p.cx) < 480) n++; return n; }   // the fight around you, not the whole map

// ---------------- drop pods ----------------
function callDrop(x, n, quick) {
  const lv = G.lv; x = clamp(x, 60, lv.pw - 60);
  HORDE.drops.push({ x, y: groundBelow(x), t: 0, wait: quick ? 1.1 : 1.7, n });
  if (HORDE.tips < 2 || (HORDE.extract && G.time - (HORDE.lastTip || -99) > 8)) { HORDE.tips++; HORDE.lastTip = G.time; G.toast(L({ fr: 'RENFORTS ENNEMIS !', en: 'ENEMY REINFORCEMENTS!' }), '#ff7a6a'); }
  Audio2.tone('square', 660, 440, 0.12, 0.05);
}
function landPod(d) {
  const p = G.player;
  HORDE.pods.push({ x: d.x, y: d.y, t: 0 });
  G.crater(d.x, d.y, 12); FX.blast(d.x, d.y, 0.5, true); Cam.shake(4, 0.25); Audio2.sfx('boom');
  if (!p.dead && Math.abs(p.cx - d.x) < 16 && Math.abs(p.y + p.h - d.y) < 30) p.hurt(30, d.x, { unblockable: true });
  for (const e of G.ents) if (e.enemy && !e.dead && !e.horde && dist(e.cx, e.cy, d.x, d.y) < 14) e.hurt(80, 1, 'blast');
  const pool = hordePool(G.wi, HORDE.heat > 1.6 && G.li >= 2 && !G.ents.some(e => e.type === 'titan' && !e.dead && e.horde));
  for (let i = 0; i < d.n; i++) {
    const t = pool[Math.floor(Math.random() * pool.length)], tx = Math.floor((d.x + rnd(-26, 26)) / TS);
    const ty = Math.floor((groundBelow(tx * TS + 8) - 1) / TS);
    const o = spawnEntity({ t, tx, ty: (t === 'drone' || t === 'swarm') ? ty - 4 : ty }); if (!o) continue;
    o.horde = true; o.alert = 1; o.face = sign(p.cx - o.cx) || 1; o.vx = rnd(-60, 60); if (!o.flying) o.vy = -rnd(80, 180);
    if (o.state === 'patrol') o.state = 'chase';
    G.ents.push(o);
    if (t === 'titan') break;
  }
}

// ---------------- stratagems ----------------
const STRAT_Q = [];
window.addEventListener('keydown', e => { if (Scenes.name !== 'play' || SCENES.play.pause || e.repeat) return; for (const k in STRAT) if (e.code === STRAT[k].key) STRAT_Q.push(k); });
function throwBeacon(kind) {
  const p = G.player; if (p.dead || HORDE.cd[kind] > 0) { Audio2.sfx('deny'); return; }
  HORDE.cd[kind] = STRAT[kind].cd;
  const t = aimTarget(p); let dx = t.x - p.cx, dy = t.y - (p.y + 8); const n = Math.hypot(dx, dy) || 1;
  HORDE.beacons.push({ kind, x: p.cx, y: p.y + 8, vx: dx / n * 280 + p.vx * 0.3, vy: dy / n * 280 - 110, stuck: false, t: 0 });
  Audio2.sfx('swing'); G.toast(L(STRAT[kind].name) + ' !', '#' + (kind === 'orbital' ? 'ff8a6a' : '8adfff'));
}
function beaconFire(b) {
  if (b.kind === 'orbital') { for (let i = 0; i < 6; i++) HORDE.strikes.push({ x: b.x + rnd(-44, 44), t: -0.25 * i - 0.1 }); }
  else HORDE.drops.push({ x: b.x, y: b.y, t: 0, wait: 0.5, supply: true });
}
function shellHit(x) {
  const y = groundBelow(x), R = 30;
  G.crater(x, y, 17); FX.blast(x, y, 1.1); shockRing(x, y - 2, 60, '255,180,120'); spawnRubble(x, y - 2, 10, 230);
  if (Save.settings.flashes) G.flash = Math.max(G.flash || 0, 0.06);
  G._hitGun = 'blast';
  for (const e of G.ents) if (e.hittable && !e.dead && dist(e.cx, e.cy, x, y) < R + e.w / 2) e.hurt(e.enemy ? 140 : 40, sign(e.cx - x) || 1, 'blast');
  G._hitGun = null;
  if (G.boss && !G.boss.dead && G.boss.hittable !== false && dist(G.boss.cx, G.boss.cy, x, y) < R + 30 && G.boss.hurt) G.boss.hurt(60, 1, 'blast');
  const p = G.player; if (!p.dead && dist(p.cx, p.y + p.h, x, y) < 26) p.hurt(25, x, { unblockable: true });   // careful where you throw it
}

// ---------------- director ----------------
function hordeUpdate(dt) {
  const p = G.player, lv = G.lv; if (!p || !lv) return;
  for (const k in HORDE.cd) HORDE.cd[k] = Math.max(0, HORDE.cd[k] - dt);
  while (STRAT_Q.length) throwBeacon(STRAT_Q.shift());
  // beacons fly, stick, then fire
  for (const b of HORDE.beacons) {
    b.t += dt;
    if (!b.stuck) {
      b.vy = Math.min(b.vy + 700 * dt, 500); const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (lv.solidPx(nx, ny) || (b.vy > 0 && lv.t(Math.floor(nx / TS), Math.floor(ny / TS)) === TILE.ONEWAY && ny % TS < 5)) { b.stuck = true; b.t = 0; b.y = b.vy > 0 ? Math.floor(ny / TS) * TS : b.y; if (b.vy > 0 && !lv.solidPx(b.x, b.y + 1) && lv.t(Math.floor(b.x / TS), Math.floor(b.y / TS)) !== TILE.ONEWAY) b.y = groundBelow(b.x); Audio2.tone('square', 880, 880, 0.05, 0.05); }
      else { b.x = clamp(nx, 4, lv.pw - 4); b.y = ny; if (b.y > lv.ph) { b.y = groundBelow(b.x); b.stuck = true; b.t = 0; } }
    } else if (!b.fired && b.t > (b.kind === 'orbital' ? 2.2 : 1.6)) { b.fired = true; beaconFire(b); }
  }
  HORDE.beacons = HORDE.beacons.filter(b => !b.fired || b.t < 4);
  for (const s of HORDE.strikes) { s.t += dt; if (s.t >= 0 && !s.done) { s.done = true; shellHit(s.x); } }
  HORDE.strikes = HORDE.strikes.filter(s => !s.done);
  // drop flares, then pods
  for (const d of HORDE.drops) { d.t += dt; if (!d.landed && d.t > d.wait + 0.35) { d.landed = true; if (d.supply) landSupply(d); else landPod(d); } }
  HORDE.drops = HORDE.drops.filter(d => !d.landed);
  for (const q of HORDE.pods) q.t += dt; HORDE.pods = HORDE.pods.filter(q => q.t < 10);
  if (!HORDE.on || G.ending || p.dead || G.cutscene) return;
  // keep pod robots on the hunt
  for (const e of G.ents) if (e.horde && !e.dead) { e.alert = 1; if (e.state === 'patrol' && Math.abs(e.cx - p.cx) < 420) { e.state = 'chase'; e.stateT = 0; } }
  // extraction
  const ex = HORDE.exit;
  if (ex && !HORDE.extract && p.cx > ex.x - 110) {
    HORDE.extract = { t: 0, dur: 30 + G.wi * 3 + G.li * 2, done: false };
    G.toast(L({ fr: 'EXTRACTION DEMANDÉE : tenez la position !', en: 'EXTRACTION CALLED: hold the position!' }), '#ffd27a'); Audio2.sfx('door'); HORDE.next = 2;
  }
  const X = HORDE.extract;
  if (X && !X.done) {
    X.t += dt;
    if (X.t >= X.dur) { X.done = true; ex.hidden = false; G.toast(L({ fr: 'La navette est là : montez à bord !', en: 'The shuttle is here: get on board!' }), '#8ff'); Audio2.sfx('win'); Cam.shake(3, 0.4); }
  }
  // reinforcements: more often as the mission goes on, all the time during the extraction
  HORDE.heat = Math.min(3, HORDE.heat + dt / 70);
  HORDE.next -= dt * (X && !X.done ? 2.4 : 1);
  const cap = 8 + G.wi + G.li + (X ? 6 : 0);
  if (HORDE.next <= 0) {
    if (alive() < cap && !(X && X.done)) {
      const ahead = Math.random() < 0.65 ? p.face : -p.face;
      let x = p.cx + ahead * rnd(150, 250); if (X) x = ex.x + rnd(-160, 60);
      if (Math.abs(x - p.cx) < 110) x = p.cx + (x < p.cx ? -1 : 1) * 130;
      callDrop(x, Math.min(8, 3 + Math.floor(HORDE.heat + G.wi * 0.4 + Math.random() * 2)), !!X);
    }
    HORDE.next = rnd(13, 20) / (1 + HORDE.heat * 0.45);
  }
}
function landSupply(d) {
  HORDE.pods.push({ x: d.x, y: d.y, t: 0, supply: true }); Cam.shake(3, 0.2); Audio2.sfx('clank'); shockRing(d.x, d.y - 2, 30, '120,220,255');
  for (const e of G.ents) if (e.enemy && !e.dead && dist(e.cx, e.cy, d.x, d.y) < 16) e.hurt(120, 1, 'blast');
  for (let i = 0; i < 3; i++) dropAmmo(d.x, d.y - 8, true);
  G.ents.push(new Pickup(d.x, d.y - 8, 'health', true));
}
const _gUpdHorde = G.update;
G.update = function (dt) { _gUpdHorde.call(this, dt); if (!this.ending) hordeUpdate(dt); };
const _gStartHorde = G.start;
G.start = function (wi, li) {
  Object.assign(HORDE, { on: li !== 5, next: 9, heat: wi * 0.15 + li * 0.1, drops: [], pods: [], beacons: [], strikes: [], extract: null, exit: null, tips: 0 });
  HORDE.cd.orbital = 6; HORDE.cd.supply = 10; STRAT_Q.length = 0;
  const r = _gStartHorde.call(this, wi, li);
  if (HORDE.on) {
    HORDE.exit = this.ents.find(e => e.type === 'exit') || null;
    if (!Save.data.hordeTip) { Save.data.hordeTip = 1; this.later(5, () => this.toast(L({ fr: 'STRATAGÈMES : V frappe orbitale · B ravitaillement', en: 'STRATAGEMS: V orbital strike · B resupply' }), '#ffd27a')); }
  }
  return r;
};
// the extraction exit only opens when the shuttle lands
const _exitUpdH = Exit.prototype.update;
Exit.prototype.update = function (dt) { if (HORDE.on && HORDE.exit === this && !(HORDE.extract && HORDE.extract.done)) { this.t += dt; return; } return _exitUpdH.call(this, dt); };

// ---------------- drawing ----------------
function drawPod(ctx, x, y, open, supply) {
  x = Math.round(x); y = Math.round(y);
  const body = supply ? '#3a5a72' : '#3a3c44', hi = supply ? '#6a9ac0' : '#6a6e78', stripe = supply ? '#5ad0ff' : '#ff4a3a';
  ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 6, y - 17, 12, 17);
  ctx.fillStyle = body; ctx.fillRect(x - 5, y - 16, 10, 15); ctx.fillStyle = hi; ctx.fillRect(x - 5, y - 16, 2, 15);
  ctx.fillStyle = stripe; ctx.fillRect(x - 5, y - 11, 10, 2);
  ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 3, y - 20, 6, 4); ctx.fillStyle = body; ctx.fillRect(x - 2, y - 19, 4, 3);
  if (open) { ctx.fillStyle = '#14161c'; ctx.fillRect(x - 3, y - 8, 6, 7); ctx.fillStyle = body; ctx.fillRect(x - 9, y - 9, 3, 8); ctx.fillRect(x + 6, y - 9, 3, 8); }
}
const _drawWorldH = FX.drawWorld;
FX.drawWorld = function (ctx, cam) {
  const r = _drawWorldH.call(this, ctx, cam);
  for (const q of HORDE.pods) { ctx.globalAlpha = Math.min(1, (10 - q.t) / 1.5); drawPod(ctx, q.x - cam.x, q.y - cam.y, true, q.supply); ctx.globalAlpha = 1; }
  for (const d of HORDE.drops) {
    const k = d.t - d.wait; if (k < 0) continue;
    const yy = d.y - (1 - k / 0.35) * (d.y - cam.y + 40);
    for (let i = 1; i < 6; i++) { ctx.fillStyle = 'rgba(200,200,210,' + (0.25 - i * 0.04) + ')'; ctx.fillRect(Math.round(d.x - cam.x) - 2, Math.round(yy - cam.y) - 20 - i * 10, 4, 9); }
    drawPod(ctx, d.x - cam.x, yy - cam.y, false, d.supply);
  }
  for (const b of HORDE.beacons) {
    const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y); ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 2, y - 5, 4, 6); ctx.fillStyle = '#9aa0a8'; ctx.fillRect(x - 1, y - 4, 2, 4);
    ctx.fillStyle = Math.sin(b.t * 20) > 0 ? '#fff' : (b.kind === 'orbital' ? '#ff4a3a' : '#5ad0ff'); ctx.fillRect(x - 1, y - 6, 2, 2);
  }
  // extraction pad + shuttle
  const ex = HORDE.exit, X = HORDE.extract;
  if (HORDE.on && ex) {
    const x = Math.round(ex.cx - cam.x), y = Math.round(ex.y + ex.h - cam.y);
    ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - 34, y - 2, 68, 3); ctx.fillStyle = X ? (Math.sin(G.time * 8) > 0 ? '#ffd27a' : '#8a6a2a') : '#5a6070';
    for (let i = -30; i <= 30; i += 10) ctx.fillRect(x + i - 2, y - 2, 4, 1);
    if (X) {
      const k = X.done ? 1 : Math.max(0, (X.t - (X.dur - 4)) / 4), sy = y - 34 - (1 - k) * 220;
      if (k > 0) {
        ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 28, sy - 1, 56, 16); ctx.fillStyle = '#5a6272'; ctx.fillRect(x - 27, sy, 54, 14); ctx.fillStyle = '#8a94a6'; ctx.fillRect(x - 27, sy, 54, 3);
        ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - 33, sy + 4, 6, 6); ctx.fillRect(x + 27, sy + 4, 6, 6); ctx.fillStyle = '#6ff0ff'; ctx.fillRect(x + 14, sy + 5, 8, 4);
        if (X.done) { ctx.fillStyle = 'rgba(110,240,255,0.18)'; ctx.fillRect(x - 10, sy + 14, 20, y - sy - 14); }
      }
    }
  }
  return r;
};
const _drawLightsH = FX.drawLights;
FX.drawLights = function (ctx, cam) {
  _drawLightsH.call(this, ctx, cam);
  for (const d of HORDE.drops) {
    const x = d.x - cam.x, y = d.y - cam.y, f = 0.6 + 0.4 * Math.sin(d.t * 30), col = d.supply ? '90,200,255' : '255,60,40';
    glowDot(ctx, x, y - 2, 26 * f, col, 0.7); ctx.fillStyle = 'rgba(' + col + ',' + (0.12 * f) + ')'; ctx.fillRect(x - 3, 0, 6, y);
  }
  for (const b of HORDE.beacons) if (b.stuck && !b.fired) { const col = STRAT[b.kind].col, x = b.x - cam.x, y = b.y - cam.y; glowDot(ctx, x, y - 4, 16, col, 0.8); ctx.fillStyle = 'rgba(' + col + ',' + (0.18 + 0.1 * Math.sin(b.t * 25)) + ')'; ctx.fillRect(x - 1.5, 0, 3, y - 4); }
  for (const s of HORDE.strikes) if (s.t > -0.5) { const x = s.x - cam.x; ctx.fillStyle = 'rgba(255,200,150,' + (0.3 * (1 + s.t / 0.5)) + ')'; ctx.fillRect(x - 2, 0, 4, H); }
  const ex = HORDE.exit; if (HORDE.on && ex && HORDE.extract) glowDot(ctx, ex.cx - cam.x, ex.y + ex.h - cam.y, 50, '255,210,120', 0.25 + 0.1 * Math.sin(G.time * 6));
};
const _uiHorde = G.drawUI;
G.drawUI = function () {
  _uiHorde.call(this);
  if (!this.player || Scenes.name !== 'play') return;
  // stratagems
  let x = 6; const y = H - 22;
  for (const k in STRAT) {
    const c = HORDE.cd[k], ready = c <= 0; UI.panel(x, y, 70, 16, 'rgba(6,12,18,0.72)', ready ? 'rgba(' + STRAT[k].col + ',0.7)' : 'rgba(140,160,170,0.3)', 3);
    UI.text(STRAT[k].key.replace('Key', ''), x + 7, y + 8.5, 7, ready ? '#fff' : '#789', 'center', 800);
    UI.text(L(STRAT[k].name), x + 14, y + 6, 5.5, ready ? '#e8f8ff' : '#89a', 'left', 700);
    UI.text(ready ? L({ fr: 'prêt', en: 'ready' }) : Math.ceil(c) + ' s', x + 14, y + 12, 5, ready ? 'rgb(' + STRAT[k].col + ')' : '#789', 'left', 600);
    x += 74;
  }
  const X = HORDE.extract;
  if (HORDE.on && X) {
    const left = Math.max(0, X.dur - X.t), bx = W / 2 - 70;
    UI.rect(bx, 6, 140, 18, 'rgba(20,14,6,0.75)', 'rgba(255,210,120,0.6)', 4);
    UI.text(X.done ? L({ fr: 'NAVETTE ARRIVÉE', en: 'SHUTTLE LANDED' }) : L({ fr: 'EXTRACTION', en: 'EXTRACTION' }) + ' ' + Math.floor(left / 60) + ':' + String(Math.ceil(left) % 60).padStart(2, '0'), W / 2, 12.5, 7, '#ffd27a', 'center', 800);
    UI.bar(bx + 8, 17, 124, 3, Math.min(1, X.t / X.dur), '#ffd27a');
  }
};

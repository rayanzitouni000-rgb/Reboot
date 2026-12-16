// ============================================================
// "more fun" pass: no workshop (straight to the map), every weapon available from the start,
// stats grow with the MK phase, coins burst out of every defeated enemy, slow motion while
// choosing a weapon, boss deaths go off in chains of explosions.
// ============================================================

// ---------- all weapons from the start ----------
gunOwned = function () { return true; };

// ---------- no workshop: hub -> world map, map back -> title ----------
const _goFun = Scenes.go.bind(Scenes);
Scenes.go = function (name, arg) {
  if (name === 'hub') name = (Scenes.name === 'map') ? 'title' : 'map';
  return _goFun(name, arg);
};

// ---------- stats come from the phase instead of crafted upgrades ----------
const _statsFun = playerStats;
playerStats = function () {
  const s = _statsFun(); const ph = (Save.data && Save.data.phase) || 1; const k = 1 + 0.25 * (ph - 1);
  s.maxHp = Math.round(s.maxHp * k); s.maxEn = Math.round(s.maxEn * (1 + 0.15 * (ph - 1))); s.enRegen *= 1 + 0.15 * (ph - 1);
  s.melee *= k; s.shot *= k; s.magnet = Math.max(s.magnet, 70); s.kitsMax = Math.max(s.kitsMax, 1 + (ph >= 3 ? 1 : 0));
  return s;
};

// ---------- coins ----------
class Coin extends Ent {
  constructor(x, y, big) { super('coin', x - 2, y - 2, 5, 5); this.vx = rnd(-80, 80); this.vy = rnd(-230, -110); this.life = 0; this.big = !!big; this.alwaysUpdate = true; this.spin = Math.random() * 6; }
  update(dt) {
    this.t += dt; this.life += dt; this.spin += dt * 9; const p = G.player; const d = dist(p.cx, p.cy, this.cx, this.cy);
    if (this.life > 0.45 && d < p.st.magnet && !p.dead) { const a = Math.atan2(p.cy - this.cy, p.cx - this.cx), s = 320 * (1 - d / p.st.magnet) + 110; this.x += Math.cos(a) * s * dt; this.y += Math.sin(a) * s * dt; }
    else { this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL); this.vx *= 0.985; const r = moveBody(G.lv, this, dt); if (r.ground) { if (Math.abs(this.vy) < 1 && this.bounced) this.vx *= 0.8; else { this.vy = -this.lastVy * 0.45; this.bounced = true; if (Math.abs(this.vy) > 40 && this.onScreen(Cam.get())) Audio2.tone('triangle', 2400, 1800, 0.03, 0.02); } } this.lastVy = this.vy || this.lastVy; if (this.vy > 0) this.lastVy = this.vy; }
    if (this.life > 0.3 && overlap(this, p) && !p.dead) this.collect();
    if (this.life > 25 || this.y > G.lv.ph + 30) this.dead = true;
  }
  collect() {
    this.dead = true; const v = this.big ? 5 : 1; Save.data.coins = (Save.data.coins || 0) + v; G.coins = (G.coins || 0) + v; G.score += 10 * v;
    const n = (G.coinChain = (G.coinT > 0 ? (G.coinChain || 0) + 1 : 0)); G.coinT = 0.35;
    Audio2.tone('square', 990 * Math.pow(1.06, Math.min(12, n)), 0, 0.05, 0.05); Audio2.tone('square', 1320 * Math.pow(1.06, Math.min(12, n)), 0, 0.08, 0.04, 0.05);
    Parts.add({ x: this.cx, y: this.cy, vx: 0, vy: -30, life: 0.25, max: 0.25, ring: 4, col: 'rgba(255,220,90,1)', g: 0 });
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const w = Math.max(1, Math.round(Math.abs(Math.cos(this.spin)) * (this.big ? 3 : 2)));
    const blink = this.life > 21 && Math.floor(this.life * 10) % 2; if (blink) return;
    ctx.fillStyle = '#6a4a10'; ctx.fillRect(x + 2 - w - 1, y - (this.big ? 1 : 0), w * 2 + 2, this.big ? 7 : 5);
    ctx.fillStyle = this.big ? '#ffd84a' : '#f0b830'; ctx.fillRect(x + 2 - w, y - (this.big ? 1 : 0) + 1, w * 2, this.big ? 5 : 3);
    ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 2 - w, y - (this.big ? 1 : 0) + 1, 1, 1);
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, this.big ? 9 : 6, '255,210,80', 0.35); }
}
function spawnCoins(x, y, n) { n = Math.min(40, n | 0); let big = Math.floor(n / 10); for (let i = 0; i < big; i++) G.ents.push(new Coin(x + rnd(-4, 4), y + rnd(-4, 4), true)); for (let i = 0; i < n - big * 5 && i < 25; i++) G.ents.push(new Coin(x + rnd(-4, 4), y + rnd(-4, 4))); }
// every loot table now pays out in coins (no more crafting materials)
dropLoot = function (x, y, table, mult) { let tot = 0; for (const [, n0] of table) tot += n0; spawnCoins(x, y, Math.max(1, Math.round(tot * (mult || 1) * 1.3))); };
const _killFun = Enemy.prototype.kill;
Enemy.prototype.kill = function () { const r = _killFun.apply(this, arguments); spawnCoins(this.cx, this.cy, 2 + Math.floor(Math.random() * 3) + (this.type === 'titan' ? 12 : this.type === 'armored' ? 4 : 0)); return r; };

// ---------- more enemies: extra foes beside the generated ones (separate RNG keeps level layouts identical) ----------
const _genFun = generateLevel;
generateLevel = function (wi, li, ng) {
  const d = _genFun(wi, li, ng); if (li === 5) return d;
  const R2 = mulberry(9917 + wi * 31 + li * 7 + (ng || 0) * 3); const extra = [];
  const basePool = WORLDS[wi].enemies.filter(e => e !== 'titan'); const newPool = (typeof EXTRA_ENEMIES !== 'undefined' ? EXTRA_ENEMIES[wi] : []); const pool = basePool.concat(newPool, newPool);
  const groundNew = newPool.filter(t => t !== 'swarm');
  // swap part of the generated foes for this world's new species
  for (const e of d.ents) if (basePool.includes(e.t) && e.t !== 'drone' && e.t !== 'turret' && groundNew.length && R2() < 0.35) e.t = groundNew[Math.floor(R2() * groundNew.length)];
  const solid = (x, y) => { const t = d.tiles[y * d.w + x]; return t === TILE.SOLID || t === TILE.ICE || t === TILE.BREAK; };
  const start = d.ents.find(e => e.t === 'start'), sx = start ? start.tx : 3;
  for (const e of d.ents) {
    if (!pool.includes(e.t)) continue;
    for (let k = 0; k < 6; k++) {
      const tx = e.tx + (R2() < 0.5 ? -1 : 1) * (2 + Math.floor(R2() * 4)), ty = e.ty;
      if (tx < sx + 10 || tx >= d.w - 6) continue;
      if (e.t === 'drone') { if (!solid(tx, ty)) { extra.push({ t: 'drone', tx, ty }); break; } continue; }
      if (!solid(tx, ty) && !solid(tx, ty - 1) && solid(tx, ty + 1) && d.tiles[(ty + 1) * d.w + tx] !== TILE.SPIKE) {
        const t = R2() < 0.4 ? e.t : pool[Math.floor(R2() * pool.length)];
        if (t === 'swarm' || t === 'drone') { if (!solid(tx, ty - 4) && !solid(tx, ty - 3)) for (let k2 = 0; k2 < (t === 'swarm' ? 3 : 1); k2++) extra.push({ t, tx: tx + k2, ty: ty - 3 - (k2 % 2) }); }
        else extra.push({ t, tx, ty });
        break;
      }
    }
  }
  // packs on long flat stretches
  for (let tx = sx + 14; tx < d.w - 10; tx += 9) {
    if (R2() > 0.45) continue; let gy = -1; for (let y = 2; y < d.h - 1; y++) if (solid(tx, y) && !solid(tx, y - 1) && !solid(tx, y - 2)) { gy = y; break; }
    if (gy < 0) continue; let ok = true; for (let k = -3; k <= 3; k++) if (!solid(tx + k, gy) || solid(tx + k, gy - 1)) ok = false; if (!ok) continue;
    const t = pool.filter(p => p !== 'drone' && p !== 'turret' && p !== 'swarm'); if (!t.length) continue;
    extra.push({ t: t[Math.floor(R2() * t.length)], tx: tx - 2, ty: gy - 1 }, { t: t[Math.floor(R2() * t.length)], tx, ty: gy - 1 }, { t: t[Math.floor(R2() * t.length)], tx: tx + 2, ty: gy - 1 });
  }
  d.ents.push(...extra); return d;
};

// ---------- slow motion while the weapon wheel is open / right after a wheel switch ----------
G.timeScale = 1; HUSE.slowT = 0;
const _updFun = G.update;
G.update = function (dt) {
  const want = HUSE.wheelOpen ? 0.18 : HUSE.slowT > 0 ? 0.3 : 1;
  HUSE.slowT = Math.max(0, HUSE.slowT - dt);
  if (want < 1 && this.timeScale > 0.95) { Audio2.noise(0.35, 0.08, 'lowpass', 1400, 200); }
  this.timeScale += (want - this.timeScale) * Math.min(1, dt * 14);
  this.coinT = Math.max(0, (this.coinT || 0) - dt);
  _updFun.call(this, dt * this.timeScale);
};
view.addEventListener('wheel', () => { if (Scenes.name === 'play' && !SCENES.play.pause) HUSE.slowT = 0.55; }, { passive: true });
const _drawFun = G.draw;
G.draw = function () {
  _drawFun.call(this);
  const k = clamp((1 - this.timeScale) / 0.8, 0, 1);
  if (k > 0.02) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(' + Math.round(255 - 90 * k) + ',' + Math.round(255 - 50 * k) + ',255,1)'; g.fillRect(0, 0, W, H); g.restore();
    g.fillStyle = 'rgba(120,200,255,' + (0.05 * k) + ')'; for (let y = (this.time * 40 | 0) % 4; y < H; y += 4) g.fillRect(0, y, W, 1);
    const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.6); gr.addColorStop(0, 'rgba(0,10,30,0)'); gr.addColorStop(1, 'rgba(0,10,30,' + (0.5 * k) + ')'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
};

// ---------- coin counter on the HUD ----------
const _uiFun = G.drawUI;
G.drawUI = function () {
  _uiFun.call(this);
  const c = Save.data.coins || 0; const x = W - 58, y = 4;
  UI.rect(x, y, 50, 13, 'rgba(6,12,18,0.72)', 'rgba(255,210,90,0.45)', 4);
  const sp = Math.abs(Math.cos(this.time * 3)); UI.rect(x + 6 - 3 * sp, y + 3, 6 * sp + 1, 7, '#f0b830');
  UI.text(String(c), x + 44, y + 6.5, 7, this.coinT > 0 ? '#fff6c0' : '#ffe08a', 'right', 900);
};

// ---------- boss deaths: chains of explosions ----------
const _bossUpd = Boss.prototype.update;
Boss.prototype.update = function (dt) {
  if (this.dying && !this.done) {
    this.blastT = (this.blastT || 0) - dt;
    if (this.blastT <= 0) { this.blastT = 0.12 + Math.random() * 0.12; FX.blast(this.x + Math.random() * this.w, this.y + this.h * (0.35 + Math.random() * 0.7), 0.6 + Math.random() * 0.6, false); }
  }
  return _bossUpd.call(this, dt);
};
const _bossDef = G.bossDefeated;
G.bossDefeated = function (b) {
  const cx = b.cx, base = b.y + b.h;
  FX.blast(cx, base, 2.2, false); for (let i = 0; i < 6; i++) G.later(0.08 * (i + 1), () => FX.blast(cx + rnd(-50, 50), base - rnd(0, 40), 1 + Math.random() * 0.8, i % 2 === 1));
  G.flash = Math.max(G.flash, 0.35); spawnCoins(cx, b.cy, 40); G.later(0.3, () => spawnCoins(cx, b.cy, 30));
  return _bossDef.call(this, b);
};

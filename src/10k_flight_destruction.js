// ============================================================
// Taken from the Sarcelles game and fitted to the tile world of REBOOT:
//  1) FREE FLIGHT (Le Corbeau): 2nd jump in the air takes off (3rd with the double jump),
//     ↑↓ altitude, Shift held = thrust builds up to full speed, Jump = let go and fall.
//     At full speed the robot ploughs through thick ground (perceVol) and rams enemies;
//     diving into the ground or falling from high makes a shock wave.
//     Flight burns energy, so it stays a tool and not a way around every level.
//  2) EYE LASER: longer beam that goes through everything until it meets the ground, 4-layer
//     glow, scorch marks, sparks and smoke, and the ground melts where the beam rests.
//  3) DESTRUCTION: tumbling rubble that bounces and settles, shock rings, loose blocks
//     left without support crumble.
// ============================================================
const FLY = { cruise: 125, boost: 260, max: 520, rise: 140, accel: 760, pierce: 250 };
const FLY_COST = { cruise: 5, boost: 12 };            // energy per second
const flyApproach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

// ---------------- rubble, shock rings, laser burns ----------------
const RUBBLE = { list: [], shocks: [], burns: [] };
function rubbleCols() { const p = (G.lv && G.lv.wd.pal) || {}; return [p.tile || '#666', p.tileDark || '#333', p.tileTop || '#999']; }
function spawnRubble(x, y, n, sp, cols) {
  cols = cols || rubbleCols(); n = Math.round(n);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, s = (sp || 160) * (0.35 + Math.random() * 0.8);
    RUBBLE.list.push({ x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: Math.cos(a) * s, vy: Math.sin(a) * s, rot: Math.random() * 6, spin: rnd(-18, 18),
      w: 1 + Math.random() * 2.6, h: 1 + Math.random() * 1.8, col: Math.random() < 0.18 ? '#141016' : cols[(Math.random() * cols.length) | 0], settled: false, life: 14 + Math.random() * 8 });
  }
  if (RUBBLE.list.length > 320) RUBBLE.list.splice(0, RUBBLE.list.length - 320);
}
function shockRing(x, y, r, col, life) { RUBBLE.shocks.push({ x, y, r, col: col || '255,220,160', t: 0, life: life || 0.45 }); }
RUBBLE.update = function (dt) {
  const lv = G.lv; if (!lv) return;
  for (let i = this.list.length - 1; i >= 0; i--) {
    const d = this.list[i];
    if (!d.settled) {
      d.vy = Math.min(d.vy + 620 * dt, 420); d.rot += d.spin * dt;
      const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
      if (lv.solidPx(nx, d.y)) d.vx *= -0.35; else d.x = nx;
      if (d.vy > 0 && lv.solidPx(d.x, ny + d.h / 2)) {
        if (d.vy > 90) { d.vy *= -0.3; d.vx *= 0.55; d.spin *= 0.5; } else { d.settled = true; d.vy = 0; d.vx = 0; d.spin = 0; }
      } else if (d.vy < 0 && lv.solidPx(d.x, ny)) d.vy = 0; else d.y = ny;
      if (d.y > lv.ph + 40) d.life = 0;
    } else if (!lv.solidPx(d.x, d.y + d.h / 2 + 1)) d.settled = false;     // the ground under it was dug out
    if ((d.life -= dt) <= 0) this.list.splice(i, 1);
  }
  for (const s of this.shocks) s.t += dt; this.shocks = this.shocks.filter(s => s.t < s.life);
  for (const b of this.burns) b.t += dt; this.burns = this.burns.filter(b => b.t < 30);
};
RUBBLE.draw = function (ctx, cam) {
  // burns: one path per fade step instead of one fill each
  const steps = [[], [], [], []];
  for (const b of this.burns) { const x = b.x - cam.x, y = b.y - cam.y; if (x < -6 || x > W + 6 || y < -6 || y > H + 6) continue; steps[Math.min(3, (b.t / 7.5) | 0)].push(b); }
  for (let k = 0; k < 4; k++) {
    if (!steps[k].length) continue; ctx.fillStyle = 'rgba(16,10,8,' + (0.7 * (1 - k / 4)) + ')'; ctx.beginPath();
    for (const b of steps[k]) { const x = b.x - cam.x, y = b.y - cam.y; ctx.moveTo(x + b.w, y); ctx.ellipse(x, y, b.w, b.w * 0.7, 0, 0, Math.PI * 2); }
    ctx.fill();
  }
  for (const d of this.list) {
    const x = d.x - cam.x, y = d.y - cam.y; if (x < -8 || x > W + 8 || y < -8 || y > H + 8) continue;
    const a = Math.min(1, d.life / 1.5); if (a < 1) ctx.globalAlpha = a;
    const c = Math.cos(d.rot), s = Math.sin(d.rot); ctx.setTransform(c, s, -s, c, x, y);
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(-d.w / 2 - 0.5, -d.h / 2 - 0.5, d.w + 1, d.h + 1);
    ctx.fillStyle = d.col; ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
    if (a < 1) ctx.globalAlpha = 1;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const s of this.shocks) {
    const k = s.t / s.life, r = s.r * (0.25 + 0.75 * Math.sqrt(k)), x = s.x - cam.x, y = s.y - cam.y;
    ctx.strokeStyle = 'rgba(' + s.col + ',' + (0.85 * (1 - k)) + ')'; ctx.lineWidth = 2.2 * (1 - k) + 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(' + s.col + ',' + (0.3 * (1 - k)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.stroke();
  }
};
RUBBLE.light = function (ctx, cam) {
  for (const b of this.burns) if (b.t < 1.2) glowDot(ctx, b.x - cam.x, b.y - cam.y, 7, '255,110,40', 0.5 * (1 - b.t / 1.2));
};

// ---------------- digging: quiet bites, crumbling, rubble ----------------
const _craterSar = G.crater;
G.crater = function (x, y, r, opts) {
  opts = opts || {}; const lv = this.lv; if (!lv) return false;
  const x0 = Math.floor((x - r - 6) / TS) - 1, x1 = Math.floor((x + r + 6) / TS) + 1, y0 = Math.floor((y - r - 6) / TS) - 1, y1 = Math.floor((y + r + 6) / TS) + 1;
  const solidB = new Set(); for (let ty = y0 - 1; ty <= y1 + 1; ty++) for (let tx = x0 - 1; tx <= x1 + 1; tx++) if (lv.solidAt(tx, ty)) solidB.add(tx + ',' + ty);
  const nh = lv.holes ? lv.holes.length : 0, ns = lv.scorch2 ? lv.scorch2.length : 0;
  let pa, an, fs;
  if (opts.quiet) {
    pa = Parts.add; an = Audio2.noise; fs = FX.smoke; let k = 0;
    Parts.add = function (p) { return (k++ % 4 === 0) ? pa.call(Parts, p) : p; }; Audio2.noise = () => {}; FX.smoke = function () { if (Math.random() < 0.25) fs.apply(FX, arguments); };
  }
  try { _craterSar.call(this, x, y, r); } finally { if (opts.quiet) { Parts.add = pa; Audio2.noise = an; FX.smoke = fs; } }
  if (lv.scorch2 && lv.scorch2.length > 80) lv.scorch2.splice(0, lv.scorch2.length - 80);
  const dug = !!(lv.holes && lv.holes.length > nh);
  if (dug) {
    const h = lv.holes[lv.holes.length - 1];
    if (opts.quiet) { h.small = true; h.rubble = []; }
    RUBBLE.burns = RUBBLE.burns.filter(b => dist(b.x, b.y, h.x, h.y) > h.r - 1);
    spawnRubble(x, y - 2, r * (opts.quiet ? 0.35 : 0.9), opts.quiet ? 110 : 150 + r * 4);
    if (!opts.quiet) shockRing(x, y, r * 2.4);
    crumbleLoose(lv, x0, x1, y0, y1, solidB);
  } else if (opts.quiet && lv.scorch2 && lv.scorch2.length > ns) lv.scorch2.pop();   // the laser leaves its own burns
  return dug;
};
// blocks that lost everything they hung on to fall apart
function crumbleLoose(lv, x0, x1, y0, y1, solidB) {
  const solidNow = (tx, ty) => lv.solidAt(tx, ty);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = lv.t(tx, ty); if (!(t === TILE.SOLID || t === TILE.ICE)) continue;
    if (tx < 1 || tx >= lv.w - 1 || ty < 1 || ty >= lv.h - 2) continue;
    if (lv.protect && lv.protect.has(tx + ',' + ty)) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (nb.some(([a, b]) => solidNow(tx + a, ty + b))) continue;
    if (!nb.some(([a, b]) => solidB.has((tx + a) + ',' + (ty + b)))) continue;   // it was floating by design
    lv.setT(tx, ty, TILE.AIR); spawnRubble(tx * TS + 8, ty * TS + 8, 12, 120); Parts.smoke(tx * TS + 8, ty * TS + 8, 3);
    FX.smoke(tx * TS + 8, ty * TS + 8, rnd(-10, 10), -12, 2.2, 120);
  }
}
const _hbSar = hitBreakable;
hitBreakable = function (tx, ty, dmg) {
  const was = G.lv.t(tx, ty); _hbSar(tx, ty, dmg);
  if (was === TILE.BREAK && G.lv.t(tx, ty) === TILE.AIR) spawnRubble(tx * TS + 8, ty * TS + 8, 8, 170);
};

// ---------------- eye laser, Sarcelles version ----------------
const LASER_RANGE = 420;
Player.prototype.fireLaser = function (dt) {
  this.faceAim(); this.aimT = 0.6; const L = heroLayered(this); const e = heroPoint(this, L, 'eye') || { x: this.cx + this.face * 4, y: this.y + 6 };
  const t = aimTarget(this); let dx = t.x - e.x, dy = t.y - e.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  if (Math.sign(dx) !== this.face && Math.abs(dx) > 0.05) dx = this.face * 0.05;
  const lv = G.lv; let len = 0, hit = false;
  for (; len < LASER_RANGE; len += 2) { const x = e.x + dx * len, y = e.y + dy * len; if (lv.solidPx(x, y)) { hit = true; break; } if (y > lv.ph + 10 || y < -60) break; }
  const x2 = e.x + dx * len, y2 = e.y + dy * len;
  const L2 = this.laser = { x: e.x, y: e.y, x2, y2, hit, dx, dy, hits: [] };
  // the beam goes through everything on its way and burns it
  const dmg = this.st.shot * 5 * gunMult('laser') * dt;
  for (const en of G.ents) {
    if (!en.hittable || en.dead) continue;
    for (let s = 0; s < len; s += 4) {
      const x = e.x + dx * s, y = e.y + dy * s;
      if (x > en.x && x < en.x + en.w && y > en.y && y < en.y + en.h) { G._hitGun = 'laser'; en.hurt(dmg, this.face, 'shot'); G._hitGun = null; L2.hits.push([x, y]); if (Math.random() < 0.35) Parts.spark(x, y, 2, '#ffb0b0', 90); break; }
    }
  }
  if (hit) {
    const tx = Math.floor(x2 / TS), ty = Math.floor(y2 / TS);
    if (lv.t(tx, ty) === TILE.BREAK) hitBreakable(tx, ty, this.st.shot * 6 * dt);
    // the ground melts where the beam rests: heat builds up, then a bite of ground goes
    if (this.heatP && dist(this.heatP[0], this.heatP[1], x2, y2) > 10) this.heat = (this.heat || 0) * 0.4;
    this.heatP = [x2, y2];
    if ((this.heat = (this.heat || 0) + dt) > 0.16) { this.heat = 0; G.crater(x2 + dx * 2, y2 + dy * 2 - 1.5, 5.5 + Math.random() * 1.5, { quiet: true }); }
    const lb = RUBBLE.burns[RUBBLE.burns.length - 1];
    if (!lb || dist(lb.x, lb.y, x2, y2) > 2.5) { RUBBLE.burns.push({ x: x2, y: y2, w: 1.6 + Math.random() * 1.4, t: 0 }); if (RUBBLE.burns.length > 260) RUBBLE.burns.shift(); }
    if (Math.random() < dt * 60) Parts.add({ x: x2, y: y2 - 1, vx: rnd(-70, 70) - dx * 40, vy: -20 - Math.random() * 80, life: 0.3, max: 0.3, col: Math.random() < 0.5 ? '#ffd0a0' : '#ff5a3c', g: 0.8, size: 1, glow: true });
    if (Math.random() < dt * 22) FX.smoke(x2, y2 - 2, rnd(-6, 6), -14, 1.2, 120);
    if (lv.decor) lv.decor.mid = lv.decor.mid.filter(p => { if (p.hang || !p.spr) return true; const inside = x2 > p.x && x2 < p.x + p.spr.width && y2 > p.y && y2 < p.y + p.spr.height; if (inside) { Parts.debris(x2, y2, 8, '#6a6058'); spawnRubble(x2, y2, 6, 140, ['#6a6058', '#3a3430', '#8a8076']); } return !inside; });
  }
  Cam.shake(0.6, 0.05);
  if (!this.laserSnd || this.laserSnd < 0) { Audio2.sfx('zap'); this.laserSnd = 0.12; } this.laserSnd -= dt;
};
function drawLaserBeam(ctx, p, cam) {
  const b = p.laser, fl = 0.8 + 0.2 * Math.sin(performance.now() / 1000 * 70);
  const x0 = b.x - cam.x, y0 = b.y - cam.y, x1 = b.x2 - cam.x, y1 = b.y2 - cam.y;
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, col] of [[4.5, 'rgba(255,30,30,0.22)'], [2.4, 'rgba(255,50,40,0.55)'], [1.2, 'rgba(255,120,110,0.95)'], [0.6, 'rgba(255,245,240,1)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w * fl; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore(); ctx.lineWidth = 1;
  glowDot(ctx, x0, y0, 12, '255,40,40', 0.9); glowDot(ctx, x0, y0, 4, '255,240,230', 1);
  if (b.hit) { glowDot(ctx, x1, y1, 20 * fl, '255,80,50', 0.9); glowDot(ctx, x1, y1, 6, '255,240,220', 1); }
  for (const [hx, hy] of b.hits) { glowDot(ctx, hx - cam.x, hy - cam.y, 11 * fl, '255,90,50', 0.8); glowDot(ctx, hx - cam.x, hy - cam.y, 3, '255,245,230', 1); }
  for (let i = 0; i <= 4; i++) glowDot(ctx, x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * i / 4, 14, '255,40,40', 0.18);
}

// ---------------- flight ----------------
Player.prototype.startFly = function () {
  this.fly = true; this.flyStartF = true; this.flyPow = 0; this.vy = Math.min(this.vy, -60); this.gliding = false; this.jet = false; this.dashT = 0; this.flipT = 0; this.fallFrom = null;
  Audio2.sfx('djump'); Audio2.noise(0.25, 0.12, 'bandpass', 500, 250);
  shockRing(this.cx, this.y + this.h, 18, '160,230,255', 0.35); Parts.dust(this.cx, this.y + this.h, 6);
  if (!Save.data.flyTip) { Save.data.flyTip = 1; G.toast(L({ fr: 'VOL : ↑ ↓ altitude · Maj = pleine vitesse · Saut = lâcher', en: 'FLIGHT: ↑ ↓ altitude · Shift = full speed · Jump = let go' }), '#9ef'); }
};
Player.prototype.endFly = function () { this.fly = false; this.flyPow = 0; this.fallFrom = this.y; this.jumps = 2; this.perceT = 0; };
Player.prototype.slam = function (v) {
  const q = clamp((v - 250) / 400, 0, 1), R = 34 + 26 * q, dmg = this.st.melee * (1.6 + 1.6 * q), fx = this.cx, fy = this.y + this.h;
  Cam.shake(4 + 3 * q, 0.3); Audio2.sfx('press'); Audio2.noise(0.4, 0.2, 'lowpass', 400, 60); if (Save.settings.flashes) G.flash = Math.max(G.flash || 0, 0.05);
  shockRing(fx, fy - 2, R * 1.4); Parts.ring(fx, fy, R, 'rgba(255,220,150,1)'); Parts.dust(fx - 10, fy, 8); Parts.dust(fx + 10, fy, 8);
  for (const e of G.ents) if (e.hittable && !e.dead && dist(e.cx, e.cy, fx, fy) < R + e.w / 2) e.hurt(dmg, sign(e.cx - fx) || 1, 'blast');
  const ty = Math.floor((fy + 2) / TS); for (let tx = Math.floor((this.x - 10) / TS); tx <= Math.floor((this.x + this.w + 10) / TS); tx++) if (G.lv.t(tx, ty) === TILE.BREAK) hitBreakable(tx, ty, dmg);
  G.crater(fx, fy, 10 + 8 * q); spawnRubble(fx, fy - 2, 10 + 10 * q, 200);
};
// full speed: ram enemies, plough through thick ground
Player.prototype.flyImpact = function (dt, sp) {
  const lv = G.lv, q = clamp((sp - FLY.pierce) / (FLY.max - FLY.pierce), 0, 1);
  this.ramHit = this.ramHit || new Map();
  for (const [e, t] of this.ramHit) if (t < this.anim) this.ramHit.delete(e);
  const box = { x: this.x - 3, y: this.y, w: this.w + 6, h: this.h };
  for (const e of G.ents) if (e.hittable && !e.dead && !this.ramHit.has(e) && overlap(box, e)) {
    this.ramHit.set(e, this.anim + 0.35); e.hurt(this.st.melee * (1.5 + 2.5 * q), sign(this.vx) || this.face, 'melee');
    Parts.spark(e.cx, e.cy, 8, '#ffe8a0', 160); Cam.shake(2, 0.1); G.hitstop = 0.03; this.vx *= 0.85; Audio2.sfx('hit');
  }
  if (!lv.rectHits(this.x + this.vx * dt, this.y + this.vy * dt, this.w, this.h, this)) return;
  this.digCd = (this.digCd || 0) - dt; if (this.digCd > 0) return; this.digCd = 0.05;
  const dx = this.vx / sp, dy = this.vy / sp, px = this.cx + dx * (this.w / 2 + 6), py = this.cy + dy * (this.h / 2 + 4), r = 9 + 6 * q;
  let dug;
  if (Math.abs(dx) >= Math.abs(dy)) dug = G.crater(px, py - 8 - r * 0.25, r, { quiet: true }) | G.crater(px, py + 6 - r * 0.25, r, { quiet: true });
  else dug = G.crater(px - 5, py - r * 0.25, r, { quiet: true }) | G.crater(px + 5, py - r * 0.25, r, { quiet: true });
  if (dug) {
    // ploughing rock costs momentum: the thrust itself drops, not only the speed
    this.perceT = 0.18; this.flyPow = Math.max(0, this.flyPow - (0.12 + 0.1 * (1 - q))); this.vx *= 0.9; this.vy *= 0.9; this.en = Math.max(0, this.en - 1.5);
    Cam.shake(2.5, 0.12); spawnRubble(px, py, 6, 200); Audio2.noise(0.2, 0.12, 'lowpass', 600, 90);
    if (Math.random() < 0.4) shockRing(px, py, 14 + 10 * q, '255,196,130', 0.3);
  } else if (!this.bonkT || this.bonkT < this.anim) {
    this.bonkT = this.anim + 0.4; Cam.shake(3, 0.15); Audio2.sfx('clank'); Parts.spark(px, py, 8, '#ffd9a0', 160); this.flyPow *= 0.4;
  }
};
Player.prototype.updateFly = function (dt) {
  const lv = G.lv, st = this.st;
  this.anim += dt;
  this.inv = Math.max(0, this.inv - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.dashCd = Math.max(0, this.dashCd - dt);
  this.atkCd = Math.max(0, this.atkCd - dt); this.shotCd = Math.max(0, this.shotCd - dt); this.wallLock = Math.max(0, this.wallLock - dt);
  this.squash = Math.max(0, this.squash - dt * 4); this.landT = Math.max(0, this.landT - dt);
  this.shield = false; this.gliding = false; this.jet = false; this.wallDir = 0; this.dashT = 0;
  if (st.hpRegen) this.hp = Math.min(st.maxHp, this.hp + st.hpRegen * dt);
  if (Input.hit('jump') && !this.flyStartF) { this.endFly(); return; }
  this.flyStartF = false;
  const ix = (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0), dz = (Input.down('down') ? 1 : 0) - (Input.down('up') ? 1 : 0), fast = Input.down('dash');
  // energy
  this.en -= (fast && ix ? FLY_COST.boost : FLY_COST.cruise) * (1 + this.flyPow * 0.5) * dt;
  if (this.en <= 0) { this.en = 0; this.endFly(); Parts.text(this.cx, this.y - 6, L({ fr: 'ÉNERGIE VIDE', en: 'NO ENERGY' }), '#ff9a6a'); Audio2.sfx('deny'); return; }
  // thrust: holding Shift builds up to the fastest flight
  this.flyPow = clamp(this.flyPow + (fast && ix ? dt / 1.4 : -dt / 0.8), 0, 1);
  const top = FLY.boost + (FLY.max - FLY.boost) * this.flyPow;
  this.vx = flyApproach(this.vx, this.act ? 0 : ix * (fast ? top : FLY.cruise), FLY.accel * (1 + this.flyPow) * dt);
  this.vy = flyApproach(this.vy, dz * FLY.rise * (fast ? 1.6 : 1) + (dz ? 0 : Math.sin(this.anim * 1.8) * 8), FLY.accel * dt);
  if (ix && !this.act && !(this.aimT > 0)) this.face = ix;
  this.updateMelee(dt);
  if (this.act && this.act.name === 'stomp') { this.endFly(); this.fallFrom = null; return; }
  this.updateGuns(dt);
  if (Input.hit('interact')) this.interact();
  const sp = Math.hypot(this.vx, this.vy);
  if (sp > FLY.pierce) this.flyImpact(dt, sp);
  const vy0 = this.vy, vx0 = this.vx;
  const r = moveBody(lv, this, dt);
  this.afterMove(r, dt);
  if (this.perceT > 0) { if (r.hitX) this.vx = vx0; if (r.hitY) this.vy = vy0; }   // still digging: keep the momentum
  this.perceT = Math.max(0, (this.perceT || 0) - dt);
  if (this.ground && vy0 >= 0 && !(this.perceT > 0)) { this.endFly(); this.fallFrom = null; if (vy0 > 170) this.slam(vy0 * 1.4); return this.flyBook(dt); }
  // afterimages and wind at speed, the picture shakes at full thrust
  if (Math.abs(this.vx) > FLY.cruise * 1.25) {
    this.trailT = (this.trailT || 0) - dt;
    if (this.trailT <= 0) { this.trailT = 0.035; this.trail.push({ x: this.x, y: this.y, a: Math.min(0.5, 0.15 + (Math.abs(this.vx) - FLY.cruise) / (FLY.max - FLY.cruise) * 0.5), f: this.face }); }
    if (Math.random() < dt * 30) Parts.add({ x: this.cx - this.face * 10, y: this.y + rnd(2, this.h - 4), vx: -this.vx * 0.25, vy: rnd(-10, 10), life: 0.25, max: 0.25, col: '#cdd6e8', g: 0, size: 1 });
  }
  if (this.flyPow > 0.35) Cam.shake(this.flyPow * 1.2, 0.05);
  // thruster exhaust
  const R = this.face * (this.tilt || 0), fx = this.cx - Math.sin(R) * 14, fy = this.cy + Math.cos(R) * 14;
  if (Math.random() < 0.8) Parts.add({ x: fx + rnd(-1.5, 1.5), y: fy, vx: rnd(-15, 15) - this.vx * 0.3 - Math.sin(R) * 90, vy: Math.cos(R) * rnd(80, 140), life: 0.16, max: 0.16, col: Math.random() < 0.5 ? '#ffcf5a' : '#ff7a2a', g: 0, size: 1, glow: true });
  if (Math.random() < 0.25 + this.flyPow * 0.4) FX.smoke(fx, fy + 3, rnd(-8, 8) - this.vx * 0.15, rnd(15, 35), 1, 170);
  this.flySnd = (this.flySnd || 0) - dt; if (this.flySnd <= 0) { this.flySnd = 0.1; Audio2.noise(0.1, 0.035 + this.flyPow * 0.03, 'bandpass', 500 + this.flyPow * 500, 350); }
  this.flyBook(dt);
};
// the bookkeeping the hero layer (10b) does after each update
Player.prototype.flyBook = function (dt) {
  this.animT = (this.animT || 0) + dt; this.flipT = 0;
  if (this.aimT > 0 && !this.act && this.hurtT <= 0) this.faceAim();
  for (const f of HUSE.fx) f.t += dt; HUSE.fx = HUSE.fx.filter(f => f.t < f.life); HUSE.label = Math.max(0, HUSE.label - dt);
};
const _pUpdFly = Player.prototype.update;
Player.prototype.update = function (dt) {
  if (this.dead || G.cutscene || this.rope) { if (this.fly) this.endFly(); return _pUpdFly.call(this, dt); }
  if (!this.fly && !this.ground && this.coyote <= 0 && !this.wallDir && !this.act && this.repairT <= 0 && Input.hit('jump') && (!this.has('djump') || this.jumps >= 2) && this.en > 4) this.startFly();
  if (this.fly) return this.updateFly(dt);
  const vy0 = this.vy;
  _pUpdFly.call(this, dt);
  // falling from high after letting go of the flight: shock wave
  if (this.ground && this.fallFrom != null) { if (this.y - this.fallFrom > 80 && !this.dead) this.slam(Math.max(vy0, 300)); this.fallFrom = null; }
};
const _hurtFly = Player.prototype.hurt;
Player.prototype.hurt = function () { const r = _hurtFly.apply(this, arguments); if (r && this.fly) this.endFly(); return r; };

// pose in flight: hovering = tucked jump frame, fast = the dash lean; the body tilts with speed
const _heroPoseFly = heroPose;
heroPose = function (p) {
  if (p.fly && !p.dead && !p.act && !(p.hurtT > 0) && !p.rope && !p.lasering && !(p.aimT > 0)) {
    const s = Math.abs(p.vx) / FLY.boost;
    return { cell: s > 0.55 ? hcell('dash', 6) : hcell('jump', s > 0.2 ? 3 : 2) };
  }
  return _heroPoseFly(p);
};
let FLY_ROT = 0;
const _dhpFly = drawHeroPose;
drawHeroPose = function (ctx, pose, fx, fy, face, ph, o) {
  if (!FLY_ROT) return _dhpFly(ctx, pose, fx, fy, face, ph, o);
  const r = FLY_ROT, ch = 15;                                  // turn around the body centre, not the feet
  return _dhpFly(ctx, pose, fx - Math.sin(r) * ch, fy - ch + Math.cos(r) * ch, face, ph, Object.assign({}, o, { rot: ((o && o.rot) || 0) + r }));
};
function drawThrusters(ctx, p, cam) {
  const R = FLY_ROT, fx = p.cx - Math.sin(R) * 14 - cam.x, fy = p.cy + Math.cos(R) * 14 - cam.y;
  const dx = -Math.sin(R) - p.face * 0.25, dy = Math.cos(R), n = Math.hypot(dx, dy); const ux = dx / n, uy = dy / n;
  const len = 5 + 9 * (p.flyPow || 0) + (Math.abs(p.vx) > FLY.cruise ? 3 : 0) + Math.random() * 3;
  ctx.save(); ctx.lineCap = 'round';
  for (const [k, w, col] of [[1, 3, 'rgba(255,110,40,0.85)'], [0.7, 2, '#ffd27a'], [0.4, 1, '#fffbe8']]) {
    for (const off of [-2, 2]) { const ox = fx + Math.cos(R) * off, oy = fy + Math.sin(R) * off; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + ux * len * k, oy + uy * len * k); ctx.stroke(); }
  }
  ctx.restore(); ctx.lineWidth = 1;
}
const _drawPFly = ART.drawPlayer;
ART.drawPlayer = function (ctx, p, cam) {
  let lean = 0;
  if (p.fly && !p.dead) lean = clamp((p.vx * p.face) / FLY.boost * 0.5 - p.vy / 900, -0.3, 0.6);
  p.tilt = (p.tilt || 0) + (lean - (p.tilt || 0)) * 0.18; if (Math.abs(p.tilt) < 0.005) p.tilt = 0;
  FLY_ROT = p.face * p.tilt;
  try { if (p.fly && !p.dead) drawThrusters(ctx, p, cam); _drawPFly(ctx, p, cam); } finally { FLY_ROT = 0; }
};
const _plLightFly = ART.playerLight;
ART.playerLight = function (ctx, p, cam) {
  const b = p.laser; p.laser = null;
  try { _plLightFly(ctx, p, cam); } finally { p.laser = b; }
  if (p.lasering && b && !p.dead) drawLaserBeam(ctx, p, cam);
  if (p.fly && !p.dead) { const R = p.face * (p.tilt || 0); glowDot(ctx, p.cx - Math.sin(R) * 16 - cam.x, p.cy + Math.cos(R) * 16 - cam.y, 18, '255,160,60', 0.5 + 0.3 * (p.flyPow || 0)); }
  RUBBLE.light(ctx, cam);
};

// ---------------- hooks ----------------
const _drawWorldSar = FX.drawWorld;
FX.drawWorld = function (ctx, cam) {
  RUBBLE.draw(ctx, cam);
  const p = G.player;
  if (p && p.lasering && p.laser) { ctx.strokeStyle = 'rgba(255,40,40,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.laser.x - cam.x, p.laser.y - cam.y); ctx.lineTo(p.laser.x2 - cam.x, p.laser.y2 - cam.y); ctx.stroke(); }
  return _drawWorldSar.call(this, ctx, cam);
};
const _gUpdSar = G.update;
G.update = function (dt) { _gUpdSar.call(this, dt); if (!this.ending) RUBBLE.update(dt); };
const _gStartSar = G.start;
G.start = function (wi, li) {
  RUBBLE.list = []; RUBBLE.shocks = []; RUBBLE.burns = [];
  const r = _gStartSar.call(this, wi, li);
  if (Save.data && !Save.data.flyHint) { Save.data.flyHint = 1; G.later(2, () => G.toast(L({ fr: 'NOUVEAU : 3 appuis sur Saut pour voler', en: 'NEW: press Jump 3 times to fly' }), '#9ef')); }
  return r;
};

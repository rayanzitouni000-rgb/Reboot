// ============================================================
// New monster types: Roller (rolling bomb), Leaper (pouncing scrap-frog), Sniper (laser sight
// then a fast shot) and Swarm (small diving drones in packs). Every world mixes them in.
// ============================================================
Object.assign(ENEMY_STATS, {
  roller: { hp: 16, dmg: 22, w: 12, h: 12, drop: [['scrap', 2]], score: 70 },
  leaper: { hp: 26, dmg: 12, w: 14, h: 12, drop: [['scrap', 3]], score: 80 },
  sniper: { hp: 24, dmg: 16, w: 12, h: 20, drop: [['scrap', 3]], score: 100 },
  swarm: { hp: 8, dmg: 7, w: 8, h: 6, drop: [['scrap', 1]], score: 30 }
});
const EXTRA_ENEMIES = [
  ['roller', 'leaper', 'swarm'],            // scrapyard
  ['roller', 'sniper', 'leaper'],           // factory
  ['swarm', 'sniper', 'leaper', 'roller'],  // city
  ['leaper', 'swarm', 'sniper'],            // forest
  ['roller', 'sniper', 'swarm'],            // frozen complex
  ['roller', 'swarm', 'leaper'],            // reactor
  ['swarm', 'sniper', 'roller'],            // sky fortress
  ['roller', 'leaper', 'sniper', 'swarm']   // core
];
const MON_PAL = [
  { a: '#8a5a3a', b: '#5a3a24', c: '#c08a58' }, { a: '#6a6e78', b: '#3c3f46', c: '#a0a6b0' }, { a: '#4a5a7a', b: '#2a3448', c: '#7a90b8' }, { a: '#4a6a3a', b: '#2a3e22', c: '#7aa05a' },
  { a: '#6a8aa8', b: '#3a5068', c: '#b0d0ea' }, { a: '#7a4a3a', b: '#4a2a22', c: '#c07050' }, { a: '#6a6a90', b: '#3a3a58', c: '#a8a8d0' }, { a: '#5a4a7a', b: '#33284a', c: '#9a80c8' }
];
const OUT = '#0b0d12';
function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

class Roller extends Enemy {
  constructor(x, y, o) { super('roller', x, y, o); this.metal = '#6a6a70'; this.rot = 0; this.fuse = 0; }
  update(dt) {
    super.update(dt); const p = G.player; if (this.fuse > 0) { this.fuse -= dt; this.vx *= 0.9; this.physics(dt); if (this.fuse <= 0) this.explode(); return; }
    if (this.state === 'patrol') { this.vx = lerp(this.vx, this.face * 40, dt * 3); if (this.seePlayer(150, 40)) { this.state = 'charge'; this.alert = 1; Audio2.tone('square', 600, 900, 0.1, 0.04); } }
    else { this.face = sign(p.cx - this.cx) || this.face; this.vx = lerp(this.vx, this.face * 170, dt * 2.5); if (Math.abs(p.cx - this.cx) < 18 && Math.abs(p.cy - this.cy) < 24) this.arm(); }
    if (this.ground && this.hitX) { this.face *= -1; this.vx = this.face * 40; }
    if (this.ground && this.edgeAhead() && this.state === 'patrol') { this.face *= -1; }
    this.rot += this.vx * dt / 6; this.physics(dt);
  }
  arm() { if (this.fuse > 0) return; this.fuse = 0.45; Audio2.tone('square', 1200, 1200, 0.3, 0.05); }
  explode() { if (this.exploded) return; this.exploded = true; this.dead = true; const R = 32; FX.blast(this.cx, this.y + this.h, 0.7); const p = G.player; if (!p.dead && dist(p.cx, p.cy, this.cx, this.cy) < R + 8) p.hurt(this.dmg, this.cx); G._hitGun = 'blast'; for (const e of G.ents) if (e !== this && e.hittable && !e.dead && dist(e.cx, e.cy, this.cx, this.cy) < R + e.w / 2) e.hurt(30, sign(e.cx - this.cx) || 1, 'blast'); G._hitGun = null; G.crater(this.cx, this.y + this.h, 22); }
  kill() { super.kill(); this.explode(); }
  contact() {}
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), P = MON_PAL[G.lv.world]; const fl = this.flash > 0 || (this.fuse > 0 && Math.floor(this.fuse * 20) % 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + 12, 12, 1);
    pDisc(ctx, x + 6, y + 6, 6, OUT); pDisc(ctx, x + 6, y + 6, 5, fl ? '#ffffff' : P.b); pDisc(ctx, x + 5, y + 5, 4, fl ? '#ffffff' : P.a);
    for (let k = 0; k < 4; k++) { const a = this.rot + k * Math.PI / 2; px(ctx, x + 6 + Math.cos(a) * 4 - 0.5, y + 6 + Math.sin(a) * 4 - 0.5, 1, 1, P.c); }
    px(ctx, x + 5, y - 1, 2, 2, OUT); px(ctx, x + 5, y - 1, 1, 1, this.fuse > 0 || this.state !== 'patrol' ? '#ff4a3a' : '#ffb03a');
    px(ctx, x + 5, y + 5, 2, 2, '#1a1a1a'); px(ctx, x + 5, y + 5, 1, 1, this.state === 'patrol' ? '#ffb03a' : '#ff3a2a');
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y - cam.y, this.fuse > 0 ? 18 : 7, '255,80,50', this.fuse > 0 ? 0.7 : 0.4); }
}

class Leaper extends Enemy {
  constructor(x, y, o) { super('leaper', x, y, o); this.metal = '#6a7060'; this.jumpT = 0.8 + Math.random(); this.crouch = 0; }
  update(dt) {
    super.update(dt); const p = G.player; this.jumpT -= dt;
    if (this.ground) { this.vx *= 0.8; if (this.seePlayer(170, 80)) { this.face = sign(p.cx - this.cx) || this.face; this.alert = 1; if (this.jumpT < 0.25) this.crouch = 1; if (this.jumpT <= 0) { const dx = clamp(p.cx - this.cx, -140, 140); this.vy = -260 - Math.random() * 60; this.vx = dx * 1.3; this.jumpT = 1.1 + Math.random() * 0.6; this.crouch = 0; Audio2.noise(0.08, 0.06, 'bandpass', 900); } } else if (this.jumpT <= 0) { this.vy = -150; this.vx = this.face * 40; this.jumpT = 1.6 + Math.random(); if (this.edgeAhead()) this.face *= -1; } }
    this.physics(dt); this.contact();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), P = MON_PAL[G.lv.world], f = this.face; const fl = this.flash > 0; const air = !this.ground; const cr = this.crouch ? 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; if (!air) ctx.fillRect(x, y + 12, 14, 1);
    const B = fl ? '#fff' : P.a, D = fl ? '#fff' : P.b, Hh = fl ? '#fff' : P.c;
    // legs
    if (air) { px(ctx, x + 1, y + 8, 4, 3, OUT); px(ctx, x + 9, y + 8, 4, 3, OUT); px(ctx, x + 2, y + 9, 2, 1, D); px(ctx, x + 10, y + 9, 2, 1, D); }
    else { px(ctx, x, y + 9, 5, 3, OUT); px(ctx, x + 9, y + 9, 5, 3, OUT); px(ctx, x + 1, y + 10, 3, 1, D); px(ctx, x + 10, y + 10, 3, 1, D); }
    px(ctx, x + 1, y + 2 + cr, 12, 8 - cr, OUT); px(ctx, x + 2, y + 3 + cr, 10, 6 - cr, B); px(ctx, x + 2, y + 3 + cr, 10, 1, Hh); px(ctx, x + 2, y + 8, 10, 1, D);
    const ex = f > 0 ? x + 8 : x + 2; px(ctx, ex, y + cr, 4, 4, OUT); px(ctx, ex + 1, y + 1 + cr, 2, 2, '#ffe04a'); px(ctx, ex + (f > 0 ? 2 : 1), y + 1 + cr, 1, 1, '#1a1a1a');
    px(ctx, f > 0 ? x + 12 : x - 1, y + 6, 3, 1, OUT);
  }
  light(ctx, cam) { const ex = this.face > 0 ? this.x + 10 : this.x + 4; glowDot(ctx, ex - cam.x, this.y + 2 - cam.y, 6, '255,220,80', 0.5); }
}

class Sniper extends Enemy {
  constructor(x, y, o) { super('sniper', x, y, o); this.metal = '#5a5a6a'; this.aimT = 0; this.cd = 1 + Math.random(); this.lock = null; }
  update(dt) {
    super.update(dt); const p = G.player; this.cd -= dt; this.vx *= 0.8;
    if (this.seePlayer(260, 130) && !p.dead) {
      this.face = sign(p.cx - this.cx) || this.face; this.alert = 1;
      if (this.cd <= 0) { this.aimT += dt; if (this.aimT < 0.85) this.lock = { x: p.cx, y: p.cy }; if (this.aimT === dt) Audio2.tone('sine', 1500, 1500, 0.12, 0.03); if (this.aimT > 1.05) this.fire(); }
    } else { this.aimT = 0; this.lock = null; }
    this.physics(dt); this.contact();
  }
  muzzle() { return { x: this.cx + this.face * 8, y: this.y + 6 }; }
  fire() { const m = this.muzzle(), t = this.lock; const a = Math.atan2(t.y - m.y, t.x - m.x); G.bullets.push({ x: m.x - 2, y: m.y - 1, w: 4, h: 2, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: this.dmg, life: 1.2, col: '#ff5a5a' }); FX.muzzle('pistol', m.x, m.y, Math.cos(a), Math.sin(a)); Audio2.sfx('laser'); this.aimT = 0; this.cd = 1.6 + Math.random() * 0.8; this.lock = null; }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), P = MON_PAL[G.lv.world], f = this.face, fl = this.flash > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 1, y + 20, 14, 1);
    const B = fl ? '#fff' : P.a, D = fl ? '#fff' : P.b, Hh = fl ? '#fff' : P.c;
    px(ctx, x + 2, y + 12, 3, 8, OUT); px(ctx, x + 7, y + 12, 3, 8, OUT); px(ctx, x + 3, y + 13, 1, 6, D); px(ctx, x + 8, y + 13, 1, 6, D); px(ctx, x + 1, y + 19, 4, 1, OUT); px(ctx, x + 7, y + 19, 4, 1, OUT);
    px(ctx, x + 1, y + 5, 10, 8, OUT); px(ctx, x + 2, y + 6, 8, 6, B); px(ctx, x + 2, y + 6, 8, 1, Hh); px(ctx, x + 2, y + 11, 8, 1, D);
    px(ctx, x + 3, y, 6, 6, OUT); px(ctx, x + 4, y + 1, 4, 4, D); px(ctx, f > 0 ? x + 6 : x + 4, y + 2, 2, 2, '#ff3a3a');
    // long rifle
    const gx = f > 0 ? x + 6 : x - 10; px(ctx, gx, y + 7, 16, 3, OUT); px(ctx, gx + 1, y + 8, 14, 1, '#4a4e58'); px(ctx, f > 0 ? gx + 12 : gx + 1, y + 6, 3, 1, OUT);
  }
  light(ctx, cam) {
    glowDot(ctx, this.cx + this.face * 2 - cam.x, this.y + 3 - cam.y, 6, '255,60,60', 0.6);
    if (this.lock && this.aimT > 0) { const m = this.muzzle(); const k = Math.min(1, this.aimT / 0.85); const blink = this.aimT > 0.85 && Math.floor(this.aimT * 30) % 2; ctx.strokeStyle = 'rgba(255,40,40,' + (blink ? 0.9 : 0.25 + k * 0.45) + ')'; ctx.lineWidth = blink ? 1.4 : 0.8; ctx.beginPath(); ctx.moveTo(m.x - cam.x, m.y - cam.y); const dx = this.lock.x - m.x, dy = this.lock.y - m.y, n = Math.hypot(dx, dy) || 1; ctx.lineTo(m.x + dx / n * 300 - cam.x, m.y + dy / n * 300 - cam.y); ctx.stroke(); ctx.lineWidth = 1; glowDot(ctx, this.lock.x - cam.x, this.lock.y - cam.y, 6, '255,60,60', 0.5 * k); }
  }
}

class Swarm extends Enemy {
  constructor(x, y, o) { super('swarm', x, y, o); this.flying = true; this.y = y; this.home.y = y; this.ph = Math.random() * 6; this.metal = '#5a6670'; this.dive = 0; }
  update(dt) {
    super.update(dt); const p = G.player; this.ph += dt;
    let tx = this.home.x + Math.sin(this.ph * 1.3) * 20, ty = this.home.y + Math.cos(this.ph * 2.1) * 8;
    if (this.seePlayer(170, 120) && !p.dead) { this.alert = 1; this.dive -= dt; if (this.dive <= 0) { this.dive = 1.6 + Math.random(); this.diveT = 0.7; } }
    if (this.diveT > 0) { this.diveT -= dt; tx = p.cx + Math.sin(this.ph * 6) * 6; ty = p.cy; }
    else if (this.alert) { tx = p.cx + Math.cos(this.ph * 1.7) * 50; ty = p.y - 30 + Math.sin(this.ph * 2.3) * 12; }
    const sp = this.diveT > 0 ? 7 : 3; this.vx = lerp(this.vx, (tx - this.cx) * sp, dt * 4); this.vy = lerp(this.vy, (ty - this.cy) * sp, dt * 4);
    this.x += this.vx * dt; this.y += this.vy * dt; this.face = sign(this.vx) || this.face; this.contact();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), P = MON_PAL[G.lv.world], fl = this.flash > 0; const wing = Math.sin(this.t * 40) > 0;
    px(ctx, x + 1, y + 1, 6, 5, OUT); px(ctx, x + 2, y + 2, 4, 3, fl ? '#fff' : P.a); px(ctx, x + 2, y + 2, 4, 1, fl ? '#fff' : P.c);
    px(ctx, this.face > 0 ? x + 5 : x + 2, y + 3, 1, 1, '#ff4a3a');
    ctx.fillStyle = 'rgba(210,230,240,0.6)'; if (wing) { ctx.fillRect(x - 2, y, 4, 1); ctx.fillRect(x + 6, y, 4, 1); } else { ctx.fillRect(x - 1, y + 2, 3, 1); ctx.fillRect(x + 6, y + 2, 3, 1); }
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 5, '255,80,60', 0.45); }
}
const _spawnMon = spawnEntity;
spawnEntity = function (e) {
  const x = e.tx * TS, y = e.ty * TS;
  switch (e.t) {
    case 'roller': return new Roller(x, y, e);
    case 'leaper': return new Leaper(x, y, e);
    case 'sniper': return new Sniper(x, y, e);
    case 'swarm': return new Swarm(x, y, e);
  }
  return _spawnMon(e);
};

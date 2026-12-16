// ============================================================
// bosses
// ============================================================
class Boss extends Ent {
  constructor(e, w, h) {
    const floor = 14 * TS; super('boss', e.tx * TS - w / 2, floor - h, w, h);
    this.id = e.id; this.def = BOSSES[e.id]; this.ax = e.ax * TS; this.aw = e.aw * TS; this.floor = floor;
    const ng = Save.data.ng ? 1.5 : 1; this.maxHp = this.hp = Math.round(this.def.hp * ng);
    this.awake = false; this.hittable = false; this.enemy = false; this.state = 'sleep'; this.st = 0; this.flash = 0; this.phase2 = false; this.face = -1; this.dying = 0; this.mult = 1;
    this.dmg = Math.round((14 + G.lv.world * 2) * (Save.data.ng ? 1.3 : 1)); G.boss = this;
  }
  wake() { if (this.awake) return; this.awake = true; this.hittable = true; this.state = 'intro'; this.st = 0; G.lv.camLock = { x: this.ax }; Audio2.playMusic('boss'); Audio2.sfx('roar'); Cam.shake(4, 0.6); G.bossStartDmg = G.damage; }
  get arenaL() { return this.ax + 8; } get arenaR() { return this.ax + this.aw - 8; }
  hurt(d, dir, kind) {
    if (!this.awake || this.dying) return;
    d *= this.mult; if (d <= 0.5) { Audio2.sfx('clank'); Parts.spark(this.cx, this.cy, 4, '#cfe8ff'); return; }
    this.hp -= d; this.flash = 0.1; Audio2.sfx('hit'); Parts.spark(this.cx + rnd(-8, 8), this.cy + rnd(-8, 8), 6, '#ffd27a'); Parts.text(this.cx + rnd(-10, 10), this.y, Math.round(d) + '', '#ffe9a0');
    if (!this.phase2 && this.hp < this.maxHp * 0.5) { this.phase2 = true; Audio2.sfx('roar'); Cam.shake(4, 0.5); }
    if (this.hp <= 0) { this.hp = 0; this.dying = 0.01; this.hittable = false; G.bullets.length = 0; for (const e of G.ents) if (e.enemy && !e.dead) e.kill(); }
  }
  touch(box, dmg) { const p = G.player; if (!p.dead && overlap(box || this, p)) p.hurt(dmg || this.dmg, (box || this).x + (box || this).w / 2); }
  bullet(x, y, vx, vy, o) { G.bullets.push(Object.assign({ x: x - 3, y: y - 3, w: 6, h: 6, vx, vy, dmg: this.dmg, life: 4, col: '#ff6a4a' }, o || {})); }
  ring(n, sp, o) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + this.t; this.bullet(this.cx, this.cy, Math.cos(a) * sp, Math.sin(a) * sp, o); } }
  aimAt(sp, o, spread, n) { const p = G.player; const a0 = Math.atan2(p.cy - this.cy, p.cx - this.cx); n = n || 1; for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0); this.bullet(this.cx, this.cy, Math.cos(a) * sp, Math.sin(a) * sp, o); } }
  warn(x, y, w, h, t, col) { G.warnings.push({ x, y, w, h, t, max: t, col: col || '255,70,70' }); }
  update(dt) {
    this.t += dt; this.st += dt; this.flash = Math.max(0, this.flash - dt);
    if (!this.awake) return;
    if (this.dying) {
      this.dying += dt; if (Math.random() < 0.4) { Parts.spark(this.x + rnd(0, this.w), this.y + rnd(0, this.h), 10, '#ffb050'); Parts.smoke(this.x + rnd(0, this.w), this.y + rnd(0, this.h), 2); Audio2.sfx('boom'); Cam.shake(3, 0.2); }
      if (this.dying > 2.2 && !this.done) { this.done = true; this.dead = true; Audio2.sfx('bigboom'); Cam.shake(8, 0.8); G.flash = 0.4; Parts.debris(this.cx, this.cy, 50, '#8a8a90'); Parts.spark(this.cx, this.cy, 60, '#ffd27a', 260); dropLoot(this.cx, this.cy, [['scrap', 25], ['quantum', this.id === 'omega' ? 0 : 1], [G.lv.wd.mats[G.lv.wd.mats.length - 1], 4], [G.lv.wd.mats[G.lv.wd.mats.length - 2], 6]]); G.bossDefeated(this); }
      return;
    }
    if (this.state === 'intro') { if (this.st > 1.6) this.next(); return; }
    this.ai(dt); if (!this.usesOwnLater) this.runLater(dt);
  }
  next() { this.state = 'idle'; this.st = 0; }
  later(t, fn) { (this.q = this.q || []).push({ t, fn }); }
  runLater(dt) { if (!this.q) return; for (const q of this.q) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; q.fn(); } } this.q = this.q.filter(q => !q.done); }
}

// 1 ------------------------------------------------ Compactor
class Compactor extends Boss {
  constructor(e) { super(e, 56, 44); this.vx = 0; this.vy = 0; this.mult = 0.35; this.jumps = 0; }
  next() { const r = Math.random(); this.st = 0; this.mult = 0.35; this.state = r < 0.45 ? 'slide' : 'crouch'; this.jumps = this.phase2 ? 2 : 1; this.face = sign(G.player.cx - this.cx) || -1; }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.35 : 1;
    switch (this.state) {
      case 'idle': if (this.st > 0.8 / sp) this.next(); break;
      case 'slide': this.vx = this.face * 120 * sp; if (this.st > 0.3) this.touch(); if ((this.face < 0 && this.x < this.arenaL) || (this.face > 0 && this.x + this.w > this.arenaR)) { this.vx = 0; Cam.shake(3, 0.2); Audio2.sfx('press'); this.state = 'stun'; this.st = 0; this.mult = 1.6; for (let i = 0; i < 3; i++) this.rock(); } break;
      case 'crouch': this.vx = 0; if (this.st > 0.5 / sp) { this.state = 'air'; this.st = 0; this.vy = -430; this.tx = clamp(p.cx, this.arenaL + 30, this.arenaR - 30); } break;
      case 'air': this.vx = clamp((this.tx - this.cx) * 2.5, -200, 200); if (this.y + this.h >= this.floor && this.st > 0.2) {
        this.y = this.floor - this.h; this.vy = 0; this.vx = 0; Cam.shake(5, 0.35); Audio2.sfx('press'); Parts.dust(this.cx, this.floor, 16);
        for (const d of [-1, 1]) this.bullet(this.cx + d * 30, this.floor - 8, d * (140 * sp), 0, { w: 12, h: 8, col: '#ffcf6a', wave: true });
        this.rock(); this.jumps--; if (this.jumps > 0) { this.state = 'crouch'; this.st = 0.2; } else { this.state = 'stun'; this.st = 0; this.mult = 1.6; }
      } else this.touch(); break;
      case 'stun': if (this.st > (this.phase2 ? 1.2 : 1.6)) { this.mult = 0.35; this.state = 'idle'; this.st = 0; } break;
    }
    this.vy = Math.min(this.vy + GRAV * dt, 600); this.y += this.vy * dt; this.x += this.vx * dt;
    if (this.y + this.h > this.floor) { this.y = this.floor - this.h; if (this.vy > 0) this.vy = 0; }
    this.x = clamp(this.x, this.arenaL - 4, this.arenaR - this.w + 4);
    if (this.state !== 'stun') this.touch({ x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 6 }, this.dmg);
  }
  rock() { const x = rnd(this.arenaL + 10, this.arenaR - 10); this.warn(x - 6, TS, 12, this.floor - TS, 0.7); this.later(0.7, () => { if (!this.dead && G.boss === this) this.bullet(x, TS + 4, 0, 60, { w: 12, h: 12, col: '#8a7a6a', grav: 600, rock: true, life: 3 }); }); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0; const sq = this.state === 'crouch' ? 4 : 0;
    const m = fl ? '#fff' : '#6a5a4c', d = '#2e2620', h = '#a08a70';
    R_(ctx, x, y + sq, 56, 44 - sq, m); R_(ctx, x + 2, y + 2 + sq, 52, 5, h); R_(ctx, x, y + 38, 56, 6, d);
    for (let i = 0; i < 5; i++) R_(ctx, x + 4 + i * 11, y + 30, 6, 6, i % 2 ? '#e0a020' : '#222');
    // jaws
    R_(ctx, x + 6, y + 12 + sq, 44, 12, '#1a1410'); for (let i = 0; i < 7; i++) { R_(ctx, x + 8 + i * 6, y + 12 + sq, 3, 4, '#c8c0b0'); R_(ctx, x + 10 + i * 6, y + 20 + sq, 3, 4, '#c8c0b0'); }
    // eyes
    const ex = this.face > 0 ? 34 : 10; R_(ctx, x + ex, y + 8 + sq, 12, 3, '#1a0a0a'); R_(ctx, x + ex + 2, y + 8 + sq, 8, 2, this.state === 'stun' ? '#ffcc33' : '#ff3a2a');
    // core hatch
    if (this.state === 'stun') { R_(ctx, x + 20, y - 6, 16, 7, '#3a3028'); R_(ctx, x + 23, y - 5, 10, 5, Math.sin(this.t * 20) > 0 ? '#6ff0ff' : '#bff'); }
    // treads
    for (let i = 0; i < 7; i++) R_(ctx, x + 2 + ((i * 8 + Math.floor(this.x)) % 56), y + 40, 3, 3, '#4a4038');
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x + (this.face > 0 ? 12 : -12), this.y + 10 - cam.y, 14, '255,60,40', 0.5); if (this.state === 'stun') glowDot(ctx, this.cx - cam.x, this.y - 3 - cam.y, 20, '110,240,255', 0.7); }
}

// 2 ------------------------------------------------ Industrial Guardian
class Guardian extends Boss {
  constructor(e) { super(e, 34, 52); this.vx = 0; this.vy = 0; this.convT = 0; }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.4 ? 'walk' : r < 0.7 ? 'pistons' : 'charge'; this.face = sign(G.player.cx - this.cx) || -1; this.mult = 1; this.hits = 0; }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.3 : 1;
    this.convT += dt; if (this.convT > (this.phase2 ? 4 : 6)) { this.convT = 0; this.flipConveyor(); }
    switch (this.state) {
      case 'idle': if (this.st > 0.7) this.next(); break;
      case 'walk': this.face = sign(p.cx - this.cx) || this.face; this.vx = this.face * 55 * sp; if (Math.abs(p.cx - this.cx) < 44 || this.st > 2.5) { this.state = 'windup'; this.st = 0; this.vx = 0; } break;
      case 'windup': if (this.st > 0.55 / sp) { this.state = 'slam'; this.st = 0; const hx = this.face > 0 ? this.x + this.w : this.x - 40; this.touch({ x: hx, y: this.floor - 40, w: 40, h: 40 }, this.dmg * 1.3); Cam.shake(5, 0.3); Audio2.sfx('press'); Parts.dust(hx + 20, this.floor, 12); this.bullet(hx + 20, this.floor - 8, this.face * 170 * sp, 0, { w: 12, h: 8, col: '#ffcf6a', wave: true }); if (this.phase2) this.bullet(hx + 20, this.floor - 8, -this.face * 170, 0, { w: 12, h: 8, col: '#ffcf6a', wave: true }); } break;
      case 'slam': this.mult = 1.6; if (this.st > 1.0) { this.mult = 1; this.state = 'idle'; this.st = 0; } break;
      case 'pistons': this.vx = 0; if (this.st < 0.05) { const n = this.phase2 ? 5 : 4; const gap = rndi(0, n - 1); for (let i = 0; i < n + 1; i++) { if (i === gap) continue; const x = this.arenaL + (i + 0.5) * (this.arenaR - this.arenaL) / (n + 1); this.warn(x - 12, TS, 24, this.floor - TS, 0.9, '255,170,60'); this.later(0.9, () => { this.bullet(x, TS + 6, 0, 420, { w: 24, h: 14, col: '#9aa0ac', life: 1, piston: true }); Audio2.sfx('press'); }); } } if (this.st > 1.8) { this.state = 'idle'; this.st = 0; } break;
      case 'charge': if (this.st < 0.6) { this.vx = 0; this.face = sign(p.cx - this.cx) || this.face; } else { this.vx = this.face * 230 * sp; if ((this.face < 0 && this.x <= this.arenaL) || (this.face > 0 && this.x + this.w >= this.arenaR)) { this.vx = 0; Cam.shake(4, 0.3); Audio2.sfx('press'); this.state = 'slam'; this.st = 0; } } break;
    }
    // conveyor pushes boss slightly
    this.x += this.vx * dt; this.x = clamp(this.x, this.arenaL, this.arenaR - this.w);
    this.touch({ x: this.x + 3, y: this.y + 4, w: this.w - 6, h: this.h - 4 });
  }
  flipConveyor() { const lv = G.lv; const tx0 = Math.floor(this.ax / TS), tx1 = Math.floor((this.ax + this.aw) / TS); for (let x = tx0; x < tx1; x++) { const t = lv.t(x, 14); if (t === TILE.CONVR) lv.setT(x, 14, TILE.CONVL); else if (t === TILE.CONVL) lv.setT(x, 14, TILE.CONVR); } Audio2.sfx('door'); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0; const f = this.face;
    const m = fl ? '#fff' : '#5a5e68', d = '#26282e', h = '#9aa0ac', acc = '#f0a030';
    const step = Math.abs(this.vx) > 5 ? Math.round(Math.sin(this.t * 10) * 2) : 0;
    R_(ctx, x + 5, y + 38, 8, 14 - Math.max(0, step), d); R_(ctx, x + 21, y + 38, 8, 14 - Math.max(0, -step), d);
    R_(ctx, x + 2, y + 14, 30, 26, m); R_(ctx, x + 3, y + 15, 28, 4, h); R_(ctx, x + 10, y + 22, 14, 10, d); R_(ctx, x + 13, y + 24, 8, 6, acc);
    R_(ctx, x + 9, y + 2, 16, 13, m); R_(ctx, x + 11, y + 6, 12, 4, '#120a0a'); R_(ctx, f > 0 ? x + 18 : x + 12, y + 6, 4, 3, '#ff3a2a');
    // hammer arm
    const up = this.state === 'windup'; const hx = f > 0 ? x + 30 : x - 14; const hy = up ? y - 6 : (this.state === 'slam' && this.st < 0.4 ? y + 34 : y + 18);
    R_(ctx, f > 0 ? x + 30 : x - 2, y + 16, 6, 8, h); R_(ctx, hx, hy, 18, 14, '#4a4e56'); R_(ctx, hx, hy, 18, 3, h); R_(ctx, hx + 2, hy + 5, 14, 3, acc);
    R_(ctx, f > 0 ? x - 4 : x + 32, y + 16, 6, 18, h);
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 27 - cam.y, 18, '255,170,60', 0.5); glowDot(ctx, this.cx - cam.x + this.face * 3, this.y + 8 - cam.y, 8, '255,60,40', 0.6); }
}

// 3 ------------------------------------------------ Sentinel
class Sentinel extends Boss {
  constructor(e) { super(e, 40, 40); this.y = 70; this.hx = this.x; this.hy = 70; this.ang = Math.PI / 2; this.beam = 0; }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.3 ? 'laser' : r < 0.5 ? 'drones' : r < 0.75 ? 'barrage' : 'dive'; if (this.state === 'drones' && G.ents.filter(e => e.type === 'drone' && !e.dead).length >= 3) this.state = 'barrage'; }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.3 : 1;
    let tx = this.hx, ty = this.hy;
    switch (this.state) {
      case 'idle': tx = clamp(p.cx - 20 + Math.sin(this.t) * 80, this.arenaL + 20, this.arenaR - 60); ty = 60 + Math.sin(this.t * 2) * 12; if (this.st > 1.1 / sp) this.next(); break;
      case 'laser': {
        tx = (this.arenaL + this.arenaR) / 2 - 20; ty = 50;
        const a0 = this.side = this.side || (Math.random() < 0.5 ? 1 : -1);
        if (this.st < 0.9) { this.ang = Math.PI / 2 + a0 * 1.1; this.beam = 0.3; }
        else if (this.st < 0.9 + 1.8 / sp) { this.ang = Math.PI / 2 + a0 * 1.1 - a0 * 2.2 * ((this.st - 0.9) / (1.8 / sp)); this.beam = 1; this.checkBeam(); if (Math.random() < 0.5) Audio2.sfx('zap'); }
        else { this.beam = 0; this.side = 0; this.state = 'idle'; this.st = 0; }
        break;
      }
      case 'drones': if (this.st > 0.4 && !this.spawned) { this.spawned = true; for (let i = 0; i < 2; i++) { const d = new Drone(this.cx + (i ? 20 : -20), this.cy, {}); d.alert = 2; d.home = { x: d.x, y: 80 }; G.ents.push(d); } Audio2.sfx('roar'); } if (this.st > 1) { this.spawned = false; this.state = 'idle'; this.st = 0; } break;
      case 'barrage': if (this.st > 0.4 && !this.fired) { this.fired = true; this.aimAt(150 * sp, { col: '#ff5aa0' }, 1.2, this.phase2 ? 7 : 5); Audio2.sfx('eshoot'); } if (this.st > 0.9 && this.fired && this.phase2 && !this.fired2) { this.fired2 = true; this.aimAt(150, { col: '#ff5aa0' }, 1.0, 6); } if (this.st > 1.4) { this.fired = this.fired2 = false; this.state = 'idle'; this.st = 0; } break;
      case 'dive': if (this.st < 0.6) { this.dx = p.cx - 20; this.dy = this.floor - 44; } else if (this.st < 1.1) { tx = this.dx; ty = this.dy; this.fast = true; } else if (this.st < 1.8) { ty = this.floor - 44; tx = this.x; this.fast = false; } else { this.state = 'idle'; this.st = 0; } break;
    }
    const k = this.fast ? 6 : 2.5; this.x = lerp(this.x, tx, Math.min(1, dt * k)); this.y = lerp(this.y, ty, Math.min(1, dt * k));
    this.touch({ x: this.x + 6, y: this.y + 6, w: 28, h: 28 });
  }
  checkBeam() {
    const p = G.player; const ox = this.cx, oy = this.cy; const dx = Math.cos(this.ang), dy = Math.sin(this.ang);
    const t = (p.cx - ox) * dx + (p.cy - oy) * dy; if (t < 0) return; const px = ox + dx * t, py = oy + dy * t;
    if (Math.hypot(p.cx - px, p.cy - py) < 9) p.hurt(this.dmg, px);
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0;
    if (this.beam) { const ox = x + 20, oy = y + 20; ctx.strokeStyle = this.beam < 1 ? 'rgba(255,80,160,0.4)' : '#ff5aa0'; ctx.lineWidth = this.beam < 1 ? 1 : 5; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(this.ang) * 400, oy + Math.sin(this.ang) * 400); ctx.stroke(); if (this.beam >= 1) { ctx.strokeStyle = '#ffe0f0'; ctx.lineWidth = 2; ctx.stroke(); } }
    ctx.beginPath(); ctx.arc(x + 20, y + 20, 18, 0, Math.PI * 2); ctx.fillStyle = fl ? '#fff' : '#3c4660'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y + 20, 13, 0, Math.PI * 2); ctx.fillStyle = '#12182a'; ctx.fill();
    const p = G.player; const a = Math.atan2(p.cy - this.cy, p.cx - this.cx);
    ctx.beginPath(); ctx.arc(x + 20 + Math.cos(a) * 5, y + 20 + Math.sin(a) * 5, 6, 0, Math.PI * 2); ctx.fillStyle = this.phase2 ? '#ff3a6a' : '#ff5aa0'; ctx.fill();
    R_(ctx, x + 20 + Math.cos(a) * 5 - 1, y + 20 + Math.sin(a) * 5 - 2, 2, 2, '#fff');
    for (let i = 0; i < 4; i++) { const b = this.t * 2 + i * Math.PI / 2; R_(ctx, x + 20 + Math.cos(b) * 22 - 3, y + 20 + Math.sin(b) * 22 - 3, 6, 6, '#7c8cb0'); }
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 34, '255,90,160', 0.5); }
}

// 4 ------------------------------------------------ Vegetal Colossus
class Colossus extends Boss {
  constructor(e) { super(e, 70, 190); this.x = this.ax + this.aw - 78; this.y = this.floor - 190; this.open = false; this.core = { x: 0, y: 0, w: 22, h: 22 }; this.mult = 0; }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.35 ? 'vines' : r < 0.6 ? 'spores' : r < 0.8 ? 'sweep' : 'open'; }
  hurt(d, dir, kind) { // only core
    const p = G.player; const c = this.core; const hb = kind === 'melee' ? p.meleeBox() : null;
    if (!this.open) { super.hurt(0); return; }
    if (kind === 'melee' && hb && !overlap(hb, c)) { super.hurt(0); return; }
    this.mult = 1.0; super.hurt(d, dir, kind); this.mult = 0;
  }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.3 : 1;
    this.core.x = this.x + 2; this.core.y = this.y + 64;
    switch (this.state) {
      case 'idle': if (this.st > 0.9 / sp) this.next(); break;
      case 'vines': if (this.st < 0.05) { const n = this.phase2 ? 5 : 3; for (let i = 0; i < n; i++) { const x = i === 0 ? p.cx : rnd(this.arenaL + 10, this.x - 10); this.warn(x - 7, this.floor - 60, 14, 60, 0.75, '200,255,100'); this.later(0.75, () => { G.bullets.push({ x: x - 7, y: this.floor - 60, w: 14, h: 60, vx: 0, vy: 0, dmg: this.dmg, life: 0.55, col: '#5a8a2a', vine: true, ghost: true }); }); } } if (this.st > 1.6) { this.state = 'idle'; this.st = 0; } break;
      case 'spores': if (this.st > 0.3 && !this.fired) { this.fired = true; const n = this.phase2 ? 6 : 4; for (let i = 0; i < n; i++) { const tx = rnd(this.arenaL, this.x - 20); const t = 1.1; this.bullet(this.x + 10, this.y + 40, (tx - this.x) / t, -260, { grav: 420, col: '#c8ff6a', w: 7, h: 7, life: 4 }); } Audio2.sfx('eshoot'); } if (this.st > 1.3) { this.fired = false; this.state = 'idle'; this.st = 0; } break;
      case 'sweep': if (this.st < 0.05) { this.warn(this.arenaL, this.floor - 18, this.x - this.arenaL, 18, 0.8, '200,255,100'); this.later(0.8, () => { G.bullets.push({ x: this.x - 20, y: this.floor - 16, w: 26, h: 16, vx: -300 * sp, vy: 0, dmg: this.dmg, life: 2, col: '#4a6a2a', vine: true, ghost: true }); Audio2.sfx('dash'); }); } if (this.st > 1.8) { this.state = 'idle'; this.st = 0; } break;
      case 'open': this.open = true; if (this.st > (this.phase2 ? 3.2 : 4)) { this.open = false; this.state = 'idle'; this.st = 0; this.ring(this.phase2 ? 10 : 8, 110, { col: '#c8ff6a' }); } break;
    }
    if (!this.open && this.state !== 'open' && this.st > 0.2 && Math.random() < 0.002) this.state = 'open';
    this.touch({ x: this.x + 20, y: this.y + 20, w: 50, h: this.h - 20 });
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0;
    const bark = '#3a3222', moss = '#4a7a2a', metal = '#5a5a4a';
    R_(ctx, x + 18, y + 10, 52, 180, bark); R_(ctx, x + 22, y + 10, 6, 180, '#4a4230');
    for (let i = 0; i < 9; i++) R_(ctx, x + 20 + (i * 13) % 46, y + 20 + i * 19, 14, 5, moss);
    for (let i = 0; i < 6; i++) R_(ctx, x + 30, y + 30 + i * 26, 30, 4, metal);
    // head
    R_(ctx, x + 10, y, 40, 26, '#4a4232'); R_(ctx, x + 16, y + 9, 28, 6, '#0e0a06'); R_(ctx, x + 18, y + 10, 8, 3, '#c8ff6a'); R_(ctx, x + 34, y + 10, 8, 3, '#c8ff6a');
    for (let i = 0; i < 5; i++) R_(ctx, x + 6 + i * 10, y - 8 - (i % 2) * 6, 3, 10, moss);
    // core
    const c = this.core; const cx = Math.round(c.x - cam.x), cy = Math.round(c.y - cam.y);
    R_(ctx, cx - 4, cy - 4, 30, 30, '#2a2418');
    if (this.open) { R_(ctx, cx, cy, 22, 22, fl ? '#fff' : '#9aff5a'); R_(ctx, cx + 5, cy + 5, 12, 12, '#eaffd0'); }
    else { R_(ctx, cx, cy, 22, 22, '#4a4232'); R_(ctx, cx, cy + 10, 22, 2, '#2a2418'); }
    // arm
    R_(ctx, x - 6, y + 100, 26, 10, bark); R_(ctx, x - 10, y + 96, 8, 18, moss);
  }
  light(ctx, cam) { glowDot(ctx, this.x + 30 - cam.x, this.y + 11 - cam.y, 20, '200,255,100', 0.5); if (this.open) glowDot(ctx, this.core.x + 11 - cam.x, this.core.y + 11 - cam.y, 34, '160,255,90', 0.7); }
}

// 5 ------------------------------------------------ Cryo-01
class Cryo extends Boss {
  constructor(e) { super(e, 26, 40); this.vx = 0; this.vy = 0; this.ground = true; }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.3 ? 'shards' : r < 0.55 ? 'dash' : r < 0.75 ? 'freeze' : 'hop'; this.face = sign(G.player.cx - this.cx) || -1; }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.3 : 1;
    switch (this.state) {
      case 'idle': this.vx *= 0.9; if (this.st > 0.8 / sp) this.next(); if (this.phase2 && Math.random() < 0.02) { const x = rnd(this.arenaL, this.arenaR); this.warn(x - 4, TS, 8, 30, 0.5, '180,230,255'); this.later(0.5, () => { if (G.boss === this && !this.dead) this.bullet(x, TS + 4, 0, 50, { grav: 700, col: '#cfefff', w: 6, h: 12 }); }); } break;
      case 'shards': if (this.st > 0.4 && !this.fired) { this.fired = true; this.aimAt(170 * sp, { col: '#bfeaff', w: 5, h: 5 }, 1.1, this.phase2 ? 9 : 7); Audio2.sfx('freeze'); } if (this.st > 1.1) { this.fired = false; this.state = 'idle'; this.st = 0; } break;
      case 'dash': if (this.st < 0.5) { this.vx = 0; this.face = sign(p.cx - this.cx) || this.face; } else { this.vx = this.face * 260 * sp; if (Math.random() < 0.25) G.bullets.push({ x: this.cx - 4, y: this.floor - 10, w: 8, h: 10, vx: 0, vy: 0, dmg: this.dmg * 0.7, life: 2.5, col: '#cfefff', spike: true, ghost: true }); if ((this.face < 0 && this.x <= this.arenaL) || (this.face > 0 && this.x + this.w >= this.arenaR)) { this.vx = 0; this.state = 'idle'; this.st = 0; } } break;
      case 'freeze': if (this.st > 0.6 && !this.fired) { this.fired = true; this.ring(this.phase2 ? 16 : 12, 130, { col: '#9ff0ff' }); Audio2.sfx('freeze'); Parts.ring(this.cx, this.cy, 40, 'rgba(200,240,255,1)'); } if (this.st > 1.2) { this.fired = false; this.state = 'idle'; this.st = 0; } break;
      case 'hop': if (this.st < 0.05 && this.ground) { this.vy = -420; this.vx = (clamp(p.cx, this.arenaL + 20, this.arenaR - 20) - this.cx) * 1.1; this.ground = false; } if (this.ground && this.st > 0.3) { Cam.shake(3, 0.2); for (const d of [-1, 1]) this.bullet(this.cx, this.floor - 6, d * 150, 0, { w: 10, h: 6, col: '#cfefff', wave: true }); this.state = 'idle'; this.st = 0; } break;
    }
    this.vy = Math.min(this.vy + GRAV * dt, 600); this.y += this.vy * dt; this.x += this.vx * dt;
    if (this.y + this.h >= this.floor) { this.y = this.floor - this.h; this.vy = 0; if (!this.ground) this.vx = 0; this.ground = true; }
    this.x = clamp(this.x, this.arenaL, this.arenaR - this.w);
    this.touch({ x: this.x + 3, y: this.y + 3, w: this.w - 6, h: this.h - 3 });
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0; const f = this.face;
    const m = fl ? '#fff' : '#7aa8c8', d = '#2a4258', h = '#dff4ff';
    R_(ctx, x + 5, y + 28, 6, 12, d); R_(ctx, x + 15, y + 28, 6, 12, d);
    R_(ctx, x + 2, y + 12, 22, 18, m); R_(ctx, x + 3, y + 12, 20, 4, h); R_(ctx, x + 9, y + 18, 8, 6, '#9ff0ff');
    R_(ctx, x + 6, y, 14, 13, m); R_(ctx, x + 8, y + 4, 10, 4, '#0a1a2a'); R_(ctx, f > 0 ? x + 13 : x + 9, y + 5, 4, 2, '#9ff0ff');
    for (let i = 0; i < 4; i++) R_(ctx, x + 4 + i * 5, y - 4 - (i % 2) * 3, 3, 5, h);
    R_(ctx, f > 0 ? x + 24 : x - 6, y + 14, 8, 4, h);
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 20 - cam.y, 26, '160,240,255', 0.55); }
}

// 6 ------------------------------------------------ Fusion
class Fusion extends Boss {
  constructor(e) { super(e, 40, 44); this.y = 90; this.lava = 0; this.lavaT = 0; }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.3 ? 'rain' : r < 0.55 ? 'pillars' : r < 0.8 ? 'orbit' : 'rise'; }
  ai(dt) {
    const p = G.player; const sp = this.phase2 ? 1.25 : 1;
    const tx = clamp(p.cx - 20 + Math.sin(this.t * 0.8) * 120, this.arenaL + 10, this.arenaR - 50), ty = 70 + Math.sin(this.t * 1.7) * 18;
    this.x = lerp(this.x, tx, dt * 0.8); this.y = lerp(this.y, ty, dt * 1.5);
    switch (this.state) {
      case 'idle': if (this.st > 1.0 / sp) this.next(); break;
      case 'rain': if (this.st < 2) { if (Math.random() < 0.12 * sp) { const x = rnd(this.arenaL, this.arenaR); this.warn(x - 5, TS, 10, 24, 0.45, '255,140,40'); this.later(0.45, () => { if (G.boss === this && !this.dead) this.bullet(x, TS + 6, 0, 100, { grav: 500, col: '#ffb03a', w: 8, h: 8 }); }); } } else { this.state = 'idle'; this.st = 0; } break;
      case 'pillars': if (this.st < 0.05) { const n = this.phase2 ? 4 : 3; for (let i = 0; i < n; i++) { const x = i === 0 ? p.cx : rnd(this.arenaL + 10, this.arenaR - 10); this.warn(x - 9, 0, 18, this.floor, 0.85, '255,100,30'); this.later(0.85, () => G.bullets.push({ x: x - 9, y: 0, w: 18, h: this.floor, vx: 0, vy: 0, dmg: this.dmg, life: 0.6, col: '#ff7a2a', pillar: true, ghost: true })); } } if (this.st > 1.8) { this.state = 'idle'; this.st = 0; } break;
      case 'orbit': if (this.st > 0.3 && !this.fired) { this.fired = true; this.ring(this.phase2 ? 14 : 10, 120, { col: '#ff8a3a' }); this.later(0.5, () => this.ring(this.phase2 ? 14 : 10, 100, { col: '#ffd06a' })); Audio2.sfx('boom'); } if (this.st > 1.3) { this.fired = false; this.state = 'idle'; this.st = 0; } break;
      case 'rise': this.lavaT = this.phase2 ? 5 : 4; G.toast(L({ fr: 'La lave monte !', en: 'The lava is rising!' }), '#ff9a5a'); this.state = 'idle'; this.st = 0; break;
    }
    // lava level
    if (this.lavaT > 0) { this.lavaT -= dt; this.lava = Math.min(52, this.lava + dt * 60); } else this.lava = Math.max(0, this.lava - dt * 40);
    if (this.lava > 4) { const top = this.floor - this.lava; if (p.y + p.h > top + 3) { p.hurt(this.dmg, null, { unblockable: true }); if (!p.dead) p.vy = -380; } }
    this.touch({ x: this.x + 6, y: this.y + 6, w: 28, h: 32 });
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0;
    for (let i = 0; i < 6; i++) { const a = this.t * 3 + i; R_(ctx, x + 20 + Math.cos(a) * 24 - 2, y + 22 + Math.sin(a) * 24 - 2, 4, 4, i % 2 ? '#ffb03a' : '#ff5a1a'); }
    ctx.beginPath(); ctx.arc(x + 20, y + 22, 19, 0, Math.PI * 2); ctx.fillStyle = fl ? '#fff' : '#3a1a10'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y + 22, 14 + Math.sin(this.t * 6), 0, Math.PI * 2); ctx.fillStyle = this.phase2 ? '#ff3a1a' : '#ff7a2a'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y + 22, 7, 0, Math.PI * 2); ctx.fillStyle = '#fff0a0'; ctx.fill();
    for (let i = 0; i < 4; i++) R_(ctx, x + 6 + i * 8, y + 38 + ((this.t * 20 + i * 5) % 10), 3, 3, '#ff8a2a');
    // lava
    if (this.lava > 0) { const top = Math.round(this.floor - this.lava - cam.y); const lx = Math.round(this.ax - cam.x); for (let i = 0; i < this.aw; i += 4) R_(ctx, lx + i, top + Math.round(Math.sin(i * 0.3 + this.t * 4) * 2), 4, this.lava + 4, i % 8 ? '#ff5a1a' : '#ff8a2a'); R_(ctx, lx, top - 1, this.aw, 2, '#ffd06a'); }
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 22 - cam.y, 50, '255,120,40', 0.6); if (this.lava > 0) { ctx.fillStyle = 'rgba(255,100,30,0.2)'; ctx.fillRect(this.ax - cam.x, this.floor - this.lava - 30 - cam.y, this.aw, 40); } }
}

// 7 ------------------------------------------------ Sky Leviathan (3 engines)
class Leviathan extends Boss {
  constructor(e) {
    super(e, 30, 30); this.dir = -1; this.passT = 0; this.segs = []; this.engines = [];
    for (let i = 0; i < 9; i++) this.segs.push({ x: 0, y: 0, r: i === 0 ? 16 : 12 - i * 0.6 });
    for (const i of [2, 4, 6]) this.engines.push({ seg: i, hp: Math.round(this.maxHp / 3), max: Math.round(this.maxHp / 3), dead: false, flash: 0 });
    this.hittable = false; this.path = 0; this.y = -200;
  }
  wake() { super.wake(); this.hittable = true; this.startPass(); }
  startPass() { this.dir = -this.dir; this.passT = 0; this.passY = rnd(50, 130); this.passAmp = rnd(15, 40); this.fireT = 0.5; }
  next() { this.state = 'fly'; this.st = 0; }
  headPos(t) { const L = this.aw + 340; const x0 = this.dir > 0 ? this.ax - 170 : this.ax + this.aw + 170; return { x: x0 + this.dir * t * (this.phase2 ? 150 : 115), y: this.passY + Math.sin(t * 2.2) * this.passAmp }; }
  hurt(d, dir, kind) {} // handled per engine
  ai(dt) {
    this.passT += dt; const sp = this.phase2 ? 1.3 : 1;
    for (let i = 0; i < this.segs.length; i++) { const hp = this.headPos(Math.max(0, this.passT - i * 0.16)); this.segs[i].x = hp.x; this.segs[i].y = hp.y; }
    const h = this.segs[0]; this.x = h.x - 15; this.y = h.y - 15;
    if (this.passT * 115 * (this.phase2 ? 1.3 : 1) > this.aw + 340 + this.segs.length * 20) this.startPass();
    // weapons
    const onScreen = h.x > this.ax && h.x < this.ax + this.aw;
    this.fireT -= dt;
    if (onScreen && this.fireT <= 0) { this.fireT = this.phase2 ? 0.9 : 1.3; const r = Math.random(); if (r < 0.5) G.bullets.push({ x: h.x, y: h.y, w: 6, h: 6, vx: this.dir * 60, vy: 40, dmg: this.dmg, life: 4, col: '#ffd05a', homing: 2.5 }); else for (const s of this.engines) if (!s.dead) { const sg = this.segs[s.seg]; this.bullet(sg.x, sg.y, 0, 90, { grav: 300, col: '#ffb03a' }); } Audio2.sfx('eshoot'); }
    // damage player
    for (const s of this.segs) { const p = G.player; if (dist(p.cx, p.cy, s.x, s.y) < s.r + 4) p.hurt(this.dmg, s.x); }
    for (const e of this.engines) e.flash = Math.max(0, e.flash - dt);
  }
  // engines hit test from scene
  hitEngine(box, dmg) {
    for (const e of this.engines) {
      if (e.dead) continue; const s = this.segs[e.seg]; const b = { x: s.x - 9, y: s.y - 9, w: 18, h: 18 };
      if (overlap(box, b)) { e.hp -= dmg; e.flash = 0.1; this.flash = 0.05; Audio2.sfx('hit'); Parts.spark(s.x, s.y, 6, '#ffd27a'); Parts.text(s.x, s.y - 10, Math.round(dmg) + '', '#ffe9a0'); if (e.hp <= 0) { e.dead = true; Audio2.sfx('bigboom'); Cam.shake(5, 0.4); Parts.debris(s.x, s.y, 20); Parts.spark(s.x, s.y, 30, '#ffb050'); } this.hp = this.engines.reduce((a, b) => a + Math.max(0, b.hp), 0); if (!this.phase2 && this.hp < this.maxHp * 0.5) { this.phase2 = true; Audio2.sfx('roar'); } if (this.engines.every(e => e.dead)) { this.hp = 0; this.dying = 0.01; this.x = clamp(s.x, this.ax + 40, this.ax + this.aw - 70); this.y = 100; this.w = 30; this.h = 30; } return true; }
    }
    return false;
  }
  draw(ctx, cam) {
    for (let i = this.segs.length - 1; i >= 0; i--) {
      const s = this.segs[i]; const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y); const r = s.r;
      const eng = this.engines.find(e => e.seg === i);
      ctx.fillStyle = '#3a4060'; ctx.fillRect(x - r, y - r * 0.7, r * 2, r * 1.4); ctx.fillStyle = '#6a7098'; ctx.fillRect(x - r, y - r * 0.7, r * 2, 3); ctx.fillStyle = '#20243a'; ctx.fillRect(x - r, y + r * 0.5, r * 2, 3);
      if (i === 0) { ctx.fillStyle = '#20243a'; ctx.fillRect(x + this.dir * r - 4, y - 4, 8, 8); ctx.fillStyle = '#ffd05a'; ctx.fillRect(x + this.dir * (r - 2) - 2, y - 3, 4, 3); }
      if (eng) { ctx.fillStyle = eng.dead ? '#222' : (eng.flash > 0 ? '#fff' : '#ffb03a'); ctx.fillRect(x - 6, y - 6, 12, 12); if (!eng.dead) { ctx.fillStyle = '#fff4c0'; ctx.fillRect(x - 3, y - 3, 6, 6); } }
      ctx.fillStyle = '#4a5070'; ctx.fillRect(x - 3, y - r - 4, 6, 5);
    }
  }
  light(ctx, cam) { for (const e of this.engines) if (!e.dead) { const s = this.segs[e.seg]; glowDot(ctx, s.x - cam.x, s.y - cam.y, 22, '255,200,80', 0.55); } }
}

// 8 ------------------------------------------------ OMEGA
class Omega extends Boss {
  constructor(e) { super(e, 48, 48); this.x = this.ax + this.aw / 2 - 24; this.y = 40; this.shieldUp = true; this.hacked = {}; this.mult = 0; this.downT = 0; this.angle = 0; }
  terminalHacked(k) { this.hacked[k] = true; if (this.hacked.omega1 && this.hacked.omega2 && this.shieldUp) { this.shieldUp = false; this.downT = this.phase2 ? 5 : 6.5; this.mult = 1; Audio2.sfx('bigboom'); Cam.shake(5, 0.5); G.toast(L({ fr: 'Bouclier d’OMEGA désactivé !', en: 'OMEGA shield down!' }), '#8ff'); } }
  next() { this.st = 0; const r = Math.random(); this.state = r < 0.3 ? 'spiral' : r < 0.55 ? 'grid' : r < 0.75 ? 'spawn' : 'beams'; if (this.state === 'spawn' && G.ents.filter(e => e.enemy && !e.dead).length >= 3) this.state = 'spiral'; }
  ai(dt) {
    const p = G.player; const sp = this.hp < this.maxHp * 0.33 ? 1.4 : this.phase2 ? 1.2 : 1;
    if (!this.shieldUp) { this.downT -= dt; if (this.downT <= 0) { this.shieldUp = true; this.mult = 0; this.hacked = {}; this.resetTerminals = true; this.resetCount = 2; Audio2.sfx('shield'); } }
    if (this.resetTerminals && this.resetCount <= 0) this.resetTerminals = false;
    if (this.hp < this.maxHp * 0.33 && !this.rage) { this.rage = true; this.shieldUp = false; this.mult = 1; this.downT = 1e9; G.toast(L({ fr: 'OMEGA : « Tu ne peux pas me réparer. »', en: 'OMEGA: "You cannot repair me."' }), '#ff8aaa'); }
    this.x = lerp(this.x, this.ax + this.aw / 2 - 24 + Math.sin(this.t * 0.6) * 140, dt * 1.2); this.y = 40 + Math.sin(this.t * 1.3) * 10;
    switch (this.state) {
      case 'idle': if (this.st > 0.9 / sp) this.next(); break;
      case 'spiral': if (this.st < 2.2) { this.angle += dt * 4; if (Math.random() < 0.35 * sp) { for (let k = 0; k < 3; k++) { const a = this.angle + k * Math.PI * 2 / 3; this.bullet(this.cx, this.cy, Math.cos(a) * 110, Math.sin(a) * 110, { col: '#ff3a6a' }); } } } else { this.state = 'idle'; this.st = 0; } break;
      case 'grid': if (this.st < 0.05) { const rows = [this.floor - 10, this.floor - 60, this.floor - 110]; const skip = rndi(0, 2); rows.forEach((y, i) => { if (i === skip && !this.rage) return; this.warn(this.ax, y - 3, this.aw, 6, 0.9, '255,60,110'); this.later(0.9, () => G.bullets.push({ x: this.ax, y: y - 3, w: this.aw, h: 6, vx: 0, vy: 0, dmg: this.dmg, life: 0.5, col: '#ff3a6a', ghost: true, beam: true })); }); } if (this.st > 1.8) { this.state = 'idle'; this.st = 0; } break;
      case 'spawn': if (this.st > 0.3 && !this.spawned) { this.spawned = true; for (let i = 0; i < 2; i++) { const e = new Hunter(this.ax + (i ? this.aw - 40 : 30), this.floor - TS, {}); e.state = 'chase'; e.alert = 2; G.ents.push(e); Parts.ring(e.cx, e.cy, 16, 'rgba(255,80,120,1)'); } Audio2.sfx('roar'); } if (this.st > 1) { this.spawned = false; this.state = 'idle'; this.st = 0; } break;
      case 'beams': if (this.st < 0.05) { for (let i = 0; i < (this.rage ? 5 : 3); i++) { const x = i === 0 ? p.cx : rnd(this.ax + 20, this.ax + this.aw - 20); this.warn(x - 8, 0, 16, this.floor, 0.8, '255,60,110'); this.later(0.8, () => G.bullets.push({ x: x - 8, y: 0, w: 16, h: this.floor, vx: 0, vy: 0, dmg: this.dmg, life: 0.45, col: '#ff3a6a', ghost: true, pillar: true })); } } if (this.st > 1.6) { this.state = 'idle'; this.st = 0; } break;
    }
    this.touch({ x: this.x + 6, y: this.y + 6, w: 36, h: 36 });
  }
  hurt(d, dir, kind) { if (this.shieldUp) { Audio2.sfx('shield'); Parts.spark(this.cx, this.cy, 4, '#ff8aaa'); if (!this.shieldTip || this.t - this.shieldTip > 4) { this.shieldTip = this.t; G.toast(L({ fr: 'Piratez les deux terminaux !', en: 'Hack both terminals!' }), '#ff8aaa'); } return; } super.hurt(d, dir, kind); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0;
    for (let i = 0; i < 8; i++) { const a = this.t * (i % 2 ? 1 : -1) + i * Math.PI / 4; ctx.fillStyle = '#3a3352'; ctx.fillRect(x + 24 + Math.cos(a) * 30 - 3, y + 24 + Math.sin(a) * 30 - 3, 6, 6); }
    ctx.fillStyle = fl ? '#fff' : '#2a2440'; ctx.fillRect(x + 4, y + 4, 40, 40); ctx.fillStyle = '#5a4a8a'; ctx.fillRect(x + 4, y + 4, 40, 4);
    ctx.fillStyle = '#100a1a'; ctx.fillRect(x + 12, y + 12, 24, 24);
    const pulse = 6 + Math.sin(this.t * 5) * 2; ctx.fillStyle = this.rage ? '#ff1a4a' : '#ff3a6a'; ctx.fillRect(x + 24 - pulse, y + 24 - pulse, pulse * 2, pulse * 2); ctx.fillStyle = '#fff'; ctx.fillRect(x + 22, y + 22, 4, 4);
    if (this.shieldUp) { ctx.strokeStyle = 'rgba(255,90,140,' + (0.5 + Math.sin(this.t * 4) * 0.2) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 24, y + 24, 34, 0, Math.PI * 2); ctx.stroke(); }
    // cables to terminals
    ctx.strokeStyle = 'rgba(255,60,110,0.35)'; ctx.lineWidth = 1; for (const t of G.ents) if (t.type === 'terminal') { ctx.beginPath(); ctx.moveTo(x + 24, y + 24); ctx.lineTo(t.cx - cam.x, t.y - cam.y); ctx.stroke(); }
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 60, '255,60,120', 0.55); }
}

function makeBoss(e) {
  switch (e.id) {
    case 'compactor': return new Compactor(e); case 'guardian': return new Guardian(e); case 'sentinel': return new Sentinel(e); case 'colossus': return new Colossus(e);
    case 'cryo': return new Cryo(e); case 'fusion': return new Fusion(e); case 'leviathan': return new Leviathan(e); case 'omega': return new Omega(e);
  }
}

// ============================================================
// entities: enemies, hazards, objects
// ============================================================
function R_(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g2 = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g2 += (255 - g2) * f; b += (255 - b) * f; } else { r *= 1 + f; g2 *= 1 + f; b *= 1 + f; }
  return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g2) << 8) + Math.round(b)).toString(16).slice(1);
}
function glowDot(ctx, x, y, r, col, a) { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(' + col + ',' + (a == null ? 0.6 : a) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

class Ent {
  constructor(type, x, y, w, h) { this.type = type; this.x = x; this.y = y; this.w = w; this.h = h; this.vx = 0; this.vy = 0; this.dead = false; this.t = Math.random() * 10; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  update(dt) { this.t += dt; }
  draw(ctx, cam) {}
  light(ctx, cam) {}
  onScreen(cam, m) { m = m || 40; return this.x + this.w > cam.x - m && this.x < cam.x + W + m && this.y + this.h > cam.y - m && this.y < cam.y + H + m; }
}

function dropLoot(x, y, table, mult) {
  for (const [m, n0] of table) {
    let n = n0 * (mult || 1); let k = Math.floor(n); if (Math.random() < n - k) k++;
    for (let i = 0; i < k; i++) G.ents.push(new Pickup(x + rnd(-4, 4), y + rnd(-4, 4), m, true));
  }
}

// ---------------- enemies ----------------
class Enemy extends Ent {
  constructor(type, x, y, opts) {
    const s = ENEMY_STATS[type]; super(type, x, y - s.h + TS, s.w, s.h);
    const w = G.lv.world, ng = Save.data.ng ? 1.6 : 1;
    this.maxHp = this.hp = Math.round(s.hp * (1 + 0.2 * w) * ng); this.dmg = Math.round(s.dmg * (1 + 0.1 * w) * (Save.data.ng ? 1.3 : 1));
    this.enemy = true; this.hittable = true; this.face = -1; this.state = 'patrol'; this.stateT = 0; this.flash = 0; this.alert = 0; this.ground = false;
    this.home = { x: this.x, y: this.y }; this.opts = opts || {}; this.arena = this.opts.arena; this.stun = 0;
  }
  seePlayer(range, vrange) { const p = G.player; if (p.dead) return false; const dx = p.cx - this.cx, dy = p.cy - this.cy; return Math.abs(dx) < range && Math.abs(dy) < (vrange || 60); }
  hurt(d, dir, kind) {
    if (this.dead) return;
    this.hp -= d; this.flash = 0.12; this.alert = 1; if (this.state === 'patrol') this.state = 'chase';
    Parts.spark(this.cx, this.cy, 5, '#ffd27a'); Audio2.sfx('hit');
    if (kind !== 'blast') { this.vx += dir * (this.heavy ? 20 : 90); if (!this.flying && !this.heavy) this.vy = Math.min(this.vy, -60); }
    Parts.text(this.cx, this.y - 2, Math.round(d) + '', '#ffe9a0');
    if (this.hp <= 0) this.kill();
  }
  kill() {
    this.dead = true; G.kills++; Save.data.stats.kills++;
    G.score += ENEMY_STATS[this.type].score;
    Audio2.sfx(this.type === 'titan' ? 'bigboom' : 'boom'); Cam.shake(this.type === 'titan' ? 6 : 2.5, 0.25);
    Parts.debris(this.cx, this.cy, this.type === 'titan' ? 30 : 10, this.metal || '#7c858c'); Parts.smoke(this.cx, this.cy, 5); Parts.spark(this.cx, this.cy, 14, '#ffb050');
    dropLoot(this.cx, this.cy, ENEMY_STATS[this.type].drop, 1 + G.lv.world * 0.1);
    if (Math.random() < 0.08) G.ents.push(new Pickup(this.cx, this.cy, 'health', true));
  }
  contact() { const p = G.player; if (!p.dead && this.stun <= 0 && overlap(this, p)) p.hurt(this.dmg, this.cx); }
  physics(dt) {
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    const r = moveBody(G.lv, this, dt); this.ground = r.ground; this.hitX = r.hitX;
    if (this.y > G.lv.ph + 40) { this.dead = true; }
    return r;
  }
  edgeAhead() { const fx = this.face > 0 ? this.x + this.w + 2 : this.x - 2; const fy = Math.floor((this.y + this.h + 2) / TS); const t = G.lv.t(Math.floor(fx / TS), fy); return !(SOLID_T.has(t) || t === TILE.ONEWAY); }
  update(dt) { this.t += dt; this.flash = Math.max(0, this.flash - dt); this.stun = Math.max(0, this.stun - dt); this.alert = Math.max(0, this.alert - dt * 0.5); }
  drawHp(ctx, cam) { if (this.hp < this.maxHp) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y) - 5; R_(ctx, x, y, this.w, 2, '#200'); R_(ctx, x, y, Math.ceil(this.w * this.hp / this.maxHp), 2, '#ff5a4a'); } }
  eyeGlow(ctx, x, y, col) { glowDot(ctx, x, y, 6, col || '255,70,60', 0.5); }
}

class Spider extends Enemy {
  constructor(x, y, o) { super('spider', x, y, o); this.metal = '#6a5a50'; }
  update(dt) {
    super.update(dt); const p = G.player;
    if (this.state === 'patrol') { this.vx = this.face * 45; if (this.seePlayer(120, 30)) { this.state = 'charge'; this.stateT = 0; this.alert = 1; } }
    else if (this.state === 'chase' || this.state === 'charge') { this.stateT += dt; this.face = sign(p.cx - this.cx) || this.face; this.vx = lerp(this.vx, this.face * 150, dt * 4); if (this.stateT > 2.5 || !this.seePlayer(220, 80)) { this.state = 'patrol'; } }
    if (this.ground && (this.edgeAhead() || this.hitX)) { this.face *= -1; this.vx = this.face * 30; if (this.state !== 'patrol') this.state = 'patrol'; }
    this.physics(dt); this.contact();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const f = this.face; const k = Math.sin(this.t * 22) > 0 ? 1 : 0;
    const body = this.flash > 0 ? '#fff' : '#5c4a40', dark = '#2a211c', hi = '#a0806a';
    // legs
    ctx.fillStyle = dark;
    for (let i = 0; i < 3; i++) { const lx = x + 2 + i * 5; ctx.fillRect(lx - 1, y + 6 + ((i + k) % 2), 1, 4); ctx.fillRect(lx - 2, y + 9, 2, 1); ctx.fillRect(lx + 2, y + 6 + ((i + k + 1) % 2), 1, 4); }
    R_(ctx, x + 2, y + 2, 12, 6, body); R_(ctx, x + 3, y + 1, 10, 2, hi); R_(ctx, x + 4, y + 3, 8, 1, '#3a2f28');
    R_(ctx, f > 0 ? x + 12 : x + 1, y + 3, 3, 3, '#3a2f28'); R_(ctx, f > 0 ? x + 13 : x + 2, y + 4, 1, 1, '#ff4a3a');
    R_(ctx, f > 0 ? x + 11 : x + 4, y + 4, 1, 1, '#ff4a3a');
  }
  light(ctx, cam) { this.eyeGlow(ctx, this.cx + this.face * 5 - cam.x, this.y + 4 - cam.y); }
}

class Drone extends Enemy {
  constructor(x, y, o) { super('drone', x, y, o); this.flying = true; this.y = y; this.home.y = y; this.fireT = 1 + Math.random(); this.metal = '#5a6670'; }
  update(dt) {
    super.update(dt); const p = G.player;
    const aggro = this.seePlayer(200, 140) || this.alert > 0;
    let tx = this.home.x, ty = this.home.y + Math.sin(this.t * 2) * 6;
    if (aggro && !p.dead) {
      this.alert = Math.max(this.alert, 0.5);
      const side = sign(this.cx - p.cx) || 1; tx = p.cx + side * 80; ty = p.y - 46 + Math.sin(this.t * 3) * 8;
      this.face = -side; this.fireT -= dt;
      if (this.fireT <= 0) { this.fireT = 1.9; const a = Math.atan2(p.cy - this.cy, p.cx - this.cx); G.bullets.push({ x: this.cx - 2, y: this.cy, w: 4, h: 4, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125, dmg: this.dmg, life: 3, col: '#ff6a5a' }); Audio2.sfx('eshoot'); }
    }
    this.vx = lerp(this.vx, clamp(tx - this.cx, -1, 1) * Math.min(90, Math.abs(tx - this.cx) * 2), dt * 3);
    this.vy = lerp(this.vy, clamp(ty - this.cy, -1, 1) * Math.min(70, Math.abs(ty - this.cy) * 2), dt * 3);
    const r = moveBody(G.lv, this, dt); if (r.hitX) this.vx *= -0.5; if (r.hitY) this.vy *= -0.5;
    this.contact();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const b = this.flash > 0 ? '#fff' : '#4a5660';
    const prop = Math.sin(this.t * 40) > 0;
    R_(ctx, x + 1, y, prop ? 12 : 6, 1, '#9fb'); if (!prop) R_(ctx, x + 7, y, 6, 1, '#7a9');
    R_(ctx, x + 6, y + 1, 2, 2, '#333');
    R_(ctx, x + 2, y + 3, 10, 7, b); R_(ctx, x + 3, y + 3, 8, 2, '#7a8a96'); R_(ctx, x + 1, y + 6, 12, 2, '#2c343a');
    const ex = this.face > 0 ? x + 8 : x + 3; R_(ctx, ex, y + 5, 3, 3, '#1a0f0f'); R_(ctx, ex + 1, y + 6, 1, 1, '#ff4a3a');
    R_(ctx, x + 4, y + 10, 1, 2, '#2c343a'); R_(ctx, x + 9, y + 10, 1, 2, '#2c343a');
  }
  light(ctx, cam) { this.eyeGlow(ctx, this.cx - cam.x, this.y + 6 - cam.y); }
}

class Armored extends Enemy {
  constructor(x, y, o) { super('armored', x, y, o); this.heavy = true; this.turnT = 0; this.metal = '#6f8fb0'; }
  hurt(d, dir, kind) {
    const p = G.player; const fromFront = sign(p.cx - this.cx) === this.face;
    if (fromFront && kind !== 'blast' && this.state !== 'stunned') { Audio2.sfx('clank'); Parts.spark(this.cx + this.face * 10, this.cy, 6, '#cfe8ff'); this.flash = 0.05; this.hp -= d * 0.12; this.alert = 1; if (kind === 'melee') { p.vx = -this.face * -120; } if (this.hp <= 0) this.kill(); return; }
    super.hurt(d * (kind === 'blast' ? 1 : 1.6), dir, kind); if (!this.dead && Math.random() < 0.4) { this.state = 'stunned'; this.stateT = 0; }
  }
  update(dt) {
    super.update(dt); const p = G.player; this.stateT += dt;
    const want = sign(p.cx - this.cx) || this.face;
    switch (this.state) {
      case 'patrol': this.vx = this.face * 22; if (this.ground && (this.edgeAhead() || this.hitX)) this.face *= -1; if (this.seePlayer(150, 40)) { this.state = 'chase'; this.alert = 1; } break;
      case 'chase':
        if (want !== this.face) { this.turnT += dt; if (this.turnT > 0.9) { this.face = want; this.turnT = 0; } } else this.turnT = 0;
        this.vx = this.face * 30; if (this.ground && this.edgeAhead()) this.vx = 0;
        if (Math.abs(p.cx - this.cx) < 70 && want === this.face && this.stateT > 1) { this.state = 'windup'; this.stateT = 0; }
        if (!this.seePlayer(260, 90)) this.state = 'patrol';
        break;
      case 'windup': this.vx = 0; if (this.stateT > 0.55) { this.state = 'charge'; this.stateT = 0; Audio2.sfx('dash'); } break;
      case 'charge': this.vx = this.face * 170; if (this.stateT > 0.5 || this.hitX || (this.ground && this.edgeAhead())) { this.state = 'chase'; this.stateT = 0; this.vx = 0; if (this.hitX) { Cam.shake(2, 0.15); this.state = 'stunned'; } } break;
      case 'stunned': this.vx *= 0.9; if (this.stateT > 1.1) { this.state = 'chase'; this.stateT = 0; } break;
    }
    this.physics(dt); if (this.state !== 'stunned') this.contact();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const f = this.face; const fl = this.flash > 0;
    const m = fl ? '#fff' : '#55697c', d = '#26313c', h = '#8ea8c0';
    const wob = this.state === 'windup' ? Math.round(Math.sin(this.t * 40)) : 0;
    const step = Math.sin(this.t * 8) > 0 && Math.abs(this.vx) > 5 ? 1 : 0;
    R_(ctx, x + 4, y + 17, 4, 5 - step, d); R_(ctx, x + 12, y + 17, 4, 5 - (1 - step), d);
    R_(ctx, x + 3, y + 5 + wob, 14, 13, m); R_(ctx, x + 4, y + 6 + wob, 12, 3, h); R_(ctx, x + 6, y + 1 + wob, 8, 5, m); R_(ctx, x + 7, y + 3 + wob, 6, 2, '#160c0c');
    R_(ctx, f > 0 ? x + 11 : x + 7, y + 3 + wob, 2, 2, this.state === 'stunned' ? '#ffcc33' : '#ff4a3a');
    // shield plate in front
    const sx = f > 0 ? x + 15 : x - 1; R_(ctx, sx, y + 3 + wob, 6, 17, fl ? '#fff' : '#7894ad'); R_(ctx, sx + (f > 0 ? 4 : 0), y + 4 + wob, 2, 15, '#b8d0e4'); R_(ctx, sx + 1, y + 10 + wob, 4, 1, '#3a4a5a');
    if (this.state === 'stunned') for (let i = 0; i < 3; i++) R_(ctx, x + 10 + Math.cos(this.t * 6 + i * 2) * 8, y - 2 + Math.sin(this.t * 6 + i * 2) * 2, 1, 1, '#ffe066');
    this.drawHp(ctx, cam);
  }
  light(ctx, cam) { this.eyeGlow(ctx, this.cx - cam.x + this.face * 2, this.y + 4 - cam.y); }
}

class Turret extends Enemy {
  constructor(x, y, o) {
    super('turret', x, y, o); this.ceil = !!(o && o.ceil); if (this.ceil) this.y = (o.ty2) * TS;
    this.aim = this.ceil ? Math.PI / 2 : -Math.PI / 2; this.fireT = 1.5; this.burst = 0; this.burstT = 0; this.hacked = false; this.heavy = true; this.metal = '#4f5a62';
    this.interactable = !!Save.data.abilities.hack;
  }
  interact(p) { if (!p.has('hack') || this.hacked) return; this.hacked = true; this.interactable = false; Audio2.sfx('hack'); G.toast(T('hackIt') + ' ✓', '#8ff'); Parts.spark(this.cx, this.cy, 12, '#8ff'); }
  update(dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt); const p = G.player;
    if (this.hacked) { // shoot enemies instead
      let tgt = null, bd = 200; for (const e of G.ents) if (e.enemy && !e.dead && e !== this) { const d = dist(e.cx, e.cy, this.cx, this.cy); if (d < bd) { bd = d; tgt = e; } }
      if (tgt) { this.aim = Math.atan2(tgt.cy - this.cy, tgt.cx - this.cx); this.fireT -= dt; if (this.fireT <= 0) { this.fireT = 0.7; G.bullets.push({ x: this.cx, y: this.cy, w: 4, h: 4, vx: Math.cos(this.aim) * 220, vy: Math.sin(this.aim) * 220, dmg: 12, friendly: true, life: 1.2, hit: new Set(), col: '#8ff' }); } }
      return;
    }
    const d = dist(p.cx, p.cy, this.cx, this.cy);
    if (d < 210 && !p.dead && this.los(p)) {
      const ta = Math.atan2(p.cy - this.cy, p.cx - this.cx); let da = ta - this.aim; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; this.aim += clamp(da, -3 * dt, 3 * dt);
      this.alert = 1; this.fireT -= dt;
      if (this.fireT <= 0 && this.burst <= 0) { this.burst = 3; this.burstT = 0; this.fireT = 2.3; }
    }
    if (this.burst > 0) { this.burstT -= dt; if (this.burstT <= 0) { this.burst--; this.burstT = 0.16; G.bullets.push({ x: this.cx + Math.cos(this.aim) * 8 - 2, y: this.cy + Math.sin(this.aim) * 8 - 2, w: 4, h: 4, vx: Math.cos(this.aim) * 160, vy: Math.sin(this.aim) * 160, dmg: this.dmg, life: 2.5, col: '#ffb04a' }); Audio2.sfx('eshoot'); } }
    if (overlap(this, p)) p.hurt(this.dmg * 0.5, this.cx);
  }
  los(p) { const n = 8; for (let i = 1; i < n; i++) { const x = lerp(this.cx, p.cx, i / n), y = lerp(this.cy, p.cy, i / n); if (G.lv.solidAt(Math.floor(x / TS), Math.floor(y / TS))) return false; } return true; }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0; const c = this.ceil;
    const base = fl ? '#fff' : '#3c464e';
    if (!c) { R_(ctx, x + 1, y + 9, 14, 5, base); R_(ctx, x + 2, y + 9, 12, 1, '#6a7882'); R_(ctx, x + 4, y + 3, 8, 7, fl ? '#fff' : '#56646e'); }
    else { R_(ctx, x + 1, y, 14, 5, base); R_(ctx, x + 2, y + 4, 12, 1, '#6a7882'); R_(ctx, x + 4, y + 4, 8, 7, fl ? '#fff' : '#56646e'); }
    const cx = x + 8, cy = c ? y + 8 : y + 6;
    ctx.strokeStyle = '#20282e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(this.aim) * 9, cy + Math.sin(this.aim) * 9); ctx.stroke();
    R_(ctx, cx - 1, cy - 1, 3, 3, this.hacked ? '#6ff' : (this.burst > 0 ? '#ffd04a' : '#ff4a3a'));
    this.drawHp(ctx, cam);
  }
  light(ctx, cam) { const c = this.hacked ? '100,255,255' : '255,90,60'; glowDot(ctx, this.cx - cam.x, (this.ceil ? this.y + 8 : this.y + 6) - cam.y, 8, c, 0.45); }
}

class Hunter extends Enemy {
  constructor(x, y, o) { super('hunter', x, y, o); this.jumpT = 0; this.metal = '#4a4a5a'; }
  update(dt) {
    super.update(dt); const p = G.player; this.stateT += dt; this.jumpT -= dt;
    const want = sign(p.cx - this.cx) || this.face; const dx = Math.abs(p.cx - this.cx);
    switch (this.state) {
      case 'patrol': this.vx = this.face * 40; if (this.ground && (this.edgeAhead() || this.hitX)) this.face *= -1; if (this.seePlayer(200, 90)) { this.state = 'chase'; this.alert = 1; } break;
      case 'chase':
        this.face = want; this.vx = lerp(this.vx, this.face * 118, dt * 5);
        if (this.ground && this.jumpT <= 0 && (this.hitX || (p.y < this.y - 30 && dx < 90) || this.edgeAhead())) { this.vy = -320; this.jumpT = 0.8; }
        if (this.ground && dx < 64 && dx > 20 && this.jumpT <= 0 && Math.abs(p.cy - this.cy) < 30) { this.state = 'leap'; this.stateT = 0; this.vy = -230; this.vx = this.face * 190; this.jumpT = 1.2; Audio2.sfx('dash'); }
        if (!this.seePlayer(320, 140)) this.state = 'patrol';
        break;
      case 'leap': if (this.ground && this.stateT > 0.15) { this.state = 'recover'; this.stateT = 0; } break;
      case 'recover': this.vx *= 0.85; if (this.stateT > 0.45) this.state = 'chase'; break;
      case 'retreat': this.vx = -this.face * 90; if (this.stateT > 0.4) this.state = 'chase'; break;
    }
    this.physics(dt); this.contact();
  }
  hurt(d, dir, kind) { super.hurt(d, dir, kind); if (!this.dead) { this.state = 'retreat'; this.stateT = 0; } }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const f = this.face; const fl = this.flash > 0;
    const m = fl ? '#fff' : '#3a3a4a', h = '#6a6a84', acc = '#c84aff';
    const run = Math.abs(this.vx) > 20 && this.ground ? Math.round(Math.sin(this.t * 18) * 2) : 0;
    R_(ctx, x + 3 + run, y + 13, 3, 5, '#22222c'); R_(ctx, x + 8 - run, y + 13, 3, 5, '#22222c');
    R_(ctx, x + 2, y + 6, 10, 8, m); R_(ctx, x + 3, y + 6, 8, 2, h); R_(ctx, x + 4, y + 9, 6, 1, acc);
    R_(ctx, x + 3, y + 1, 8, 6, m); R_(ctx, f > 0 ? x + 7 : x + 3, y + 3, 4, 2, '#120818'); R_(ctx, f > 0 ? x + 9 : x + 3, y + 3, 2, 1, acc);
    R_(ctx, f > 0 ? x + 12 : x - 2, y + 7, 4, 2, '#8a8aa0'); R_(ctx, f > 0 ? x + 15 : x - 3, y + 6, 2, 1, '#dcdcf0');
    this.drawHp(ctx, cam);
  }
  light(ctx, cam) { glowDot(ctx, this.cx + this.face * 2 - cam.x, this.y + 4 - cam.y, 7, '200,80,255', 0.5); }
}

class Titan extends Enemy {
  constructor(x, y, o) { super('titan', x, y, o); this.heavy = true; this.atkT = 2; this.metal = '#5a5048'; this.mini = true; }
  update(dt) {
    super.update(dt); const p = G.player; this.stateT += dt;
    const want = sign(p.cx - this.cx) || this.face; const near = this.seePlayer(260, 120);
    if (near) this.alert = 1;
    switch (this.state) {
      case 'patrol': case 'chase':
        if (!near) { this.vx = 0; break; }
        this.face = want; this.vx = this.face * 26; if (this.ground && this.edgeAhead()) this.vx = 0;
        this.atkT -= dt;
        if (this.atkT <= 0) { this.state = Math.random() < 0.55 ? 'slam' : 'missile'; this.stateT = 0; this.atkT = 2.2; }
        break;
      case 'slam':
        this.vx = 0;
        if (this.stateT > 0.5 && this.ground && !this.jumped) { this.vy = -340; this.vx = this.face * 60; this.jumped = true; }
        if (this.jumped && this.ground && this.stateT > 0.7) {
          this.jumped = false; this.state = 'chase'; Cam.shake(5, 0.35); Audio2.sfx('press'); Parts.dust(this.cx, this.y + this.h, 14);
          for (const d of [-1, 1]) G.bullets.push({ x: this.cx + d * 14, y: this.y + this.h - 8, w: 10, h: 8, vx: d * 150, vy: 0, dmg: this.dmg, life: 1.6, col: '#ffcf6a', wave: true, ghost: false });
        }
        break;
      case 'missile':
        this.vx = 0;
        if (this.stateT > 0.4 && !this.fired) { this.fired = true; for (let i = 0; i < 2; i++) G.bullets.push({ x: this.cx, y: this.y + 4, w: 5, h: 5, vx: (i ? 1 : -1) * 60, vy: -160, dmg: this.dmg, life: 4, col: '#ff6a3a', homing: 2.2 }); Audio2.sfx('shoot'); }
        if (this.stateT > 1) { this.fired = false; this.state = 'chase'; }
        break;
    }
    this.physics(dt); this.contact();
  }
  hurt(d, dir, kind) { super.hurt(d, dir, kind); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const fl = this.flash > 0; const f = this.face;
    const m = fl ? '#fff' : '#4e4640', h = '#8a7a66', d = '#241e1a', acc = '#ff7a3a';
    const crouch = this.state === 'slam' && !this.jumped ? 3 : 0;
    R_(ctx, x + 3, y + 28, 8, 10, d); R_(ctx, x + 19, y + 28, 8, 10, d); R_(ctx, x + 2, y + 35, 10, 3, '#3a322c'); R_(ctx, x + 18, y + 35, 10, 3, '#3a322c');
    R_(ctx, x + 1, y + 10 + crouch, 28, 19, m); R_(ctx, x + 2, y + 10 + crouch, 26, 4, h); R_(ctx, x + 9, y + 16 + crouch, 12, 8, d); R_(ctx, x + 12, y + 18 + crouch, 6, 4, acc);
    R_(ctx, x + 8, y + 2 + crouch, 14, 9, m); R_(ctx, x + 10, y + 5 + crouch, 10, 3, '#100808'); R_(ctx, f > 0 ? x + 16 : x + 11, y + 5 + crouch, 3, 2, '#ff3a2a');
    R_(ctx, x - 4, y + 12 + crouch, 6, 16, h); R_(ctx, x + 28, y + 12 + crouch, 6, 16, h); R_(ctx, x - 5, y + 26 + crouch, 8, 6, d); R_(ctx, x + 27, y + 26 + crouch, 8, 6, d);
    for (let i = 0; i < 3; i++) R_(ctx, x + 4 + i * 8, y + 8 + crouch, 3, 3, '#6a5a4a');
    // hp bar
    R_(ctx, x - 2, y - 7, this.w + 4, 3, '#200'); R_(ctx, x - 1, y - 6, Math.ceil((this.w + 2) * this.hp / this.maxHp), 1, '#ff8a3a');
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 20 - cam.y, 16, '255,120,60', 0.45); glowDot(ctx, this.cx - cam.x, this.y + 6 - cam.y, 8, '255,60,40', 0.5); }
}

// ---------------- hazards ----------------
class Press extends Ent {
  constructor(tx, ty, o) { super('press', tx * TS - 8, o.top * TS, 32, 14); this.top = o.top * TS; this.bottom = (ty + 1) * TS - 14; this.period = o.period; this.ph = o.phase || 0; this.solidObj = { x: this.x, y: this.y, w: 32, h: 14, active: true }; G.lv.solids.push(this.solidObj); this.wasDown = false; }
  update(dt) {
    this.t += dt; const c = ((this.t + this.ph * 2) % this.period) / this.period;
    // 0-0.45 up, 0.45-0.6 warning shake, 0.6-0.66 slam, 0.66-0.8 hold, 0.8-1 rise
    let y; if (c < 0.6) y = this.top; else if (c < 0.66) y = lerp(this.top, this.bottom, (c - 0.6) / 0.06); else if (c < 0.8) y = this.bottom; else y = lerp(this.bottom, this.top, (c - 0.8) / 0.2);
    this.shakeOn = c > 0.45 && c < 0.6;
    const down = c >= 0.6 && c < 0.66;
    if (c >= 0.66 && !this.wasDown && this.onScreen(Cam)) { Audio2.sfx('press'); Cam.shake(1.5, 0.1); Parts.dust(this.cx, this.bottom + 14, 6); }
    this.wasDown = c >= 0.66 && c < 0.8;
    const p = G.player; const head = { x: this.x, y, w: 32, h: 14 };
    if (down && overlap(head, p)) { p.hurt(25, this.cx, { unblockable: true }); p.vx = sign(p.cx - this.cx) * 200; }
    // crush if inside
    this.y = y; this.solidObj.y = y;
    if (overlap(head, p) && !down) { p.x += sign(p.cx - this.cx || 1) * 3; }
    for (const e of G.ents) if (e.enemy && !e.dead && down && overlap(head, e)) e.hurt(60, 1, 'blast');
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x) + (this.shakeOn ? rndi(-1, 1) : 0), y = Math.round(this.y - cam.y); const top = Math.round(this.top - cam.y);
    R_(ctx, x + 12, top - 2, 8, y - top + 2, '#3a3d44'); R_(ctx, x + 14, top - 2, 2, y - top + 2, '#7a808c');
    R_(ctx, x, y, 32, 14, '#5a5e68'); R_(ctx, x, y, 32, 3, '#9aa0ac'); R_(ctx, x, y + 11, 32, 3, '#2a2c32');
    for (let i = 0; i < 4; i++) R_(ctx, x + 2 + i * 8, y + 5, 5, 4, i % 2 ? '#e0a020' : '#222');
  }
}
class Gear extends Ent {
  constructor(tx, ty, o) { super('gear', tx * TS, ty * TS, 20, 20); this.ax = o.ax * TS + 8; this.bx = o.bx * TS + 8; this.ay = o.ay * TS + 6; this.by = o.by * TS + 6; this.sp = o.sp; this.r = o.r; }
  update(dt) {
    this.t += dt; const k = (Math.sin(this.t * this.sp * 2) + 1) / 2; this.px = lerp(this.ax, this.bx, k); this.py = lerp(this.ay, this.by, k);
    this.x = this.px - this.r; this.y = this.py - this.r;
    const p = G.player; if (dist(p.cx, p.cy, this.px, this.py) < this.r + 5) p.hurt(20, this.px);
    if (Math.random() < 0.2 && this.onScreen(Cam)) Parts.add({ x: this.px + rnd(-2, 2), y: this.py + this.r, vx: rnd(-60, 60), vy: rnd(-80, -20), life: 0.25, max: 0.25, col: '#ffd27a', g: 300, size: 1, glow: true });
  }
  draw(ctx, cam) {
    const x = this.px - cam.x, y = this.py - cam.y; const r = this.r;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(this.t * 8);
    ctx.fillStyle = '#8a8f98'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.fillRect(-2, -r - 2, 4, 5); }
    ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.fillStyle = '#6a6f78'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.fillStyle = '#4a4e56'; ctx.fill();
    ctx.fillStyle = '#c8ccd4'; ctx.fillRect(-1, -r + 2, 2, r * 2 - 4); ctx.fillRect(-r + 2, -1, r * 2 - 4, 2);
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fillStyle = '#222'; ctx.fill();
    ctx.restore();
  }
}
class FireJet extends Ent {
  constructor(tx, ty, o) { super('firejet', tx * TS, ty * TS + 10, 16, 6); this.period = o.period; this.ph = o.phase || 0; }
  update(dt) {
    this.t += dt; const c = ((this.t + this.ph) % this.period) / this.period; this.warn = c > 0.4 && c < 0.55; this.on = c >= 0.55 && c < 0.9;
    const flame = { x: this.x + 3, y: this.y - 44, w: 10, h: 44 };
    if (this.on) { if (overlap(flame, G.player)) G.player.hurt(18, this.cx, { unblockable: true }); if (this.onScreen(Cam)) for (let i = 0; i < 3; i++) Parts.add({ x: this.cx + rnd(-4, 4), y: this.y, vx: rnd(-10, 10), vy: rnd(-200, -120), life: 0.3, max: 0.3, col: pick(['#ffdf6a', '#ff8a2a', '#ff4a1a']), g: 0, size: 2, glow: true }); }
    if (this.warn && Math.random() < 0.3) Parts.add({ x: this.cx + rnd(-3, 3), y: this.y, vx: 0, vy: -40, life: 0.2, max: 0.2, col: '#ff8a2a', g: 0, size: 1, glow: true });
  }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x + 2, y, 12, 6, '#3a2a26'); R_(ctx, x + 4, y - 1, 8, 2, this.warn || this.on ? '#ff7a2a' : '#5a3a30'); }
  light(ctx, cam) { if (this.on) { glowDot(ctx, this.cx - cam.x, this.y - 20 - cam.y, 30, '255,130,40', 0.5); } }
}
class Barrier extends Ent {
  constructor(tx, ty, o) { super('barrier', tx * TS + 5, (ty - o.h + 1) * TS, 6, o.h * TS); this.period = o.period; this.ph = o.phase || 0; }
  update(dt) { this.t += dt; const c = ((this.t + this.ph) % this.period) / this.period; this.on = c < 0.5; this.warn = c > 0.85; if (this.on && overlap(this, G.player)) G.player.hurt(20, this.cx, { unblockable: true }); if (this.on && Math.random() < 0.15) Audio2.sfx('zap'); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    R_(ctx, x - 2, y - 3, 10, 4, '#3a3e48'); R_(ctx, x - 2, y + this.h - 2, 10, 3, '#3a3e48');
    if (this.on) { for (let i = 0; i < this.h; i += 2) R_(ctx, x + 2 + Math.round(Math.sin(i * 0.7 + this.t * 30) * 2), y + i, 2, 2, i % 4 ? '#bfefff' : '#6fdcff'); }
    else if (this.warn) { for (let i = 0; i < this.h; i += 6) R_(ctx, x + 2, y + i, 2, 1, '#4fa0c0'); }
  }
  light(ctx, cam) { if (this.on) { const x = this.cx - cam.x; ctx.fillStyle = 'rgba(120,220,255,0.18)'; ctx.fillRect(x - 8, this.y - cam.y, 16, this.h); } }
}
class Laser extends Ent {
  constructor(tx, ty, o) { super('laser', tx * TS, ty * TS + 6, o.w * TS, 4); this.period = o.period; this.ph = o.phase || 0; }
  update(dt) { this.t += dt; const c = ((this.t + this.ph) % this.period) / this.period; this.on = c > 0.55; this.warn = c > 0.35 && c <= 0.55; if (this.on && overlap(this, G.player)) G.player.hurt(20, null, { unblockable: true }); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    R_(ctx, x - 4, y - 3, 5, 10, '#3a3048'); R_(ctx, x + this.w - 1, y - 3, 5, 10, '#3a3048');
    if (this.on) { R_(ctx, x, y, this.w, 4, '#ff3a6a'); R_(ctx, x, y + 1, this.w, 2, '#ffd0e0'); }
    else if (this.warn) { for (let i = 0; i < this.w; i += 4) R_(ctx, x + i, y + 2, 2, 1, '#ff3a6a'); }
  }
  light(ctx, cam) { if (this.on) { ctx.fillStyle = 'rgba(255,60,110,0.25)'; ctx.fillRect(this.x - cam.x, this.y - cam.y - 5, this.w, 14); } }
}
class Icicle extends Ent {
  constructor(tx, ty) { super('icicle', tx * TS + 4, ty * TS, 8, 14); this.home = { x: this.x, y: this.y }; this.state = 'hang'; this.st = 0; }
  update(dt) {
    this.t += dt; this.st += dt; const p = G.player;
    if (this.state === 'hang') { if (Math.abs(p.cx - this.cx) < 20 && p.y > this.y) { this.state = 'shake'; this.st = 0; Audio2.sfx('freeze'); } }
    else if (this.state === 'shake') { if (this.st > 0.45) { this.state = 'fall'; this.vy = 0; } }
    else if (this.state === 'fall') {
      this.vy = Math.min(this.vy + GRAV * dt, 420); this.y += this.vy * dt;
      if (overlap(this, p)) { p.hurt(20, this.cx); this.shatter(); }
      else if (G.lv.solidAt(Math.floor(this.cx / TS), Math.floor((this.y + this.h) / TS)) || this.y > G.lv.ph) this.shatter();
    } else if (this.state === 'gone') { if (this.st > 3) { this.state = 'hang'; this.x = this.home.x; this.y = this.home.y; } }
  }
  shatter() { this.state = 'gone'; this.st = 0; Parts.debris(this.cx, this.y + this.h, 6, '#cfefff'); Audio2.sfx('freeze'); }
  draw(ctx, cam) {
    if (this.state === 'gone') return; const x = Math.round(this.x - cam.x) + (this.state === 'shake' ? rndi(-1, 1) : 0), y = Math.round(this.y - cam.y);
    R_(ctx, x, y, 8, 4, '#cfefff'); R_(ctx, x + 1, y + 4, 6, 4, '#a8dcf5'); R_(ctx, x + 2, y + 8, 4, 3, '#8ccbea'); R_(ctx, x + 3, y + 11, 2, 3, '#6fb6dd'); R_(ctx, x + 1, y, 2, 6, '#fff');
  }
}
class Wind extends Ent {
  constructor(tx, ty, o) { super('wind', tx * TS, 0, o.w * TS, (o.h || LH) * TS); }
  update(dt) { this.t += dt; const p = G.player; if (overlap(this, p)) p.inWind = 1; if (this.onScreen(Cam) && Math.random() < 0.6) Parts.add({ x: this.x + rnd(0, this.w), y: this.y + this.h, vx: 0, vy: -rnd(150, 260), life: 1.6, max: 1.6, col: 'rgba(230,240,255,0.5)', g: 0, size: 1 }); }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x); ctx.fillStyle = 'rgba(220,235,255,0.06)'; ctx.fillRect(x, 0, this.w, H); for (let i = 0; i < 6; i++) { const yy = ((this.t * 120 + i * 47) % (H + 20)); R_(ctx, x + (i * 7) % this.w, H - yy, 1, 8, 'rgba(230,240,255,0.25)'); } }
}
class MovingPlat extends Ent {
  constructor(tx, ty, o) { super('mplat', tx * TS, ty * TS, o.w * TS, 8); this.bx = this.x; this.by = this.y; this.ddx = (o.dx || 0) * TS; this.ddy = (o.dy || 0) * TS; this.sp = o.sp || 1; this.obj = { x: this.x, y: this.y, w: this.w, h: 8, top: true, active: true, dx: 0, dy: 0 }; G.lv.solids.push(this.obj); }
  update(dt) { this.t += dt; const k = (1 - Math.cos(this.t * this.sp)) / 2; const nx = this.bx + this.ddx * k, ny = this.by + this.ddy * k; this.obj.dx = nx - this.x; this.obj.dy = ny - this.y; this.x = this.obj.x = nx; this.y = this.obj.y = ny; }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const pal = G.lv.wd.pal; R_(ctx, x, y, this.w, 6, '#4a5060'); R_(ctx, x, y, this.w, 2, pal.tileTop); for (let i = 4; i < this.w - 2; i += 8) R_(ctx, x + i, y + 3, 2, 2, pal.accent); R_(ctx, x + 2, y + 6, this.w - 4, 2, '#2a2e38'); }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 8 - cam.y, 10, G.lv.wd.pal.light, 0.25); }
}
class FallPlat extends Ent {
  constructor(tx, ty, o) { super('fplat', tx * TS, ty * TS, o.w * TS, 8); this.by = this.y; this.state = 'idle'; this.st = 0; this.obj = { x: this.x, y: this.y, w: this.w, h: 8, top: true, active: true, dx: 0, dy: 0 }; G.lv.solids.push(this.obj); }
  update(dt) {
    this.t += dt; this.st += dt; const p = G.player; this.obj.dy = 0;
    if (this.state === 'idle' && p.ground && p.platform === this.obj) { this.state = 'shake'; this.st = 0; Audio2.sfx('clank'); }
    else if (this.state === 'shake' && this.st > 0.5) { this.state = 'fall'; this.st = 0; this.vy = 0; }
    else if (this.state === 'fall') { this.vy += GRAV * 0.7 * dt; const ny = this.y + this.vy * dt; this.obj.dy = ny - this.y; this.y = this.obj.y = ny; if (this.st > 1.5) { this.state = 'gone'; this.obj.active = false; this.st = 0; } }
    else if (this.state === 'gone' && this.st > 2.5) { this.state = 'idle'; this.y = this.obj.y = this.by; this.obj.active = true; Parts.ring(this.cx, this.y, 10); }
  }
  draw(ctx, cam) { if (this.state === 'gone') return; const x = Math.round(this.x - cam.x) + (this.state === 'shake' ? rndi(-1, 1) : 0), y = Math.round(this.y - cam.y); R_(ctx, x, y, this.w, 6, '#5a4e46'); R_(ctx, x, y, this.w, 2, '#9a8a76'); for (let i = 3; i < this.w; i += 6) R_(ctx, x + i, y + 2, 1, 4, '#2e2622'); }
}
class Block extends Ent {
  constructor(tx, ty) { super('block', tx * TS - 3, ty * TS - 6, 22, 22); this.obj = { x: this.x, y: this.y, w: 22, h: 22, active: true }; G.lv.solids.push(this.obj); this.push = 0; }
  update(dt) {
    const p = G.player; this.push = 0;
    const touchingR = p.ground && Math.abs(p.x + p.w - this.x) < 1.5 && p.y + p.h > this.y + 4 && p.y < this.y + this.h, touchingL = p.ground && Math.abs(p.x - (this.x + this.w)) < 1.5 && p.y + p.h > this.y + 4 && p.y < this.y + this.h;
    let dir = 0; if (touchingR && Input.down('right')) dir = 1; if (touchingL && Input.down('left')) dir = -1;
    if (dir) { if (p.has('arm2')) { this.vx = dir * 40; this.push = dir; } else if (!this.tipT || this.tipT < 0) { G.toast(L({ fr: 'Trop lourd : il faut un second bras', en: 'Too heavy: you need a second arm' }), '#ffb07a'); this.tipT = 3; } }
    else this.vx = 0;
    this.tipT = (this.tipT || 0) - dt;
    this.obj.active = false; this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL); const r = moveBody(G.lv, this, dt); this.obj.active = true; this.obj.x = this.x; this.obj.y = this.y;
    if (this.push && Math.random() < 0.3) Parts.dust(this.push > 0 ? this.x : this.x + this.w, this.y + this.h, 1);
  }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x, y, 22, 22, '#6a5e52'); R_(ctx, x + 1, y + 1, 20, 3, '#a08c76'); R_(ctx, x, y + 19, 22, 3, '#3a3028'); R_(ctx, x + 3, y + 7, 16, 9, '#4a4038'); for (let i = 0; i < 3; i++) R_(ctx, x + 5 + i * 5, y + 9, 3, 5, i % 2 ? '#e0a020' : '#222'); }
}
class Door extends Ent {
  constructor(tx, ty, o) { super('door', tx * TS, (ty - o.h + 1) * TS, 16, o.h * TS); this.key = o.key; this.hack = o.hack; this.open = 0; this.opening = false; this.obj = { x: this.x, y: this.y, w: 16, h: this.h, active: true }; G.lv.solids.push(this.obj); this.baseY = this.y; }
  trigger() { if (!this.opening) { this.opening = true; Audio2.sfx('door'); Cam.shake(1.5, 0.3); } }
  update(dt) { if (this.opening && this.open < 1) { this.open = Math.min(1, this.open + dt * 1.2); this.obj.y = this.baseY - this.open * this.h; if (this.open >= 1) this.obj.active = false; } }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.baseY - cam.y - this.open * this.h);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 2, Math.round(this.baseY - cam.y), 20, this.h); ctx.clip();
    R_(ctx, x, y, 16, this.h, '#3a3f4a'); R_(ctx, x + 1, y, 3, this.h, '#6a7080'); for (let i = 0; i < this.h; i += 8) R_(ctx, x, y + i, 16, 1, '#232730');
    R_(ctx, x + 6, y + this.h / 2 - 4, 4, 8, this.hack ? '#ff4a6a' : '#e0a020'); ctx.restore();
  }
  light(ctx, cam) { if (this.open < 1) glowDot(ctx, this.cx - cam.x, this.baseY + this.h / 2 - cam.y, 8, this.hack ? '255,70,100' : '255,180,40', 0.4); }
}
function triggerKey(key) { for (const e of G.ents) if ((e.type === 'door') && e.key === key) e.trigger(); }
class Target extends Ent {
  constructor(tx, ty, o) { super('target', tx * TS + 2, ty * TS + 2, 12, 12); this.key = o.key; this.hittable = true; this.done = false; }
  hurt() { if (this.done) return; this.done = true; this.hittable = false; triggerKey(this.key); Audio2.sfx('select'); Parts.spark(this.cx, this.cy, 10, '#7fff9a'); }
  update(dt) { this.t += dt; }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x + 5, y + 12, 2, 6, '#333'); R_(ctx, x, y, 12, 12, '#2a2e36'); R_(ctx, x + 2, y + 2, 8, 8, this.done ? '#4aff7a' : (Math.sin(this.t * 6) > 0 ? '#ff4a4a' : '#aa2a2a')); R_(ctx, x + 4, y + 4, 4, 4, '#fff'); }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 10, this.done ? '80,255,120' : '255,70,70', 0.45); }
}
class Terminal extends Ent {
  constructor(tx, ty, o) { super('terminal', tx * TS, ty * TS - 4, 14, 20); this.key = o.key; this.done = false; this.interactable = true; this.boss = o.boss; }
  interact(p) {
    if (this.done) return;
    if (!p.has('hack')) { G.toast(T('needHack'), '#ff8a8a'); Audio2.sfx('deny'); return; }
    this.done = true; this.interactable = false; Audio2.sfx('hack'); triggerKey(this.key); Parts.spark(this.cx, this.y, 12, '#8ff'); G.toast(T('hackIt') + ' ✓', '#8ff');
    if (this.boss && G.boss) G.boss.terminalHacked(this.key);
  }
  update(dt) { this.t += dt; if (this.boss && this.done && G.boss && G.boss.shieldUp && !G.boss.hacked[this.key]) { this.done = false; this.interactable = true; } }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    R_(ctx, x + 4, y + 10, 6, 10, '#2a2e36'); R_(ctx, x, y, 14, 11, '#3a404c'); R_(ctx, x + 2, y + 2, 10, 7, this.done ? '#1a4a3a' : '#0a1a22');
    if (!this.done) { for (let i = 0; i < 3; i++) R_(ctx, x + 3, y + 3 + i * 2, ((this.t * 8 + i * 3) % 8) | 0, 1, '#4affd0'); } else R_(ctx, x + 4, y + 4, 6, 3, '#4aff8a');
    if (dist(G.player.cx, G.player.cy, this.cx, this.cy) < 30 && !this.done) G.prompt = { x: this.cx, y: this.y - 6, text: Input.label('interact') + ' · ' + T('hackIt') };
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 5 - cam.y, 12, this.done ? '80,255,150' : '80,255,220', 0.35); }
}
class Anchor extends Ent {
  constructor(tx, ty) { super('anchor', tx * TS + 3, ty * TS + 3, 10, 10); }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const p = G.player;
    R_(ctx, x + 4, y - 30, 2, 30, '#2a2e36'); R_(ctx, x, y, 10, 10, '#4a505c'); R_(ctx, x + 2, y + 2, 6, 6, '#1a1e24'); R_(ctx, x + 3, y + 3, 4, 4, Save.data.abilities.grapple ? '#ffcf4a' : '#6a5a3a');
    if (Save.data.abilities.grapple && !p.rope && dist(p.cx, p.cy, this.cx, this.cy) < 135 && this.cy < p.cy + 8) { ctx.strokeStyle = 'rgba(255,220,90,0.5)'; ctx.strokeRect(x - 2.5, y - 2.5, 15, 15); }
  }
  light(ctx, cam) { if (Save.data.abilities.grapple) glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 10, '255,210,80', 0.35); }
}
class Crate extends Ent {
  constructor(tx, ty) { super('crate', tx * TS + 2, ty * TS + 4, 12, 12); this.hittable = true; this.hp = 10; }
  hurt(d) { this.hp -= d; Audio2.sfx('clank'); Parts.spark(this.cx, this.cy, 3, '#cba'); if (this.hp <= 0) { this.dead = true; Parts.debris(this.cx, this.cy, 8, '#7a6a5a'); Audio2.sfx('hit'); dropLoot(this.cx, this.cy, [['scrap', 2.5], [pick(G.lv.wd.mats), 0.6]]); } }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x, y, 12, 12, '#6e5a46'); R_(ctx, x + 1, y + 1, 10, 2, '#9a8064'); R_(ctx, x, y + 10, 12, 2, '#3e3226'); R_(ctx, x + 5, y + 3, 2, 7, '#4e3e30'); R_(ctx, x + 2, y + 6, 8, 1, '#4e3e30'); }
}
class Chest extends Ent {
  constructor(tx, ty, o) { super('chest', tx * TS, ty * TS + 4, 16, 12); this.interactable = true; this.opened = false; this.tier = (o && o.tier) || 1; this.key = G.key('chest', tx); if (G.lvState.chests[this.key]) { this.opened = true; this.interactable = false; } }
  interact() {
    if (this.opened) return; this.opened = true; this.interactable = false; G.lvState.chests[this.key] = 1; Audio2.sfx('chest'); G.toast(T('chestGot'), '#ffe27a');
    const m = G.lv.wd.mats; dropLoot(this.cx, this.y, [['scrap', 6], [m[m.length - 1], 1.5], [m[m.length - 2], 2], [m[1], 2]]);
    if (Math.random() < 0.5) G.ents.push(new Pickup(this.cx, this.y, 'health', true));
    Parts.spark(this.cx, this.y, 16, '#ffe27a');
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    R_(ctx, x, y + 4, 16, 8, '#4a4038'); R_(ctx, x, y + 10, 16, 2, '#2a2420');
    if (!this.opened) { R_(ctx, x, y, 16, 5, '#5e5248'); R_(ctx, x + 1, y, 14, 1, '#8a7a68'); R_(ctx, x + 6, y + 3, 4, 4, '#ffcf4a'); }
    else { R_(ctx, x, y - 3, 16, 3, '#5e5248'); R_(ctx, x + 2, y + 4, 12, 2, '#ffcf4a'); }
    if (!this.opened && dist(G.player.cx, G.player.cy, this.cx, this.cy) < 28) G.prompt = { x: this.cx, y: this.y - 6, text: Input.label('interact') + ' · ' + T('open') };
  }
  light(ctx, cam) { if (!this.opened) glowDot(ctx, this.cx - cam.x, this.y + 5 - cam.y, 12, '255,200,80', 0.35); }
}
class Pickup extends Ent {
  constructor(x, y, m, burst) { super('pickup', x - 3, y - 3, 6, 6); this.m = m; if (burst) { this.vx = rnd(-90, 90); this.vy = rnd(-220, -100); } this.life = 0; this.free = !burst; }
  update(dt) {
    this.t += dt; this.life += dt; const p = G.player; const st = p.st;
    const d = dist(p.cx, p.cy, this.cx, this.cy);
    if (this.life > 0.35 && d < st.magnet && !p.dead) { const a = Math.atan2(p.cy - this.cy, p.cx - this.cx); const s = 260 * (1 - d / st.magnet) + 80; this.vx = Math.cos(a) * s; this.vy = Math.sin(a) * s; this.x += this.vx * dt; this.y += this.vy * dt; }
    else if (!this.free) { this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL); this.vx *= 0.98; const r = moveBody(G.lv, this, dt); if (r.ground) { this.vx *= 0.7; } if (r.hitY > 0 && Math.abs(this.vy) < 5) this.vy = 0; }
    if (this.y > G.lv.ph + 20) this.dead = true;
    if (this.life > 0.25 && overlap(this, p) && !p.dead) this.collect();
  }
  collect() {
    this.dead = true; const p = G.player;
    if (this.m === 'health') { p.heal(p.st.maxHp * 0.3); Audio2.sfx('upgrade'); return; }
    Save.data.mats[this.m] = (Save.data.mats[this.m] || 0) + 1; G.loot[this.m] = (G.loot[this.m] || 0) + 1; G.score += 5 * (1 + MAT[this.m].rar * 3);
    if (this.m === 'battery') p.en = Math.min(p.st.maxEn, p.en + 12);
    Audio2.sfx(MAT[this.m].rar >= 2 ? 'rare' : 'pickup'); G.lastLoot = { m: this.m, t: 2 };
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y + (this.free ? Math.sin(this.t * 3) * 2 : 0));
    if (this.m === 'health') { R_(ctx, x - 1, y - 1, 8, 8, '#1a3a22'); R_(ctx, x + 2, y, 2, 6, '#7fffa0'); R_(ctx, x, y + 2, 6, 2, '#7fffa0'); return; }
    const c = MAT[this.m].col; const r = MAT[this.m].rar;
    if (r >= 3) { R_(ctx, x + 1, y, 4, 6, c); R_(ctx, x, y + 2, 6, 2, c); R_(ctx, x + 2, y + 1, 1, 2, '#fff'); }
    else if (this.m === 'battery') { R_(ctx, x + 1, y, 4, 6, '#2a3a2a'); R_(ctx, x + 2, y + 1, 2, 4, c); R_(ctx, x + 2, y - 1, 2, 1, '#ccc'); }
    else if (this.m === 'chip') { R_(ctx, x, y + 1, 6, 4, '#123'); R_(ctx, x + 1, y + 2, 4, 2, c); R_(ctx, x, y, 1, 6, '#999'); R_(ctx, x + 5, y, 1, 6, '#999'); }
    else { R_(ctx, x, y + 1, 6, 4, shade(c, -0.3)); R_(ctx, x + 1, y, 4, 4, c); R_(ctx, x + 1, y, 2, 1, shade(c, 0.4)); }
  }
  light(ctx, cam) { const r = this.m === 'health' ? 0 : MAT[this.m].rar; if (r >= 2 || this.m === 'health') glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 8, r >= 4 ? '255,210,90' : r >= 3 ? '180,140,255' : '120,255,200', 0.4); }
}
class Fragment extends Ent {
  constructor(tx, ty, o) { super('fragment', tx * TS + 3, ty * TS + 2, 10, 12); this.idx = o.idx; this.req = o.req; this.got = !!(G.fragState[this.idx]); }
  locked() { return this.req && !Save.data.abilities[this.req]; }
  update(dt) {
    this.t += dt; if (this.got || this.dead) return; const p = G.player;
    if (overlap(this, p) && !p.dead) {
      this.dead = true; G.fragState[this.idx] = true; G.newFrags++; Audio2.sfx('fragment'); G.toast(T('fragmentGot') + ' ' + (G.fragState.filter(Boolean).length) + '/3', '#9ef'); Parts.spark(this.cx, this.cy, 20, '#9ef', 160); Parts.ring(this.cx, this.cy, 20); G.score += 500;
    }
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y + Math.sin(this.t * 2.5) * 2);
    const show = this.got ? 0.35 : 1; ctx.globalAlpha = show;
    R_(ctx, x + 2, y, 6, 12, '#1a3a4a'); R_(ctx, x, y + 2, 10, 8, '#1a3a4a'); R_(ctx, x + 2, y + 2, 6, 8, '#6ff0ff'); R_(ctx, x + 3, y + 3, 2, 3, '#fff'); R_(ctx, x + 4, y + 7, 3, 1, '#1a6a7a');
    ctx.globalAlpha = 1;
    if (this.locked() && !this.got) {
      const p = G.player; R_(ctx, x + 1, y - 9, 8, 7, '#2a1a1a'); R_(ctx, x + 2, y - 8, 6, 5, '#ff9a5a'); R_(ctx, x + 3, y - 11, 4, 3, '#2a1a1a'); R_(ctx, x + 4, y - 10, 2, 2, '#0b0d12'); R_(ctx, x + 4, y - 7, 2, 2, '#2a1a1a');
      if (dist(p.cx, p.cy, this.cx, this.cy) < 110) G.prompt = { x: this.cx, y: this.y - 18, text: L({ fr: 'Module requis : ', en: 'Requires: ' }) + L(ABILITIES[this.req].name) + L({ fr: ' · revenez plus tard', en: ' · come back later' }) };
    }
  }
  light(ctx, cam) { if (!this.got) glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 18, this.locked() ? '255,150,90' : '110,240,255', 0.55); }
}
class Checkpoint extends Ent {
  constructor(tx, ty) { super('checkpoint', tx * TS + 2, ty * TS - 12, 12, 28); this.on = false; }
  update(dt) {
    this.t += dt; const p = G.player;
    if (!this.on && overlap(this, p) && !p.dead) {
      this.on = true; G.respawn = { x: this.x, y: this.y + this.h - p.h }; Audio2.sfx('checkpoint'); G.toast(T('checkpoint'), '#8ff'); Parts.ring(this.cx, this.y + 6, 22); Parts.spark(this.cx, this.y + 4, 14, '#8ff');
      p.heal(p.st.maxHp); p.kits = Math.max(p.kits, p.st.kitsMax); G.commit(); Save.write();
    }
  }
  draw(ctx, cam) { const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x + 4, y + 8, 4, 20, '#3a404a'); R_(ctx, x + 1, y + 24, 10, 4, '#2a2e36'); R_(ctx, x + 2, y, 8, 9, '#4a505c'); R_(ctx, x + 3, y + 2, 6, 5, this.on ? '#6ff0ff' : '#2a3a44'); if (this.on) R_(ctx, x + 4, y + 3 + Math.round(Math.sin(this.t * 4)), 4, 1, '#fff'); }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y + 4 - cam.y, this.on ? 30 : 10, this.on ? '110,240,255' : '120,160,180', this.on ? 0.5 : 0.25); }
}
class Exit extends Ent {
  constructor(tx, ty, o) { super('exit', tx * TS - 4, ty * TS - 16, 24, 32); this.hidden = !!(o && o.hidden); }
  update(dt) { this.t += dt; if (this.hidden) return; const p = G.player; if (overlap(this, p) && !p.dead && !G.ending) G.levelComplete(); }
  draw(ctx, cam) {
    if (this.hidden) return; const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
    R_(ctx, x, y, 24, 32, '#2a303a'); R_(ctx, x + 3, y + 3, 18, 29, '#0c1a22'); R_(ctx, x + 3, y + 3, 18, 29, 'rgba(110,240,255,' + (0.25 + Math.sin(this.t * 3) * 0.1) + ')');
    R_(ctx, x, y, 24, 3, '#6ff0ff'); R_(ctx, x + 8, y - 6, 8, 6, '#2a303a'); R_(ctx, x + 10, y - 4, 4, 2, '#6ff0ff');
    for (let i = 0; i < 4; i++) { const yy = y + 32 - ((this.t * 30 + i * 8) % 29); R_(ctx, x + 6 + i * 4, yy, 1, 3, 'rgba(200,255,255,0.7)'); }
  }
  light(ctx, cam) { if (!this.hidden) glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 40, '110,240,255', 0.45); }
}
class Arena extends Ent {
  constructor(tx, ty, o) { super('arena', tx * TS, 0, o.w * TS, LH * TS); this.lock = o.lock; this.state = 'idle'; this.gates = []; }
  update(dt) {
    const p = G.player; const mine = G.ents.filter(e => e.arena && e.enemy && !e.dead);
    if (this.state === 'idle' && this.lock && p.x > this.x + 24 && p.x < this.x + this.w - 24 && mine.length) {
      this.state = 'locked'; Audio2.sfx('door'); G.toast(T('arenaLock'), '#ff9a7a'); Cam.shake(2, 0.3);
      for (const gx of [this.x - TS, this.x + this.w]) { const g2 = { x: gx, y: 0, w: TS, h: G.lv.ph, active: true, gate: true }; G.lv.solids.push(g2); this.gates.push(g2); }
      for (const e of mine) { e.alert = 1; if (e.state === 'patrol') e.state = 'chase'; }
    }
    if (this.state === 'locked' && !mine.length) { this.state = 'done'; for (const g2 of this.gates) g2.active = false; Audio2.sfx('checkpoint'); }
  }
  draw(ctx, cam) {
    if (this.state !== 'locked') return;
    for (const g2 of this.gates) { const x = Math.round(g2.x - cam.x); for (let y = 0; y < H; y += 4) R_(ctx, x + 6, y, 4, 2, (y / 4 + Math.floor(this.t * 10)) % 2 ? '#ff4a5a' : '#ff9aa0'); }
    this.t += 1 / 60;
  }
  light(ctx, cam) { if (this.state === 'locked') for (const g2 of this.gates) { ctx.fillStyle = 'rgba(255,60,80,0.15)'; ctx.fillRect(g2.x - cam.x, 0, TS, H); } }
}

function spawnEntity(e) {
  const x = e.tx * TS, y = e.ty * TS;
  switch (e.t) {
    case 'spider': return new Spider(x, y, e);
    case 'drone': return new Drone(x, y, e);
    case 'armored': return new Armored(x, y, e);
    case 'turret': return new Turret(x, y, e);
    case 'hunter': return new Hunter(x, y, e);
    case 'titan': return new Titan(x - 8, y, e);
    case 'press': return new Press(e.tx, e.ty, e);
    case 'gear': return new Gear(e.tx, e.ty, e);
    case 'firejet': return new FireJet(e.tx, e.ty, e);
    case 'barrier': return new Barrier(e.tx, e.ty, e);
    case 'laser': return new Laser(e.tx, e.ty, e);
    case 'icicle': return new Icicle(e.tx, e.ty);
    case 'wind': return new Wind(e.tx, e.ty, e);
    case 'mplat': return new MovingPlat(e.tx, e.ty, e);
    case 'fplat': return new FallPlat(e.tx, e.ty, e);
    case 'block': return new Block(e.tx, e.ty);
    case 'door': return new Door(e.tx, e.ty, e);
    case 'target': return new Target(e.tx, e.ty, e);
    case 'terminal': return new Terminal(e.tx, e.ty, e);
    case 'anchor': return new Anchor(e.tx, e.ty);
    case 'crate': return new Crate(e.tx, e.ty);
    case 'chest': return new Chest(e.tx, e.ty, e);
    case 'pickup': { const p = new Pickup(x + 8, y + 8, e.m, false); return p; }
    case 'health': { const p = new Pickup(x + 8, y + 10, 'health', false); return p; }
    case 'fragment': return new Fragment(e.tx, e.ty, e);
    case 'checkpoint': return new Checkpoint(e.tx, e.ty);
    case 'exit': return new Exit(e.tx, e.ty, e);
    case 'arena': return new Arena(e.tx, e.ty, e);
    case 'boss': return makeBoss(e);
    case 'bossgate': return new BossGate(e.tx, e.ty, e);
  }
  return null;
}
class BossGate extends Ent {
  constructor(tx, ty, o) { super('bossgate', tx * TS, (ty - o.h + 1) * TS, 16, o.h * TS); this.closed = false; this.obj = { x: this.x, y: this.y, w: 16, h: this.h, active: false }; G.lv.solids.push(this.obj); }
  update(dt) { const p = G.player; if (!this.closed && p.x > this.x + 40) { this.closed = true; this.obj.active = true; Audio2.sfx('door'); Cam.shake(3, 0.3); if (G.boss) G.boss.wake(); } }
  draw(ctx, cam) { if (!this.closed) return; const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x, y, 16, this.h, '#3a3f4a'); for (let i = 0; i < this.h; i += 8) R_(ctx, x, y + i, 16, 2, '#ff4a5a'); }
}

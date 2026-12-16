// ============================================================
// player: R-01
// ============================================================
function playerStats() {
  const d = Save.data, u = d.upgrades, ab = d.abilities, core = (u.core || 0) ? 1.2 : 1;
  return {
    maxHp: Math.round(100 * (1 + 0.25 * (u.hull || 0)) * (ab.armor ? 1.3 : 1) * core * (d.ng ? 1.1 : 1)),
    maxEn: Math.round(60 * (1 + 0.25 * (u.battery || 0)) * core),
    enRegen: 7 * (1 + 0.6 * (u.regen || 0)) + (ab.reactor ? 6 : 0),
    hpRegen: ab.reactor ? 1.4 : 0,
    speed: 104 * (1 + 0.08 * (u.servo || 0)) * (u.core ? 1.05 : 1),
    melee: 10 * (ab.arm2 ? 1.35 : 1) * (1 + 0.4 * (u.blade || 0)) * core,
    shot: 8 * (1 + 0.6 * (u.plasma || 0)) * core, pierce: !!u.laser,
    magnet: 26 + 28 * (u.magnet || 0), kitsMax: 1 + (u.kits || 0), vision: !!u.vision,
    dashCd: u.airdash >= 1 ? 0.3 : 0.45, dashLen: 0.16 + 0.04 * (u.airdash || 0), airDashes: ab.thrusters ? 2 : 1,
    overcharge: u.overcharge ? 1 : 0
  };
}

class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 12; this.h = 30; this.vx = 0; this.vy = 0; this.face = 1;
    this.st = playerStats(); this.hp = this.st.maxHp; this.en = this.st.maxEn; this.kits = this.st.kitsMax;
    this.ground = false; this.coyote = 0; this.jumpBuf = 0; this.jumps = 0; this.airDash = 0;
    this.dashT = 0; this.dashCd = 0; this.inv = 0; this.atkT = 0; this.atkCombo = 0; this.atkCd = 0; this.atkHit = new Set();
    this.shotCd = 0; this.chargeT = 0; this.shield = false; this.wallDir = 0; this.wallLock = 0; this.gliding = false;
    this.rope = null; this.repairT = 0; this.anim = 0; this.runT = 0; this.dead = false; this.deadT = 0; this.hurtT = 0;
    this.lastSafe = { x, y }; this.damageTaken = 0; this.squash = 0; this.landT = 0; this.trail = [];
    this.platform = null; this.inWind = 0; this.onIce = false; this.conv = 0;
  }
  has(a) { return !!Save.data.abilities[a]; }
  get cx() { return this.x + this.w / 2; } get cy() { return this.y + this.h / 2; }
  hurt(dmg, srcX, opts) {
    if (this.inv > 0 || this.dead || G.cutscene) return false;
    opts = opts || {};
    if (this.dashT > 0 && !opts.unblockable) return false;
    let d = dmg * (Save.data.ng ? 1.5 : 1);
    if (this.shield && srcX != null && sign(srcX - this.cx) === this.face && !opts.unblockable) { d *= 0.15; this.en -= 8; Audio2.sfx('shield'); Parts.spark(this.cx + this.face * 8, this.cy, 6, '#8ff'); if (d < 1) { this.inv = 0.2; return false; } }
    if (Save.settings.assist) d *= 0.5;
    d = Math.round(d); this.hp -= d; this.damageTaken += d; G.damage += d;
    this.inv = 1.0; this.hurtT = 0.25; this.rope = null; this.repairT = 0;
    const dir = srcX == null ? -this.face : sign(this.cx - srcX) || -this.face;
    this.vx = dir * 140; this.vy = -200; this.dashT = 0;
    Audio2.sfx('hurt'); Cam.shake(3, 0.2); Parts.spark(this.cx, this.cy, 10, '#ff6a4a'); G.flash = 0.12;
    Parts.text(this.cx, this.y - 4, '-' + d, '#ff7a6a');
    if (this.hp <= 0) this.die();
    return true;
  }
  die() {
    this.hp = 0; this.dead = true; this.deadT = 0; Save.data.stats.deaths++;
    Audio2.sfx('bigboom'); Cam.shake(6, 0.5); Parts.debris(this.cx, this.cy, 18, '#7a8a90'); Parts.smoke(this.cx, this.cy, 10); Parts.spark(this.cx, this.cy, 25, '#9ef');
  }
  heal(v) { const before = this.hp; this.hp = Math.min(this.st.maxHp, this.hp + v); if (this.hp > before) Parts.text(this.cx, this.y - 6, '+' + Math.round(this.hp - before), '#7fffa0'); }
  fallOut() {
    this.hurt(20, null, { unblockable: true });
    if (!this.dead) { this.x = this.lastSafe.x; this.y = this.lastSafe.y - 2; this.vx = 0; this.vy = 0; this.rope = null; Parts.ring(this.cx, this.cy, 18); }
  }
  update(dt) {
    const lv = G.lv; const st = this.st;
    this.anim += dt;
    if (this.dead) { this.deadT += dt; return; }
    if (G.cutscene) { this.vx *= 0.8; this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL); const r = moveBody(lv, this, dt); this.ground = r.ground; return; }
    const left = Input.down('left'), right = Input.down('right'), up = Input.down('up'), down = Input.down('down');
    const ix = (right ? 1 : 0) - (left ? 1 : 0);
    this.inv = Math.max(0, this.inv - dt); this.hurtT = Math.max(0, this.hurtT - dt); this.dashCd = Math.max(0, this.dashCd - dt);
    this.atkCd = Math.max(0, this.atkCd - dt); this.shotCd = Math.max(0, this.shotCd - dt); this.wallLock = Math.max(0, this.wallLock - dt);
    this.squash = Math.max(0, this.squash - dt * 4); this.landT = Math.max(0, this.landT - dt);
    // regen
    if (!this.shield && !this.gliding) this.en = Math.min(st.maxEn, this.en + st.enRegen * dt);
    if (st.hpRegen) this.hp = Math.min(st.maxHp, this.hp + st.hpRegen * dt);
    // shield
    this.shield = this.has('shield') && Input.down('shield') && this.en > 1 && this.dashT <= 0 && !this.rope;
    if (this.shield) this.en -= 9 * dt;
    // repair
    if (Input.hit('repair') && this.kits > 0 && this.hp < st.maxHp && this.ground && this.repairT <= 0) { this.repairT = 0.7; Audio2.sfx('upgrade'); }
    if (this.repairT > 0) {
      this.repairT -= dt; this.vx *= 0.7; Parts.add({ x: this.cx + rnd(-6, 6), y: this.cy + rnd(-8, 8), vx: 0, vy: -30, life: 0.4, max: 0.4, col: '#7fffa0', g: 0, size: 1, glow: true });
      if (this.repairT <= 0) { this.kits--; this.heal(st.maxHp * 0.5); Parts.ring(this.cx, this.cy, 20, 'rgba(120,255,160,1)'); }
    }
    // grapple
    if (this.rope) { this.updateRope(dt, ix); return; }
    if (Input.hit('grapple') && this.has('grapple')) this.tryGrapple();
    // dash
    if (Input.hit('dash') && this.has('dash') && this.dashCd <= 0 && this.en >= 6 && (this.ground || this.airDash < st.airDashes)) {
      this.dashT = st.dashLen; this.dashCd = st.dashCd; this.en -= 6; if (!this.ground) this.airDash++;
      if (ix) this.face = ix; this.vy = 0; Audio2.sfx('dash'); Parts.dust(this.cx, this.y + this.h, 5);
    }
    if (this.dashT > 0) {
      this.dashT -= dt; this.vx = this.face * 310; this.vy = 0;
      this.trail.push({ x: this.x, y: this.y, a: 0.5, f: this.face });
      const r = moveBody(lv, this, dt); this.afterMove(r, dt); return;
    }
    // horizontal movement
    const slow = this.shield ? 0.45 : this.repairT > 0 ? 0 : 1;
    const target = ix * st.speed * slow * (this.act ? 0.25 : 1);
    const ice = this.onIce && this.ground;
    const accel = this.ground ? (ice ? 260 : (ix ? 1300 : 1600)) : 850;
    if (this.wallLock <= 0 && this.hurtT <= 0) {
      if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt); else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
    }
    if (ix && !this.act && this.hurtT <= 0 && !(this.aimT > 0)) this.face = ix;
    // jumping
    if (this.ground) { this.coyote = 0.1; this.jumps = 0; this.airDash = 0; } else this.coyote -= dt;
    if (Input.hit('jump')) this.jumpBuf = 0.13; else this.jumpBuf -= dt;
    const drop = down && this.jumpBuf > 0 && this.ground && this.onOneWay();
    if (drop) { this.dropT = 0.25; this.jumpBuf = 0; this.y += 1; }
    this.dropT = Math.max(0, (this.dropT || 0) - dt);
    // wall slide
    this.wallDir = 0;
    if (this.has('wall') && !this.ground && this.vy > 0) {
      if (ix < 0 && lv.rectHits(this.x - 1, this.y + 2, this.w, this.h - 4)) this.wallDir = -1;
      else if (ix > 0 && lv.rectHits(this.x + 1, this.y + 2, this.w, this.h - 4)) this.wallDir = 1;
      if (this.wallDir) { this.vy = Math.min(this.vy, 70); this.airDash = 0; this.jumps = 1; if (Math.random() < 0.3) Parts.add({ x: this.cx + this.wallDir * 5, y: this.y + this.h - 4, vx: -this.wallDir * 20, vy: -10, life: 0.3, max: 0.3, col: '#ffcf8a', g: 0, size: 1, glow: true }); }
    }
    if (this.jumpBuf > 0 && this.repairT <= 0) {
      if (this.coyote > 0) { this.vy = -318; this.coyote = 0; this.jumpBuf = 0; this.jumps = 1; Audio2.sfx('jump'); Parts.dust(this.cx, this.y + this.h, 4); this.squash = -0.5; }
      else if (this.wallDir) { this.vy = -300; this.vx = -this.wallDir * 175; this.face = -this.wallDir; this.wallLock = 0.16; this.jumpBuf = 0; Audio2.sfx('jump'); Parts.dust(this.cx + this.wallDir * 5, this.cy, 5); }
      else if (this.has('djump') && this.jumps < 2) { this.vy = -285; this.jumps = 2; this.jumpBuf = 0; Audio2.sfx('djump'); Parts.ring(this.cx, this.y + this.h, 8, 'rgba(160,240,255,1)'); for (let i = 0; i < 6; i++) Parts.add({ x: this.cx + rnd(-3, 3), y: this.y + this.h, vx: rnd(-20, 20), vy: rnd(40, 90), life: 0.3, max: 0.3, col: '#8ef', g: 0, size: 1, glow: true }); }
    }
    // variable jump / gravity / glide
    let grav = GRAV;
    if (this.vy < 0 && !Input.down('jump')) grav *= 2.4;
    this.gliding = this.has('glide') && !this.ground && this.vy > 0 && Input.down('jump') && this.en > 0.5 && this.jumpBuf <= 0;
    this.vy = Math.min(this.vy + grav * dt, MAX_FALL);
    if (this.gliding) { this.vy = Math.min(this.vy, 42); this.en -= 3 * dt; if (Math.random() < 0.5) Parts.add({ x: this.cx - this.face * 4, y: this.y + 6, vx: -this.face * 20, vy: 40, life: 0.25, max: 0.25, col: '#ffb24a', g: 0, size: 1, glow: true }); }
    // wind
    if (this.inWind > 0) { this.vy = lerp(this.vy, -150, Math.min(1, dt * 4)); this.inWind = 0; }
    // conveyor
    if (this.ground && this.conv) this.carry = (this.carry || 0) + this.conv * 50 * dt;
    // melee combo + mouse-aimed weapons (see 10b_hero.js)
    this.updateMelee(dt);
    this.updateGuns(dt);
    // interact
    if (Input.hit('interact')) this.interact();
    const ow = this.platform;
    if (ow && this.ground) { this.carry = (this.carry || 0) + (ow.dx || 0); this.y += (ow.dy || 0); }
    const r = moveBody(lv, this, dt, { dropThrough: this.dropT > 0 });
    this.afterMove(r, dt);
    // footsteps
    if (this.ground && Math.abs(this.vx) > 20) { this.runT += dt * Math.abs(this.vx) / 60; if (this.runT > 1) { this.runT = 0; Audio2.sfx('step'); } }
  }
  afterMove(r, dt) {
    const lv = G.lv;
    const was = this.ground; this.ground = r.ground; this.platform = r.platform;
    if (this.ground && !was && this.vy >= 0) { this.squash = 0.6; this.landT = 0.12; Audio2.sfx('land'); Parts.dust(this.cx, this.y + this.h, 4); }
    this.onIce = r.groundTile === TILE.ICE; this.conv = r.groundTile === TILE.CONVR ? 1 : r.groundTile === TILE.CONVL ? -1 : 0;
    if (r.hitX && this.dashT > 0) this.dashT = 0;
    // tile hazards
    const x0 = Math.floor((this.x + 2) / TS), x1 = Math.floor((this.x + this.w - 2) / TS), y0 = Math.floor((this.y + 4) / TS), y1 = Math.floor((this.y + this.h - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = lv.t(tx, ty);
      if (t === TILE.SPIKE && this.y + this.h > ty * TS + 7) { if (this.hurt(15, null, { unblockable: true })) this.vy = -260; }
      else if (t === TILE.CSPIKE) this.hurt(15, null, { unblockable: true });
      else if (t === TILE.LAVA && this.y + this.h > ty * TS + 4) { this.hurt(25, null, { unblockable: true }); this.vy = -380; Parts.spark(this.cx, this.y + this.h, 10, '#ff8a3a'); }
    }
    // safe spot
    if (this.ground && !r.platform && this.inv <= 0) {
      const fy = Math.floor((this.y + this.h + 2) / TS);
      const okL = lv.solidAt(Math.floor((this.x - 6) / TS), fy) || lv.t(Math.floor((this.x - 6) / TS), fy) === TILE.ONEWAY;
      const okR = lv.solidAt(Math.floor((this.x + this.w + 6) / TS), fy) || lv.t(Math.floor((this.x + this.w + 6) / TS), fy) === TILE.ONEWAY;
      if (okL && okR) { let haz = false; for (let tx = x0 - 1; tx <= x1 + 1; tx++) { const t = lv.t(tx, fy - 1); if (t === TILE.SPIKE || t === TILE.LAVA) haz = true; } if (!haz) { this.lastSafe.x = this.x; this.lastSafe.y = this.y; } }
    }
    if (this.y > lv.ph + 30) this.fallOut();
    if (this.x < 0) this.x = 0;
    if (this.y < -40) { this.y = -40; if (this.vy < 0) this.vy = 0; }
    for (const t of this.trail) t.a -= dt * 2.5; this.trail = this.trail.filter(t => t.a > 0);
  }
  onOneWay() { const fy = Math.floor((this.y + this.h + 1) / TS); const x0 = Math.floor(this.x / TS), x1 = Math.floor((this.x + this.w - 1) / TS); let ow = false, solid = false; for (let tx = x0; tx <= x1; tx++) { const t = G.lv.t(tx, fy); if (t === TILE.ONEWAY) ow = true; if (SOLID_T.has(t)) solid = true; } return (ow && !solid) || (this.platform && this.platform.top); }
  meleeBox() { const reach = Save.data.abilities.arm2 ? 22 : 18; return { x: this.face > 0 ? this.x + this.w - 2 : this.x - reach + 2, y: this.y - 2, w: reach, h: this.h + 2 }; }
  meleeHit() {
    const hb = this.meleeBox(); const dmg = this.st.melee * (this.atkCombo === 2 ? 1.5 : 1);
    for (const e of G.ents) {
      if (!e.hittable || e.dead || this.atkHit.has(e)) continue;
      if (overlap(hb, e)) { this.atkHit.add(e); e.hurt(dmg, this.face, 'melee'); if (e.enemy) { this.vx -= this.face * 20; } }
    }
    if (typeof Leviathan !== 'undefined' && G.boss instanceof Leviathan && G.boss.awake && !this.atkHit.has(G.boss)) { if (G.boss.hitEngine(hb, dmg)) this.atkHit.add(G.boss); }
    // breakable tiles
    const x0 = Math.floor(hb.x / TS), x1 = Math.floor((hb.x + hb.w) / TS), y0 = Math.floor(hb.y / TS), y1 = Math.floor((hb.y + hb.h - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (G.lv.t(tx, ty) === TILE.BREAK) hitBreakable(tx, ty, dmg);
  }
  fire(up, ix) {
    let dx = this.face, dy = 0; if (up) { dy = -1; dx = ix ? ix : 0; } if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    const sp = 330; const big = (Save.data.upgrades.plasma || 0);
    G.bullets.push({ x: this.cx + dx * 8 - 2, y: this.cy - 3 + dy * 8, w: 5 + big, h: 4 + big, vx: dx * sp, vy: dy * sp, dmg: this.st.shot, friendly: true, life: 0.9, pierce: this.st.pierce, hit: new Set(), col: this.st.pierce ? '#ff7af0' : '#7ff4ff' });
    this.en -= 5; this.shotCd = 0.2; Audio2.sfx(this.st.pierce ? 'laser' : 'shoot'); this.vx -= dx * 30;
    Parts.spark(this.cx + dx * 10, this.cy - 2 + dy * 10, 3, '#bff', 60);
  }
  overcharge() {
    const cost = this.st.overcharge ? 0.5 : 0.8;
    if (this.en < this.st.maxEn * cost - 0.5) { this.chargeT = 0; return; }
    this.en -= this.st.maxEn * cost;
    const R = this.st.overcharge ? 90 : 70, dmg = this.st.shot * (this.st.overcharge ? 7 : 5);
    Audio2.sfx('boom'); Cam.shake(5, 0.3); Parts.ring(this.cx, this.cy, R, 'rgba(160,250,255,1)'); Parts.spark(this.cx, this.cy, 30, '#bff', 220); G.flash = 0.15;
    for (const e of G.ents) if (e.hittable && !e.dead && dist(e.x + e.w / 2, e.y + e.h / 2, this.cx, this.cy) < R + e.w / 2) e.hurt(dmg, sign(e.x - this.x) || 1, 'blast');
    for (const b of G.bullets) if (!b.friendly && dist(b.x, b.y, this.cx, this.cy) < R) b.life = 0;
  }
  interact() {
    for (const e of G.ents) {
      if (!e.interactable || e.dead) continue;
      if (dist(e.x + e.w / 2, e.y + e.h / 2, this.cx, this.cy) < 26) { e.interact(this); return; }
    }
  }
  tryGrapple() {
    let best = null, bd = 1e9;
    for (const e of G.ents) {
      if (e.type !== 'anchor') continue;
      const ax = e.x + e.w / 2, ay = e.y + e.h / 2; const d = dist(ax, ay, this.cx, this.cy);
      if (d > 135 || ay > this.cy + 8) continue;
      const score = d - (sign(ax - this.cx) === this.face ? 40 : 0);
      if (score < bd) { bd = score; best = e; }
    }
    if (!best) { Audio2.sfx('deny'); return; }
    const ax = best.x + best.w / 2, ay = best.y + best.h / 2;
    this.rope = { x: ax, y: ay, len: Math.max(30, Math.min(dist(ax, ay, this.cx, this.cy), 120)), t: 0 };
    this.dashT = 0; Audio2.sfx('grapple'); this.jumps = 1; this.airDash = 0;
  }
  updateRope(dt, ix) {
    const r = this.rope; r.t += dt;
    // pendulum by velocity integration + constraint
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    const dx = this.cx - r.x, dy = this.cy - r.y; const d = Math.hypot(dx, dy) || 1;
    const tx = -dy / d, ty = dx / d; // tangent
    this.vx += tx * ix * 520 * dt * (dy > 0 ? 1 : 0.3);
    if (Input.down('up')) r.len = Math.max(26, r.len - 70 * dt); if (Input.down('down')) r.len = Math.min(130, r.len + 70 * dt);
    const r2 = moveBody(G.lv, this, dt);
    const ndx = this.cx - r.x, ndy = this.cy - r.y; const nd = Math.hypot(ndx, ndy) || 1;
    if (nd > r.len) {
      const nx = ndx / nd, ny = ndy / nd; const tgtX = r.x + nx * r.len - this.w / 2, tgtY = r.y + ny * r.len - this.h / 2;
      const cx = tgtX - this.x, cy = tgtY - this.y;
      if (!G.lv.rectHits(this.x + cx, this.y + cy, this.w, this.h)) { this.x += cx; this.y += cy; }
      const vr = this.vx * nx + this.vy * ny; if (vr > 0) { this.vx -= vr * nx; this.vy -= vr * ny; }
    }
    if (Math.abs(ndx) > 2) this.face = sign(this.vx) || this.face;
    this.afterMove(r2, dt);
    if (Input.hit('jump')) { this.rope = null; this.vy = Math.min(this.vy, 0) - 200; this.vx *= 1.15; this.jumps = 1; Audio2.sfx('jump'); }
    else if (Input.hit('grapple') && r.t > 0.15) { this.rope = null; }
    else if (this.ground && r.t > 0.2) this.rope = null;
  }
}

function hitBreakable(tx, ty, dmg) {
  const k = tx + ',' + ty; const lv = G.lv;
  lv.breakHp[k] = (lv.breakHp[k] == null ? 20 : lv.breakHp[k]) - dmg;
  Parts.spark(tx * TS + 8, ty * TS + 8, 4, '#cba');
  Audio2.sfx('clank');
  if (lv.breakHp[k] <= 0) {
    lv.setT(tx, ty, TILE.AIR); Parts.debris(tx * TS + 8, ty * TS + 8, 8, lv.wd.pal.tile); Parts.smoke(tx * TS + 8, ty * TS + 8, 3); Audio2.sfx('boom'); Cam.shake(2, 0.15);
    if (!G.secretMsg) { G.secretMsg = true; G.toast(T('secretFound'), '#ffe27a'); }
    // break connected
    for (const [ax, ay] of [[0, 1], [0, -1]]) if (lv.t(tx + ax, ty + ay) === TILE.BREAK) hitBreakable(tx + ax, ty + ay, 999);
  }
}

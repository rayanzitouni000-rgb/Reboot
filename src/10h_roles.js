// ============================================================
// Weapon roles + protected enemies, jetpack, destructible ground (explosion craters).
//  · Energy shield (violet bubble)  -> only the eye LASER gets through
//  · Heavy plating (riveted steel)  -> only EXPLOSIONS (missiles, rollers, stomp) or the SHOTGUN up close
//  · Mirror shell (gold)            -> reflects bullets and the laser; only MELEE or explosions hurt it
//  · Bonuses: SMG shreds swarms & drones, pistol headshots snipers, launcher wrecks armour & titans
// ============================================================
const SHIELDS = {
  energy: { col: '190,120,255', name: { fr: 'Bouclier d’énergie', en: 'Energy shield' }, tip: { fr: 'Bouclier d’énergie : seul le LASER (5) le traverse', en: 'Energy shield: only the LASER (5) gets through' } },
  armor: { col: '200,205,215', name: { fr: 'Blindage lourd', en: 'Heavy plating' }, tip: { fr: 'Blindage lourd : EXPLOSIFS (4) ou FUSIL À POMPE (2) de près', en: 'Heavy plating: EXPLOSIVES (4) or SHOTGUN (2) up close' } },
  mirror: { col: '255,214,90', name: { fr: 'Coque miroir', en: 'Mirror shell' }, tip: { fr: 'Coque miroir : renvoie les tirs ! Frappe au CORPS À CORPS (J) ou fais-la exploser', en: 'Mirror shell: reflects shots! Use MELEE (J) or explosions' } }
};
function shieldBlocks(sh, src, e) {
  if (!sh) return false;
  if (sh === 'energy') return src !== 'laser';
  if (sh === 'armor') { if (src === 'launcher' || src === 'blast') return false; if (src === 'shotgun') return dist(G.player.cx, G.player.cy, e.cx, e.cy) > 70; return true; }
  if (sh === 'mirror') return !(src === 'melee' || src === 'blast' || src === 'launcher');
  return false;
}
const _hurtRole = Enemy.prototype.hurt;
Enemy.prototype.hurt = function (d, dir, kind) {
  if (this.dead) return;
  const src = G._hitGun || (kind === 'melee' ? 'melee' : kind === 'blast' ? 'blast' : 'pistol');
  const sh = this.opts && this.opts.shield;
  if (shieldBlocks(sh, src, this)) {
    this.shieldHit = 0.25; this.alert = 1;
    if (!this.immT || this.immT <= 0) { this.immT = 0.35; Parts.text(this.cx, this.y - 4, sh === 'energy' ? L({ fr: 'LASER !', en: 'LASER!' }) : sh === 'armor' ? L({ fr: 'EXPLOSIF !', en: 'EXPLOSIVE!' }) : L({ fr: 'CORPS À CORPS !', en: 'MELEE!' }), 'rgb(' + SHIELDS[sh].col + ')'); }
    Audio2.sfx(sh === 'armor' ? 'clank' : 'shield'); Parts.spark(this.cx + rnd(-4, 4), this.cy + rnd(-4, 4), 4, 'rgb(' + SHIELDS[sh].col + ')', 120);
    return;
  }
  let k = 1;
  if (src === 'smg' && (this.type === 'swarm' || this.type === 'drone')) k = 1.8;
  if (src === 'pistol' && this.type === 'sniper') k = 1.6;
  if ((src === 'launcher' || src === 'blast') && (this.type === 'armored' || this.type === 'titan' || sh === 'armor')) k = 1.6;
  if (src === 'laser' && sh === 'energy') k = 1.4;
  return _hurtRole.call(this, d * k, dir, kind);
};
// friendly bullets: resolve hits on enemies here so the weapon is known (and mirrors can bounce shots back)
const _ubRole = G.updateBullets;
G.updateBullets = function (dt) {
  for (const b of this.bullets) {
    if (!b.friendly || !b.gun || b.missile || b.life <= 0) continue;
    const nx = { x: b.x + b.vx * dt, y: b.y + b.vy * dt, w: b.w, h: b.h };
    for (const e of this.ents) {
      if (!e.enemy || !e.hittable || e.dead || b.hit.has(e) || !(overlap(b, e) || overlap(nx, e))) continue;
      b.hit.add(e);
      if (e.opts && e.opts.shield === 'mirror' && shieldBlocks('mirror', b.gun, e)) {
        b.life = 0; e.shieldHit = 0.25; Audio2.sfx('shield'); Parts.spark(b.x, b.y, 5, '#ffe08a', 140);
        this.bullets.push({ x: b.x, y: b.y, w: 3, h: 3, vx: -b.vx * 0.6, vy: -b.vy * 0.6 + rnd(-30, 30), dmg: 6 + G.lv.world, life: 0.8, col: '#ffd84a' });
        break;
      }
      G._hitGun = b.gun; e.hurt(b.dmg, sign(b.vx) || 1, 'shot'); G._hitGun = null;
      if (!b.pierce) { b.life = 0; break; }
    }
  }
  return _ubRole.call(this, dt);
};
// laser on mirror shells reflects (no damage) - visual bounce
const _laserRole = Player.prototype.fireLaser;
Player.prototype.fireLaser = function (dt) { _laserRole.call(this, dt); };

// ---------- shield visuals + weapon hint badges ----------
function drawShieldFx(ctx, e, cam) {
  const sh = e.opts && e.opts.shield; if (!sh || e.dead) return;
  const x = e.x - cam.x, y = e.y - cam.y, cx = e.cx - cam.x, cy = e.cy - cam.y, t = e.t || 0; e.shieldHit = Math.max(0, (e.shieldHit || 0) - 1 / 60); e.immT = Math.max(0, (e.immT || 0) - 1 / 60);
  if (sh === 'armor') {
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(Math.round(x) - 1, Math.round(y + e.h * 0.25) - 1, e.w + 2, Math.max(3, e.h * 0.5 | 0) + 2);
    ctx.fillStyle = e.shieldHit > 0 ? '#ffffff' : '#9aa0aa'; ctx.fillRect(Math.round(x), Math.round(y + e.h * 0.25), e.w, Math.max(3, e.h * 0.5 | 0));
    ctx.fillStyle = '#d0d6de'; ctx.fillRect(Math.round(x), Math.round(y + e.h * 0.25), e.w, 1);
    ctx.fillStyle = '#4a4e58'; for (let i = 2; i < e.w - 1; i += 4) ctx.fillRect(Math.round(x + i), Math.round(y + e.h * 0.25 + 2), 1, 1);
  } else if (sh === 'mirror') {
    ctx.strokeStyle = e.shieldHit > 0 ? '#ffffff' : 'rgba(255,214,90,0.9)'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x) - 1.5, Math.round(y) - 1.5, e.w + 3, e.h + 3);
    const s = ((t * 40) % (e.w + e.h + 10)) - 5; ctx.fillStyle = 'rgba(255,250,210,0.8)'; ctx.fillRect(Math.round(x + Math.min(e.w, Math.max(0, s))), Math.round(y) - 2, 2, 1);
  } else if (sh === 'energy') {
    const r = Math.max(e.w, e.h) * 0.75 + 3 + Math.sin(t * 5) * 0.6; ctx.strokeStyle = e.shieldHit > 0 ? 'rgba(255,255,255,0.95)' : 'rgba(200,140,255,0.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(190,120,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; ctx.fillStyle = 'rgba(230,200,255,0.9)'; ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 0.5, Math.round(cy + Math.sin(a) * r) - 0.5, 1, 1); }
  }
  // badge: which weapon works
  const bx = Math.round(cx) - 4, by = Math.round(y) - 12; ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(bx, by, 9, 8); ctx.fillStyle = 'rgb(' + SHIELDS[sh].col + ')'; ctx.fillRect(bx, by, 9, 1);
  if (sh === 'energy') { ctx.fillStyle = '#ff5a5a'; ctx.fillRect(bx + 1, by + 4, 7, 1); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(bx + 1, by + 3, 2, 3); }
  else if (sh === 'armor') { ctx.fillStyle = '#ffb24a'; ctx.fillRect(bx + 3, by + 3, 4, 4); ctx.fillRect(bx + 2, by + 4, 6, 2); ctx.fillStyle = '#fff0a0'; ctx.fillRect(bx + 6, by + 2, 1, 1); }
  else { ctx.fillStyle = '#ffe08a'; ctx.fillRect(bx + 2, by + 3, 5, 4); ctx.fillStyle = '#c89a38'; ctx.fillRect(bx + 2, by + 5, 5, 1); }
}
for (const C of [Spider, Drone, Armored, Turret, Hunter, Titan, Roller, Leaper, Sniper, Swarm]) {
  const d0 = C.prototype.draw, l0 = C.prototype.light;
  C.prototype.draw = function (ctx, cam) { d0.call(this, ctx, cam); drawShieldFx(ctx, this, cam); };
  C.prototype.light = function (ctx, cam) { if (l0) l0.call(this, ctx, cam); const sh = this.opts && this.opts.shield; if (sh === 'energy') glowDot(ctx, this.cx - cam.x, this.cy - cam.y, Math.max(this.w, this.h) + 6, '170,100,255', 0.25); else if (sh === 'mirror' && this.shieldHit > 0) glowDot(ctx, this.cx - cam.x, this.cy - cam.y, 16, '255,214,90', 0.5); };
}
// first time a protection type shows up: explain it
const _updRole = G.update;
G.update = function (dt) {
  _updRole.call(this, dt);
  if (Scenes.name !== 'play' || !this.lv) return; const cam = Cam.get(); Save.data.seenShield = Save.data.seenShield || {};
  for (const e of this.ents) { const sh = e.enemy && !e.dead && e.opts && e.opts.shield; if (sh && !Save.data.seenShield[sh] && e.onScreen(cam, -20)) { Save.data.seenShield[sh] = 1; this.toast(L(SHIELDS[sh].tip), 'rgb(' + SHIELDS[sh].col + ')'); HUSE.slowT = Math.max(HUSE.slowT || 0, 0.8); } }
};
// generator: hand out protections (more and more as the worlds go on)
const _genRole = generateLevel;
generateLevel = function (wi, li, ng) {
  const d = _genRole(wi, li, ng); const R3 = mulberry(5531 + wi * 17 + li * 3);
  for (const e of d.ents) {
    if (!ENEMY_STATS[e.t] || e.t === 'titan') continue; const r = R3();
    const pa = e.t === 'swarm' || e.t === 'roller' ? 0 : 0.08 + 0.025 * wi, pe = wi >= 1 ? 0.06 + 0.02 * wi : 0.04, pm = wi >= 2 && e.t !== 'turret' && e.t !== 'swarm' ? 0.05 + 0.015 * wi : 0;
    if (r < pa) e.shield = 'armor'; else if (r < pa + pe) e.shield = 'energy'; else if (r < pa + pe + pm) e.shield = 'mirror';
  }
  return d;
};

// ---------- destructible ground: explosions dig craters and blow decor away ----------
G.crater = function (x, y, r) {
  const lv = this.lv; if (!lv) return; let dug = 0;
  const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 1 || tx >= lv.w - 1 || ty < 1 || ty >= lv.h - 2) continue;
    const t = lv.t(tx, ty); if (!(t === TILE.SOLID || t === TILE.ICE || t === TILE.BREAK)) continue;
    if (dist(tx * TS + 8, ty * TS + 8, x, y) > r) continue;
    if (!(lv.solidAt(tx, ty + 1) && lv.solidAt(tx, ty + 2))) continue; // never punch through thin platforms
    lv.setT(tx, ty, TILE.AIR); dug++;
    Parts.debris(tx * TS + 8, ty * TS + 8, 5, lv.wd.pal.tile); FX.smoke(tx * TS + 8, ty * TS + 6, rnd(-10, 10), -14, 1.6, 120);
  }
  // scorch mark
  (lv.scorch = lv.scorch || []).push({ x, y, r: r + 10, t: 0 }); if (lv.scorch.length > 60) lv.scorch.shift();
  // decor props in the blast are destroyed
  if (lv.decor) { const keep = []; for (const p of lv.decor.mid) { const px2 = p.x + (p.spr ? p.spr.width / 2 : 0), py2 = p.y + (p.spr ? p.spr.height / 2 : 0); if (!p.hang && dist(px2, py2, x, y) < r + 10) { Parts.debris(px2, py2, 8, '#6a6058'); dug++; } else keep.push(p); } lv.decor.mid = keep; lv.decor.lights = lv.decor.lights.filter(L2 => dist(L2.x, L2.y, x, y) > r + 10); }
  if (dug) { WX.surfCache = {}; WX.puddles = WX.puddles.filter(p => !lv.solidAt(Math.floor(p.x / TS), Math.floor(p.y / TS)) ? false : true); Audio2.noise(0.4, 0.15, 'lowpass', 500, 80); }
};
ART.drawScorch = function (ctx, lv, cam) {
  if (!lv.scorch) return;
  for (const s of lv.scorch) {
    const x0 = Math.floor((s.x - s.r) / TS), x1 = Math.floor((s.x + s.r) / TS), y0 = Math.floor((s.y - s.r) / TS), y1 = Math.floor((s.y + s.r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!lv.solidAt(tx, ty)) continue; const dd = dist(tx * TS + 8, ty * TS + 8, s.x, s.y); if (dd > s.r) continue; const a = 0.55 * (1 - dd / s.r);
      ctx.fillStyle = 'rgba(14,10,8,' + a + ')'; ctx.fillRect(tx * TS - cam.x | 0, ty * TS - cam.y | 0, TS, TS);
      if (!lv.solidAt(tx, ty - 1) && a > 0.2) { ctx.fillStyle = 'rgba(255,120,40,' + Math.max(0, 0.5 - s.t * 0.12) + ')'; ctx.fillRect(tx * TS - cam.x | 0, ty * TS - cam.y | 0, TS, 1); }
    }
    s.t += 1 / 60;
  }
};
const _blastRole = FX.blast;
// big explosions (titans, bosses) dig too
const _killRole = Enemy.prototype.kill;
Enemy.prototype.kill = function () { const r = _killRole.apply(this, arguments); if (this.type === 'titan') G.crater(this.cx, this.y + this.h, 30); return r; };
const _bossDefRole = G.bossDefeated;
G.bossDefeated = function (b) { this.crater(b.cx, b.y + b.h, 34); return _bossDefRole.call(this, b); };

// ---------- jetpack: keep holding jump after the double jump ----------
const _pUpdRole = Player.prototype.update;
Player.prototype.update = function (dt) {
  _pUpdRole.call(this, dt);
  if (this.dead || G.cutscene) return;
  const maxFuel = 1.4 + 0.3 * shopLv('en');
  if (this.fuel == null) this.fuel = maxFuel;
  this.jet = false;
  if (this.ground || this.rope || this.wallDir) { this.fuel = Math.min(maxFuel, this.fuel + dt * 1.6); this.jetArm = false; }
  else {
    if (Input.hit('jump') && this.jumps >= 2 && this.flipT <= 0.3) this.jetArm = true;
    if (this.jumps >= 2 && Input.down('jump') && (this.vy > -40 || this.jetArm) && this.fuel > 0 && this.dashT <= 0) {
      this.jet = true; this.fuel -= dt; this.vy = Math.max(-150, this.vy - 1250 * dt); this.gliding = false;
      const bx = this.cx - this.face * 4, by = this.y + this.h - 14;
      Parts.add({ x: bx + rnd(-1, 1), y: by, vx: rnd(-15, 15) - this.vx * 0.2, vy: rnd(90, 150), life: 0.18, max: 0.18, col: Math.random() < 0.5 ? '#ffcf5a' : '#ff7a2a', g: 0, size: 1, glow: true });
      if (Math.random() < 0.5) FX.smoke(bx, by + 4, rnd(-10, 10), rnd(20, 50), 1, 170);
      this.jetSnd = (this.jetSnd || 0) - dt; if (this.jetSnd <= 0) { this.jetSnd = 0.09; Audio2.noise(0.1, 0.05, 'bandpass', 700, 400); }
    }
  }
};
const _plLight = ART.playerLight;
ART.playerLight = function (ctx, p, cam) { _plLight(ctx, p, cam); if (p.jet) { glowDot(ctx, p.cx - p.face * 4 - cam.x, p.y + p.h - 10 - cam.y, 16, '255,160,60', 0.7); } };
const _drawPRole = ART.drawPlayer;
ART.drawPlayer = function (ctx, p, cam) {
  // jetpack on the back
  if (!p.dead) { const bx = Math.round(p.cx - p.face * 6 - cam.x), by = Math.round(p.y + 9 - cam.y); ctx.fillStyle = '#0b0d12'; ctx.fillRect(bx - 3, by - 1, 6, 10); ctx.fillStyle = '#5a6270'; ctx.fillRect(bx - 2, by, 4, 8); ctx.fillStyle = '#8a94a4'; ctx.fillRect(bx - 2, by, 1, 8); ctx.fillStyle = '#ffb24a'; ctx.fillRect(bx - 1, by + 2, 2, 1); if (p.jet) { ctx.fillStyle = Math.random() < 0.5 ? '#fff0a0' : '#ffb24a'; ctx.fillRect(bx - 1, by + 9, 2, 3 + (Math.random() * 4 | 0)); } }
  _drawPRole(ctx, p, cam);
};
const _uiRole = G.drawUI;
G.drawUI = function () {
  _uiRole.call(this); const p = this.player; if (!p || p.fuel == null) return; const maxFuel = 1.4 + 0.3 * shopLv('en');
  if (p.fuel < maxFuel - 0.01 || p.jet) { const k = clamp(p.fuel / maxFuel, 0, 1); const x = Math.round(p.cx - Cam.get().x) - 8, y = Math.round(p.y - Cam.get().y) - 8; UI.rect(x, y, 16, 3, 'rgba(6,10,14,0.8)'); UI.rect(x + 0.5, y + 0.5, 15 * k, 2, k < 0.25 ? '#ff6a4a' : '#ffb24a'); }
};

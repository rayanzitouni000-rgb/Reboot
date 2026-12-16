// ============================================================
// Gun & explosion effects taken from the Sarcelles game: jagged muzzle flames with side sparks,
// glowing tracers, spinning brass casings that bounce, smoke puffs, missiles with ignition flame,
// and the 20-frame explosion sheet (3 variants) with its additive flash and lingering smoke.
// ============================================================
const EXPLO_IMG = new Image(); EXPLO_IMG.src = EXPLO_SRC;
const FXK = HERO_S / 0.6; // Sarcelles drew its hero at 0.6, ours is smaller
const GUN_FX = {
  pistol: { life: 0.05, len: 7, wid: 2.2, spikes: 5, light: 26, kick: 0.7, shake: 0.9, smoke: 2 },
  smg: { life: 0.035, len: 8, wid: 1.8, spikes: 3, light: 22, kick: 0.4, shake: 0.6, smoke: 1 },
  shotgun: { life: 0.075, len: 15, wid: 4.2, spikes: 9, light: 40, kick: 1.6, shake: 2.6, smoke: 7 },
  launcher: { life: 0.06, len: 10, wid: 3.4, spikes: 6, light: 34, kick: 1.2, shake: 1.4, smoke: 6 }
};
const fxHash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const FX = {
  muzzles: [], casings: [], smokes: [], blasts: [],
  muzzle(kind, x, y, dx, dy) {
    const F = GUN_FX[kind] || GUN_FX.pistol;
    this.muzzles.push({ kind, x, y, dx, dy, t: 0, life: F.life, seed: Math.random() * 1000, alt: Math.random() < 0.5 });
    const base = Math.atan2(dy, dx);
    if (kind === 'shotgun') for (let i = 0; i < 14; i++) { const a = base + (Math.random() - 0.5) * 0.55, s = 160 + Math.random() * 200; Parts.add({ x: x + dx * 2, y: y + dy * 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.06 + Math.random() * 0.12, max: 0.18, col: Math.random() < 0.5 ? '#ffe29a' : '#ff9a3c', g: 60, size: 1, glow: true }); }
    for (let k = 0; k < F.smoke; k++) { const a = base + (Math.random() - 0.5) * (kind === 'shotgun' ? 0.9 : 0.6), s = (kind === 'shotgun' ? 45 : 22) * (0.4 + Math.random()); this.smoke(x + dx * 3, y + dy * 3, Math.cos(a) * s, Math.sin(a) * s - 6, kind === 'shotgun' ? 1.2 + Math.random() : 0.7, 185); }
    Cam.shake(F.shake * 0.6, 0.08);
  },
  casing(kind, x, y, face) { this.casings.push({ kind, x, y, vx: -face * (30 + Math.random() * 40), vy: -(80 + Math.random() * 55), rot: Math.random() * 6, spin: (Math.random() - 0.5) * 50, t: 0, rest: false }); if (this.casings.length > 120) this.casings.shift(); },
  smoke(x, y, vx, vy, r, c) { this.smokes.push({ x, y, vx, vy, r, c: c || 160, t: 0, life: 0.6 + Math.random() * 0.6 }); if (this.smokes.length > 500) this.smokes.shift(); },
  // explosion anchored on its base point (gy = ground / impact point)
  blast(x, gy, big, quiet) {
    big = big || 1; this.blasts.push({ x, y: gy, t: 0, v: Math.floor(Math.random() * 3), big: big * (0.9 + Math.random() * 0.3) });
    if (!quiet) { Audio2.sfx(big > 1.2 ? 'bigboom' : 'boom'); Cam.shake(2.5 * big, 0.25); }
    for (let k = 0; k < 8 * big; k++) Parts.add({ x: x + rnd(-6, 6) * big, y: gy - rnd(2, 14) * big, vx: rnd(-140, 140) * big, vy: rnd(-200, -60) * big, life: 0.5 + Math.random() * 0.5, max: 1, col: Math.random() < 0.5 ? '#ffb24a' : '#3a3434', g: 520, size: 1 + (Math.random() < 0.3 ? 1 : 0) });
  },
  impact(x, y, vx, metal) {
    if (metal) { for (let k = 0; k < 6; k++) Parts.add({ x, y, vx: -Math.sign(vx) * (40 + Math.random() * 110) + rnd(-30, 30), vy: -30 - Math.random() * 100, life: 0.15 + Math.random() * 0.2, max: 0.35, col: Math.random() < 0.5 ? '#fff1b0' : '#ffb347', g: 500, size: 1, glow: true }); }
    else { for (let k = 0; k < 4; k++) Parts.add({ x, y, vx: rnd(-45, 45) - vx * 0.03, vy: -40 - Math.random() * 80, life: 0.3 + Math.random() * 0.25, max: 0.55, col: Math.random() < 0.5 ? '#8a8276' : '#5d574f', g: 600, size: 1 }); this.smoke(x, y - 1, rnd(-7, 7), -10, 0.9, 150); }
  },
  update(dt) {
    for (const m of this.muzzles) m.t += dt; this.muzzles = this.muzzles.filter(m => m.t < m.life);
    for (const q of this.smokes) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.93; q.vy = q.vy * 0.93 - 4 * dt; } this.smokes = this.smokes.filter(q => q.t < q.life);
    const lv = G.lv;
    for (const c of this.casings) {
      c.t += dt; if (c.rest) continue;
      c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
      if (lv && c.vy > 0 && lv.solidAt(Math.floor(c.x / TS), Math.floor((c.y + 1) / TS)) || lv && lv.t(Math.floor(c.x / TS), Math.floor((c.y + 1) / TS)) === TILE.ONEWAY && c.vy > 0 && (c.y + 1) % TS < 3) {
        c.y = Math.floor((c.y + 1) / TS) * TS - 1; if (Math.abs(c.vy) > 60) { c.vy *= -0.35; c.vx *= 0.6; c.spin *= 0.5; if (Math.random() < 0.4) Audio2.noise(0.02, 0.025, 'highpass', 6000); } else { c.rest = true; c.vy = 0; c.rot = Math.round(c.rot / Math.PI) * Math.PI; }
      }
      if (lv && lv.solidAt(Math.floor(c.x / TS), Math.floor(c.y / TS))) { c.vx = -c.vx * 0.4; }
    }
    this.casings = this.casings.filter(c => c.t < 6);
    for (const b of this.blasts) { b.t += dt; if (b.t > 0.12 && b.t < 0.7 && Math.random() < dt * 20) this.smoke(b.x + rnd(-10, 10) * b.big, b.y - 6 - Math.random() * 14 * b.big, 0, -12, 2 * b.big, 110); }
    this.blasts = this.blasts.filter(b => b.t < 20 / 16);
  },
  // normal pass (affected by daylight): casings, smoke, explosion sprites, missile bodies
  drawWorld(ctx, cam) {
    for (const q of this.smokes) { const a = 1 - q.t / q.life, r = q.r + (q.t / q.life) * 2, cc = Math.floor(q.c * (0.9 - 0.3 * q.t / q.life)); ctx.fillStyle = 'rgba(' + cc + ',' + cc + ',' + (cc + 6) + ',' + (0.7 * a) + ')'; ctx.beginPath(); ctx.arc(Math.round(q.x - cam.x), Math.round(q.y - cam.y), r, 0, Math.PI * 2); ctx.fill(); }
    for (const c of this.casings) {
      const x = c.x - cam.x, y = c.y - cam.y; if (x < -4 || x > W + 4) continue; const fade = c.t > 5 ? 6 - c.t : 1;
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y - 0.6); ctx.rotate(c.rot);
      if (c.kind === 'shotgun') { ctx.fillStyle = '#b32a24'; ctx.fillRect(-1.6, -0.75, 2.4, 1.5); ctx.fillStyle = '#d8b060'; ctx.fillRect(0.8, -0.75, 0.9, 1.5); }
      else { ctx.fillStyle = '#d4ab52'; ctx.fillRect(-1, -0.5, 2, 1); ctx.fillStyle = '#f3d98a'; ctx.fillRect(-1, -0.5, 2, 0.35); }
      ctx.restore();
    }
    for (const b of G.bullets) if (b.missile) {
      const x = b.x + 2 - cam.x, y = b.y + 2 - cam.y, n = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / n, dy = b.vy / n;
      const px = (kk, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x + dx * kk) - 0.5, Math.round(y + dy * kk) - 0.5, 1, 1); };
      px(-2, '#464a54'); px(-1, '#969ca6'); px(0, '#c4cad2'); px(1, '#c4cad2'); px(2, '#ce3c32');
    }
    if (EXPLO_IMG.complete && EXPLO_IMG.naturalWidth) for (const b of this.blasts) {
      const fr = Math.min(19, Math.floor(b.t * 16)), sc = 0.9 * b.big * FXK;
      ctx.drawImage(EXPLO_IMG, fr * 96, b.v * 96, 96, 96, Math.round(b.x - cam.x - 48 * sc), Math.round(b.y - cam.y + 2 - 88 * sc), 96 * sc, 96 * sc);
    }
  },
  // additive pass: muzzle flames, tracers, missile flames, explosion flash and glow
  drawLights(ctx, cam) {
    for (const m of this.muzzles) {
      const F = GUN_FX[m.kind] || GUN_FX.pistol, q = m.t / m.life, x = m.x - cam.x, y = m.y - cam.y, fade = 1 - q;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(m.dy, m.dx));
      const len = F.len * FXK * (0.75 + 0.5 * fxHash(m.seed, 1)) * (1 - q * 0.3), wid = F.wid * FXK;
      const gr = ctx.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, 'rgba(255,255,235,' + fade + ')'); gr.addColorStop(0.3, 'rgba(255,220,120,' + (0.95 * fade) + ')'); gr.addColorStop(0.75, 'rgba(255,140,50,' + (0.6 * fade) + ')'); gr.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -wid * 0.5); const N = F.spikes;
      for (let i = 1; i <= N; i++) { const u = i / N, jag = 0.55 + 0.9 * fxHash(m.seed + i, 7), w = wid * (m.kind === 'shotgun' ? 0.4 + u * 0.9 : 1 - u * 0.7) * jag; ctx.lineTo(len * (u - 0.5 / N), -w * (i % 2 ? 1 : 0.45)); ctx.lineTo(len * u * (i === N ? 1 : 0.97), 0); }
      for (let i = N; i >= 1; i--) { const u = i / N, jag = 0.55 + 0.9 * fxHash(m.seed + i, 13), w = wid * (m.kind === 'shotgun' ? 0.4 + u * 0.9 : 1 - u * 0.7) * jag; ctx.lineTo(len * (u - 0.5 / N), w * (i % 2 ? 1 : 0.45)); }
      ctx.lineTo(0, wid * 0.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,225,150,' + (0.8 * fade) + ')'; ctx.lineWidth = 0.6; ctx.beginPath();
      if (m.kind === 'pistol') for (const a of [-1.1, 1.1, -2.2, 2.2]) { const l = (2.5 + 2 * fxHash(m.seed, a)) * FXK; ctx.moveTo(1, 0); ctx.lineTo(1 + Math.cos(a) * l, Math.sin(a) * l); }
      else if (m.kind === 'smg' && m.alt) for (const sg of [-1, 1]) { ctx.moveTo(1, 0); ctx.lineTo(2.2, sg * 2.4); }
      ctx.stroke(); ctx.restore();
      glowDot(ctx, x + m.dx * len * 0.3, y + m.dy * len * 0.3, (m.kind === 'shotgun' ? 30 : 16) * fade + 4, '255,200,110', 0.85 * fade);
      glowDot(ctx, x, y, F.light, '255,196,125', 0.35 * fade);
    }
    ctx.lineCap = 'round';
    for (const b of G.bullets) {
      if (!b.friendly) continue; const x = b.x + b.w / 2 - cam.x, y = b.y + b.h / 2 - cam.y, n = Math.hypot(b.vx, b.vy) || 1;
      if (b.missile) { const dx = b.vx / n, dy = b.vy / n; glowDot(ctx, x - dx * 4, y - dy * 4, 7, '255,170,70', 0.8); ctx.fillStyle = '#fff0a0'; ctx.fillRect(Math.round(x - dx * 3.5) - 0.5, Math.round(y - dy * 3.5) - 0.5, 1, 1); continue; }
      if (!b.tracer) continue; const L2 = b.big ? 12 : 9;
      const gr = ctx.createLinearGradient(x, y, x - b.vx / n * L2, y - b.vy / n * L2); gr.addColorStop(0, b.pierce ? 'rgba(255,170,240,.95)' : 'rgba(255,236,170,.95)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.strokeStyle = gr; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx / n * L2, y - b.vy / n * L2); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    if (EXPLO_IMG.complete && EXPLO_IMG.naturalWidth) for (const b of this.blasts) {
      const fr = Math.min(19, Math.floor(b.t * 16)), sc = 0.9 * b.big * FXK, q = b.t / (20 / 16), x = b.x - cam.x, y = b.y - cam.y;
      if (q < 0.5) { ctx.globalAlpha = 0.55 * (1 - q * 2); ctx.drawImage(EXPLO_IMG, fr * 96, b.v * 96, 96, 96, Math.round(x - 48 * sc), Math.round(y + 2 - 88 * sc), 96 * sc, 96 * sc); ctx.globalAlpha = 1; }
      glowDot(ctx, x, y - 22 * sc, 120 * sc * (1 - q * 0.6), '255,150,60', 0.8 * Math.max(0, 1 - q * 1.4));
    }
  }
};
// hook into the game loop
const _gUpdFx = G.update;
G.update = function (dt) { _gUpdFx.call(this, dt); if (!this.ending) FX.update(dt); };
const _gStartFx = G.start;
G.start = function (wi, li) { FX.muzzles = []; FX.casings = []; FX.smokes = []; FX.blasts = []; return _gStartFx.call(this, wi, li); };
// bullet impacts (friendly tracers) + missile explosions use the sheet
const _ubFx = G.updateBullets;
G.updateBullets = function (dt) {
  const live = this.bullets.filter(b => b.friendly && b.tracer && b.life > dt * 1.5);
  _ubFx.call(this, dt);
  for (const b of live) if (b.life <= 0) { const tx = Math.floor((b.x + b.w / 2) / TS), ty = Math.floor((b.y + b.h / 2) / TS); const solid = this.lv.solidAt(tx, ty) || this.lv.solidAt(Math.floor((b.x + b.w / 2 + Math.sign(b.vx) * 3) / TS), ty); FX.impact(b.x, b.y, b.vx, !solid || ['factory', 'core', 'reactor', 'sky'].includes(this.lv.wd.feature)); }
};
// enemies blow up with the sheet
const _killFx = Enemy.prototype.kill;
Enemy.prototype.kill = function () { const r = _killFx.apply(this, arguments); FX.blast(this.cx, this.y + this.h, clamp(this.w / 22, 0.35, 0.9), true); return r; };
const _dieFx = Player.prototype.die;
Player.prototype.die = function () { _dieFx.call(this); FX.blast(this.cx, this.y + this.h, 0.7, true); };
// double jump + flip from the very first level
const _hasFx = Player.prototype.has;
Player.prototype.has = function (a) { return a === 'djump' || _hasFx.call(this, a); };
G.start = (function (prev) { return function (wi, li) { if (Save.data && Save.data.abilities) Save.data.abilities.djump = true; return prev.call(this, wi, li); }; })(G.start);

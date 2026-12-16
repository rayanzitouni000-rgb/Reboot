// ---------------- atmosphere: dynamic weather, wet ground, puddles with live reflections, lightning, fog, bloom, grain ----------------
// Per-world weather profile. rain = [min,max] intensity range the weather drifts in, storm = lightning likelihood.
const WX_PROFILE = {
  junk:    { rain: [0, 0.8], storm: 0.35, wind: [-30, 50], puddle: '70,95,105', fog: 0.35, drop: '170,200,215' },
  factory: { rain: [0, 0.35], storm: 0, wind: [-5, 10], puddle: '60,52,48', oily: true, fog: 0.25, drop: '200,170,140' },
  city:    { rain: [0.4, 1], storm: 0.7, wind: [-70, 90], puddle: '70,90,140', fog: 0.3, drop: '170,195,240' },
  forest:  { rain: [0, 0.85], storm: 0.25, wind: [-25, 35], puddle: '55,85,70', fog: 0.55, drop: '180,225,200' },
  ice:     { snow: true, rain: [0.25, 1], storm: 0, wind: [-110, 70], puddle: '190,230,255', frozen: true, fog: 0.22, drop: '240,248,255' },
  reactor: { rain: [0, 0], storm: 0, wind: [0, 0], puddle: null, heat: true, fog: 0.15, drop: '255,160,90' },
  sky:     { rain: [0.2, 0.95], storm: 0.8, wind: [-160, -40], puddle: '120,130,190', fog: 0.4, drop: '200,210,245' },
  core:    { rain: [0, 0], storm: 0, wind: [0, 0], puddle: '140,80,230', coolant: true, fog: 0.2, drop: '200,150,255' }
};
const RAIN_MAX = 420;
const WX = {
  lv: null, prof: null, rain: 0, target: 0, wet: 0, wind: 0, windTarget: 0, nextChange: 10, flash: 0, flash2: 0, bolt: null, nextBolt: 8,
  drops: [], puddles: [], lamps: [], camX: 0, camY: 0, rainSnd: null, R: Math.random,
  on() { return Save.settings.wx !== false; },
  init(lv) {
    this.lv = lv; const feat = lv.wd.feature; const P = this.prof = WX_PROFILE[feat] || WX_PROFILE.junk;
    const R = this.R = mulberry(9001 + lv.world * 97 + lv.idx * 13 + (Save.data ? Save.data.ng * 7 : 0));
    const lerp2 = (a, k) => a[0] + (a[1] - a[0]) * k;
    this.rain = this.target = lerp2(P.rain, R() < 0.25 ? 0 : 0.35 + R() * 0.65); if (P.rain[1] === 0) this.rain = this.target = 0;
    this.wet = P.coolant || P.frozen ? 1 : clamp(this.rain * 1.3 + (R() < 0.5 ? 0.35 : 0), 0, 1);
    this.wind = this.windTarget = lerp2(P.wind, R()); this.nextChange = 8 + R() * 14; this.flash = this.flash2 = 0; this.bolt = null; this.nextBolt = 4 + R() * 8;
    this.drops = []; for (let i = 0; i < RAIN_MAX; i++) this.drops.push(this.newDrop(true));
    // puddles on flat walkable ground runs
    this.puddles = []; const ok = t => t === TILE.SOLID || t === TILE.ICE || t === TILE.BREAK;
    if (P.puddle) for (let ty = 1; ty < lv.h; ty++) {
      let run = 0;
      for (let tx = 0; tx <= lv.w; tx++) {
        const good = tx < lv.w && ok(lv.t(tx, ty)) && lv.t(tx, ty - 1) === TILE.AIR && lv.t(tx, ty - 2) !== TILE.SOLID;
        if (good) { run++; continue; }
        if (run >= 3 && R() < (feat === 'city' ? 0.75 : 0.5)) {
          const x0 = (tx - run) * TS, len = run * TS; const w = Math.min(len - 10, 26 + R() * 70) | 0;
          const cx = x0 + 5 + w / 2 + R() * (len - 10 - w);
          this.puddles.push({ x: cx, y: ty * TS, w, ph: R() * 6.28, rings: [], k: 0.6 + R() * 0.4 });
        }
        run = 0;
      }
    }
    this.lamps = []; this.surfCache = {};
  },
  newDrop(spread) {
    const z = 0.25 + Math.random() * 0.75;
    return { x: Math.random() * (W + 120) - 60, y: spread ? Math.random() * H : -10 - Math.random() * 40, z, ph: Math.random() * 6.28 };
  },
  fill(p) { const P = this.prof; if (P.coolant || P.frozen) return 1; const w = clamp(this.wet * 1.25, 0, 1); return (w * w * (3 - 2 * w)) * p.k; },
  surfaceBelow(x, y) { // first walkable surface (top y in px) below a world point
    const lv = this.lv; const tx = Math.floor(x / TS); const key = tx + ',' + Math.floor(y / TS); if (key in this.surfCache) return this.surfCache[key];
    let r = null; for (let ty = Math.max(0, Math.floor(y / TS)); ty < Math.min(lv.h, Math.floor(y / TS) + 14); ty++) { const t = lv.t(tx, ty); if (SOLID_T.has(t) || t === TILE.ONEWAY) { r = ty * TS; break; } }
    return (this.surfCache[key] = r);
  },
  update(dt, lv, cam) {
    if (this.lv !== lv) this.init(lv);
    const P = this.prof, R = Math.random;
    // weather drift
    this.nextChange -= dt;
    if (this.nextChange <= 0) {
      this.nextChange = 10 + R() * 18;
      if (P.rain[1] > 0) { const dry = !P.snow && R() < 0.22; this.target = dry ? 0 : P.rain[0] + (P.rain[1] - P.rain[0]) * (0.3 + R() * 0.7); }
      this.windTarget = P.wind[0] + (P.wind[1] - P.wind[0]) * R();
    }
    this.rain += clamp(this.target - this.rain, -dt * 0.06, dt * 0.06);
    this.wind += (this.windTarget - this.wind) * Math.min(1, dt * 0.4);
    const gust = Math.sin(lv.time * 0.7) * Math.sin(lv.time * 0.23) * 25 * (P.snow ? 1.6 : 1);
    this.windNow = this.wind + gust;
    if (!P.coolant && !P.frozen) this.wet = clamp(this.wet + (this.rain > 0.12 ? this.rain * 0.07 : -0.012) * dt, 0, 1);
    // lightning
    if (P.storm > 0 && this.rain > 0.55) {
      this.nextBolt -= dt * P.storm * (this.rain + 0.2);
      if (this.nextBolt <= 0) {
        this.nextBolt = 5 + R() * 11; this.strike();
      }
    }
    if (this.bolt) { this.bolt.t -= dt; if (this.bolt.t <= 0) this.bolt = null; }
    if (this.bolt && this.bolt.second > 0) { this.bolt.second -= dt; if (this.bolt.second <= 0) this.flash = Math.max(this.flash, 0.75); }
    this.flash = Math.max(0, this.flash - dt * 4.5);
    // rain / snow drops in screen space with parallax against camera motion
    let dcx = cam.x - this.camX, dcy = cam.y - this.camY; this.camX = cam.x; this.camY = cam.y; if (Math.abs(dcx) > 60 || Math.abs(dcy) > 60) dcx = dcy = 0;
    const n = this.count();
    for (let i = 0; i < n; i++) {
      const d = this.drops[i];
      if (P.snow) { d.x += (this.windNow * (0.4 + d.z * 0.6) + Math.sin(lv.time * 1.5 + d.ph) * 14) * dt - dcx * d.z; d.y += (22 + d.z * 48) * dt - dcy * d.z; }
      else { d.x += this.windNow * (0.6 + d.z) * dt - dcx * d.z; d.y += (330 + d.z * 330) * dt - dcy * d.z; }
      if (d.y > H + 10 || d.y < -60) this.drops[i] = this.newDrop(false); else if (d.x < -70) d.x += W + 130; else if (d.x > W + 70) d.x -= W + 130;
    }
    // splashes on surfaces + rings on puddles
    if (this.on() && !P.snow && this.rain > 0.05) {
      let k = this.rain * dt * 70;
      while (k > 0) {
        if (R() > k) break; k -= 1;
        const sx = cam.x + R() * W, sy = cam.y + R() * H * 0.6; const top = this.surfaceBelow(sx, sy);
        if (top == null || top > cam.y + H) continue;
        Parts.add({ x: sx, y: top - 1, vx: rnd(-25, 25), vy: rnd(-60, -25), life: 0.18, max: 0.18, col: 'rgba(' + P.drop + ',0.7)', g: 500, size: 1 });
      }
      for (const p of this.puddles) {
        if (p.x < cam.x - 60 || p.x > cam.x + W + 60) continue;
        if (R() < this.rain * dt * 9 * (p.w / 50)) p.rings.push({ x: (R() - 0.5) * p.w * this.fill(p) * 0.85, r: 0, a: 0.6 });
      }
    }
    for (const p of this.puddles) { for (const r of p.rings) { r.r += dt * 16; r.a -= dt * 1.1; } if (p.rings.length) p.rings = p.rings.filter(r => r.a > 0); }
    // player feet in water
    const pl = G.player; if (pl && !pl.dead && P.puddle && !P.frozen) {
      const fx = pl.x + pl.w / 2, fy = pl.y + pl.h;
      for (const p of this.puddles) {
        const hw = p.w * this.fill(p) / 2; if (hw < 4 || Math.abs(fx - p.x) > hw || Math.abs(fy - p.y) > 2) continue;
        const landed = pl.ground && !this.wasGround;
        if (landed || (pl.ground && Math.abs(pl.vx) > 40 && R() < dt * 14)) {
          const nn = landed ? 10 : 3;
          for (let i = 0; i < nn; i++) Parts.add({ x: fx + rnd(-4, 4), y: p.y - 1, vx: rnd(-70, 70) + pl.vx * 0.2, vy: rnd(-150, -60) * (landed ? 1 : 0.6), life: 0.4, max: 0.4, col: 'rgba(' + (P.coolant ? '200,160,255' : P.drop) + ',0.85)', g: 600, size: 1 });
          p.rings.push({ x: fx - p.x, r: 0, a: landed ? 0.9 : 0.5 });
          if (landed) Audio2.noise(0.12, 0.08, 'bandpass', 1800, 600);
        }
      }
      this.wasGround = pl.ground;
    }
    this.updateSound();
  },
  strike() {
    const R = Math.random; const x0 = 40 + R() * (W - 80); const segs = []; let x = x0, y = 0; const yEnd = H * (0.35 + R() * 0.35);
    while (y < yEnd) { const nx = x + rnd(-10, 10), ny = y + 6 + R() * 10; segs.push([x, y, nx, ny, 1]); if (R() < 0.18) { let bx = nx, by = ny; const dir = R() < 0.5 ? -1 : 1; for (let k = 0; k < 4; k++) { const ex = bx + dir * (4 + R() * 9), ey = by + 5 + R() * 8; segs.push([bx, by, ex, ey, 0]); bx = ex; by = ey; } } x = nx; y = ny; }
    this.bolt = { segs, t: 0.32, second: 0.09 };
    this.flash = 1;
    const dist = 0.3 + R() * 1.6;
    Audio2.noise(0.25, 0.12, 'highpass', 2500, 800, dist * 0.15);
    Audio2.noise(2.4, 0.32, 'lowpass', 380, 50, dist);
    Audio2.tone('sine', 55, 30, 1.6, 0.14, dist);
    G.later && G.later(dist, () => Cam.shake(1.5, 0.5));
  },
  count() { if (!this.on()) return 0; return Math.round(RAIN_MAX * clamp(this.rain, 0, 1) * (this.prof.snow ? 0.7 : 1)); },
  updateSound() {
    const A = Audio2; if (!A.ctx) return;
    if (!this.rainSnd) {
      try {
        const c = A.ctx; const s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.4;
        const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 5200;
        const gn = c.createGain(); gn.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(gn); gn.connect(A.sfxGain); s.start();
        this.rainSnd = gn;
      } catch (e) { this.rainSnd = { gain: { value: 0 } }; }
    }
    const want = (this.prof && !this.prof.snow && Scenes.name === 'play' && this.on()) ? this.rain * 0.09 : (this.prof && this.prof.snow && Scenes.name === 'play' ? Math.abs(this.windNow || 0) / 160 * 0.05 : 0);
    const gv = this.rainSnd.gain; if (gv.setTargetAtTime) gv.setTargetAtTime(want, A.ctx.currentTime, 0.4); else gv.value = want;
  },
  silence() { if (this.rainSnd && this.rainSnd.gain.setTargetAtTime && Audio2.ctx) this.rainSnd.gain.setTargetAtTime(0, Audio2.ctx.currentTime, 0.2); }
};

// ---- sky: grey it with the rain, draw the lightning bolt behind the world ----
const _bgAtmos = ART.drawBg;
ART.drawBg = function (ctx, wi, camx, t) { _bgAtmos(ctx, wi, camx, t); ART.skyWeather(ctx); };
ART.skyWeather = function (ctx) {
  if (!ART._inGame || !WX.prof || !WX.on()) return;
  const r = WX.rain; const P = WX.prof;
  if (r > 0.02) { ctx.fillStyle = P.snow ? 'rgba(200,215,235,' + (r * 0.07) + ')' : 'rgba(40,48,62,' + (r * 0.28) + ')'; ctx.fillRect(0, 0, W, H); }
  if (WX.flash > 0.01) { ctx.fillStyle = 'rgba(190,205,255,' + (WX.flash * (Save.settings.flashes ? 0.45 : 0.12)) + ')'; ctx.fillRect(0, 0, W, H); }
  if (WX.bolt) {
    const b = WX.bolt; const a = Math.min(1, b.t / 0.12) * (Math.random() < 0.2 ? 0.4 : 1);
    ctx.lineCap = 'round';
    for (const pass of [[5, 'rgba(150,170,255,' + (a * 0.25) + ')'], [2, 'rgba(210,220,255,' + (a * 0.8) + ')'], [1, 'rgba(255,255,255,' + a + ')']]) {
      ctx.lineWidth = pass[0]; ctx.strokeStyle = pass[1]; ctx.beginPath();
      for (const s of b.segs) { if (pass[0] === 5 && !s[4]) continue; ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
      ctx.stroke();
    }
    ctx.lineWidth = 1; ctx.lineCap = 'butt';
  }
};

// ---- fog texture: soft blobs, tiled and drifting ----
ART.fogTex = {};
ART.getFog = function (mist) {
  if (ART.fogTex[mist]) return ART.fogTex[mist];
  const [c, x] = makeCanvas(320, 60); const R = mulberry(77);
  for (let i = 0; i < 26; i++) {
    const cx = R() * 320, cy = 30 + (R() - 0.5) * 22, r = 18 + R() * 30;
    for (const ox of [-320, 0, 320]) { const gr = x.createRadialGradient(cx + ox, cy, 0, cx + ox, cy, r); gr.addColorStop(0, 'rgba(' + mist + ',0.22)'); gr.addColorStop(1, 'rgba(' + mist + ',0)'); x.fillStyle = gr; x.fillRect(cx + ox - r, cy - r, r * 2, r * 2); }
  }
  return (ART.fogTex[mist] = c);
};

// ---- puddles: live, flipped, ripple-distorted reflection of the frame above them ----
const SNAP = makeCanvas(W, H);
ART.drawPuddles = function (ctx, lv, cam, t) {
  if (!WX.on() || !WX.puddles.length) return;
  const P = WX.prof; const [sc, sx] = SNAP; sx.clearRect(0, 0, W, H); sx.drawImage(buf, 0, 0);
  const D = P.frozen ? 10 : 9;
  for (const p of WX.puddles) {
    const f = WX.fill(p); const vw = Math.round(p.w * f); if (vw < 6) continue;
    const px = Math.round(p.x - cam.x - vw / 2), py = Math.round(p.y - cam.y);
    if (px > W || px + vw < 0 || py < 4 || py > H - 1) continue;
    // dark water body so the puddle separates from the ground texture
    for (let r = 0; r < D; r++) { const taper = 1 - Math.pow(r / D, 1.6) * 0.55; const rw = Math.max(2, Math.round(vw * taper)); ctx.fillStyle = 'rgba(6,10,18,' + (0.8 - r / D * 0.35) + ')'; ctx.fillRect(px + ((vw - rw) >> 1), py + r, rw, 1); }
    for (let pass = 0; pass < 2; pass++) {
    if (pass) ctx.globalCompositeOperation = 'lighter';
    for (let r = 0; r < D; r++) {
      const taper = 1 - Math.pow(r / D, 1.6) * 0.55; const rw = Math.max(2, Math.round(vw * taper)); const rx = px + ((vw - rw) >> 1);
      const xo = P.frozen ? 0 : Math.round(Math.sin(t * 2.4 + r * 1.25 + p.ph) * (0.5 + r * 0.22) + (P.oily ? Math.sin(t * 0.8 + r) * 0.5 : 0));
      const srcY = py - 1 - r; if (srcY < 0) break;
      ctx.globalAlpha = pass ? 0.35 - (r / D) * 0.25 : (P.frozen ? 0.7 : 0.95) - (r / D) * 0.45;
      const sxx = clamp(rx + xo, 0, W - rw); ctx.drawImage(sc, sxx, srcY, Math.min(rw, W - sxx), 1, rx, py + r, Math.min(rw, W - sxx), 1);
    }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // tint + glossy rim
    ctx.fillStyle = 'rgba(' + P.puddle + ',' + (P.oily ? 0.35 : 0.22) + ')';
    for (let r = 0; r < D; r++) { const taper = 1 - Math.pow(r / D, 1.6) * 0.55; const rw = Math.max(2, Math.round(vw * taper)); ctx.fillRect(px + ((vw - rw) >> 1), py + r, rw, 1); }
    ctx.fillStyle = 'rgba(255,255,255,' + (P.frozen ? 0.55 : 0.4) + ')'; ctx.fillRect(px + 2, py, vw - 4, 1); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(px + 3 + ((p.ph * 10) % Math.max(1, vw - 10) | 0), py, 3, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px - 1, py, 1, 2); ctx.fillRect(px + vw, py, 1, 2);
    if (P.oily) { // rainbow oil sheen
      const hue = (t * 40 + p.ph * 60) % 360; ctx.fillStyle = 'hsla(' + hue + ',80%,60%,0.12)'; ctx.fillRect(px + vw * 0.2 | 0, py + 1, vw * 0.4 | 0, 2);
    }
    if (P.frozen) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; const s = (t * 30 + p.ph * 40) % (vw + 30) - 15; ctx.fillRect(px + s | 0, py + 1, 3, 1); ctx.fillRect(px + s + 2 | 0, py + 2, 3, 1); }
    // ripple rings
    for (const rg of p.rings) {
      ctx.strokeStyle = 'rgba(230,240,255,' + Math.max(0, rg.a) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(Math.round(px + vw / 2 + rg.x) + 0.5, py + 1.5, Math.max(0.5, rg.r), Math.max(0.5, rg.r * 0.28), 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (P.coolant) { ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, px + vw / 2, py + 2, vw * 0.7, '150,80,255', 0.18 + Math.sin(t * 2 + p.ph) * 0.05); ctx.globalCompositeOperation = 'source-over'; }
  }
};

// ---- wet ground: glossy rim on surfaces + elongated lamp reflections ----
ART.drawWetGround = function (ctx, lv, cam, t) {
  if (!WX.on() || WX.wet < 0.15 || WX.prof.snow || WX.prof.heat) return;
  const a = (WX.wet - 0.15) * 0.22; const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(lv.w - 1, Math.floor((cam.x + W) / TS)), y0 = Math.max(1, Math.floor(cam.y / TS)), y1 = Math.min(lv.h - 1, Math.floor((cam.y + H) / TS));
  ctx.fillStyle = 'rgba(200,220,240,' + a + ')';
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const tt = lv.t(tx, ty); if ((SOLID_T.has(tt) || tt === TILE.ONEWAY) && !SOLID_T.has(lv.t(tx, ty - 1)) && lv.t(tx, ty - 1) !== TILE.ONEWAY && !(lv.holeCells && lv.holeCells.has(tx + ',' + ty))) ctx.fillRect(tx * TS - cam.x | 0, ty * TS - cam.y + 1 | 0, TS, 1); }
  // lamp light pooled on the wet floor
  if (!lv.decor) return; ctx.globalCompositeOperation = 'lighter';
  for (const L2 of lv.decor.lights) {
    const sx = L2.x - cam.x; if (sx < -60 || sx > W + 60) continue; const top = WX.surfaceBelow(L2.x, L2.y + 2); if (top == null) continue; const sy = top - cam.y;
    const col = L2.kind === 'lamp' ? '255,215,150' : L2.kind === 'mush' ? '200,255,110' : lv.wd.pal.light;
    const gr = ctx.createRadialGradient(sx, sy + 1, 0, sx, sy + 1, 26); gr.addColorStop(0, 'rgba(' + col + ',' + (0.35 * WX.wet) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.save(); ctx.translate(sx, sy + 1); ctx.scale(1, 0.18); ctx.translate(-sx, -(sy + 1)); ctx.fillStyle = gr; ctx.fillRect(sx - 26, sy - 25, 52, 52); ctx.restore();
    // vertical shimmer streak into the floor (like a reflection on a wet street)
    ctx.fillStyle = 'rgba(' + col + ',' + (0.12 * WX.wet) + ')'; for (let k = 0; k < 6; k++) ctx.fillRect(sx - 2 + Math.round(Math.sin(t * 3 + k) * 1), sy + 1 + k, 4 - (k >> 1), 1);
  }
  ctx.globalCompositeOperation = 'source-over';
};

// ---- rain & snow, in front of everything ----
ART.drawRain = function (ctx, cam, t) {
  const n = WX.count(); if (!n) return; const P = WX.prof; const wv = WX.windNow || 0;
  if (P.snow) {
    for (let i = 0; i < n; i++) { const d = WX.drops[i]; const s = d.z > 0.85 ? 2 : 1; ctx.fillStyle = 'rgba(' + P.drop + ',' + (0.35 + d.z * 0.55) + ')'; ctx.fillRect(Math.round(d.x), Math.round(d.y), s, s); }
    return;
  }
  ctx.lineWidth = 1;
  const layers = [[0, 0.5, 0.16], [0.5, 0.8, 0.28], [0.8, 1.01, 0.42]];
  for (const [lo, hi, a] of layers) {
    ctx.strokeStyle = 'rgba(' + P.drop + ',' + a + ')'; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const d = WX.drops[i]; if (d.z < lo || d.z >= hi) continue; const len = 4 + d.z * 9; const vy = 330 + d.z * 330, vx = wv * (0.6 + d.z);
      const k = len / Math.hypot(vx, vy); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - vx * k, d.y - vy * k);
    }
    ctx.stroke();
  }
};

// ---- low drifting fog banks ----
ART.drawFog = function (ctx, lv, cam, t) {
  if (!WX.prof || !WX.on()) return; const P = WX.prof; const tex = ART.getFog(lv.wd.pal.mist);
  const dens = P.fog * (0.6 + WX.rain * 0.6);
  const bands = [[0.78, 0.7, 0.9], [0.55, 1.15, 0.55]];
  for (const [yy, par, k] of bands) {
    const off = ((cam.x * par - t * (8 + (WX.windNow || 0) * 0.15)) % 320 + 320) % 320; const y = Math.round(H * yy - 30 + Math.sin(t * 0.3 + yy * 5) * 6);
    ctx.globalAlpha = clamp(dens * k, 0, 0.9); for (let x = -off; x < W; x += 320) ctx.drawImage(tex, Math.round(x), y, 320, 60 * (1 + par * 0.4));
  }
  ctx.globalAlpha = 1;
  if (P.heat) { // heat shimmer columns
    for (let i = 0; i < 5; i++) { const x = ((i * 113 - cam.x * 0.8) % (W + 80) + W + 80) % (W + 80) - 40; const gr = ctx.createLinearGradient(0, H, 0, H * 0.3); gr.addColorStop(0, 'rgba(255,120,50,0.10)'); gr.addColorStop(1, 'rgba(255,120,50,0)'); ctx.fillStyle = gr; ctx.fillRect(x + Math.sin(t * 2 + i) * 4, H * 0.3, 26, H * 0.7); }
  }
};

// ---- bloom (downsampled, thresholded) + film grain + wet colour grade ----
const BLOOM1 = makeCanvas(W / 4, Math.ceil(H / 4)), BLOOM2 = makeCanvas(W / 8, Math.ceil(H / 8));
let BLOOM_OK = null;
function bloomSupported() {
  if (BLOOM_OK !== null) return BLOOM_OK;
  try { const [c, x] = makeCanvas(8, 8); x.filter = 'blur(2px)'; x.fillStyle = '#fff'; x.fillRect(4, 4, 1, 1); BLOOM_OK = x.getImageData(1, 4, 1, 1).data[3] > 0; } catch (e) { BLOOM_OK = false; }
  return BLOOM_OK;
}
const GRAIN = (() => { const [c, x] = makeCanvas(128, 128); const img = x.createImageData(128, 128); const d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 10; } x.putImageData(img, 0, 0); return c; })();
ART.postFX = function (ctx, lv, t) {
  if (WX.on() && bloomSupported()) {
    const [b1, x1] = BLOOM1, [b2, x2] = BLOOM2;
    x1.filter = 'brightness(0.8) contrast(3) saturate(1.4)'; x1.imageSmoothingEnabled = true; x1.clearRect(0, 0, b1.width, b1.height); x1.drawImage(buf, 0, 0, b1.width, b1.height); x1.filter = 'none';
    x2.filter = 'blur(2px)'; x2.imageSmoothingEnabled = true; x2.clearRect(0, 0, b2.width, b2.height); x2.drawImage(b1, 0, 0, b2.width, b2.height); x2.filter = 'none';
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'lighter';
    const bk = (WX.prof.snow ? 0.5 : 1) * (TOD.exterior(lv.world) ? 0.35 + 0.65 * TOD.colors(lv.wd.feature).night : 1); ctx.globalAlpha = 0.12 * bk; ctx.drawImage(b1, 0, 0, W, H); ctx.globalAlpha = 0.18 * bk; ctx.drawImage(b2, 0, 0, W, H);
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }
  if (WX.on() && WX.rain > 0.05 && !WX.prof.snow) { ctx.fillStyle = 'rgba(18,26,40,' + (WX.rain * 0.12) + ')'; ctx.fillRect(0, 0, W, H); }
  if (WX.flash > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(170,185,255,' + (WX.flash * (Save.settings.flashes ? 0.22 : 0.05)) + ')'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (WX.on()) { const ox = Math.random() * 128 | 0, oy = Math.random() * 128 | 0; for (let y = -oy; y < H; y += 128) for (let x = -ox; x < W; x += 128) ctx.drawImage(GRAIN, x, y); }
};

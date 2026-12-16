// ============================================================
// living world: grass & flowers that sway and bend, hanging vines, moss lips,
// little critter bots, fireflies / butterflies, falling leaves, dust motes,
// and dark foreground silhouettes for depth
// ============================================================
const FLORA = {
  forest: { grass: 1, dens: 4, cols: ['#2f6a2a', '#4f9a3e', '#8ad04a'], flowers: ['#ffd84a', '#ff8ac8', '#ffffff', '#9ad8ff'], fchance: 0.28, moss: '#4f9a3e', mossD: '#2f6a2a', vines: 0.3, critter: 'hopper', leaves: ['#8ad04a', '#c8e05a', '#e0a040'] },
  city:   { grass: 0.7, dens: 3, cols: ['#2f7a3a', '#56b43e', '#9ee04a'], flowers: ['#ffe066', '#ff9ab0', '#ffffff'], fchance: 0.18, moss: '#56b43e', mossD: '#2f7a3a', vines: 0.22, critter: 'beetle', leaves: ['#9ee04a', '#56b43e'] },
  junk:   { grass: 0.5, dens: 3, cols: ['#6a6a3a', '#9a8a4a', '#c8b06a'], flowers: ['#e0c050', '#d06a4a'], fchance: 0.08, moss: '#7a7a44', mossD: '#4a4a2a', vines: 0.08, critter: 'rat', leaves: null },
  sky:    { grass: 0.9, dens: 3, cols: ['#3a8a4a', '#6ac05a', '#b0ec7a'], flowers: ['#ffffff', '#ffe07a', '#c8d8ff'], fchance: 0.22, moss: '#6ac05a', mossD: '#3a8a4a', vines: 0.25, critter: 'hopper', leaves: ['#b0ec7a'] },
  ice:    { grass: 0, dens: 0, cols: [], flowers: [], fchance: 0, moss: null, vines: 0, critter: 'beetle', leaves: null, frost: true },
  factory: { grass: 0, critter: 'rat', cables: true },
  reactor: { grass: 0, critter: null, cables: true },
  core:   { grass: 0, critter: 'beetle', cables: true }
};
function h32(a, b) { let h = (a * 374761393 + b * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

const LIFE = {
  lv: null, runs: [], critters: [], motes: [], leaves: [], spawnT: 0,
  init(lv) {
    this.lv = lv; this.critters = []; this.motes = []; this.leaves = []; this.spawnT = 0.5;
    this.F = FLORA[lv.wd.feature] || FLORA.junk;
    // walkable surface runs for critters
    this.runs = []; const ok = t => SOLID_T.has(t) || t === TILE.ONEWAY;
    for (let ty = 1; ty < lv.h; ty++) { let run = 0; for (let tx = 0; tx <= lv.w; tx++) { const good = tx < lv.w && ok(lv.t(tx, ty)) && lv.t(tx, ty - 1) === TILE.AIR && lv.t(tx, ty - 2) === TILE.AIR; if (good) { run++; continue; } if (run >= 4) this.runs.push({ x0: (tx - run) * TS + 4, x1: tx * TS - 4, y: ty * TS }); run = 0; } }
  },
  update(dt, lv, cam) {
    if (this.lv !== lv) this.init(lv);
    const F = this.F, p = G.player, n = TOD.exterior(lv.world) ? TOD.colors(lv.wd.feature).night : 0.6;
    // critters
    this.spawnT -= dt;
    if (F.critter && this.spawnT <= 0 && this.critters.length < 4) {
      this.spawnT = 2 + Math.random() * 3;
      const vis = this.runs.filter(r => r.x1 > cam.x && r.x0 < cam.x + W && r.y > cam.y + 20 && r.y < cam.y + H);
      if (vis.length) { const r = vis[Math.random() * vis.length | 0]; const x = r.x0 + Math.random() * (r.x1 - r.x0); if (Math.abs(x - p.cx) > 70) this.critters.push({ kind: F.critter, x, y: r.y, run: r, vx: 0, vy: 0, air: false, dir: Math.random() < 0.5 ? 1 : -1, t: Math.random() * 3, wait: Math.random() * 2, flee: 0, col: Math.random() }); }
    }
    for (const c of this.critters) {
      c.t += dt; const dx = c.x - p.cx, near = Math.abs(dx) < 46 && Math.abs(c.y - (p.y + p.h)) < 30 && !p.dead;
      if (near && !c.flee) { c.flee = 1.6; c.dir = dx >= 0 ? 1 : -1; if (c.kind === 'hopper') { c.vy = -150; c.air = true; } }
      if (c.flee) c.flee = Math.max(0, c.flee - dt);
      const sp = c.flee ? (c.kind === 'rat' ? 120 : c.kind === 'hopper' ? 80 : 60) : (c.kind === 'hopper' ? 0 : 14);
      if (c.wait > 0 && !c.flee) { c.wait -= dt; c.vx = 0; } else { c.vx = c.dir * sp; if (!c.flee && Math.random() < dt * 0.4) { c.wait = 0.8 + Math.random() * 2.5; if (Math.random() < 0.4) c.dir *= -1; } }
      if (c.kind === 'hopper' && !c.air && (c.flee || Math.random() < dt * 0.6)) { c.vy = c.flee ? -150 : -90; c.air = true; c.vx = c.dir * (c.flee ? 90 : 35); }
      if (c.air) { c.vy += 500 * dt; c.y += c.vy * dt; if (c.y >= c.run.y) { c.y = c.run.y; c.air = false; c.vy = 0; } c.x += (c.kind === 'hopper' ? c.dir * (c.flee ? 90 : 35) : c.vx) * dt; }
      else c.x += c.vx * dt;
      if (c.x < c.run.x0) { c.x = c.run.x0; c.dir = 1; if (c.flee) c.gone = true; } if (c.x > c.run.x1) { c.x = c.run.x1; c.dir = -1; if (c.flee) c.gone = true; }
    }
    this.critters = this.critters.filter(c => !c.gone && c.x > cam.x - 120 && c.x < cam.x + W + 120 && c.y > cam.y - 60 && c.y < cam.y + H + 60);
    // fireflies (night) / butterflies (day) / dust motes
    const want = F.grass ? 14 : (lv.wd.feature === 'ice' ? 0 : 8);
    while (this.motes.length < want) this.motes.push({ x: cam.x + Math.random() * W, y: cam.y + H * 0.3 + Math.random() * H * 0.6, ph: Math.random() * 6.28, sp: 0.5 + Math.random(), c: Math.random() });
    for (const m of this.motes) { m.ph += dt * m.sp; m.x += (Math.sin(m.ph * 1.3) * 14 + (WX.windNow || 0) * 0.1) * dt; m.y += Math.cos(m.ph * 0.9) * 9 * dt; if (m.x < cam.x - 30) m.x += W + 60; if (m.x > cam.x + W + 30) m.x -= W + 60; if (m.y < cam.y) m.y += H * 0.6; if (m.y > cam.y + H) m.y -= H * 0.6; }
    this.night = n;
    // falling leaves
    if (F.leaves && Math.random() < dt * 2.2) this.leaves.push({ x: cam.x + Math.random() * (W + 80) - 40, y: cam.y - 6, vx: 0, ph: Math.random() * 6, col: F.leaves[Math.random() * F.leaves.length | 0] });
    for (const l of this.leaves) { l.ph += dt * 3; l.x += (Math.sin(l.ph) * 18 + (WX.windNow || 0) * 0.5) * dt; l.y += (16 + Math.cos(l.ph) * 6) * dt; }
    this.leaves = this.leaves.filter(l => l.y < cam.y + H + 10);
  },
  // ---------- grass, flowers, moss lips, hanging vines (part of the world layer) ----------
  drawFlora(ctx, lv, cam, t) {
    if (this.lv !== lv) this.init(lv);
    const F = this.F; const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(lv.w - 1, Math.floor((cam.x + W) / TS)), y0 = Math.max(1, Math.floor(cam.y / TS)), y1 = Math.min(lv.h - 1, Math.floor((cam.y + H) / TS) + 1);
    const p = G.player, pfx = p.cx, pfy = p.y + p.h; const wind = (WX.windNow || 0) / 60;
    const solid = (a, b) => SOLID_T.has(lv.t(a, b));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const tt = lv.t(tx, ty); const px = tx * TS - cam.x | 0, py = ty * TS - cam.y | 0;
      const topSurf = (SOLID_T.has(tt) || tt === TILE.ONEWAY) && lv.t(tx, ty - 1) === TILE.AIR && !(lv.holeCells && lv.holeCells.has(tx + ',' + ty));
      if (topSurf && F.grass && tt !== TILE.ONEWAY && h32(tx, ty) < F.grass) {
        const n = F.dens + (h32(ty, tx) * 3 | 0);
        for (let i = 0; i < n; i++) {
          const bx = (h32(tx * 7 + i, ty) * 15) | 0, hgt = 2 + (h32(tx + i * 3, ty * 5) * (F === FLORA.forest ? 6 : 4) | 0);
          const wx = tx * TS + bx; let sw = Math.sin(t * 2.2 + wx * 0.17) * 0.9 + wind;
          const d = wx - pfx; if (Math.abs(d) < 9 && Math.abs(pfy - ty * TS) < 5) sw += Math.sign(d || 1) * 3.2 * (1 - Math.abs(d) / 9);
          const col = F.cols[(h32(wx, ty) * F.cols.length) | 0];
          ctx.fillStyle = col;
          for (let k = 0; k < hgt; k++) { const u = (k + 1) / hgt; ctx.fillRect(px + bx + Math.round(sw * u * u), py - 1 - k, 1, 1); }
          if (h32(wx * 3, ty * 11) < F.fchance) { ctx.fillStyle = F.flowers[(h32(wx, ty * 3) * F.flowers.length) | 0]; const fx = px + bx + Math.round(sw), fy = py - 1 - hgt; ctx.fillRect(fx - 1, fy, 3, 1); ctx.fillRect(fx, fy - 1, 1, 3); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(fx, fy, 1, 1); }
        }
      }
      if (topSurf && F.moss && tt !== TILE.ONEWAY) { // overhanging moss lip
        for (let i = 0; i < TS; i += 2) { const d = (h32(tx * 16 + i, ty) * 4) | 0; if (d) { ctx.fillStyle = F.mossD; ctx.fillRect(px + i, py + 1, 2, d + 1); ctx.fillStyle = F.moss; ctx.fillRect(px + i, py, 2, d); } }
        if (!solid(tx - 1, ty) && h32(tx, ty * 9) < 0.6) { ctx.fillStyle = F.moss; const L2 = 3 + (h32(ty, tx * 9) * 7 | 0); for (let k = 0; k < L2; k++) ctx.fillRect(px - 1 + ((k * 3 + tx) % 2), py + k, 1, 1); }
        if (!solid(tx + 1, ty) && h32(tx * 5, ty) < 0.6) { ctx.fillStyle = F.moss; const L2 = 3 + (h32(ty * 2, tx) * 7 | 0); for (let k = 0; k < L2; k++) ctx.fillRect(px + TS - ((k * 3 + tx) % 2), py + k, 1, 1); }
      }
      if (F.frost && topSurf && h32(tx, ty) < 0.3) { const sx = (h32(ty, tx) * 14) | 0; if (Math.sin(t * 3 + tx * 1.7) > 0.92) { ctx.fillStyle = '#ffffff'; ctx.fillRect(px + sx, py - 1, 1, 1); ctx.fillRect(px + sx - 1, py, 3, 1); } }
      // vines hanging from ceilings / ledge undersides
      if (F.vines && solid(tx, ty) && lv.t(tx, ty + 1) === TILE.AIR && h32(tx * 3, ty * 7) < F.vines) {
        const len = 5 + (h32(tx, ty * 13) * 20 | 0); const vx = px + 3 + (h32(ty, tx * 13) * 10 | 0);
        for (let k = 0; k < len; k++) { const u = k / len; const sx2 = Math.round(Math.sin(t * 1.6 + tx + k * 0.15) * u * 2.2 + wind * u * 2); ctx.fillStyle = k % 4 === 0 ? F.cols[2] : F.cols[0]; ctx.fillRect(vx + sx2, py + TS + k, 1, 1); if (k % 3 === 1) { ctx.fillStyle = F.cols[1]; ctx.fillRect(vx + sx2 + ((k >> 1) % 2 ? 1 : -1), py + TS + k, 1, 1); } }
      }
      if (F.cables && solid(tx, ty) && lv.t(tx, ty + 1) === TILE.AIR && h32(tx * 3, ty * 7) < 0.12) { // sagging cables between ceiling tiles
        const span = 2 + (h32(tx, ty) * 4 | 0); ctx.fillStyle = '#14161a'; for (let i = 0; i <= span * TS; i++) { const u = i / (span * TS); ctx.fillRect(px + 8 + i, py + TS + Math.round(Math.sin(u * Math.PI) * (6 + span * 3)), 1, 1); }
      }
    }
  },
  drawCritters(ctx, cam, t) {
    const pal = { hopper: ['#e8e2d0', '#9a9080', '#4af0ff'], beetle: ['#5a6a7a', '#2e3a46', '#ffb03a'], rat: ['#8a6a50', '#4a3626', '#ff6a3a'] };
    for (const c of this.critters) {
      const x = Math.round(c.x - cam.x), y = Math.round(c.y - cam.y); const P = pal[c.kind]; const f = Math.floor(c.t * (c.flee ? 18 : 8)) % 2; const d = c.dir;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 3, y, 7, 1);
      if (c.kind === 'hopper') { const sq = c.air ? -1 : 0; ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - 3, y - 5 + sq, 7, 5); ctx.fillStyle = P[0]; ctx.fillRect(x - 2, y - 5 + sq, 5, 4); ctx.fillStyle = P[1]; ctx.fillRect(x - 2, y - 2 + sq, 5, 1); ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - d, y - 9 + sq, 1, 4); ctx.fillRect(x + 1 - d, y - 8 + sq, 1, 3); ctx.fillStyle = P[2]; ctx.fillRect(x + d, y - 4 + sq, 1, 1); ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1); }
      else if (c.kind === 'beetle') { ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - 3, y - 4, 7, 3); ctx.fillStyle = P[0]; ctx.fillRect(x - 2, y - 4, 5, 2); ctx.fillStyle = '#8a9aaa'; ctx.fillRect(x - 1, y - 4, 2, 1); ctx.fillStyle = P[2]; ctx.fillRect(x + d * 3, y - 3, 1, 1); ctx.fillStyle = '#0c0e12'; for (let k = -2; k <= 2; k += 2) ctx.fillRect(x + k + (f && c.vx ? 1 : 0), y - 1, 1, 1); }
      else { ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - 3, y - 4, 7, 4); ctx.fillStyle = P[0]; ctx.fillRect(x - 2, y - 3, 5, 2); ctx.fillStyle = P[2]; ctx.fillRect(x + d * 2, y - 3, 1, 1); ctx.fillStyle = '#0c0e12'; ctx.fillRect(x - d * 4, y - 2 - f, 2, 1); ctx.fillRect(x - 1 + f, y, 1, 1); ctx.fillRect(x + 1 - f, y, 1, 1); }
    }
  },
  // additive: fireflies, critter eyes, sun motes
  drawGlow(ctx, cam, t) {
    const n = this.night || 0, F = this.F;
    if (F.grass || F.cables) for (const m of this.motes) {
      const x = m.x - cam.x, y = m.y - cam.y;
      if (n > 0.4 && F.grass) { const a = (Math.sin(m.ph * 3) * 0.5 + 0.5) * (n - 0.4) * 1.6; glowDot(ctx, x, y, 6, '210,255,120', 0.5 * a); ctx.fillStyle = 'rgba(240,255,190,' + a + ')'; ctx.fillRect(x | 0, y | 0, 1, 1); }
      else if (n < 0.4 && F.grass && m.c < 0.35) { const f = Math.sin(m.ph * 14) > 0; ctx.fillStyle = ['rgba(255,220,90,0.9)', 'rgba(255,140,200,0.9)', 'rgba(150,220,255,0.9)'][(m.c * 9 | 0) % 3]; ctx.fillRect((x | 0) - (f ? 1 : 0), y | 0, f ? 3 : 1, f ? 1 : 2); }
      else { ctx.fillStyle = 'rgba(255,245,210,' + (0.25 + Math.sin(m.ph * 2) * 0.15) + ')'; ctx.fillRect(x | 0, y | 0, 1, 1); }
    }
    for (const c of this.critters) glowDot(ctx, c.x - cam.x + c.dir * 2, c.y - cam.y - 3, 4, c.kind === 'hopper' ? '80,240,255' : '255,170,60', 0.6);
  },
  drawLeaves(ctx, cam, t) {
    for (const l of this.leaves) { const x = Math.round(l.x - cam.x), y = Math.round(l.y - cam.y); ctx.fillStyle = l.col; if (Math.sin(l.ph * 2) > 0) ctx.fillRect(x, y, 2, 1); else ctx.fillRect(x, y, 1, 2); }
  }
};

// ---------- foreground silhouettes (closest parallax plane) ----------
const FRONT = {};
function buildFront(wi) {
  if (FRONT[wi]) return FRONT[wi];
  const feat = WORLDS[wi].feature; const R = mulberry(9090 + wi); const FW = 1600, FH = 80; const [c, x] = makeCanvas(FW, FH);
  const dark = { forest: ['#0a140e', '#10201a', '#18302a', null], city: ['#0a1018', '#101a24', '#182836', null], junk: ['#120c0a', '#1c1410', '#281c16', null], ice: ['#0c1420', '#14202e', '#1e2e40', null], sky: ['#0e1224', '#161c34', '#202848', null] }[feat];
  if (dark) {
    for (let k = 0; k < 4; k++) {
      const cx = k * 400 + R() * 200; const kind = R();
      if (kind < 0.55) { for (let i = 0; i < 5; i++) pBush(x, cx + (R() - 0.5) * 70, FH - 8 + R() * 10, 10 + R() * 12 | 0, dark, R); for (let i = 0; i < 20; i++) { const gx = cx + (R() - 0.5) * 90 | 0; pLine(x, gx, FH, gx + (R() - 0.5) * 6, FH - 14 - R() * 20, dark[1], 1); } }
      else if (kind < 0.8 && (feat === 'junk' || feat === 'city')) { x.fillStyle = dark[0]; x.fillRect(cx, 0, 5, FH); x.fillRect(cx - 14, 6, 33, 3); pBush(x, cx, FH - 4, 12, dark, R); }
      else { for (let i = 0; i < 8; i++) { const gx = cx + (R() - 0.5) * 60 | 0; pLine(x, gx, FH, gx + (R() - 0.5) * 14, FH - 20 - R() * 30, dark[1], 2); } pBush(x, cx, FH - 2, 9, dark, R); }
    }
  } else { // interiors: pipes and chains
    const col = '#0a0c10';
    for (let k = 0; k < 3; k++) { const cx = k * 530 + R() * 200 | 0; x.fillStyle = col; x.fillRect(cx, FH - 26, 120 + R() * 80 | 0, 10); x.fillRect(cx + 20, FH - 30, 8, 18); x.fillRect(cx + 90, FH - 30, 8, 18); x.fillRect(cx + 40, FH - 16, 10, 16); x.fillStyle = '#1a1e26'; x.fillRect(cx, FH - 26, 120, 1); }
  }
  return (FRONT[wi] = { c, FW, FH });
}
ART.drawFront = function (ctx, lv, cam, t) {
  const F = buildFront(lv.world); const off = ((cam.x * 1.3) % F.FW + F.FW) % F.FW;
  const y = H - F.FH + Math.round(Math.max(0, (lv.ph - H - cam.y)) * 0.3) + 6;
  if (y > H) return;
  ctx.drawImage(F.c, -off, y); if (F.FW - off < W) ctx.drawImage(F.c, -off + F.FW, y);
};

// the robot's eye becomes a lamp when it gets dark
ART.nightLamp = function (ctx, p, cam, lv) {
  if (p.dead) return; const n = TOD.exterior(lv.world) ? TOD.colors(lv.wd.feature).night : 0.5; if (n < 0.2) return;
  const ex = p.cx + p.face * 3 - cam.x, ey = p.y + 4 - cam.y; const a = (n - 0.2) * 0.22;
  const gr = ctx.createRadialGradient(ex, ey, 2, ex + p.face * 50, ey + 10, 90); gr.addColorStop(0, 'rgba(170,240,255,' + a + ')'); gr.addColorStop(1, 'rgba(170,240,255,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(ex, ey - 1); ctx.lineTo(ex + p.face * 120, ey - 34); ctx.lineTo(ex + p.face * 120, ey + 46); ctx.closePath(); ctx.fill();
  glowDot(ctx, p.cx - cam.x, p.cy - cam.y, 60, '120,200,255', 0.1 * n);
};

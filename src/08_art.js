// ============================================================
// art: backgrounds, tiles, robot
// ============================================================
const ART = { bgCache: {} };

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

// ---- parallax background layers for a world (cached) ----
ART.bg = function (wi) {
  if (ART.bgCache[wi]) return ART.bgCache[wi];
  const wd = WORLDS[wi], pal = wd.pal; const R = mulberry(77 + wi * 31);
  const LW = 960;
  const [sky, sx] = makeCanvas(W, H);
  const gr = sx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, pal.sky0); gr.addColorStop(0.65, pal.sky1); gr.addColorStop(1, pal.sky0); sx.fillStyle = gr; sx.fillRect(0, 0, W, H);
  // big glow source (the light from the reference image)
  const lg = sx.createRadialGradient(W * 0.35, 30, 5, W * 0.35, 30, 260); lg.addColorStop(0, 'rgba(' + pal.mist + ',0.55)'); lg.addColorStop(1, 'rgba(' + pal.mist + ',0)'); sx.fillStyle = lg; sx.fillRect(0, 0, W, H);
  // stars / specks
  for (let i = 0; i < 60; i++) { sx.fillStyle = 'rgba(255,255,255,' + (R() * 0.25) + ')'; sx.fillRect(R() * W | 0, R() * H * 0.6 | 0, 1, 1); }
  const layer = (dark, hmin, hmax, count, style, alpha) => {
    const [c, x] = makeCanvas(LW, H); x.fillStyle = dark;
    for (let i = 0; i < count; i++) {
      const bx = R() * LW | 0, bw = 30 + R() * 90 | 0, bh = hmin + R() * (hmax - hmin) | 0, by = H - bh;
      const st = style === 'mix' ? pick(['tower', 'machine', 'pipe']) : style;
      drawSilhouette(x, st, bx, by, bw, bh, R, dark, pal);
      if (bx + bw > LW) drawSilhouette(x, st, bx - LW, by, bw, bh, R, dark, pal);
    }
    return c;
  };
  const style = { junk: 'junk', factory: 'factory', city: 'city', forest: 'forest', ice: 'ice', reactor: 'reactor', sky: 'sky', core: 'core' }[wd.feature];
  const far = layer(pal.far, 120, 240, 14, style);
  const mid = layer(pal.mid, 70, 170, 18, style);
  // mist
  const [mist, mx] = makeCanvas(LW, H);
  for (let i = 0; i < 40; i++) { const x = R() * LW, y = H * 0.45 + R() * H * 0.5, r = 30 + R() * 80; const g2 = mx.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(' + pal.mist + ',0.10)'); g2.addColorStop(1, 'rgba(' + pal.mist + ',0)'); mx.fillStyle = g2; mx.fillRect(x - r, y - r, r * 2, r * 2); }
  const o = { sky, far, mid, mist, LW };
  ART.bgCache[wi] = o; return o;
};

function drawSilhouette(x, st, bx, by, bw, bh, R, col, pal) {
  x.fillStyle = col;
  switch (st) {
    case 'junk': { // junk mounds + dead giant robots + cranes
      x.beginPath(); x.moveTo(bx, H); for (let i = 0; i <= 8; i++) x.lineTo(bx + bw * i / 8, by + (R() * 0.5 + (Math.abs(i - 4) / 4) * 0.6) * bh * 0.6); x.lineTo(bx + bw, H); x.fill();
      if (R() < 0.35) { const cx = bx + bw / 2; x.fillRect(cx - 2, by - bh * 0.6, 4, bh * 0.6); x.fillRect(cx - 40, by - bh * 0.6, 60, 3); x.fillRect(cx - 38, by - bh * 0.6, 1, 30); }
      if (R() < 0.25) { const hx = bx + bw * 0.3, hy = by - 10; x.fillRect(hx, hy, 26, 20); x.fillRect(hx + 4, hy - 8, 16, 8); x.fillStyle = 'rgba(' + pal.light + ',0.35)'; x.fillRect(hx + 7, hy - 5, 3, 2); x.fillRect(hx + 14, hy - 5, 3, 2); x.fillStyle = col; }
      break;
    }
    case 'factory': {
      x.fillRect(bx, by + bh * 0.3, bw, bh); const n = 1 + (R() * 3 | 0);
      for (let i = 0; i < n; i++) { const cw = 8 + R() * 8; const cx = bx + R() * (bw - cw); x.fillRect(cx, by - R() * 40, cw, bh); }
      x.fillStyle = 'rgba(' + pal.light + ',0.25)'; for (let i = 0; i < 6; i++) x.fillRect(bx + 4 + R() * (bw - 8), by + bh * 0.4 + R() * bh * 0.3, 3, 2); x.fillStyle = col;
      if (R() < 0.4) { x.beginPath(); x.arc(bx + bw / 2, by + bh * 0.3, 18, 0, Math.PI * 2); x.fill(); }
      break;
    }
    case 'city': {
      x.fillRect(bx, by, bw * 0.7, bh); if (R() < 0.5) x.fillRect(bx + bw * 0.25, by - 20, 3, 20);
      x.fillStyle = 'rgba(' + pal.light + ',0.22)';
      for (let yy = by + 6; yy < H - 4; yy += 8) for (let xx = bx + 4; xx < bx + bw * 0.7 - 4; xx += 7) if (R() < 0.3) x.fillRect(xx, yy, 3, 3);
      x.fillStyle = col; break;
    }
    case 'forest': {
      const tx = bx + bw / 2; x.fillRect(tx - 5, by, 10, bh);
      for (let i = 0; i < 5; i++) { const ry = by + R() * bh * 0.4, rr = 12 + R() * 26; x.beginPath(); x.arc(tx + (R() - 0.5) * 40, ry, rr, 0, Math.PI * 2); x.fill(); }
      if (R() < 0.3) { x.fillRect(tx - 14, by + bh * 0.4, 28, 6); }
      break;
    }
    case 'ice': {
      x.beginPath(); x.moveTo(bx, H); x.lineTo(bx + bw * 0.5, by); x.lineTo(bx + bw, H); x.fill();
      if (R() < 0.5) { x.fillRect(bx + bw * 0.3, by + bh * 0.3, bw * 0.4, bh); x.fillStyle = 'rgba(' + pal.light + ',0.3)'; x.fillRect(bx + bw * 0.45, by + bh * 0.35, 3, bh * 0.4); x.fillStyle = col; }
      break;
    }
    case 'reactor': {
      x.beginPath(); x.moveTo(bx, H); x.quadraticCurveTo(bx + bw * 0.2, by + bh * 0.4, bx + bw * 0.15, by); x.lineTo(bx + bw * 0.85, by); x.quadraticCurveTo(bx + bw * 0.8, by + bh * 0.4, bx + bw, H); x.fill();
      x.fillStyle = 'rgba(' + pal.light + ',0.3)'; x.fillRect(bx + bw * 0.2, by + 2, bw * 0.6, 2); x.fillStyle = col; break;
    }
    case 'sky': {
      const iy = by - bh * 0.2; x.beginPath(); x.moveTo(bx, iy); x.lineTo(bx + bw, iy); x.lineTo(bx + bw * 0.6, iy + bh * 0.35); x.lineTo(bx + bw * 0.4, iy + bh * 0.3); x.fill();
      x.fillRect(bx + bw * 0.2, iy - 16, bw * 0.3, 16); x.fillStyle = 'rgba(' + pal.light + ',0.3)'; x.fillRect(bx + bw * 0.25, iy - 12, 2, 2); x.fillStyle = col;
      break;
    }
    case 'core': {
      x.fillRect(bx + bw * 0.3, by, bw * 0.4, bh); x.beginPath(); x.arc(bx + bw / 2, by, bw * 0.35, 0, Math.PI * 2); x.strokeStyle = col; x.lineWidth = 3; x.stroke();
      x.fillStyle = 'rgba(' + pal.light + ',0.35)'; x.fillRect(bx + bw / 2 - 1, by + 8, 2, bh * 0.6); x.fillStyle = col; break;
    }
    default: x.fillRect(bx, by, bw, bh);
  }
}

ART.drawBg = function (ctx, wi, camx, t) {
  const b = ART.bg(wi), pal = WORLDS[wi].pal;
  ctx.drawImage(b.sky, 0, 0);
  const lay = (img, f, dy) => { const off = Math.floor(camx * f) % b.LW; ctx.drawImage(img, -off, dy || 0); ctx.drawImage(img, -off + b.LW, dy || 0); };
  lay(b.far, 0.12, 10);
  // god rays
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const x0 = ((i * 170 - camx * 0.08 + Math.sin(t * 0.2 + i) * 20) % 700 + 700) % 700 - 120; ctx.fillStyle = 'rgba(' + pal.mist + ',0.045)'; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x0 + 40, -10); ctx.lineTo(x0 + 160, H); ctx.lineTo(x0 + 80, H); ctx.fill(); }
  ctx.restore();
  lay(b.mist, 0.2, Math.sin(t * 0.3) * 3);
  lay(b.mid, 0.35, 30);
  ctx.globalAlpha = 0.8; lay(b.mist, 0.5, 20); ctx.globalAlpha = 1;
};

// ---- tiles ----
ART.tileCache = {};
ART.tiles = function (wi) {
  if (ART.tileCache[wi]) return ART.tileCache[wi];
  const pal = WORLDS[wi].pal, feat = WORLDS[wi].feature; const R = mulberry(500 + wi);
  const [c, x] = makeCanvas(TS * 8, TS * 4);
  // row 0: interior variants (4)
  for (let v = 0; v < 4; v++) {
    const ox = v * TS; x.fillStyle = pal.tileDark; x.fillRect(ox, 0, TS, TS);
    for (let i = 0; i < 14; i++) { x.fillStyle = R() < 0.5 ? shade(pal.tileDark, 0.08) : shade(pal.tileDark, -0.2); x.fillRect(ox + (R() * 15 | 0), R() * 15 | 0, 1 + (R() * 2 | 0), 1); }
    if (feat === 'junk' || feat === 'factory') { x.fillStyle = shade(pal.tileDark, 0.12); x.fillRect(ox + (R() * 10 | 0), R() * 12 | 0, 5, 3); }
    if (feat === 'city' || feat === 'core') { x.fillStyle = shade(pal.tileDark, 0.1); x.fillRect(ox, 7, TS, 1); x.fillRect(ox + (v % 2) * 8, 0, 1, 7); x.fillRect(ox + ((v + 1) % 2) * 8 + 4, 8, 1, 8); }
  }
  // row 1: top surfaces (4)
  for (let v = 0; v < 4; v++) {
    const ox = v * TS; x.drawImage(c, (v % 4) * TS, 0, TS, TS, ox, TS, TS, TS);
    x.fillStyle = pal.tile; x.fillRect(ox, TS, TS, 6); x.fillStyle = pal.tileTop; x.fillRect(ox, TS, TS, 2); x.fillStyle = shade(pal.tileTop, 0.3); x.fillRect(ox + (R() * 12 | 0), TS, 3, 1);
    x.fillStyle = shade(pal.tile, -0.3); x.fillRect(ox, TS + 6, TS, 1);
    if (feat === 'forest') { x.fillStyle = '#6fa845'; for (let i = 0; i < 5; i++) x.fillRect(ox + (R() * 15 | 0), TS - 1 - (R() * 2 | 0), 1, 3); }
    if (feat === 'ice') { x.fillStyle = '#eaf8ff'; x.fillRect(ox, TS, TS, 3); x.fillRect(ox + (R() * 12 | 0), TS + 3, 2, 2); }
    if (feat === 'junk') { x.fillStyle = '#a0583a'; x.fillRect(ox + (R() * 13 | 0), TS + 6, 1, 2 + (R() * 3 | 0)); }
    if (feat === 'reactor') { x.fillStyle = '#ff7a3a'; x.fillRect(ox + (R() * 13 | 0), TS + 4, 2, 1); }
    if (feat === 'core' || feat === 'city') { x.fillStyle = pal.accent; if (v === 1) x.fillRect(ox + 6, TS + 3, 4, 1); }
  }
  // row 2: one-way girder, spikes, breakable, ice
  x.fillStyle = '#3a3e46'; x.fillRect(0, TS * 2, TS, 5); x.fillStyle = pal.tileTop; x.fillRect(0, TS * 2, TS, 1); x.fillStyle = '#20242a'; x.fillRect(2, TS * 2 + 2, 3, 2); x.fillRect(10, TS * 2 + 2, 3, 2); x.fillStyle = '#2a2e36'; x.fillRect(1, TS * 2 + 5, 2, 4); x.fillRect(13, TS * 2 + 5, 2, 4);
  // spikes (feature-flavored)
  const spk = feat === 'forest' ? '#5a7a2a' : feat === 'ice' ? '#cfefff' : feat === 'reactor' ? '#a06050' : '#9aa0a8';
  for (let i = 0; i < 4; i++) { const sx = TS + i * 4; x.fillStyle = spk; x.beginPath(); x.moveTo(sx, TS * 3); x.lineTo(sx + 2, TS * 2 + 7); x.lineTo(sx + 4, TS * 3); x.fill(); x.fillStyle = '#fff'; x.fillRect(sx + 2, TS * 2 + 8, 1, 2); }
  // breakable
  x.drawImage(c, 0, 0, TS, TS, TS * 2, TS * 2, TS, TS); x.fillStyle = shade(pal.tile, 0.1); x.fillRect(TS * 2 + 1, TS * 2 + 1, 14, 14); x.fillStyle = '#1a1410'; x.fillRect(TS * 2 + 4, TS * 2 + 3, 1, 6); x.fillRect(TS * 2 + 5, TS * 2 + 8, 5, 1); x.fillRect(TS * 2 + 10, TS * 2 + 8, 1, 5); x.fillRect(TS * 2 + 7, TS * 2 + 2, 6, 1);
  ART.tileCache[wi] = c; return c;
};

ART.drawTiles = function (ctx, lv, cam, t) {
  const img = ART.tiles(lv.world); const pal = lv.wd.pal;
  const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(lv.w - 1, Math.floor((cam.x + W) / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), y1 = Math.min(lv.h - 1, Math.floor((cam.y + H) / TS));
  const vision = G.player && G.player.st.vision;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const tt = lv.t(tx, ty); if (!tt) continue; const px = tx * TS - cam.x, py = ty * TS - cam.y; const v = (tx * 7 + ty * 13) & 3;
    if (tt === TILE.SOLID || tt === TILE.ICE || tt === TILE.CONVR || tt === TILE.CONVL || (tt === TILE.BREAK && !vision)) {
      const top = !SOLID_T.has(lv.t(tx, ty - 1)) && lv.t(tx, ty - 1) !== TILE.BREAK;
      ctx.drawImage(img, v * TS, top ? TS : 0, TS, TS, px, py, TS, TS);
      if (!SOLID_T.has(lv.t(tx - 1, ty))) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px, py, 1, TS); }
      if (!SOLID_T.has(lv.t(tx + 1, ty))) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px + TS - 1, py, 1, TS); }
      if (tt === TILE.ICE && top) { ctx.fillStyle = 'rgba(220,245,255,0.9)'; ctx.fillRect(px, py, TS, 3); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(px + ((tx * 5) % 12), py + 1, 3, 1); }
      if (tt === TILE.CONVR || tt === TILE.CONVL) {
        ctx.fillStyle = '#2a2c32'; ctx.fillRect(px, py, TS, 6); const d = tt === TILE.CONVR ? 1 : -1; const o = ((t * 40 * d) % 8 + 8) % 8;
        ctx.fillStyle = '#e0a020'; for (let i = -8; i < TS + 8; i += 8) { const xx = px + i + o; if (xx >= px && xx < px + TS - 2) { ctx.fillRect(xx, py + 2, 3, 2); } }
        ctx.fillStyle = '#5a5e68'; ctx.fillRect(px, py, TS, 1); ctx.fillRect(px, py + 5, TS, 1);
      }
    } else if (tt === TILE.BREAK) { ctx.drawImage(img, TS * 2, TS * 2, TS, TS, px, py, TS, TS); }
    else if (tt === TILE.ONEWAY) { ctx.drawImage(img, 0, TS * 2, TS, TS, px, py, TS, TS); }
    else if (tt === TILE.SPIKE) { ctx.drawImage(img, TS, TS * 2, TS, TS, px, py, TS, TS); }
    else if (tt === TILE.LAVA) { for (let i = 0; i < TS; i += 4) { ctx.fillStyle = (i / 4 + Math.floor(t * 4 + tx)) % 2 ? '#ff5a1a' : '#ff8a2a'; ctx.fillRect(px + i, py + 4 + Math.round(Math.sin(t * 4 + tx + i * 0.3) * 2), 4, TS); } ctx.fillStyle = '#ffd06a'; ctx.fillRect(px, py + 3 + Math.round(Math.sin(t * 3 + tx) * 1.5), TS, 1); }
  }
};

ART.lavaGlow = function (ctx, lv, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(lv.w - 1, Math.floor((cam.x + W) / TS));
  for (let tx = x0; tx <= x1; tx++) for (let ty = 10; ty < lv.h; ty++) if (lv.t(tx, ty) === TILE.LAVA) { ctx.fillStyle = 'rgba(255,110,30,0.16)'; ctx.fillRect(tx * TS - cam.x - 4, ty * TS - cam.y - 30, TS + 8, 34); break; }
};

ART.drawPlayer = function (ctx, p, cam) {
  if (p.dead) return;
  if (p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0 && !p.dashT) return;
  const ab = Save.data.abilities;
  let pose = 'idle';
  if (p.rope) pose = 'grapple'; else if (p.atkT > 0) pose = 'attack'; else if (!p.ground) pose = p.vy < 0 ? 'jump' : 'fall'; else if (Math.abs(p.vx) > 15) pose = 'run';
  const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
  // dash trail
  for (const tr of p.trail) { ctx.globalAlpha = tr.a * 0.6; drawRobot(ctx, Math.round(tr.x - cam.x), Math.round(tr.y - cam.y), { face: tr.f, phase: Save.data.phase, t: 0, pose: 'run', flash: true, ab }); }
  ctx.globalAlpha = 1;
  if (p.rope) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.cx - cam.x + p.face * 2, p.y + 4 - cam.y); ctx.lineTo(p.rope.x - cam.x, p.rope.y - cam.y); ctx.stroke(); }
  const sq = p.squash; ctx.save();
  if (sq) { const sx = 1 + sq * 0.15, sy = 1 - sq * 0.15; ctx.translate(x + 5, y + 20); ctx.scale(sx, sy); ctx.translate(-x - 5, -y - 20); }
  drawRobot(ctx, x, y, { face: p.face, phase: Save.data.phase, t: p.anim, pose, flash: p.hurtT > 0, ab, glide: p.gliding, hurt: p.hurtT > 0 });
  ctx.restore();
  if (p.wallDir) { ctx.fillStyle = '#ffcf8a'; ctx.fillRect(p.wallDir > 0 ? x + 11 : x - 2, y + 4, 1, 12); }
  if (p.atkT > 0) { // slash arc
    const k = 1 - p.atkT / 0.22; const r = (Save.data.abilities.arm2 ? 20 : 16); const cx = p.cx - cam.x + p.face * 3, cy = p.cy - cam.y;
    ctx.strokeStyle = p.atkCombo === 2 ? '#ffe27a' : '#cff8ff'; ctx.lineWidth = 2; ctx.globalAlpha = 1 - k * 0.6; ctx.beginPath();
    const a0 = p.face > 0 ? -1.2 + k * 0.5 : Math.PI + 1.2 - k * 0.5; const a1 = p.face > 0 ? 1.1 : Math.PI - 1.1;
    ctx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (p.shield) { ctx.strokeStyle = 'rgba(120,230,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); const cx = p.cx - cam.x, cy = p.cy - cam.y; ctx.arc(cx, cy, 14, p.face > 0 ? -1.2 : Math.PI - 1.2, p.face > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke(); }
  if (p.chargeT > 0.9 && Save.data.abilities.cannon) { ctx.strokeStyle = 'rgba(180,255,255,' + (0.5 + Math.sin(p.anim * 30) * 0.4) + ')'; ctx.beginPath(); ctx.arc(p.cx - cam.x, p.cy - cam.y, 16, 0, Math.PI * 2); ctx.stroke(); }
  if (p.repairT > 0) { ctx.strokeStyle = '#7fffa0'; ctx.beginPath(); ctx.arc(p.cx - cam.x, p.cy - cam.y, 14, -Math.PI / 2, -Math.PI / 2 + (1 - p.repairT / 0.7) * Math.PI * 2); ctx.stroke(); }
};
ART.playerLight = function (ctx, p, cam) {
  if (p.dead) return; const col = Save.data.phase >= 5 ? '255,212,92' : '110,240,255';
  glowDot(ctx, p.cx - cam.x, p.cy - cam.y, 40, col, 0.22); glowDot(ctx, p.cx - cam.x, p.y + 3 - cam.y, 8, '110,240,255', 0.5);
  if (p.gliding) glowDot(ctx, p.cx - cam.x - p.face * 5, p.y + 14 - cam.y, 12, '255,170,60', 0.6);
};

// big robot portrait for workshop (scale)
ART.drawRobotBig = function (ctx, cx, cy, scale, phase, t, ab) {
  const [c, x] = makeCanvas(24, 26); drawRobot(x, 7, 4, { face: 1, phase, t, pose: 'idle', ab });
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(cx - 12 * scale), Math.round(cy - 13 * scale), 24 * scale, 26 * scale);
};

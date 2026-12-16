// ============================================================
// day / night cycle + painted parallax landscapes for exterior worlds
// ============================================================
const EXTERIOR = { junk: 1, city: 1, forest: 1, ice: 1, sky: 1 };
function hex2(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mixRgb(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function rgbS(c, a) { return a == null ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
function mixHex(a, b, k) { return rgbS(mixRgb(hex2(a), hex2(b), k)); }

// time of day: 0 = midnight, 0.25 = 6h, 0.5 = noon, 0.75 = 18h
const TOD_KEYS = [
  [0.00, '#060a1a', '#141c3a', [70, 82, 140], 1],
  [0.20, '#0b1230', '#2a2a55', [78, 88, 150], 0.95],
  [0.25, '#24346e', '#e07e6a', [185, 150, 160], 0.45],
  [0.30, '#3f7cc4', '#ffc890', [245, 215, 190], 0.12],
  [0.40, '#2f86d6', '#b6e2f7', [255, 255, 255], 0],
  [0.60, '#2c80d2', '#c2e4f2', [255, 252, 245], 0],
  [0.69, '#3e6fb8', '#ffd29a', [255, 225, 190], 0.05],
  [0.75, '#40347a', '#ff7a4a', [235, 160, 140], 0.35],
  [0.81, '#121838', '#4a2e5a', [110, 105, 165], 0.85],
  [0.90, '#070b1c', '#161d3c', [72, 84, 142], 1],
  [1.00, '#060a1a', '#141c3a', [70, 82, 140], 1]
];
const WORLD_SKY = { junk: ['#d08a52', 0.28], city: ['#5a86e0', 0.06], forest: ['#8ad0a0', 0.12], ice: ['#d8ecff', 0.3], sky: ['#a8b8ff', 0.12] };
const TOD = {
  get t() { const d = Save.data; return d && d.tod != null ? d.tod : 0.34; },
  set t(v) { if (Save.data) Save.data.tod = v; },
  speed: 1 / 480, // one full day = 8 minutes of play
  advance(dt) { this.t = (this.t + dt * this.speed) % 1; },
  colors(feat) {
    const t = this.t; let i = 0; while (i < TOD_KEYS.length - 2 && TOD_KEYS[i + 1][0] <= t) i++;
    const a = TOD_KEYS[i], b = TOD_KEYS[i + 1]; let k = (t - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k);
    let top = mixRgb(hex2(a[1]), hex2(b[1]), k), hor = mixRgb(hex2(a[2]), hex2(b[2]), k); const amb = mixRgb(a[3], b[3], k); const night = a[4] + (b[4] - a[4]) * k;
    const ws = WORLD_SKY[feat]; if (ws) { const wc = hex2(ws[0]); const kk = ws[1] * (1 - night * 0.7); top = mixRgb(top, wc, kk * 0.5); hor = mixRgb(hor, wc, kk); }
    const sunA = (t - 0.25) * Math.PI * 2; // sun angle: rises at .25, sets at .75
    const warm = Math.max(0, 1 - Math.abs(t - 0.27) / 0.06) + Math.max(0, 1 - Math.abs(t - 0.74) / 0.06);
    return { top, hor, amb, night, sunA, warm: Math.min(1, warm) };
  },
  exterior(wi) { return !!EXTERIOR[WORLDS[wi].feature]; }
};

// ---------- crisp pixel primitives ----------
function pDisc(x, cx, cy, r, col) { x.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy); for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8)); x.fillRect(cx - w, cy + dy, w * 2 + 1, 1); } }
function pBush(x, cx, cy, r, cols, R) { // textured foliage cluster: many small lobes shaded by position (light from top-left)
  const k = Math.max(4, (r * r) / 5 | 0); const lobes = [];
  for (let i = 0; i < k; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r; const lx = cx + Math.cos(a) * d * 1.15, ly = cy + Math.sin(a) * d * 0.8; lobes.push([lx, ly, 2 + (R() * Math.max(2, r * 0.28)) | 0]); }
  lobes.sort((a, b) => a[1] - b[1]);
  for (const l of lobes) pDisc(x, l[0] + 1, l[1] + 1, l[2], cols[0]);
  for (const l of lobes) { const u = ((l[0] - cx) / r * 0.5 + (l[1] - cy) / r) * 0.5 + (R() - 0.5) * 0.35; pDisc(x, l[0], l[1], Math.max(1, l[2] - 1), u > 0.15 ? cols[0] : u > -0.25 ? cols[1] : cols[2]); }
  for (const l of lobes) { const u = ((l[0] - cx) / r * 0.5 + (l[1] - cy) / r) * 0.5; if (u < -0.15 && R() < 0.6) { x.fillStyle = cols[2]; x.fillRect(l[0] - 1 | 0, l[1] - l[2] + 1 | 0, 2, 1); if (cols[3] && R() < 0.5) { x.fillStyle = cols[3]; x.fillRect(l[0] | 0, l[1] - l[2] + 1 | 0, 1, 1); } } }
}
function pCloud(x, cx, cy, w, R, cols) { // cols: [shadow, mid, light]
  const n = Math.max(3, w / 10 | 0); const pts = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1); const r = (6 + R() * 6 + Math.sin(u * Math.PI) * w * 0.16) | 0; pts.push([cx - w / 2 + u * w, cy - Math.sin(u * Math.PI) * w * 0.06 + (R() - 0.5) * 4, r]); }
  x.save(); x.beginPath(); x.rect(cx - w, cy - w, w * 2, w + 6); x.clip();
  for (const p of pts) pDisc(x, p[0], p[1], p[2], cols[0]);
  for (const p of pts) pDisc(x, p[0] - 2, p[1] - 3, p[2] - 2, cols[1]);
  for (const p of pts) if (R() < 0.7) pDisc(x, p[0] - 4, p[1] - 6, Math.max(2, p[2] - 5), cols[2]);
  x.restore();
  x.fillStyle = cols[0]; x.fillRect(cx - w / 2 | 0, cy + 4, w | 0, 2);
}
function pLine(x, x0, y0, x1, y1, col, th) { x.fillStyle = col; th = th || 1; const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0); const n = Math.max(dx, dy, 1); for (let i = 0; i <= n; i++) { const px = x0 + (x1 - x0) * i / n, py = y0 + (y1 - y0) * i / n; x.fillRect(Math.round(px - (th - 1) / 2), Math.round(py - (th - 1) / 2), th, th); } }
function vine(x, sx, sy, len, R, cols) { let px = sx; for (let i = 0; i < len; i++) { px += (R() - 0.5) * 0.8; x.fillStyle = cols[i % 5 === 0 ? 2 : 1]; x.fillRect(px | 0, sy + i, 1, 1); if (R() < 0.3) { x.fillStyle = cols[2]; x.fillRect((px | 0) + (R() < 0.5 ? -1 : 1), sy + i, 1, 1); } } }

// ---------- landscape builders (painted in daylight colours; tinted per frame) ----------
const LW2 = 1280;
function newLayer(h) { return makeCanvas(LW2, h || H); }
function wrapDraw(fn) { fn(0); } // helpers draw with explicit wrap where needed
function ruin(x, bx, by, bw, bh, R, C, lights, opts) {
  opts = opts || {}; const side = Math.max(3, bw * 0.22 | 0);
  x.fillStyle = C.wall; x.fillRect(bx, by, bw, bh); x.fillStyle = C.wallD; x.fillRect(bx + bw - side, by, side, bh);
  x.fillStyle = C.wallL; x.fillRect(bx, by, 1, bh); x.fillRect(bx, by, bw - side, 1);
  // floors & windows
  const fw = opts.brick ? 5 : 4, fh = opts.brick ? 7 : 6;
  for (let yy = by + 4; yy < by + bh - 3; yy += fh) {
    x.fillStyle = C.wallD; if (!opts.brick) x.fillRect(bx, yy + fh - 2, bw - side, 1);
    for (let xx = bx + 2; xx < bx + bw - side - 2; xx += fw + 2) {
      if (R() < 0.12) continue; x.fillStyle = C.win; x.fillRect(xx, yy, fw, fh - 3);
      if (R() < 0.25) { x.fillStyle = C.wallD; x.fillRect(xx, yy + fh - 4, fw, 1); }
      if (lights && C.lit && R() < 0.16) lights.push([xx, yy, fw, fh - 3, hex2(C.win)]);
    }
    for (let xx = bx + bw - side + 1; xx < bx + bw - 1; xx += 3) if (R() < 0.6) { x.fillStyle = shade(C.win, 0.05); x.fillRect(xx, yy, 1, fh - 3); }
  }
  if (opts.brick) { x.fillStyle = C.wallD; for (let yy = by + 2; yy < by + bh; yy += 3) for (let xx = bx + ((yy / 3 | 0) % 2) * 2; xx < bx + bw - side; xx += 5) if (R() < 0.35) x.fillRect(xx, yy, 2, 1); }
  // broken crown
  x.save(); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 3 + R() * 4; i++) { const cx = bx + R() * bw, cw = 4 + R() * bw * 0.4, ch = 3 + R() * Math.min(30, bh * 0.25); x.beginPath(); x.moveTo(cx - cw / 2, by - 1); x.lineTo(cx + cw / 2, by - 1); x.lineTo(cx + (R() - 0.5) * cw * 0.5, by + ch); x.fill(); }
  if (opts.holes) for (let i = 0; i < opts.holes; i++) { const hx = bx + 3 + R() * (bw - 10), hy = by + 10 + R() * (bh * 0.6); x.fillRect(hx | 0, hy | 0, 4 + R() * 8 | 0, 3 + R() * 6 | 0); }
  x.restore();
  // overgrowth
  if (C.leaf) {
    const n = Math.round(bw / 8 * (opts.green == null ? 1 : opts.green));
    for (let i = 0; i < n; i++) { const vx = bx + R() * bw | 0; vine(x, vx, by + R() * 6, 6 + R() * bh * 0.6 | 0, R, C.leaf); }
    for (let i = 0; i < n * 0.8; i++) pBush(x, bx + R() * bw, by + R() * bh * (R() < 0.5 ? 0.15 : 0.9), 3 + R() * 6 | 0, C.leaf, R);
  }
}
function megaTower(x, cx, by, h, ang, C) {
  x.save(); x.translate(cx, by); x.rotate(ang);
  const w = 46; for (let y = 0; y < h; y += 2) { const seg = (y / 26 | 0) % 2; x.fillStyle = seg ? C.a : C.b; x.fillRect(-w / 2, -y, w, 2); x.fillStyle = C.d; x.fillRect(w / 2 - 12, -y, 12, 2); x.fillStyle = C.l; x.fillRect(-w / 2, -y, 4, 2); }
  for (let y = 22; y < h; y += 26) { x.fillStyle = C.d; x.fillRect(-w / 2 - 3, -y, w + 6, 4); x.fillStyle = C.l; x.fillRect(-w / 2 - 3, -y, w + 6, 1); }
  x.fillStyle = C.d; x.fillRect(-w / 2 + 8, -h - 10, w - 16, 10); x.fillRect(-2, -h - 26, 4, 16);
  x.restore();
}
function mountain(x, bx, bw, peak, base, R, C, snow) {
  const pts = [[bx, base]]; const n = 10; for (let i = 1; i < n; i++) { const u = i / n; const hgt = Math.pow(Math.sin(u * Math.PI), 1.3) * (base - peak); pts.push([bx + u * bw, base - hgt + (R() - 0.5) * 10]); } pts.push([bx + bw, base]);
  x.fillStyle = C.m; x.beginPath(); x.moveTo(pts[0][0], H); for (const p of pts) x.lineTo(p[0], p[1]); x.lineTo(bx + bw, H); x.fill();
  // shadow side
  const top = pts.reduce((a, p) => p[1] < a[1] ? p : a); x.fillStyle = C.d; x.beginPath(); x.moveTo(top[0], top[1]); for (const p of pts) if (p[0] >= top[0]) x.lineTo(p[0], p[1]); x.lineTo(bx + bw, H); x.lineTo(top[0] + 10, H); x.fill();
  if (snow) { x.fillStyle = C.s; x.beginPath(); x.moveTo(top[0] - 18, top[1] + 22); x.lineTo(top[0], top[1]); x.lineTo(top[0] + 16, top[1] + 20); for (let i = 0; i < 5; i++) x.lineTo(top[0] + 16 - i * 7, top[1] + 20 + (i % 2 ? 6 : 0)); x.fill(); }
}
function tree(x, bx, base, h, R, C) {
  x.fillStyle = C.trunk; x.fillRect(bx - 2, base - h, 4, h); x.fillStyle = C.trunkD; x.fillRect(bx + 1, base - h, 1, h);
  for (let i = 0; i < 3; i++) { const by2 = base - h * (0.4 + R() * 0.4); pLine(x, bx, by2, bx + (R() - 0.5) * 30, by2 - 10 - R() * 10, C.trunk, 2); }
  const cr = 10 + h * 0.22 | 0; for (let i = 0; i < 4; i++) pBush(x, bx + (R() - 0.5) * cr * 1.3, base - h + (R() - 0.3) * cr * 0.8, cr * (0.6 + R() * 0.4) | 0, C.leaf, R);
}
function pine(x, bx, base, h, C, snow) {
  x.fillStyle = C.trunk; x.fillRect(bx - 1, base - h * 0.25, 2, h * 0.25);
  for (let k = 0; k < 4; k++) { const ty = base - h * 0.2 - k * h * 0.2, tw = (h * 0.32) * (1 - k * 0.2); x.fillStyle = C.leaf[1]; x.beginPath(); x.moveTo(bx - tw, ty); x.lineTo(bx, ty - h * 0.3); x.lineTo(bx + tw, ty); x.fill(); x.fillStyle = C.leaf[0]; x.beginPath(); x.moveTo(bx, ty - h * 0.3); x.lineTo(bx + tw, ty); x.lineTo(bx + 1, ty); x.fill(); if (snow) { x.fillStyle = '#f4fbff'; x.fillRect(bx - tw * 0.6, ty - 2, tw * 0.9, 1); x.fillRect(bx - 1, ty - h * 0.3, 2, 2); } }
}
function pole(x, bx, base, h, col) { x.fillStyle = col; x.fillRect(bx - 1, base - h, 3, h); x.fillRect(bx - 9, base - h + 4, 19, 2); x.fillRect(bx - 7, base - h + 10, 15, 2); for (const o of [-8, -3, 4, 8]) x.fillRect(bx + o, base - h + 2, 1, 2); }
function wires(x, x0, y0, x1, y1, sag, col) { x.fillStyle = col; const n = Math.abs(x1 - x0); for (let i = 0; i <= n; i++) { const u = i / n; const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag; x.fillRect(x0 + (x1 - x0) * u | 0, y | 0, 1, 1); } }
function island(x, cx, cy, w, R, C) {
  x.fillStyle = C.rockD; x.beginPath(); x.moveTo(cx - w / 2, cy); for (let i = 0; i <= 8; i++) { const u = i / 8; x.lineTo(cx - w / 2 + u * w, cy + Math.sin(u * Math.PI) * w * 0.55 * (0.7 + R() * 0.3)); } x.fill();
  x.fillStyle = C.rock; x.beginPath(); x.moveTo(cx - w / 2, cy); for (let i = 0; i <= 8; i++) { const u = i / 8; x.lineTo(cx - w / 2 + u * w * 0.7, cy + Math.sin(u * Math.PI) * w * 0.4); } x.fill();
  for (let i = 0; i < w / 6; i++) vine(x, cx - w / 2 + R() * w | 0, cy + 2, 4 + R() * w * 0.4 | 0, R, C.leaf);
  for (let i = 0; i < w / 10; i++) pBush(x, cx - w / 2 + R() * w, cy - 1, 3 + R() * 5 | 0, C.leaf, R);
  if (R() < 0.5) { const wx = cx + (R() - 0.5) * w * 0.4 | 0; x.fillStyle = 'rgba(230,245,255,0.85)'; x.fillRect(wx, cy + 2, 2, w * 0.8); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(wx, cy + 2, 1, w * 0.8); }
}
function shack(x, bx, base, w, h, R, C, lights) {
  x.fillStyle = C.wood; x.fillRect(bx, base - h, w, h); for (let xx = bx; xx < bx + w; xx += 3) { x.fillStyle = R() < 0.5 ? C.woodD : C.woodL; x.fillRect(xx, base - h, 1, h); }
  x.fillStyle = C.roof; x.beginPath(); x.moveTo(bx - 3, base - h); x.lineTo(bx + w * 0.4, base - h - 8 - R() * 6); x.lineTo(bx + w + 3, base - h + 2); x.fill();
  const wx = bx + 3 + R() * (w - 10) | 0, wy = base - h + 4; x.fillStyle = '#1a120e'; x.fillRect(wx, wy, 5, 4); if (lights) lights.push([wx, wy, 5, 4]);
  if (R() < 0.6) { const tx = bx + R() * w | 0; x.fillStyle = C.woodD; x.fillRect(tx, base - h - 14, 1, 14); x.fillRect(tx - 3, base - h - 12, 7, 1); }
}
function scrapPile(x, bx, base, w, h, R, C) {
  x.fillStyle = C.d; x.beginPath(); x.moveTo(bx, base); for (let i = 0; i <= 10; i++) { const u = i / 10; x.lineTo(bx + u * w, base - Math.sin(u * Math.PI) * h * (0.6 + R() * 0.5)); } x.lineTo(bx + w, base); x.fill();
  for (let i = 0; i < w * h / 120; i++) { const px = bx + R() * w, py = base - R() * h * 0.8 * Math.sin((px - bx) / w * Math.PI); x.fillStyle = [C.m, C.l, C.rust][R() * 3 | 0]; const k = R(); if (k < 0.4) x.fillRect(px | 0, py | 0, 2 + R() * 5 | 0, 1 + R() * 3 | 0); else if (k < 0.7) { pDisc(x, px, py, 1 + R() * 2 | 0, x.fillStyle); } else pLine(x, px, py, px + (R() - 0.5) * 12, py - R() * 6, x.fillStyle, 1); }
}
function robotWreck(x, cx, base, s, C) { // giant fallen robot head
  pDisc(x, cx, base - s * 0.5, s * 0.55 | 0, C.d); pDisc(x, cx - 2, base - s * 0.55, s * 0.45 | 0, C.m); x.fillStyle = C.l; x.fillRect(cx - s * 0.4, base - s * 0.8, s * 0.3, 2);
  pDisc(x, cx + s * 0.15, base - s * 0.5, s * 0.16 | 0, '#1a1a22'); pDisc(x, cx + s * 0.15, base - s * 0.5, s * 0.08 | 0, C.eye || '#2a3a44');
  x.fillStyle = C.d; x.fillRect(cx - s * 0.1, base - s * 1.2, 3, s * 0.4);
}

const LAND = {};
function buildLand(wi) {
  if (LAND[wi]) return LAND[wi];
  const feat = WORLDS[wi].feature; const R = mulberry(4242 + wi * 17); const L = { layers: [], feat };
  const add = (c, par, depth, lights, dy) => { const d = c.getContext('2d').getImageData(0, H - 1, 1, 1).data; L.layers.push({ c, par, depth, lights, dy: dy || 0, base: d[3] > 200 ? 'rgb(' + (d[0] * 0.7 | 0) + ',' + (d[1] * 0.7 | 0) + ',' + (d[2] * 0.7 | 0) + ')' : null }); };
  const leafG = ['#2f6a3a', '#4f9a3e', '#82c447', '#c4ec6a'], leafD = ['#1d4a2e', '#2f6a3a', '#4f8a3a', null], leafB = ['#3a5a6a', '#4f8a6a', '#7ab08a', null];
  const lightsCanvas = (lights, layer) => { const [c, x] = newLayer(); const ld = layer ? layer.getContext('2d').getImageData(0, 0, LW2, H).data : null; for (const w of lights) { if (ld) { const i = ((w[1] + (w[3] >> 1)) * LW2 + w[0] + (w[2] >> 1)) * 4; if (w[4] && (Math.abs(ld[i] - w[4][0]) + Math.abs(ld[i + 1] - w[4][1]) + Math.abs(ld[i + 2] - w[4][2]) > 12)) continue; } x.fillStyle = '#ffd890'; x.fillRect(w[0], w[1], w[2], w[3]); x.fillStyle = '#fff0c0'; x.fillRect(w[0] + 1, w[1] + 1, Math.max(1, w[2] - 2), 1); } return c; };
  const wrap = (fn, ...a) => { fn(...a); };
  // clouds (shared look), two depths
  const cloudLayer = (n, wmin, wmax, ymin, ymax, cols) => { const [c, x] = newLayer(); for (let i = 0; i < n; i++) { const w = wmin + R() * (wmax - wmin), cx = R() * LW2, cy = ymin + R() * (ymax - ymin); pCloud(x, cx, cy, w, R, cols); if (cx + w > LW2) pCloud(x, cx - LW2, cy, w, R, cols); if (cx - w < 0) pCloud(x, cx + LW2, cy, w, R, cols); } return c; };
  L.cloudsFar = cloudLayer(8, 40, 90, 20, 80, ['#b9d6ee', '#d8ecfa', '#f4fbff']);
  L.cloudsNear = cloudLayer(5, 70, 130, 14, 60, ['#9ec4e6', '#e2f2fd', '#ffffff']);
  if (feat === 'forest') {
    { const [c, x] = newLayer(); const C = { a: '#a7b9c8', b: '#9bb0c2', d: '#8aa0b4', l: '#c4d4e0' }; megaTower(x, 900, 300, 330, 0.42, C); megaTower(x, 260, 290, 230, -0.18, C); for (let i = 0; i < 14; i++) pBush(x, R() * LW2, 225 + R() * 20, 16 + R() * 14 | 0, ['#7c9aa0', '#8eaeb0', '#a4c2c0', null], R); x.fillStyle = '#7c9aa0'; x.fillRect(0, 240, LW2, 30); add(c, 0.05, 0.55); }
    { const [c, x] = newLayer(); const lights = []; const C = { wall: '#9a5a44', wallD: '#6e3e30', wallL: '#c08060', win: '#3a2420', leaf: leafG }; for (let i = 0; i < 4; i++) { const bx = 40 + i * 320 + R() * 60 | 0, bw = 70 + R() * 50 | 0, bh = 110 + R() * 70 | 0; ruin(x, bx, H - bh, bw, bh, R, C, lights, { brick: true, holes: 4, green: 1.6 }); } for (let i = 0; i < 26; i++) tree(x, R() * LW2, H, 70 + R() * 70, R, { trunk: '#4a3a2e', trunkD: '#2e241c', leaf: leafG }); add(c, 0.16, 0.28, lightsCanvas(lights, c)); }
    { const [c, x] = newLayer(); for (let i = 0; i < 30; i++) pBush(x, R() * LW2, H - 20 - R() * 30, 14 + R() * 16 | 0, leafD, R); for (let i = 0; i < 9; i++) tree(x, R() * LW2, H, 90 + R() * 60, R, { trunk: '#2e241c', trunkD: '#1a140e', leaf: leafD }); x.fillStyle = '#1d4a2e'; x.fillRect(0, H - 14, LW2, 14); add(c, 0.34, 0.08); }
  } else if (feat === 'city') {
    { const [c, x] = newLayer(); const lights = []; for (let i = 0; i < 26; i++) { const bw = 20 + R() * 40 | 0, bh = 70 + R() * 130 | 0, bx = R() * LW2 | 0; x.fillStyle = '#7fa6d6'; x.fillRect(bx, H - bh, bw, bh); x.fillStyle = '#6f96c8'; x.fillRect(bx + bw * 0.7 | 0, H - bh, bw * 0.3 | 0, bh); x.fillStyle = '#93b8e2'; for (let yy = H - bh + 4; yy < H; yy += 5) for (let xx = bx + 2; xx < bx + bw * 0.7 - 2; xx += 4) if (R() < 0.5) { x.fillRect(xx, yy, 2, 2);  } if (R() < 0.4) x.fillRect(bx + bw / 2 | 0, H - bh - 18, 2, 18); } megaTower(x, 700, 300, 280, 0.3, { a: '#8fb2dc', b: '#86aad6', d: '#789ccc', l: '#aac8ea' }); add(c, 0.06, 0.5, lightsCanvas(lights, c)); }
    { const [c, x] = newLayer(); const lights = []; const C = { wall: '#d8d2c0', wallD: '#9aa4a8', wallL: '#f0ece0', win: '#34485a', leaf: ['#2f7a3a', '#56b43e', '#9ee04a', '#d6ff7a'] }; for (let i = 0; i < 7; i++) { const bx = i * 185 + R() * 40 | 0, bw = 50 + R() * 50 | 0, bh = 100 + R() * 90 | 0; const tilt = R() < 0.35; if (tilt) { const [tc, tx] = makeCanvas(bw + 20, bh + 20); ruin(tx, 10, 10, bw, bh, R, C, null, { holes: 3, green: 1.8 }); x.save(); x.translate(bx + bw / 2, H + 10); x.rotate((R() - 0.5) * 0.5); x.drawImage(tc, -bw / 2 - 10, -bh - 10); x.restore(); } else ruin(x, bx, H - bh, bw, bh, R, C, lights, { holes: 2, green: 1.4 }); if (R() < 0.5) { x.fillStyle = '#c46a50'; x.fillRect(bx + 4, H - bh + 12, 8, 18); x.fillStyle = '#f0e6d0'; x.fillRect(bx + 6, H - bh + 15, 4, 1); x.fillRect(bx + 6, H - bh + 19, 4, 1); } } for (let i = 0; i < 24; i++) pBush(x, R() * LW2, H - 6 - R() * 24, 12 + R() * 14 | 0, C.leaf, R); add(c, 0.18, 0.22, lightsCanvas(lights, c)); }
    { const [c, x] = newLayer(); for (let i = 0; i < 26; i++) pBush(x, R() * LW2, H - 10 - R() * 18, 12 + R() * 14 | 0, ['#1f5a3a', '#2f7a3a', '#4f9a3e', null], R); for (let i = 0; i < 5; i++) { const px = R() * LW2 | 0; pole(x, px, H, 90 + R() * 30, '#2a3440'); } x.fillStyle = '#1f5a3a'; x.fillRect(0, H - 10, LW2, 10); add(c, 0.36, 0.06); }
  } else if (feat === 'junk') {
    { const [c, x] = newLayer(); for (let i = 0; i < 6; i++) mountain(x, R() * LW2 - 100, 260 + R() * 160, 120 + R() * 50, H, R, { m: '#c49a7a', d: '#b08a6e' }); megaTower(x, 1000, 290, 220, -0.5, { a: '#b8927a', b: '#ae8a72', d: '#a07e68', l: '#c8a48a' }); add(c, 0.05, 0.5); }
    { const [c, x] = newLayer(); const lights = []; const C = { wood: '#7a5a44', woodD: '#5a3e2e', woodL: '#94704e', roof: '#5e4a3e' }; for (let i = 0; i < 8; i++) scrapPile(x, R() * LW2, H, 90 + R() * 120, 40 + R() * 50, R, { d: '#5a4436', m: '#7a5a46', l: '#9a7a5a', rust: '#a8583a' }); for (let i = 0; i < 6; i++) { const bx = R() * LW2 | 0; shack(x, bx, H - 30, 26 + R() * 30 | 0, 24 + R() * 30 | 0, R, C, lights); if (R() < 0.6) shack(x, bx + 6, H - 54 - R() * 14, 18 + R() * 12 | 0, 16 + R() * 10 | 0, R, C, lights); } for (let i = 0; i < 4; i++) { const cx = R() * LW2 | 0; x.fillStyle = '#5a4436'; x.fillRect(cx, H - 150, 4, 150); for (let k = 0; k < 150; k += 8) pLine(x, cx, H - k, cx + 4, H - k - 8, '#5a4436', 1); x.fillRect(cx - 50, H - 150, 80, 4); x.fillRect(cx - 48, H - 146, 1, 30); x.fillRect(cx - 52, H - 116, 9, 5); } add(c, 0.17, 0.25, lightsCanvas(lights, c)); }
    { const [c, x] = newLayer(); let last = null; for (let i = 0; i < 7; i++) { const px = i * 190 + R() * 60 | 0, ph = 120 + R() * 40 | 0; pole(x, px, H, ph, '#2a1e18'); if (last) { wires(x, last[0] - 8, last[1] + 4, px - 8, H - ph + 4, 18, '#2a1e18'); wires(x, last[0] + 9, last[1] + 4, px + 9, H - ph + 4, 22, '#2a1e18'); } last = [px, H - ph]; } for (let i = 0; i < 12; i++) scrapPile(x, R() * LW2, H, 50 + R() * 60, 18 + R() * 20, R, { d: '#2a1e18', m: '#3a2a20', l: '#4a3628', rust: '#5a3020' }); x.fillStyle = '#2a1e18'; x.fillRect(0, H - 8, LW2, 8); add(c, 0.38, 0.05); }
  } else if (feat === 'ice') {
    { const [c, x] = newLayer(); for (let i = 0; i < 7; i++) mountain(x, R() * LW2 - 120, 280 + R() * 200, 60 + R() * 70, H, R, { m: '#b4cce4', d: '#9cb6d4', s: '#f4fbff' }, true); add(c, 0.04, 0.45); }
    { const [c, x] = newLayer(); const lights = []; for (let i = 0; i < 5; i++) mountain(x, R() * LW2 - 80, 200 + R() * 140, 140 + R() * 40, H, R, { m: '#7e9cc0', d: '#6a88ae', s: '#e8f4ff' }, true); for (let i = 0; i < 4; i++) { const bx = R() * LW2 | 0; pDisc(x, bx, H - 40, 22, '#8aa4c4'); pDisc(x, bx - 3, H - 43, 18, '#a8c0dc'); x.fillStyle = '#5a7090'; x.fillRect(bx - 24, H - 40, 48, 40); x.fillStyle = '#2a3a50'; x.fillRect(bx - 4, H - 52, 6, 4); lights.push([bx - 4, H - 52, 6, 4]); x.fillStyle = '#5a7090'; x.fillRect(bx + 14, H - 90, 2, 50); x.fillRect(bx + 10, H - 90, 10, 2); } for (let i = 0; i < 30; i++) pine(x, R() * LW2, H, 30 + R() * 30, { trunk: '#3a4a5a', leaf: ['#4a6a7a', '#5a7e8e'] }, true); add(c, 0.16, 0.22, lightsCanvas(lights, c)); }
    { const [c, x] = newLayer(); for (let i = 0; i < 22; i++) pine(x, R() * LW2, H + 4, 50 + R() * 50, { trunk: '#1e2a36', leaf: ['#1e3240', '#2a4252'] }, true); for (let i = 0; i < 20; i++) pDisc(x, R() * LW2, H - 4, 10 + R() * 14 | 0, '#dceaf6'); add(c, 0.36, 0.06); }
  } else if (feat === 'sky') {
    { const [c, x] = newLayer(); for (let i = 0; i < 10; i++) pCloud(x, R() * LW2, 230 + R() * 20, 140 + R() * 120, R, ['#a8c0e4', '#c8daf2', '#e8f2fc']); x.fillStyle = '#c8daf2'; x.fillRect(0, 245, LW2, 30); megaTower(x, 640, 230, 180, 0, { a: '#9aaed4', b: '#92a6ce', d: '#8498c2', l: '#b4c4e2' }); for (let i = 0; i < 3; i++) { const sx = R() * LW2 | 0, sy = 60 + R() * 60 | 0; x.fillStyle = '#8a9cc4'; x.beginPath(); x.ellipse(sx, sy, 40, 8, 0, 0, Math.PI * 2); x.fill(); x.fillRect(sx - 10, sy - 12, 20, 6); } add(c, 0.04, 0.45); }
    { const [c, x] = newLayer(); for (let i = 0; i < 7; i++) island(x, R() * LW2, 90 + R() * 110, 40 + R() * 60, R, { rock: '#8a7e8e', rockD: '#6a5e70', leaf: leafG }); add(c, 0.14, 0.25); }
    { const [c, x] = newLayer(); for (let i = 0; i < 8; i++) pCloud(x, R() * LW2, H - 10, 120 + R() * 100, R, ['#7f96c4', '#a6bce0', '#d4e2f6']); x.fillStyle = '#7f96c4'; x.fillRect(0, H - 6, LW2, 6); add(c, 0.4, 0.06); }
  }
  // stars
  const [st, sx] = makeCanvas(W, H); for (let i = 0; i < 140; i++) { const b = R(); sx.fillStyle = 'rgba(255,255,255,' + (0.3 + b * 0.7) + ')'; const x0 = R() * W | 0, y0 = R() * H * 0.7 | 0; sx.fillRect(x0, y0, 1, 1); if (b > 0.93) { sx.fillStyle = 'rgba(200,220,255,0.5)'; sx.fillRect(x0 - 1, y0, 3, 1); sx.fillRect(x0, y0 - 1, 1, 3); } }
  L.stars = st;
  return (LAND[wi] = L);
}

// per-frame compositing
const TINT = makeCanvas(W, H);
const BIRDS = { list: [], next: 2 };
ART.drawSkyLand = function (ctx, wi, camx, t) {
  const feat = WORLDS[wi].feature; const L = buildLand(wi); const C = TOD.colors(feat); const n = C.night;
  // sky gradient
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, rgbS(C.top)); gr.addColorStop(0.7, rgbS(C.hor)); gr.addColorStop(1, rgbS(mixRgb(C.hor, [255, 255, 255], 0.15 * (1 - n)))); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // stars + moon
  if (n > 0.05) { ctx.globalAlpha = n * (0.7 + Math.sin(t * 0.7) * 0.05); ctx.drawImage(L.stars, 0, 0); ctx.globalAlpha = 1; if (Math.sin(t * 0.13) > 0.995) { const sx = (t * 160) % W; ctx.fillStyle = 'rgba(255,255,255,' + n + ')'; for (let i = 0; i < 10; i++) ctx.fillRect(sx - i * 2, 30 + i, 1, 1); } }
  const sunX = W * 0.5 - Math.cos(C.sunA) * W * 0.42 - camx * 0.01 % 40, sunY = H * 0.82 - Math.sin(C.sunA) * H * 0.7;
  if (sunY < H) { const sc = C.warm > 0.2 ? '255,170,90' : '255,244,210'; glowDot(ctx, sunX, sunY, 90, sc, 0.35 * (1 - n)); glowDot(ctx, sunX, sunY, 26, sc, 0.6 * (1 - n)); pDisc(ctx, sunX, sunY, 9, C.warm > 0.2 ? '#ffd29a' : '#fffbe8'); }
  const mA = C.sunA + Math.PI; const mx = W * 0.5 - Math.cos(mA) * W * 0.42, my = H * 0.82 - Math.sin(mA) * H * 0.7;
  if (my < H && n > 0.1) { glowDot(ctx, mx, my, 50, '180,200,255', 0.25 * n); pDisc(ctx, mx, my, 7, '#e8eefc'); pDisc(ctx, mx + 3, my - 2, 6, rgbS(C.top)); ctx.fillStyle = '#c8d2ea'; ctx.fillRect(mx - 4, my + 1, 2, 2); ctx.fillRect(mx - 1, my + 3, 1, 1); }
  // tinted layer helper
  const [tc, tx] = TINT;
  const layer = (img, par, depth, dy, drift, base) => {
    const off = (((camx * par + (drift || 0)) % LW2) + LW2) % LW2;
    dy = dy || 0; tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, W, H); tx.drawImage(img, -off, dy); if (LW2 - off < W) tx.drawImage(img, -off + LW2, dy); if (base && dy < 0) { tx.fillStyle = base; tx.fillRect(0, H + dy - 1, W, 1 - dy); }
    const hazeA = (depth * 0.9) * (1 - n) + 0.74 * n; const hz = mixRgb(C.hor, mixRgb(mixRgb(C.top, [0, 0, 0], 0.3), C.hor, depth * 1.2), n);
    tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = rgbS(hz, Math.min(0.92, hazeA)); tx.fillRect(0, 0, W, H);
    if (C.warm > 0.02) { tx.fillStyle = 'rgba(255,140,80,' + (C.warm * 0.18) + ')'; tx.fillRect(0, 0, W, H); }
    ctx.drawImage(tc, 0, 0);
    return off;
  };
  const cloudA = 1 - n * 0.25;
  ctx.globalAlpha = cloudA; layer(L.cloudsFar, 0.02, 0.35, 0, t * 3); ctx.globalAlpha = 1;
  L.layers.forEach((ly, i) => {
    if (i === 1) { ctx.globalAlpha = cloudA * 0.9; layer(L.cloudsNear, 0.06, 0.2, -6, t * 7); ctx.globalAlpha = 1; drawBirds(ctx, t, n); }
    const lift = ART._lift || 0; const off = layer(ly.c, ly.par, ly.depth, ly.dy - Math.round(lift * (0.4 + i * 0.25)), 0, ly.base);
    if (ly.lights && n > 0.15) { const dy2 = ly.dy - Math.round(lift * (0.4 + i * 0.25)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (n - 0.15) * 0.9; ctx.drawImage(ly.lights, -off, dy2); if (LW2 - off < W) ctx.drawImage(ly.lights, -off + LW2, dy2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  });
  { const g3 = ctx.createLinearGradient(0, H * 0.7, 0, H); g3.addColorStop(0, rgbS(C.top, 0)); g3.addColorStop(1, rgbS(mixRgb(C.top, [0, 0, 0], 0.5), 0.55)); ctx.fillStyle = g3; ctx.fillRect(0, H * 0.7, W, H * 0.3); }
  // sun shafts (diagonal god rays like dappled forest light)
  if (n < 0.8 && sunY < H * 1.1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.045 * (1 - n) * (feat === 'forest' ? 1.3 : 1);
    const dir = sunX < W / 2 ? 1 : -1;
    for (let i = 0; i < 5; i++) { const x0 = sunX + (i - 2) * 60 + Math.sin(t * 0.15 + i) * 10; const g2 = ctx.createLinearGradient(x0, sunY, x0 + dir * 200, H); g2.addColorStop(0, 'rgba(255,240,200,' + a + ')'); g2.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(x0, sunY); ctx.lineTo(x0 + 18, sunY); ctx.lineTo(x0 + dir * 260 + 60, H); ctx.lineTo(x0 + dir * 260 - 20, H); ctx.fill(); }
    ctx.restore();
  }
};
function drawBirds(ctx, t, n) {
  if (n > 0.6) return; const dt = 1 / 60; BIRDS.next -= dt;
  if (BIRDS.next <= 0) { BIRDS.next = 6 + Math.random() * 12; const dir = Math.random() < 0.5 ? 1 : -1; const y = 40 + Math.random() * 80; const k = 3 + (Math.random() * 5 | 0); for (let i = 0; i < k; i++) BIRDS.list.push({ x: dir > 0 ? -10 - i * 9 : W + 10 + i * 9, y: y + (i % 2) * 5 + i * 2, vx: dir * (26 + Math.random() * 8), ph: Math.random() * 6 }); }
  ctx.fillStyle = 'rgba(30,40,60,' + (0.7 * (1 - n)) + ')';
  for (const b of BIRDS.list) { b.x += b.vx * dt; b.y += Math.sin(t * 2 + b.ph) * 0.1; const f = Math.sin(t * 9 + b.ph) > 0; const x = b.x | 0, y = b.y | 0; ctx.fillRect(x, y, 1, 1); if (f) { ctx.fillRect(x - 2, y - 1, 2, 1); ctx.fillRect(x + 1, y - 1, 2, 1); } else { ctx.fillRect(x - 2, y + 1, 2, 1); ctx.fillRect(x + 1, y + 1, 2, 1); } }
  BIRDS.list = BIRDS.list.filter(b => b.x > -60 && b.x < W + 60);
}

// replace background drawing for exterior worlds; interiors keep their industrial backdrop
const _bgInterior = ART.drawBg;
ART.drawBg = function (ctx, wi, camx, t) {
  if (TOD.exterior(wi)) { ART.drawSkyLand(ctx, wi, camx, t); ART.skyWeather(ctx); }
  else _bgInterior(ctx, wi, camx, t);
};
// ambient light colour for the foreground (multiply); null for interiors / daytime
ART.ambient = function (wi) { if (!TOD.exterior(wi)) return null; const C = TOD.colors(WORLDS[wi].feature); const a = C.amb; if (a[0] > 250 && a[1] > 250 && a[2] > 250) return null; return rgbS(a); };

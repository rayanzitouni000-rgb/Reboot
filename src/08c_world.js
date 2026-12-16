// ============================================================
// world art: detailed tiles, props/decor, weather, richer backdrops
// ============================================================
const FEAT_STYLE = {
  junk: { base: '#2b221d', chunks: ['#4a3c32', '#5a4a3e', '#3a3430', '#6a4528', '#44484c', '#52463a'], top: '#6a5644', top2: '#8a7358', accent: '#7a3e24' },
  factory: { base: '#2a2c32', seam: '#1a1b20', hi: '#3e414a', rivet: '#7a7e88', top: '#6e727c', top2: '#b0b4bc', accent: '#e0a020' },
  city: { base: '#283044', brick: ['#30384c', '#2c3446', '#343d52'], seam: '#1c2130', top: '#6a7694', top2: '#a6b2cc', accent: '#ff5aa0' },
  forest: { base: '#211c14', pebble: ['#2e2719', '#3a3020', '#1a160f'], root: '#4a3a22', top: '#4f7f2e', top2: '#7fb84a', accent: '#c8ff6a' },
  ice: { base: '#3a5674', facet: '#4f7090', crack: '#a8d4f0', deep: '#2a405a', top: '#cfe6f5', top2: '#f4fbff', accent: '#9ff0ff' },
  reactor: { base: '#1c1214', rough: ['#2a1c1c', '#140c0e', '#24181a'], glow: '#ff6a2a', glow2: '#ffb04a', top: '#6a3a32', top2: '#c07060', accent: '#ff6a2a' },
  sky: { base: '#4a5270', panel: '#3a4058', hi: '#6a7398', top: '#a8b0d4', top2: '#eef0ff', accent: '#ffd05a' },
  core: { base: '#16122a', trace: '#2e2650', node: '#9a80e0', top: '#3e3270', top2: '#c8a8ff', accent: '#ff3a6a' }
};
ART.tileCache = {};
ART.tiles = function (wi) {
  if (ART.tileCache[wi]) return ART.tileCache[wi];
  const feat = WORLDS[wi].feature, S = FEAT_STYLE[feat]; const R = mulberry(900 + wi * 7);
  const [c, x] = makeCanvas(TS * 8, TS * 4);
  const P = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); }; const RC = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1)); const ch = a => a[Math.floor(R() * a.length)];
  const interior = (ox, oy, v) => {
    RC(ox, oy, TS, TS, S.base);
    switch (feat) {
      case 'junk': {
        for (let i = 0; i < 7; i++) { const w = ri(3, 8), h = ri(2, 4), X = ox + ri(-2, 14), Y = oy + ri(0, 14), col = ch(S.chunks); RC(Math.max(ox, X), Y, Math.min(w, ox + TS - Math.max(ox, X)), Math.min(h, oy + TS - Y), col); if (Y >= oy) RC(Math.max(ox, X), Y, Math.min(w, ox + TS - Math.max(ox, X)), 1, shade(col, 0.22)); }
        if (v === 1) { RC(ox + 4, oy + 5, 6, 6, '#1a1512'); RC(ox + 5, oy + 6, 4, 4, '#3a3430'); RC(ox + 6, oy + 7, 2, 2, '#120e0c'); }
        if (v === 3) { RC(ox + 2, oy + 9, 11, 3, '#44484c'); RC(ox + 2, oy + 9, 11, 1, '#6a7076'); P(ox + 4, oy + 10, '#1a1c1e'); P(ox + 10, oy + 10, '#1a1c1e'); }
        for (let i = 0; i < 3; i++) P(ox + ri(0, 15), oy + ri(0, 15), '#9a8a70');
        break;
      }
      case 'factory': {
        RC(ox, oy, TS, 1, S.hi); RC(ox, oy, 1, TS, S.hi); RC(ox, oy + 15, TS, 1, S.seam); RC(ox + 15, oy, 1, TS, S.seam);
        for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) { P(ox + a, oy + b, S.rivet); P(ox + a, oy + b + 1, S.seam); }
        if (v === 2) for (let y = 5; y < 12; y += 2) RC(ox + 4, oy + y, 8, 1, '#141518');
        else if (v === 3 && false) { for (let i = -16; i < 16; i += 6) for (let k = 0; k < 3; k++) for (let y = 0; y < 4; y++) { const X = ox + i + k + y; if (X >= ox + 1 && X < ox + 15) P(X, oy + 6 + y, k < 3 ? (Math.floor((i + 16) / 6) % 2 ? S.accent : '#222') : S.base); } }
        else for (let i = 0; i < 2; i++) { const X = ox + ri(3, 10), Y = oy + ri(3, 10); P(X, Y, '#363940'); P(X + 1, Y + 1, '#363940'); P(X + 2, Y + 2, '#363940'); }
        break;
      }
      case 'city': {
        for (let row = 0; row < 2; row++) { const Y = oy + row * 8; const off = (row + v) % 2 ? 4 : 0; RC(ox, Y, TS, 1, S.seam); for (let X = -8 + off; X < TS; X += 8) { RC(ox + Math.max(0, X + 1), Y + 1, Math.min(7, TS - Math.max(0, X + 1)), 7, ch(S.brick)); if (X >= 0) RC(ox + X, Y, 1, 8, S.seam); } }
        if (v === 2) { P(ox + 6, oy + 3, '#1a1e2a'); P(ox + 7, oy + 4, '#1a1e2a'); P(ox + 7, oy + 5, '#1a1e2a'); P(ox + 8, oy + 6, '#1a1e2a'); }
        if (v === 3) { RC(ox + 3, oy + 11, 9, 1, '#7a4a30'); P(ox + 12, oy + 11, '#a06a40'); }
        break;
      }
      case 'forest': {
        for (let i = 0; i < 12; i++) P(ox + ri(0, 15), oy + ri(0, 15), ch(S.pebble));
        let X = ox + ri(0, 15), Y = oy; for (let k = 0; k < 18 && Y < oy + TS; k++) { P(X, Y, S.root); Y++; X += ri(-1, 1); X = clamp(X, ox, ox + 15); }
        for (let i = 0; i < 5; i++) RC(ox + ri(0, 13), oy + ri(0, 14), ri(2, 4), ri(1, 2), shade(S.base, R() < 0.5 ? -0.18 : 0.1));
        if (v === 2 || v === 0) { const X2 = ox + ri(2, 9), Y2 = oy + ri(3, 10); RC(X2 + 1, Y2, 4, 4, '#3a3a34'); RC(X2, Y2 + 1, 6, 2, '#3a3a34'); RC(X2 + 1, Y2 + 1, 3, 2, '#5e5e54'); P(X2 + 1, Y2 + 1, '#8a8a7a'); RC(X2 + 1, Y2 + 4, 4, 1, '#1a1a16'); }
        if (v === 3) { P(ox + 5, oy + 10, S.accent); P(ox + 11, oy + 6, S.accent); }
        break;
      }
      case 'ice': {
        x.fillStyle = S.facet; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + 10, oy); x.lineTo(ox, oy + 9); x.fill();
        if (v % 2) { x.beginPath(); x.moveTo(ox + 16, oy + 16); x.lineTo(ox + 6, oy + 16); x.lineTo(ox + 16, oy + 5); x.fill(); }
        let X = ox + ri(2, 13), Y = oy + ri(0, 4); for (let k = 0; k < 9; k++) { P(X, Y, S.crack); X += ri(-1, 1); Y += 1; if (Y >= oy + TS) break; }
        for (let i = 0; i < 3; i++) P(ox + ri(1, 14), oy + ri(1, 14), '#e8f6ff');
        RC(ox + ri(2, 10), oy + ri(6, 12), 3, 2, S.deep);
        break;
      }
      case 'reactor': {
        for (let i = 0; i < 20; i++) P(ox + ri(0, 15), oy + ri(0, 15), ch(S.rough));
        if (v === 1 || v === 3) { let X = ox + ri(0, 4), Y = oy + ri(3, 12); for (let k = 0; k < 14; k++) { P(X, Y, k % 3 ? S.glow : S.glow2); X++; Y += ri(-1, 1); Y = clamp(Y, oy, oy + 15); if (X >= ox + TS) break; } }
        break;
      }
      case 'sky': {
        RC(ox, oy + 7, TS, 1, S.panel); RC(ox + 7, oy, 1, 7, S.panel); RC(ox + 3, oy + 8, 1, 8, S.panel); RC(ox, oy, TS, 1, S.hi);
        P(ox + 2, oy + 2, S.hi); P(ox + 12, oy + 10, S.hi);
        if (v === 2) { RC(ox + 8, oy + 9, 5, 5, '#1a2040'); RC(ox + 9, oy + 10, 3, 3, '#2a3a70'); P(ox + 10, oy + 10, S.accent); }
        break;
      }
      case 'core': {
        let X = ox + ri(1, 5), Y = oy + ri(2, 6); for (let k = 0; k < 3; k++) { const L2 = ri(3, 8); if (k % 2 === 0) RC(X, Y, Math.min(L2, ox + 15 - X), 1, S.trace); else RC(X, Y, 1, Math.min(L2, oy + 15 - Y), S.trace); if (k % 2 === 0) X = Math.min(ox + 14, X + L2); else Y = Math.min(oy + 14, Y + L2); }
        P(X, Y, S.node); P(ox + ri(2, 13), oy + ri(2, 13), S.node);
        if (v === 3) { RC(ox + 3, oy + 4, 9, 6, '#0a0814'); RC(ox + 4, oy + 5, 3, 1, S.accent); RC(ox + 4, oy + 7, 6, 1, S.node); }
        break;
      }
    }
  };
  const topBand = (ox, oy, v) => {
    switch (feat) {
      case 'junk': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); for (let i = 0; i < 4; i++) { const X = ox + ri(0, 15); RC(X, oy + 4, 1, ri(1, 4), S.accent); } P(ox + ri(1, 14), oy + 1, '#b09a7a'); RC(ox, oy + 4, TS, 1, '#1e1814'); break;
      case 'factory': RC(ox, oy, TS, 5, S.top); RC(ox, oy, TS, 1, S.top2); for (let X = ox + 1; X < ox + TS; X += 3) RC(X, oy + 2, 1, 2, '#2a2c32'); RC(ox, oy + 5, TS, 1, '#141518'); if (v === 1) for (let X = ox; X < ox + TS; X += 4) RC(X, oy + 6, 2, 1, S.accent); break;
      case 'city': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); RC(ox, oy + 4, TS, 1, '#161a24'); if (v === 1) RC(ox + 5, oy + 2, 6, 1, '#e0c050'); break;
      case 'forest': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); for (let X = ox; X < ox + TS; X++) if (R() < 0.5) RC(X, oy + 4, 1, ri(1, 2), S.top); if (v === 2) { P(ox + 4, oy + 1, '#ffe07a'); P(ox + 11, oy + 2, '#ff9ac0'); } break;
      case 'ice': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); for (let X = ox; X < ox + TS; X++) if (R() < 0.35) RC(X, oy + 4, 1, ri(1, 3), S.top); break;
      case 'reactor': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); for (let X = ox + (v % 2) * 2; X < ox + TS; X += 4) RC(X, oy + 2, 2, 1, S.glow); RC(ox, oy + 4, TS, 1, '#0e0808'); break;
      case 'sky': RC(ox, oy, TS, 4, S.top); RC(ox, oy, TS, 1, S.top2); P(ox + 3, oy + 2, '#5a6088'); P(ox + 12, oy + 2, '#5a6088'); RC(ox, oy + 4, TS, 1, '#262c40'); break;
      case 'core': RC(ox, oy, TS, 3, S.top); RC(ox, oy, TS, 1, S.top2); if (v % 2) RC(ox + 4, oy + 1, 8, 1, S.accent); RC(ox, oy + 3, TS, 1, '#0a0814'); break;
    }
  };
  for (let v = 0; v < 4; v++) { interior(v * TS, 0, v); interior(v * TS, TS, v); topBand(v * TS, TS, v); }
  // row 2: girder, spikes, breakable
  const gY = TS * 2;
  RC(0, gY, TS, 3, '#5a5e68'); RC(0, gY, TS, 1, '#a6aab4'); RC(0, gY + 3, TS, 1, '#20232a');
  x.strokeStyle = '#3a3e46'; x.lineWidth = 1; x.beginPath(); x.moveTo(0.5, gY + 4); x.lineTo(7.5, gY + 9); x.lineTo(15.5, gY + 4); x.stroke(); RC(0, gY + 9, TS, 1, '#2a2e36');
  const spk = feat === 'forest' ? ['#3e5a1e', '#7a9a3a'] : feat === 'ice' ? ['#8cc6e8', '#ffffff'] : feat === 'reactor' ? ['#7a3a2a', '#ff8a4a'] : feat === 'core' ? ['#5a3a8a', '#ff7aa0'] : ['#6a7078', '#d8dde4'];
  for (let i = 0; i < 4; i++) { const sx = TS + i * 4; x.fillStyle = '#0b0d12'; x.beginPath(); x.moveTo(sx - 0.5, gY + 16); x.lineTo(sx + 2, gY + 6); x.lineTo(sx + 4.5, gY + 16); x.fill(); x.fillStyle = spk[0]; x.beginPath(); x.moveTo(sx, gY + 16); x.lineTo(sx + 2, gY + 7.5); x.lineTo(sx + 4, gY + 16); x.fill(); RC(sx + 2, gY + 9, 1, 5, spk[1]); }
  interior(TS * 2, gY, 0); RC(TS * 2, gY, TS, TS, 'rgba(255,230,200,0.08)'); const bx = TS * 2;
  for (const [a, b] of [[4, 2], [4, 3], [5, 4], [5, 5], [6, 6], [7, 6], [8, 7], [8, 8], [9, 9], [10, 9], [11, 10], [11, 11], [3, 9], [4, 10], [5, 11]]) P(bx + a, gY + b, '#0e0a08');
  RC(bx, gY, TS, 1, 'rgba(255,240,200,0.25)');
  ART.tileCache[wi] = c; return c;
};

ART.drawTiles = function (ctx, lv, cam, t) {
  const img = ART.tiles(lv.world); const feat = lv.wd.feature; const S = FEAT_STYLE[feat];
  const x0 = Math.max(0, Math.floor(cam.x / TS)), x1 = Math.min(lv.w - 1, Math.floor((cam.x + W) / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), y1 = Math.min(lv.h - 1, Math.floor((cam.y + H) / TS));
  const vision = G.player && G.player.st && G.player.st.vision;
  const solid = (a, b) => { const q = lv.t(a, b); return SOLID_T.has(q); };
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const tt = lv.t(tx, ty); if (!tt) continue; const px = tx * TS - cam.x, py = ty * TS - cam.y; const v = ((tx * 7 + ty * 13) ^ (tx >> 2)) & 3;
    if (tt === TILE.SOLID || tt === TILE.ICE || tt === TILE.CONVR || tt === TILE.CONVL || (tt === TILE.BREAK && !vision)) {
      const top = !solid(tx, ty - 1) && lv.t(tx, ty - 1) !== TILE.BREAK;
      ctx.drawImage(img, v * TS, top ? TS : 0, TS, TS, px, py, TS, TS);
      // depth shading: darker deeper inside
      let depth = 0; for (let k = 1; k <= 3; k++) if (solid(tx, ty - k)) depth++; else break;
      if (depth >= 2) { ctx.fillStyle = 'rgba(0,0,0,' + (0.12 * (depth - 1)) + ')'; ctx.fillRect(px, py, TS, TS); }
      const L0 = !solid(tx - 1, ty), R0 = !solid(tx + 1, ty), B0 = !solid(tx, ty + 1) && ty < lv.h - 1;
      if (L0) { ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(px, py, 1, TS); ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(px + 1, py + (top ? 4 : 0), 1, TS - (top ? 4 : 0)); }
      if (R0) { ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(px + TS - 1, py, 1, TS); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px + TS - 3, py, 2, TS); }
      if (B0) { ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(px, py + TS - 1, TS, 1); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px, py + TS - 3, TS, 2); }
      if (top) { ctx.fillStyle = 'rgba(8,10,16,0.9)'; ctx.fillRect(px, py - 1, TS, 1); if (L0) ctx.fillRect(px, py, 1, 1); if (R0) ctx.fillRect(px + TS - 1, py, 1, 1); }
      if (tt === TILE.ICE && top) { ctx.fillStyle = 'rgba(230,248,255,0.95)'; ctx.fillRect(px, py, TS, 2); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(px + ((tx * 5) % 12), py, 3, 1); }
      if (tt === TILE.CONVR || tt === TILE.CONVL) {
        ctx.fillStyle = '#1e2026'; ctx.fillRect(px, py, TS, 7); const d = tt === TILE.CONVR ? 1 : -1; const o = ((t * 40 * d) % 8 + 8) % 8;
        ctx.fillStyle = '#3a3d46'; ctx.fillRect(px, py + 1, TS, 4);
        ctx.fillStyle = '#e0a020'; for (let i = -8; i < TS + 8; i += 8) { const xx = px + i + o; if (xx >= px && xx < px + TS - 2) { ctx.fillRect(xx, py + 2, 3, 2); } }
        ctx.fillStyle = '#9aa0ac'; ctx.fillRect(px, py, TS, 1); ctx.fillStyle = '#0b0d12'; ctx.fillRect(px, py + 6, TS, 1);
        ctx.fillStyle = '#555a64'; ctx.beginPath(); ctx.arc(px + 8, py + 10, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#22252c'; ctx.fillRect(px + 7 + Math.round(Math.cos(t * 6 * d) * 2), py + 9 + Math.round(Math.sin(t * 6 * d) * 2), 2, 2);
      }
      // surface overlay (grass, snow, debris) into the cell above
      if (top && (tt === TILE.SOLID || tt === TILE.ICE)) {
        const h = (tx * 2654435761) >>> 0;
        if (feat === 'forest') { for (let i = 0; i < 6; i++) { const bx = px + ((h >> (i * 3)) & 15); const bh = 1 + ((h >> (i * 2 + 1)) & 3); const sw = Math.round(Math.sin(t * 2 + tx + i) * 0.6); ctx.fillStyle = i % 2 ? S.top2 : S.top; ctx.fillRect(bx + (bh > 2 ? sw : 0), py - bh, 1, bh); } }
        else if (feat === 'ice' || (feat === 'sky' && (h & 7) === 0)) { ctx.fillStyle = '#f4fbff'; const w2 = 3 + (h & 7); ctx.fillRect(px + ((h >> 4) & 7), py - 1, w2, 1); }
        else if (feat === 'junk' && (h & 3) === 0) { ctx.fillStyle = '#6a5a4a'; ctx.fillRect(px + ((h >> 3) & 11), py - 2, 3, 2); ctx.fillStyle = '#9a8a70'; ctx.fillRect(px + ((h >> 3) & 11), py - 2, 1, 1); }
        else if (feat === 'reactor' && (h & 3) === 0) { ctx.fillStyle = 'rgba(255,140,60,' + (0.4 + Math.sin(t * 3 + tx) * 0.3) + ')'; ctx.fillRect(px + ((h >> 3) & 13), py - 1, 2, 1); }
      }
    } else if (tt === TILE.BREAK) { ctx.drawImage(img, TS * 2, TS * 2, TS, TS, px, py, TS, TS); ctx.fillStyle = 'rgba(255,220,120,' + (0.25 + Math.sin(t * 4) * 0.15) + ')'; ctx.fillRect(px, py, TS, 1); ctx.fillRect(px, py + TS - 1, TS, 1); }
    else if (tt === TILE.ONEWAY) {
      ctx.drawImage(img, 0, TS * 2, TS, TS, px, py, TS, TS);
      if (lv.t(tx - 1, ty) !== TILE.ONEWAY) { ctx.fillStyle = '#0b0d12'; ctx.fillRect(px, py, 1, 4); }
      if (lv.t(tx + 1, ty) !== TILE.ONEWAY) { ctx.fillStyle = '#0b0d12'; ctx.fillRect(px + TS - 1, py, 1, 4); }
    }
    else if (tt === TILE.SPIKE) { ctx.drawImage(img, TS, TS * 2, TS, TS, px, py, TS, TS); }
    else if (tt === TILE.LAVA) { for (let i = 0; i < TS; i += 2) { const hh = Math.round(Math.sin(t * 4 + tx + i * 0.4) * 1.5); ctx.fillStyle = (i / 2 + Math.floor(t * 3 + tx)) % 3 ? '#ff5a1a' : '#ff8a2a'; ctx.fillRect(px + i, py + 4 + hh, 2, TS); ctx.fillStyle = '#ffd06a'; ctx.fillRect(px + i, py + 3 + hh, 2, 1); } ctx.fillStyle = 'rgba(255,255,200,0.6)'; ctx.fillRect(px + ((Math.floor(t * 5) + tx * 3) % 14), py + 6, 2, 1); }
  }
};

// ---------------- props ----------------
const PROP_ART = {
  barrel: ['.mmmmm.', 'mlmmmdm', 'aaaaaaa', 'mlmmmdm', 'mlmmmdm', 'aaaaaaa', 'mlmmmdm', 'mlmmmdm', '.ddddd.'],
  tire: ['..dddddd..', '.dddmmddd.', 'ddd....ddd', 'ddd....ddd', '.dddddddd.'],
  scrap: ['.....m........', '....mlm...a...', '..dmmmmd.ama..', '.dmlmmmmddmmd.', 'dmmmmdmmmmmmmd', 'dddddddddddddd'],
  screen: ['dddddddddd', 'dggggggggd', 'dgGGgggggd', 'dggggGGggd', 'dgggggggGd', 'dddddddddd', '....dd....', '...dddd...'],
  sign: ['...a...', '..aaa..', '.aadaa.', 'aaadaaa', 'aaaaaaa', '...d...', '...d...', '...d...', '...d...', '...d...', '..ddd..'],
  head: ['..dmmmmmmd..', '.dmllllllmd.', 'dmlddddddmmd', 'dmlddgddddmd', 'dmlddddddmmd', 'dmmmmmmmmmmd', '.ddmmmmmmdd.', '..dd....dd..'],
  lamp: ['.dGd.', 'dGGGd', '.ddd.', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '..d..', '.ddd.', 'ddddd'],
  bush: ['....mm.lm...', '..mmlmmmlmm.', '.mlmmmmmmmmm', 'mmmmmdmmmmlm', 'dmmmdddmmmmd', '.dddd.ddddd.'],
  mush: ['.GGG.', 'GGgGG', '.ddd.', '..d..', '..d..'],
  pod: ['.dddddd.', 'dmmmmmmd', 'dmGGGGmd', 'dmGggGmd', 'dmGggGmd', 'dmGggGmd', 'dmGGGGmd', 'dmmmmmmd', 'dmllllmd', 'dmmmmmmd', 'dddddddd'],
  vent: ['dddddddd', 'dmmmmmmd', 'dadadada', 'dmmmmmmd', 'dddddddd'],
  antenna: ['..G..', '..d..', '.ddd.', '..d..', '..d..', 'd.d.d', '.ddd.', '..d..', '..d..', '..d..', '..d..', '.ddd.', 'ddddd'],
  pillar: ['.dddd.', 'dmmmmd', 'dGggGd', 'dmmmmd', 'dgGGgd', 'dmmmmd', 'dGggGd', 'dmmmmd', 'dgGGgd', 'dmmmmd', 'dddddd'],
  crates: ['dddddd......', 'dmlmmd......', 'dmamad......', 'dmmmmddddddd', 'dddddddmlmmd', 'dmlmmddmamad', 'dmamaddmmmmd', 'dddddddddddd']
};
const PROP_SETS = {
  junk: ['scrap', 'tire', 'barrel', 'head', 'sign', 'scrap', 'screen'], factory: ['barrel', 'crates', 'sign', 'screen', 'vent', 'barrel'],
  city: ['lamp', 'screen', 'sign', 'scrap', 'crates'], forest: ['bush', 'mush', 'bush', 'head', 'mush'],
  ice: ['pod', 'barrel', 'sign', 'scrap', 'crates'], reactor: ['vent', 'barrel', 'sign', 'crates', 'vent'],
  sky: ['antenna', 'barrel', 'lamp', 'crates'], core: ['pillar', 'screen', 'pillar', 'crates']
};
const PROP_LIGHT = { screen: 1, lamp: 1, mush: 1, pod: 1, antenna: 1, pillar: 1 };
const PROP_CACHE = {};
function propSprite(kind, wi) {
  const k = kind + wi; if (PROP_CACHE[k]) return PROP_CACHE[k];
  const pal = WORLDS[wi].pal, feat = WORLDS[wi].feature;
  const greens = { m: '#3f6a28', l: '#6fa845', d: '#22381a' };
  const P = Object.assign({ d: shade(pal.tileDark, -0.25), m: shade(pal.tile, -0.05), l: shade(pal.tileTop, 0.05), a: pal.accent, g: shade(pal.accent, -0.35), G: pal.accent },
    kind === 'bush' ? greens : {}, kind === 'mush' ? { G: '#c8ff6a', g: '#7ab83a', d: '#5a4a32' } : {}, kind === 'screen' || kind === 'pillar' || kind === 'pod' ? { g: '#1c4a58', G: '#7ff6ff' } : {}, feat === 'core' && kind === 'pillar' ? { g: '#3a2a6a', G: '#c8a8ff' } : {});
  const c = spriteFrom(PROP_ART[kind], P); PROP_CACHE[k] = c; return c;
}
function buildDecor(lv) {
  const R = mulberry(4242 + lv.world * 31 + lv.idx * 7); const set = PROP_SETS[lv.wd.feature]; const out = { back: [], mid: [], front: [], lights: [] };
  const solid = (a, b) => SOLID_T.has(lv.t(a, b));
  let last = -10, lastBack = -10;
  for (let x = 2; x < lv.w - 2; x++) {
    for (let y = 2; y < lv.h; y++) {
      if (!(solid(x, y) && !solid(x, y - 1) && lv.t(x, y - 1) === 0)) continue;
      // background structures behind tiles
      if (x - lastBack > 9 && R() < 0.18) { out.back.push({ kind: pick2(R, ['pipe', 'girder', 'chain', 'wall']), x: x * TS + 4, y: y * TS, h: 40 + R() * 90, r: R() }); lastBack = x; }
      if (x - last >= 3 && R() < 0.2 && !solid(x + 1, y - 1) && solid(x + 1, y)) { const kind = pick2(R, set); const spr = propSprite(kind, lv.world); out.mid.push({ kind, x: x * TS + 8 - spr.width / 2, y: y * TS - spr.height + 1, spr }); if (PROP_LIGHT[kind]) out.lights.push({ kind, x: x * TS + 8, y: y * TS - spr.height + 3 }); last = x; }
      else if (R() < 0.08 && (lv.wd.feature === 'forest' || lv.wd.feature === 'junk')) out.front.push({ x: x * TS + R() * 10, y: y * TS, r: R() });
      break;
    }
    // hanging things under one-way platforms
    for (let y = 1; y < lv.h - 2; y++) if (lv.t(x, y) === TILE.ONEWAY && lv.t(x, y + 1) === 0 && R() < 0.12) { const lamp = R() < 0.4; out.mid.push({ hang: true, lamp, x: x * TS + 8, y: y * TS + 9, len: 6 + R() * 18 | 0 }); if (lamp) out.lights.push({ kind: 'lamp', x: x * TS + 8, y: y * TS + 9 + 20 }); }
  }
  return out;
}
function pick2(R, a) { return a[Math.floor(R() * a.length)]; }
ART.drawDecor = function (ctx, lv, cam, t, layer) {
  if (!lv.decor) lv.decor = buildDecor(lv);
  const D = lv.decor; const pal = lv.wd.pal;
  if (layer === 'back') {
    if (typeof TOD !== 'undefined' && TOD.exterior(lv.world)) return; // the painted landscape replaces these ghost structures outdoors
    for (const b of D.back) {
      const x = Math.round(b.x - cam.x * 0.92 + cam.x * 0), y = Math.round(b.y - cam.y); const sx = Math.round(b.x - cam.x); if (sx < -60 || sx > W + 60) continue;
      ctx.globalAlpha = 0.55; const dk = shade(pal.mid, -0.1), lt = shade(pal.mid, 0.25);
      if (b.kind === 'pipe') { ctx.fillStyle = dk; ctx.fillRect(sx, y - b.h, 6, b.h); ctx.fillStyle = lt; ctx.fillRect(sx + 1, y - b.h, 1, b.h); for (let k = y - b.h + 10; k < y; k += 22) { ctx.fillStyle = dk; ctx.fillRect(sx - 1, k, 8, 3); } }
      else if (b.kind === 'girder') { ctx.strokeStyle = dk; ctx.lineWidth = 2; ctx.strokeRect(sx, y - b.h, 12, b.h); ctx.beginPath(); for (let k = y - b.h; k < y - 12; k += 12) { ctx.moveTo(sx, k); ctx.lineTo(sx + 12, k + 12); } ctx.stroke(); }
      else if (b.kind === 'chain') { ctx.fillStyle = dk; for (let k = 0; k < H; k += 4) ctx.fillRect(sx + (k % 8 ? 1 : 0), k, 2, 3); }
      else { ctx.fillStyle = dk; ctx.fillRect(sx - 10, y - b.h * 0.6, 34, b.h * 0.6); ctx.fillStyle = 'rgba(' + pal.light + ',0.35)'; for (let k = 0; k < 3; k++) if (((b.r * 10 + k) | 0) % 2) ctx.fillRect(sx - 4 + k * 8, y - b.h * 0.5, 3, 4); }
      ctx.globalAlpha = 1;
    }
  } else if (layer === 'mid') {
    for (const p of D.mid) {
      const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y); if (x < -40 || x > W + 40) continue;
      if (p.hang) { ctx.fillStyle = '#14181e'; for (let k = 0; k < p.len; k += 3) ctx.fillRect(x + ((k / 3) % 2 ? 0 : -1), y + k, 2, 2); if (p.lamp) { ctx.fillStyle = '#0b0d12'; ctx.fillRect(x - 3, y + p.len, 7, 4); ctx.fillStyle = '#3a3e46'; ctx.fillRect(x - 2, y + p.len, 5, 2); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 1, y + p.len + 3, 3, 1); } continue; }
      ctx.drawImage(p.spr, x, y);
      if (p.kind === 'screen' && Math.random() < 0.02) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + 2, y + 2 + (Math.random() * 4 | 0), 8, 1); }
      if (p.kind === 'vent' && Math.random() < 0.08) Parts.add({ x: p.x + 8, y: p.y, vx: rnd(-5, 5), vy: rnd(-30, -15), life: 1, max: 1, col: 'rgba(200,200,200,0.25)', g: -5, size: 2, smoke: true });
    }
  } else if (layer === 'front') {
    for (const f of D.front) {
      const x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y); if (x < -10 || x > W + 10) continue;
      if (lv.wd.feature === 'forest') { ctx.fillStyle = '#1f3a14'; for (let i = 0; i < 4; i++) { const h = 3 + ((f.r * 10 + i * 3) % 5 | 0); const sw = Math.round(Math.sin(t * 2.2 + f.x * 0.1 + i) * 1.2); ctx.fillRect(x + i * 2 + sw, y - h, 1, h); } }
      else { ctx.fillStyle = '#16120e'; ctx.fillRect(x, y - 2, 4, 2); ctx.fillRect(x + 1, y - 3, 2, 1); }
    }
  }
};
ART.decorLights = function (ctx, lv, cam, t) {
  if (!lv.decor) return; const pal = lv.wd.pal;
  for (const L2 of lv.decor.lights) {
    const x = L2.x - cam.x, y = L2.y - cam.y; if (x < -60 || x > W + 60) continue;
    const fl = 0.8 + Math.sin(t * 7 + L2.x) * 0.1 + (Math.random() < 0.01 ? -0.4 : 0);
    if (L2.kind === 'lamp') { glowDot(ctx, x, y, 34, '255,220,150', 0.28 * fl); ctx.fillStyle = 'rgba(255,220,150,' + (0.05 * fl) + ')'; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y); ctx.lineTo(x + 18, y + 60); ctx.lineTo(x - 18, y + 60); ctx.fill(); }
    else if (L2.kind === 'mush') glowDot(ctx, x, y, 14, '200,255,110', 0.4 * fl);
    else glowDot(ctx, x, y + 4, 18, pal.light, 0.35 * fl);
  }
};

// ---------------- weather ----------------
ART.drawWeather = function (ctx, wi, cam, t) {
  const feat = WORLDS[wi].feature; const N = 70;
  const hash = i => { let h = (i * 2654435761) >>> 0; h ^= h >>> 15; return (h % 10000) / 10000; };
  for (let i = 0; i < N; i++) {
    const a = hash(i), b = hash(i + 999), c = hash(i + 5555);
    const par = 0.6 + c * 0.6; let x, y;
    switch (feat) {
      case 'ice': x = ((a * 600 - cam.x * par + Math.sin(t + i) * 10) % 600 + 600) % 600 - 60; y = ((b * 320 + t * (12 + c * 18)) % 320) - 30; ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + c * 0.5) + ')'; ctx.fillRect(Math.round(x), Math.round(y), c > 0.7 ? 2 : 1, c > 0.7 ? 2 : 1); break;
      case 'city': if (WX.on()) break; x = ((a * 640 - cam.x * par - t * 60) % 640 + 640) % 640 - 80; y = ((b * 330 + t * (220 + c * 120)) % 330) - 40; ctx.fillStyle = 'rgba(160,190,255,0.28)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 6); break;
      case 'reactor': case 'factory': if (feat === 'factory' && i % 2) break; x = ((a * 600 - cam.x * par + Math.sin(t * 2 + i) * 8) % 600 + 600) % 600 - 60; y = H - ((b * 320 + t * (18 + c * 30)) % 320); ctx.fillStyle = 'rgba(255,' + (120 + (c * 80 | 0)) + ',40,' + (0.5 + Math.sin(t * 6 + i) * 0.3) + ')'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); break;
      case 'forest': x = ((a * 600 - cam.x * par + Math.sin(t * 0.7 + i) * 20) % 600 + 600) % 600 - 60; y = ((b * 300 + Math.sin(t * 0.5 + i * 2) * 20 + t * 4) % 300); ctx.fillStyle = 'rgba(200,255,120,' + (0.25 + Math.sin(t * 3 + i) * 0.25) + ')'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); break;
      case 'sky': if (i % 3) break; x = ((a * 700 - cam.x * par - t * (240 + c * 200)) % 700 + 700) % 700 - 100; y = b * H; ctx.fillStyle = 'rgba(240,245,255,0.25)'; ctx.fillRect(Math.round(x), Math.round(y), 12 + c * 20 | 0, 1); break;
      case 'core': x = ((a * 600 - cam.x * par) % 600 + 600) % 600 - 60; y = H - ((b * 320 + t * (10 + c * 20)) % 320); if (Math.sin(t * 5 + i * 3) > 0) { ctx.fillStyle = 'rgba(200,150,255,0.5)'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); } break;
      default: x = ((a * 600 - cam.x * par + Math.sin(t * 0.4 + i) * 14) % 600 + 600) % 600 - 60; y = ((b * 300 + Math.cos(t * 0.3 + i) * 12 + t * 3) % 300); ctx.fillStyle = 'rgba(190,240,245,' + (0.15 + c * 0.25) + ')'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
};

// ---------------- richer backdrop: rim light + hanging machinery layer ----------------
const _oldBg = ART.bg;
ART.bg = function (wi) {
  const o = ART.bgCache[wi] && ART.bgCache[wi].rich ? ART.bgCache[wi] : null; if (o) return o;
  const b = _oldBg(wi); if (b.rich) return b;
  const pal = WORLDS[wi].pal; const [lr, lg, lb] = pal.mist.split(',').map(Number);
  for (const key of ['far', 'mid']) {
    const cv = b[key]; const x = cv.getContext('2d'); const img = x.getImageData(0, 0, cv.width, cv.height); const d = img.data; const w = cv.width;
    const rimA = key === 'far' ? 120 : 170;
    for (let y = 1; y < cv.height; y++) for (let xx = 1; xx < w; xx++) {
      const i = (y * w + xx) * 4; if (d[i + 3] < 200) continue;
      const up = d[((y - 1) * w + xx) * 4 + 3] < 50, left = d[(y * w + xx - 1) * 4 + 3] < 50;
      if (up || left) { const k = up ? rimA : rimA * 0.5; d[i] = Math.min(255, d[i] + lr * k / 255); d[i + 1] = Math.min(255, d[i + 1] + lg * k / 255); d[i + 2] = Math.min(255, d[i + 2] + lb * k / 255); }
    }
    x.putImageData(img, 0, 0);
  }
  // hanging machinery silhouettes from the ceiling
  const R = mulberry(313 + wi); const [hc, hx] = makeCanvas(b.LW, H); const col = shade(pal.mid, -0.2);
  for (let i = 0; i < 9; i++) {
    const x = R() * b.LW | 0, len = 20 + R() * 70 | 0; hx.fillStyle = col;
    hx.fillRect(x, 0, 2, len); hx.fillRect(x + 6, 0, 2, len * 0.8);
    const kind = R();
    if (kind < 0.4) { hx.fillRect(x - 8, len, 22, 10); hx.fillRect(x - 4, len + 10, 14, 6); hx.fillStyle = 'rgba(' + pal.light + ',0.55)'; hx.fillRect(x - 2, len + 4, 3, 2); hx.fillRect(x + 6, len + 4, 3, 2); }
    else if (kind < 0.7) { hx.beginPath(); hx.arc(x + 4, len + 8, 9, 0, Math.PI * 2); hx.fill(); hx.fillStyle = 'rgba(' + pal.light + ',0.5)'; hx.fillRect(x + 2, len + 6, 4, 4); }
    else { for (let k = 0; k < 4; k++) hx.fillRect(x - 6 + k * 5, len, 3, 14 + k * 3); }
  }
  hx.fillStyle = col; hx.fillRect(0, 0, b.LW, 4);
  b.hang = hc; b.rich = true; ART.bgCache[wi] = b; return b;
};
const _oldDrawBg = ART.drawBg;
ART.drawBg = function (ctx, wi, camx, t) {
  const b = ART.bg(wi); _oldDrawBg(ctx, wi, camx, t);
  const off = Math.floor(camx * 0.5) % b.LW; ctx.globalAlpha = 0.85; ctx.drawImage(b.hang, -off, 0); ctx.drawImage(b.hang, -off + b.LW, 0); ctx.globalAlpha = 1;
  // soft fog band near the ground for depth
  const pal = WORLDS[wi].pal; const gr = ctx.createLinearGradient(0, H * 0.55, 0, H); gr.addColorStop(0, 'rgba(' + pal.mist + ',0)'); gr.addColorStop(1, 'rgba(' + pal.mist + ',0.16)'); ctx.fillStyle = gr; ctx.fillRect(0, H * 0.55, W, H * 0.45);
};

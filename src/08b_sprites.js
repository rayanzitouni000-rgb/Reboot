// ============================================================
// hand-authored pixel sprites (robot, enemies, props) + outline
// ============================================================
const OUTLINE = [8, 10, 16];
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
// grid helpers
function newGrid(w, h) { const g2 = []; for (let y = 0; y < h; y++) g2.push(new Array(w).fill(null)); return g2; }
function stamp(grid, rows, pal, ox, oy, dark, flip) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const ch = r[flip ? r.length - 1 - x : x]; if (ch === '.' || ch === ' ') continue; let c = pal[ch]; if (!c) continue;
      if (dark) c = shade(c, -dark);
      const gx = ox + x, gy = oy + y; if (gy >= 0 && gy < grid.length && gx >= 0 && gx < grid[0].length) grid[gy][gx] = c;
    }
  }
}
function gridToCanvas(grid, outline) {
  const h = grid.length, w = grid[0].length; const [c, x] = makeCanvas(w, h); const img = x.createImageData(w, h); const d = img.data;
  const put = (i, rgb, a) => { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a; };
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const col = grid[yy][xx]; if (col) put((yy * w + xx) * 4, hexRgb(col), 255); }
  if (outline !== false) {
    const ol = outline || OUTLINE;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if (grid[yy][xx]) continue;
      const n = (grid[yy - 1] && grid[yy - 1][xx]) || (grid[yy + 1] && grid[yy + 1][xx]) || grid[yy][xx - 1] || grid[yy][xx + 1];
      if (n) put((yy * w + xx) * 4, ol, 235);
    }
  }
  x.putImageData(img, 0, 0); return c;
}
function spriteFrom(rows, pal, outline) { const w = Math.max(...rows.map(r => r.length)) + 2, h = rows.length + 2; const gr = newGrid(w, h); stamp(gr, rows, pal, 1, 1); return gridToCanvas(gr, outline); }
function flipped(c) { const [f, x] = makeCanvas(c.width, c.height); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return f; }
function whiteOf(c) { const [f, x] = makeCanvas(c.width, c.height); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); return f; }
// sprite set with right/left/white variants, cached
function SpriteSet(framesRows, pal) { this.r = framesRows.map(f => spriteFrom(f, pal)); this.l = this.r.map(flipped); this.wr = this.r.map(whiteOf); this.wl = this.l.map(whiteOf); }
SpriteSet.prototype.draw = function (ctx, x, y, frame, face, white) { const i = frame % this.r.length; const c = white ? (face < 0 ? this.wl[i] : this.wr[i]) : (face < 0 ? this.l[i] : this.r[i]); ctx.drawImage(c, Math.round(x), Math.round(y)); return c; };

// ------------------------------------------------------------ R-01
const RB = {
  head: [
    '...hhLLLLh...',
    '..hLLHHHHHLh.',
    '.hLHHHHHHHHHh',
    '.hHHHHHHdddddh',
    'hHHHHHdVVVVVd',
    'hHPHHdVVEEeVd',
    'hHPHHdVEEWEVd',
    'hHHHHdVeEEeVd',
    '.hHHHHdVVVVd.',
    '..hhhhhdddd..'],
  torso: [
    '.bBBBBBBBb.',
    'bLLBBBBBBBb',
    'bLBBMCCMBBb',
    'bLBMCWCCMBb',
    'bLBBMCCMBBb',
    'bBBBBBBBBbb',
    '.bTTTTTTTb.',
    '.MMMMMMMMM.',
    '..bBbbbBb..'],
  arm: ['.M.', 'lBb', 'lBb', 'MMM', 'lBb', 'bBb', 'MHM', '.M.'],
  armUp: ['.M.', 'MHM', 'bBb', 'lBb', 'MMM', 'lBb', 'lBb', '.M.'],
  armH: ['.MlBBBbMHM', 'MMbBBBbMHM', '.........M'],
  leg: ['bBl.', 'bBl.', 'MTTM', 'bBl.', 'bBl.', 'MMMM.', 'MMMMM'],
  cannon: ['.M......', 'lBb.....', 'lBbMMMMMM', 'MMMlllCCW', 'lBbMMMMMM', 'bBb.....', 'MHM.....'],
  pad: ['.lLl.', 'lBBBb', 'TTTTT'],
  pack: ['MKKM', 'MKLM', 'MKKM', 'MKKM', 'MKKM', '.MM.'],
  stub: ['M.', 'MK', '.X', '..K']
};
const RB_PAL = [null,
  { H: '#9a6b45', h: '#5e3e28', L: '#c99460', V: '#1a1418', E: '#7ff6ff', e: '#2f8f9f', B: '#8a5e3c', b: '#5c3c26', l: '#b88456', M: '#33261e', C: '#7ff6ff', T: '#b04a2a', K: '#f0a040', W: '#ffffff', A: '#5c3c26', X: '#ff5a3a', P: '#d8c8a0', d: '#2a1e1a' },
  { H: '#b9c4cc', h: '#6e7a84', L: '#e6eef2', V: '#141a20', E: '#7ff6ff', e: '#2f8f9f', B: '#a9b5bd', b: '#66727c', l: '#dfe7ec', M: '#30383f', C: '#7ff6ff', T: '#5ad8ff', K: '#f0a040', W: '#ffffff', A: '#6e7a84', X: '#7ff6ff', P: '#f0f4f8', d: '#1a2026' },
  { H: '#7d96ba', h: '#425a7e', L: '#b4c8e4', V: '#10161f', E: '#7ff6ff', e: '#2f8f9f', B: '#6c86ac', b: '#3c5274', l: '#a3bbd9', M: '#222c40', C: '#7ff6ff', T: '#ffb347', K: '#f0a040', W: '#ffffff', A: '#425a7e', X: '#ffb347', P: '#f0f4f8', d: '#1a2026' },
  { H: '#d4e6ef', h: '#86a1b2', L: '#ffffff', V: '#10161c', E: '#7ff6ff', e: '#2f8f9f', B: '#c6dbe6', b: '#7f9aab', l: '#f2fafd', M: '#3e4f5c', C: '#7ff6ff', T: '#f0a040', K: '#f0a040', W: '#ffffff', A: '#86a1b2', X: '#f0a040', P: '#f0f4f8', d: '#1a2026' },
  { H: '#f2f6f8', h: '#a7b5bf', L: '#ffffff', V: '#151a24', E: '#ffe28a', e: '#a08030', B: '#eaf0f3', b: '#a2b0ba', l: '#ffffff', M: '#4c5763', C: '#ffd45c', T: '#ffd45c', K: '#ffd45c', W: '#ffffff', A: '#ffd45c', X: '#ffd45c', P: '#ffd45c', d: '#3a3020' }];
const RUN_LEGS = [[2, 0, -2, 1], [1, 1, -1, 0], [0, 2, 0, 0], [-2, 0, 2, 1], [-1, 0, 1, 1], [0, 0, 0, 2]];
const ROBO_CACHE = {};
function buildRobot(ph, ab, pose, f) {
  const P = RB_PAL[ph]; const gr = newGrid(32, 36); const sx = 10, sy = 9;
  let bob = 0, lf = [0, 0], lb = [0, 0], swing = 0, armDy = 0;
  if (pose === 'idle') bob = f % 2;
  if (pose === 'run') { const L2 = RUN_LEGS[f % 6]; lf = [L2[0], L2[1]]; lb = [L2[2], L2[3]]; bob = (f % 3 === 1) ? 1 : 0; swing = -Math.sign(L2[0]); }
  if (pose === 'jump') { lf = [1, 3]; lb = [-1, 2]; armDy = -1; }
  if (pose === 'fall') { lf = [2, 0]; lb = [-1, 1]; armDy = -1; }
  if (pose === 'attack') { lf = [2, 0]; lb = [-1, 0]; }
  const two = ph >= 2 || ab.arm2;
  if (ph >= 4 || ab.thrusters) stamp(gr, RB.pack, P, sx - 4, sy + 6 + bob);
  if (two) stamp(gr, RB.arm, P, sx - 2 - swing, sy + 6 + bob + armDy, 0.28);
  stamp(gr, RB.leg, P, sx + lb[0], sy + 13 - lb[1], 0.25);
  stamp(gr, RB.leg, P, sx + 5 + lf[0], sy + 13 - lf[1]);
  stamp(gr, RB.torso, P, sx - 1, sy + 6 + bob);
  if (!two) stamp(gr, RB.stub, P, sx - 2, sy + 7 + bob);
  stamp(gr, RB.head, P, sx - 2, sy - 3 + bob);
  const ay = sy - 3 + bob;
  if (ph === 1) { gr[ay - 1][sx + 2] = P.A; gr[ay - 2][sx + 1] = P.A; gr[ay - 3][sx + 1] = P.X; }
  else if (ph === 5) { for (const ax of [sx + 1, sx + 5]) { gr[ay - 1][ax] = P.A; gr[ay - 2][ax] = P.A; } gr[ay - 3][sx + 1] = P.W; gr[ay - 3][sx + 5] = P.W; }
  else { gr[ay - 1][sx + 2] = P.A; gr[ay - 2][sx + 2] = P.A; gr[ay - 3][sx + 2] = P.X; }
  if (ph === 1) { for (const [x, y] of [[2, 2], [3, 8], [9, 1], [4, 0]]) gr[ay + y][sx - 2 + x] = '#7a3a1e'; gr[sy + 6 + bob + 2][sx + 7] = '#d8c8a0'; gr[sy + 6 + bob + 5][sx + 1] = '#d8c8a0'; gr[ay + 5][sx + 6] = '#3a2c2c'; gr[ay + 6][sx + 6] = '#5a3a3a'; }
  if (ph >= 3) stamp(gr, RB.pad, P, sx + 5, sy + 5 + bob);
  if (pose === 'attack') stamp(gr, RB.armH, P, sx + 8, sy + 9 + bob);
  else if (pose === 'grapple') stamp(gr, RB.armUp, P, sx + 7, sy - 1 + bob);
  else if (ab.cannon) stamp(gr, RB.cannon, P, sx + 8, sy + 6 + bob + armDy);
  else stamp(gr, RB.arm, P, sx + 8 + swing, sy + 6 + bob + armDy);
  return gridToCanvas(gr);
}
function robotFrame(ph, ab, pose, f) {
  const key = ph + '|' + (ab.arm2 ? 1 : 0) + (ab.cannon ? 1 : 0) + (ab.thrusters ? 1 : 0) + '|' + pose + '|' + f;
  let e = ROBO_CACHE[key]; if (!e) { const c = buildRobot(ph, ab, pose, f); e = ROBO_CACHE[key] = { r: c, l: flipped(c), wr: whiteOf(c), wl: null }; e.wl = flipped(e.wr); }
  return e;
}
function drawRobot(ctx, x, y, o) {
  const ab = o.ab || {}; let pose = o.pose || 'idle'; if (pose === 'shoot') pose = 'idle';
  const t = o.t || 0; let f = 0;
  if (pose === 'idle') f = Math.floor(t * 2) % 2; else if (pose === 'run') f = Math.floor(t * 12) % 6;
  const e = robotFrame(o.phase, ab, pose, f);
  const c = o.flash ? (o.face < 0 ? e.wl : e.wr) : (o.face < 0 ? e.l : e.r);
  // hitbox at (8,6) in a 28-wide canvas; mirrored -> hitbox at 28-18 = 10
  ctx.drawImage(c, Math.round(x - (o.face < 0 ? 12 : 10)), Math.round(y - 9));
  if (o.glide || (o.phase >= 4 && pose === 'jump')) { const fx = o.face < 0 ? x + 12 : x - 3; ctx.fillStyle = Math.random() < 0.5 ? '#ffcf5a' : '#ff8a2a'; ctx.fillRect(Math.round(fx), Math.round(y + 13), 2, 2 + (Math.random() * 3 | 0)); }
}
ART.drawRobotBig = function (ctx, cx, cy, scale, phase, t, ab) {
  const [c, x] = makeCanvas(34, 36); drawRobot(x, 12, 11, { face: 1, phase, t, pose: 'idle', ab: ab || {} });
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(cx - 17 * scale), Math.round(cy - 18 * scale), 34 * scale, 36 * scale);
};
ART.playerLight = function (ctx, p, cam) {
  if (p.dead) return; const col = Save.data.phase >= 5 ? '255,212,92' : '110,240,255';
  glowDot(ctx, p.cx - cam.x, p.cy - cam.y, 42, col, 0.18);
  const ex = p.face > 0 ? p.x + 7 : p.x + 2; glowDot(ctx, ex - cam.x, p.y + 3 - cam.y, 10, col, 0.6);
  glowDot(ctx, p.cx - cam.x, p.y + 13 - cam.y, 6, col, 0.4);
  if (p.gliding) glowDot(ctx, p.cx - cam.x - p.face * 6, p.y + 14 - cam.y, 12, '255,170,60', 0.6);
};

// ------------------------------------------------------------ enemies
const ESPR = {};
function initEnemySprites() {
  ESPR.spider = new SpriteSet([
    ['......hHHHHh......', '....hHLLLLLLHh....', '...hHLSSSSSSLHh...', '..hHHSSSSSSSSHrR..', '..hHHHHHHHHHHHrr..', '...MMMMMMMMMMMM...', '..M.M..M..M..M.M..', '.M..M..M..M..M..M.', 'M...M...M.M..M...M', '...M....M..M....M.'],
    ['......hHHHHh......', '....hHLLLLLLHh....', '...hHLSSSSSSLHh...', '..hHHSSSSSSSSHrR..', '..hHHHHHHHHHHHrr..', '...MMMMMMMMMMMM...', '...MM..M..M..MM...', '..M.M...MM...M.M..', '.M...M..MM..M...M.', 'M....M......M....M']],
    { H: '#4c525e', L: '#ff8a3a', S: '#d0561e', h: '#262a32', M: '#15181d', r: '#ff3a2a', R: '#ffd0a0' });
  ESPR.drone = new SpriteSet([
    ['PPPPPPP..PPPPPPP', '.......MM.......', '.......MM.......', '....hHHHHHHh....', '...hHLLLLLLHh...', '..hHLHHHHHHHHh..', '..HHVVVVVVVVHH..', '..HHVVVrRrVVHH..', '..HHVVVVVVVVHH..', '...hHHHHHHHHh...', '....MM.YY.MM....', '....M......M....', '...M........M...'],
    ['...PPPP..PPPP...', '.......MM.......', '.......MM.......', '....hHHHHHHh....', '...hHLLLLLLHh...', '..hHLHHHHHHHHh..', '..HHVVVVVVVVHH..', '..HHVVVrRrVVHH..', '..HHVVVVVVVVHH..', '...hHHHHHHHHh...', '....MM.YY.MM....', '....M......M....', '....M......M....']],
    { P: '#9fd8c8', M: '#2c343a', H: '#4a5660', h: '#2a3238', L: '#7a8a96', V: '#12161a', r: '#ff4a3a', R: '#ffd0c0', Y: '#e0a020' });
  const armA = ['......hBBBBBh.........', '.....hBllllllBh.......', '.....hBMMMMMMBh.......', '.....hBMMMrrMBh.......', '.....hBBBBBBBBh..sSS..', '...hbBBBBBBBBBBh.sSSS.', '..hBlllBBBBBBBBBhsSSSb', '..hBlBBBBBBBBBBBhsSSSb', '..hBBBYYYYYYBBBBhsSSSb', '..hBBBMMMMMMBBBBhsSSSb', '..hBBBBBBBBBBBBBhsSSSb', '..hbBBBBBBBBBBBBhsSSSb', '...hbbbbbbbbbbbh.sSSSb', '....MMMMMMMMMMM..sSSSb'];
  ESPR.armored = new SpriteSet([
    armA.concat(['....hBBh...hBBh..sSSSb', '....hBBh...hBBh..sSSSb', '....MMMM...MMMM..sSSSb', '....hBBh...hBBh...SSb.', '....hBBh...hBBh.......', '...MMMMMM.MMMMMM......']),
    armA.concat(['....hBBh...hBBh..sSSSb', '....hBBh...MMMM..sSSSb', '....MMMM...hBBh..sSSSb', '....hBBh...hBBh...SSb.', '...MMMMMM..hBBh.......', '..........MMMMMM......'])],
    { B: '#4c525e', b: '#30353f', l: '#ff8a3a', h: '#20242c', M: '#15181d', r: '#ff3a2a', Y: '#ffcf3a', S: '#8a929e', s: '#d8dee6' });
  const huntTop = ['....hHHHHh....', '...hHLLLLHh...', '...hHVVVrRh...', '...hHHHHHHh...', '....hMMMMh....', '..hBBBBBBBh...', '.hBlllBBBBBhKK', '.hBlBBBBBBBhK.', '.hBBBPPPBBBh..', '..hBBBBBBBh...', '...MMMMMMM....'];
  ESPR.hunter = new SpriteSet([
    huntTop.concat(['...hBh.hBh....', '...hBh..hBh...', '..hBh....hBh..', '..MM......MM..']),
    huntTop.concat(['...hBh.hBh....', '....hBhhBh....', '....hBBBh.....', '....MMMM......'])],
    { H: '#3a3a4a', h: '#1e1e28', L: '#6a6a84', V: '#120818', r: '#c84aff', R: '#f0c8ff', M: '#16161e', B: '#34344a', l: '#5e5e7a', P: '#c84aff', K: '#dcdcf0' });
  const titTop = ['...........hHHHHHHHHh...........', '..........hHLLLLLLLLHh..........', '..........hHVVVVVVVVHh..........', '..........hHVrRRRRrVHh..........', '..........hHVVVVVVVVHh..........', '...hhhh...hHHHHHHHHHHh...hhhh...', '..hLLLLhhhhHHHHHHHHHHhhhhLLLLh..', '..hLHHHHHHHHHHHHHHHHHHHHHHHHLh..', '..hHHHHHHHHHHHHHHHHHHHHHHHHHHh..', '.hMHHHHHHHHHHHHHHHHHHHHHHHHHHMh.', '.hMHHHHHHMMMMMMMMMMMMHHHHHHHHMh.', '.hMHHHHHHMMMOOOOOOMMMHHHHHHHHMh.', '.hMHHHHHHMMOOooooOOMMHHHHHHHHMh.', '.hMHHHHHHMMOOooooOOMMHHHHHHHHMh.', '.hMHHHHHHMMMOOOOOOMMMHHHHHHHHMh.', '.hMHHHHHHMMMMMMMMMMMMHHHHHHHHMh.', 'hLLhHHHHHHHHHHHHHHHHHHHHHHHhLLh.', 'hLLhHHHHHHHHHHHHHHHHHHHHHHHhLLh.', 'hHHh.hHHHHHHHHHHHHHHHHHHHh.hHHh.', 'hHHh..hhhhhhhhhhhhhhhhhhh..hHHh.', 'hHHh.....MMMMMMMMMMMMM.....hHHh.', 'MMMM.....hHHHh...hHHHh.....MMMM', 'MMMM.....hHHHh...hHHHh.....MMMM'];
  ESPR.titan = new SpriteSet([
    titTop.concat(['MMMM.....hHHHh...hHHHh.....MMMM', '.........MMMMM...MMMMM..........', '.........hHHHh...hHHHh..........', '.........hHHHh...hHHHh..........', '.........hHHHh...hHHHh..........', '........hHHHHHh.hHHHHHh.........', '........MMMMMMM.MMMMMMM.........']),
    titTop.concat(['MMMM.....hHHHh...MMMMM.....MMMM', '.........MMMMM...hHHHh..........', '.........hHHHh...hHHHh..........', '.........hHHHh..hHHHHHh.........', '.........hHHHh..MMMMMMM.........', '........hHHHHHh.................', '........MMMMMMM.................'])],
    { H: '#4c525e', h: '#262a32', L: '#ff8a3a', M: '#15181d', V: '#100808', r: '#ff3a2a', R: '#ffd0a0', O: '#ff6a2a', o: '#ffd06a' });
  ESPR.turret = new SpriteSet([['....hHHHHHHh....', '...hHLLLLLLHh...', '...hHHHHHHHHh...', '..hMMMMMMMMMMh..', '.hHHHHHHHHHHHHh.', '.hHYMYMYMYMYMHh.', 'hHHHHHHHHHHHHHHh', 'MMMMMMMMMMMMMMMM']],
    { H: '#4c525e', h: '#262a32', L: '#ff8a3a', M: '#15181d', Y: '#ffcf3a' });
}

function enemyFrame(e, speed) { return Math.floor(e.t * (speed || 8)) % 2; }
const _hp = (e, ctx, cam) => e.drawHp(ctx, cam);
Spider.prototype.draw = function (ctx, cam) { const s = ESPR.spider; s.draw(ctx, this.x - cam.x - 2, this.y - cam.y - 1, Math.abs(this.vx) > 5 ? enemyFrame(this, 14) : 0, this.face, this.flash > 0); };
Drone.prototype.draw = function (ctx, cam) { ESPR.drone.draw(ctx, this.x - cam.x - 2, this.y - cam.y - 2, enemyFrame(this, 18), this.face, this.flash > 0); _hp(this, ctx, cam); };
Armored.prototype.draw = function (ctx, cam) {
  const wob = this.state === 'windup' ? Math.round(Math.sin(this.t * 40)) : 0; const fr = Math.abs(this.vx) > 5 ? enemyFrame(this, 6) : 0;
  ESPR.armored.draw(ctx, this.x - cam.x - 3 + wob, this.y - cam.y - 1, fr, this.face, this.flash > 0);
  if (this.state === 'stunned') for (let i = 0; i < 3; i++) R_(ctx, this.x - cam.x + 10 + Math.cos(this.t * 6 + i * 2) * 8, this.y - cam.y - 4 + Math.sin(this.t * 6 + i * 2) * 2, 1, 1, '#ffe066');
  _hp(this, ctx, cam);
};
Hunter.prototype.draw = function (ctx, cam) { ESPR.hunter.draw(ctx, this.x - cam.x - 1, this.y - cam.y + 1, Math.abs(this.vx) > 20 ? enemyFrame(this, 12) : 0, this.face, this.flash > 0); _hp(this, ctx, cam); };
Titan.prototype.draw = function (ctx, cam) {
  const crouch = this.state === 'slam' && !this.jumped ? 2 : 0; ESPR.titan.draw(ctx, this.x - cam.x - 2, this.y - cam.y + crouch + 6, Math.abs(this.vx) > 5 ? enemyFrame(this, 4) : 0, this.face, this.flash > 0);
  const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); R_(ctx, x - 2, y - 7, this.w + 4, 3, '#200'); R_(ctx, x - 1, y - 6, Math.ceil((this.w + 2) * this.hp / this.maxHp), 1, '#ff8a3a');
};
const _turretDraw = Turret.prototype.draw;
Turret.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y); const c = this.ceil;
  const spr = c ? null : ESPR.turret; if (spr) spr.draw(ctx, x - 1, y + 5, 0, 1, this.flash > 0); else { ctx.save(); ctx.translate(x + 8, y + 5); ctx.scale(1, -1); ESPR.turret.draw(ctx, -9, -5, 0, 1, this.flash > 0); ctx.restore(); }
  const cx = x + 8, cy = c ? y + 8 : y + 6;
  ctx.strokeStyle = '#0b0f14'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(this.aim) * 10, cy + Math.sin(this.aim) * 10); ctx.stroke();
  ctx.strokeStyle = '#4c525e'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#0b0f14'; ctx.fillRect(cx - 3, cy - 3, 6, 6); ctx.fillStyle = '#56646e'; ctx.fillRect(cx - 2, cy - 2, 4, 4);
  R_(ctx, cx - 1, cy - 1, 2, 2, this.hacked ? '#6ff' : (this.burst > 0 ? '#ffd04a' : '#ff4a3a'));
  this.drawHp(ctx, cam);
};

// ------------------------------------------------------------ boss outline pass
const BOSS_BUF = makeCanvas(260, 260);
function outlined(ctx, cam, ent, drawFn, pad) {
  pad = pad || 20; const bw = Math.min(260, ent.w + pad * 2), bh = Math.min(260, ent.h + pad * 2); const [c, x] = BOSS_BUF;
  x.clearRect(0, 0, 260, 260); const fake = { x: ent.x - pad, y: ent.y - pad };
  drawFn({ x: Math.round(fake.x), y: Math.round(fake.y) }, x);
  // silhouette
  const [s, sx] = OUT_BUF; sx.clearRect(0, 0, 260, 260); sx.drawImage(c, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgb(8,10,16)'; sx.fillRect(0, 0, 260, 260); sx.globalCompositeOperation = 'source-over';
  const X = Math.round(fake.x - cam.x), Y = Math.round(fake.y - cam.y);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(s, X + dx, Y + dy);
  ctx.drawImage(c, X, Y);
}
const OUT_BUF = makeCanvas(260, 260);
for (const K of ['Compactor', 'Guardian', 'Cryo', 'Sentinel']) {
  const cls = { Compactor, Guardian, Cryo, Sentinel }[K]; const orig = cls.prototype.draw;
  cls.prototype.draw = function (ctx, cam) { if (this.beam) { return orig.call(this, ctx, cam); } outlined(ctx, cam, this, (c2, x2) => orig.call(this, x2, c2), 26); };
}

initEnemySprites();

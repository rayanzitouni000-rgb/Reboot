// ============================================================
// R-01, procedurally animated pixel robot: IK legs, swinging arms, lagging antenna,
// trailing scarf, blinking lens, squash & stretch. Drawn crisp at native resolution.
// ============================================================
const BOT_C = makeCanvas(48, 44), BOT_S = makeCanvas(48, 44), BOT_OX = 19, BOT_OY = 12;
const SCARF_COL = [null, ['#b0402c', '#6e2216'], ['#c8402a', '#86241a'], ['#e8a030', '#a86a1a'], ['#2ab8d8', '#16708a'], ['#ffd45c', '#c09020']];
function botState() { return { ant: 0, antV: 0, sc: [], runPh: 0, blink: 2, lastT: 0 }; }
const BOT_DEFAULT = botState();

function drawBot(x0, ctx, o) {
  const ph = Math.max(1, Math.min(5, o.phase || 1)), P = RB_PAL[ph], ab = o.ab || {}, t = o.t || 0, st = o.st || BOT_DEFAULT, p = o.p;
  const X = (v) => Math.round(BOT_OX + v), Y = (v) => Math.round(BOT_OY + v);
  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(X(x), Y(y), 1, 1); };
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X(x), Y(y), w, h); };
  const line = (ax, ay, bx, by, c, th) => { ctx.fillStyle = c; th = th || 2; const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1) * 2; for (let i = 0; i <= n; i++) { const u = i / n; ctx.fillRect(X(ax + (bx - ax) * u - (th - 1) / 2), Y(ay + (by - ay) * u - (th - 1) / 2), th, th); } };
  const ell = (cx, cy, rx, ry, c) => { ctx.fillStyle = c; for (let yy = Math.floor(-ry); yy <= Math.ceil(ry); yy++) { const k = 1 - (yy * yy) / (ry * ry); if (k < 0) continue; const w = rx * Math.sqrt(k); ctx.fillRect(X(cx - w + 0.5), Y(cy + yy), Math.max(1, Math.round(w * 2)), 1); } };
  // ---------------- pose solve ----------------
  const pose = o.pose || 'idle'; const vx = p ? p.vx : 0, vy = p ? p.vy : 0;
  let bob = 0, crouch = 0, lean = 0, tilt = 0, look = 0;
  let fF = [6.5, 20], fB = [3.5, 20];
  let aF = [0.15, 0.35], aB = [-0.1, 0.35]; // [shoulder angle, elbow bend]; 0 = down, + = forward
  let blade = null, flame = false, eyeCol = P.E;
  const dtA = Math.min(0.05, Math.max(0, t - st.lastT)); st.lastT = t;
  if (pose === 'idle') {
    const b = Math.sin(t * 2.4); bob = b > 0.35 ? 1 : 0; aF = [0.12 + b * 0.05, 0.4]; aB = [-0.08 - b * 0.05, 0.4]; look = Math.sin(t * 0.6) > 0.75 ? 1 : Math.sin(t * 0.6) < -0.85 ? -1 : 0;
  } else if (pose === 'run') {
    st.runPh += dtA * (6 + Math.min(1.6, Math.abs(vx) / 70) * 6); const f = st.runPh;
    fF = [5 + Math.sin(f) * 3.6, 20 - Math.max(0, Math.cos(f)) * 2.6]; fB = [5 + Math.sin(f + Math.PI) * 3.6, 20 - Math.max(0, Math.cos(f + Math.PI)) * 2.6];
    bob = Math.abs(Math.sin(f)) < 0.5 ? 1 : 0; lean = 1; aF = [-Math.sin(f) * 0.95, 0.9]; aB = [Math.sin(f) * 0.95, 0.9];
  } else if (pose === 'jump') { fF = [7.5, 17.5]; fB = [3, 18.8]; aF = [2.3, 0.2]; aB = [-0.9, 0.5]; bob = -1; }
  else if (pose === 'fall') { fF = [6.8, 20.3]; fB = [3.2, 19.6]; aF = [2.5 + Math.sin(t * 16) * 0.18, -0.2]; aB = [-2.3 + Math.sin(t * 16 + 1) * 0.18, 0.2]; }
  else if (pose === 'land') { crouch = 2; fF = [7.8, 20]; fB = [2.2, 20]; aF = [0.7, 0.6]; aB = [-0.5, 0.5]; }
  else if (pose === 'dash') { lean = 2; crouch = 1; fF = [8.5, 19.4]; fB = [0.5, 19.8]; aF = [-1.7, 0.3]; aB = [-1.9, 0.2]; flame = true; }
  else if (pose === 'wall') { fF = [8.4, 18.2]; fB = [5, 20.2]; aF = [2.7, 0.2]; aB = [1.2, 0.6]; lean = 1; }
  else if (pose === 'attack') {
    const k = p ? clamp(1 - p.atkT / 0.22, 0, 1) : 0.5; const e = 1 - Math.pow(1 - k, 3); const combo = p ? p.atkCombo : 0;
    fF = [8.3, 20]; fB = [2, 20]; aB = [-0.7, 0.4];
    if (combo === 1) { aF = [2.9 - e * 2.6, 0.1]; lean = 1; }        // downward slash
    else if (combo === 2) { aF = [Math.PI / 2, -0.05]; lean = 1 + Math.round(e * 2); crouch = 1; } // thrust
    else { aF = [0.2 + e * 2.7, 0.15]; }                              // rising slash
    blade = combo === 2 ? '#ffe27a' : '#cff8ff';
  } else if (pose === 'grapple') {
    let a = 2.4; if (p && p.rope) { const sx = p.cx + p.face * 2, sy = p.y + 9; a = Math.atan2((p.rope.x - sx) * p.face, p.rope.y - sy); }
    aF = [a, 0]; aB = [-0.6 + Math.sin(t * 8) * 0.2, 0.5]; fF = [6, 20.5]; fB = [4, 20];
  } else if (pose === 'glide') { aF = [1.95, -0.3]; aB = [-1.9, 0.3]; fF = [6, 19.8]; fB = [4.2, 19.2]; flame = true; }
  else if (pose === 'shoot') { aF = [Math.PI / 2, 0]; aB = [-0.4, 0.4]; }
  if (o.hurt && pose !== 'idle') { tilt = -1; lean -= 1; eyeCol = '#ff6a5a'; }
  else if (o.hurt) eyeCol = '#2a4a52';
  if (ab.cannon && p && (p.chargeT > 0 || p.shotCd > 0.05) && pose !== 'attack' && pose !== 'grapple') aF = [Math.PI / 2, 0];
  // blink
  st.blink -= dtA; let blink = false; if (st.blink < 0) { blink = true; if (st.blink < -0.12) st.blink = 2.5 + Math.random() * 3; }
  // antenna spring
  const target = clamp(-vx * 0.006 + vy * 0.0015, -0.9, 0.9) * (p ? p.face : 1); st.antV += ((target - st.ant) * 90 - st.antV * 9) * dtA; st.ant += st.antV * dtA;
  const two = ph >= 2 || ab.arm2, hy = 13 + bob + crouch, ty = 8 + bob + crouch, hcx = 5 + lean, hcy = 3 + bob + crouch * 0.5 + tilt;
  // ---------------- scarf (behind everything) ----------------
  const sf = Math.min(1, Math.abs(vx) / 110 + Math.abs(vy) / 320); const ax = 1 + lean * 0.5, ay = ty - 0.5;
  for (let i = 0; i < 6; i++) {
    const tgx = -(i + 1) * (0.7 + sf * 1.1), tgy = (i + 1) * (1.15 - sf * 0.9) - (vy > 60 ? (i + 1) * Math.min(1, vy / 300) * 1.1 : 0) + Math.sin(t * (4 + sf * 10) - i * 0.9) * (0.25 + sf * 0.6) * (i / 5);
    if (!st.sc[i]) st.sc[i] = [tgx, tgy]; const k = 0.5 - i * 0.06; st.sc[i][0] += (tgx - st.sc[i][0]) * k; st.sc[i][1] += (tgy - st.sc[i][1]) * k;
  }
  const SC = SCARF_COL[ph]; let prev = [ax, ay];
  for (let i = 0; i < 6; i++) { const q = [ax + st.sc[i][0], ay + st.sc[i][1]]; line(prev[0], prev[1], q[0], q[1], i % 2 ? SC[1] : SC[0], i < 4 ? 2 : 1); prev = q; }
  if (ph === 1) px(prev[0] - 1, prev[1] + 1, SC[1]);
  // ---------------- limbs helpers ----------------
  const arm = (sx, sy, a, b, col, colD, front) => {
    const ex = sx + Math.sin(a) * 3, ey = sy + Math.cos(a) * 3, hx = ex + Math.sin(a + b) * 3, hy2 = ey + Math.cos(a + b) * 3;
    line(sx, sy, ex, ey, colD); line(ex, ey, hx, hy2, col); px(ex, ey, P.M);
    if (front && ab.cannon) { const dx = Math.sin(a + b), dy = Math.cos(a + b); line(hx - dx, hy2 - dy, hx + dx * 3, hy2 + dy * 3, P.M, 3); line(hx, hy2, hx + dx * 3, hy2 + dy * 3, P.T, 1); px(hx + dx * 4, hy2 + dy * 4, P.C); }
    else { rect(hx - 1, hy2 - 0.5, 2, 2, P.M); px(hx - 1, hy2 - 0.5, P.l); }
    return [hx, hy2, a + b];
  };
  const leg = (hx2, hy3, f, col, colD) => {
    const L1 = 3.7, L2 = 3.7; let dx = f[0] - hx2, dy = f[1] - hy3; let d = Math.hypot(dx, dy); if (d > L1 + L2 - 0.01) { const s = (L1 + L2 - 0.01) / d; dx *= s; dy *= s; d = L1 + L2 - 0.01; }
    const mx = hx2 + dx / 2, my = hy3 + dy / 2; const h = Math.sqrt(Math.max(0, L1 * L1 - d * d / 4)); const nx = dy / d, ny = -dx / d; const kx = mx + nx * h * 1, ky = my + ny * h * 1;
    const fx = hx2 + dx, fy = hy3 + dy; line(hx2, hy3, kx, ky, colD); line(kx, ky, fx, fy - 1, col); px(kx, ky, P.M);
    rect(fx - 1, fy - 1, 4, 1, col); rect(fx - 1, fy, 4, 1, P.M); px(fx + 2, fy - 1, P.l);
  };
  // ---------------- back limbs ----------------
  if (ph >= 4 || ab.thrusters) { rect(-1 + lean * 0.5, ty + 1, 3, 5, P.K); rect(-1 + lean * 0.5, ty + 1, 1, 5, shade(P.K, 0.25)); rect(-1 + lean * 0.5, ty + 6, 3, 1, P.M); if (flame || pose === 'jump') { const fl = 2 + (Math.random() * 3 | 0); rect(-0.5 + lean * 0.5, ty + 7, 2, fl, Math.random() < 0.5 ? '#ffcf5a' : '#ff8a2a'); } }
  leg(4, hy, fB, P.b, shade(P.b, -0.15));
  if (two) arm(2.5 + lean * 0.6, ty + 1.5, aB[0], aB[1], P.b, shade(P.b, -0.15), false);
  else { rect(1.5 + lean * 0.6, ty + 1, 2, 2, P.M); if (Math.sin(t * 23) > 0.85) px(1 + lean * 0.6, ty + 3, P.X); }
  // ---------------- torso ----------------
  const tx0 = 1 + lean * 0.6; rect(tx0 + 1, ty, 7, 7, P.B); rect(tx0, ty + 1, 9, 5, P.B); rect(tx0, ty + 1, 1, 5, P.l); rect(tx0 + 1, ty, 6, 1, P.l); rect(tx0 + 8, ty + 1, 1, 5, P.b); rect(tx0 + 1, ty + 6, 7, 1, P.b);
  rect(tx0 + 1, ty + 5, 7, 1, P.M); rect(tx0 + 5, ty + 2, 2, 2, P.C); px(tx0 + 5, ty + 2, P.W); px(tx0 + 2, ty + 2, P.b); px(tx0 + 2, ty + 3, P.b);
  if (ph === 1) { px(tx0 + 3, ty + 4, '#7a3a1e'); px(tx0 + 7, ty + 1, '#7a3a1e'); px(tx0 + 1, ty + 3, P.P); }
  if (ph >= 3) { rect(tx0 + 5, ty - 1, 4, 2, P.T); px(tx0 + 5, ty - 1, P.L); }
  rect(4 + lean * 0.8, ty - 1, 2, 1, P.M);
  // ---------------- head ----------------
  ell(hcx, hcy, 5.6, 4.6, P.h); ell(hcx - 0.4, hcy - 0.4, 5, 4, P.H);
  rect(hcx - 3, hcy - 4, 3, 1, P.L); rect(hcx - 4, hcy - 3, 1, 2, P.L); px(hcx - 2, hcy - 3, P.W);
  ell(hcx + 2.4, hcy + 0.6, 3.1, 2.7, P.V); rect(hcx - 3, hcy + 4, 6, 1, P.d);
  rect(hcx - 3, hcy, 2, 2, P.M); px(hcx - 3, hcy, P.P);
  const ex = hcx + 2.8 + look * 0.6, ey = hcy + 0.6;
  if (blink && !o.hurt) rect(ex - 1.5, ey, 3, 1, eyeCol);
  else { ell(ex, ey, 1.7, 1.7, P.e); ell(ex, ey, 1.1, 1.1, eyeCol); px(ex - 1, ey - 1, P.W); }
  if (ph === 1) { px(hcx + 4, hcy - 1, '#3a2c2c'); px(hcx + 3, hcy, '#3a2c2c'); px(hcx + 4, hcy + 2, '#5a3a3a'); px(hcx - 1, hcy - 2, '#7a3a1e'); px(hcx - 4, hcy + 1, '#7a3a1e'); }
  // antenna
  const abx = hcx - 1, aby = hcy - 4.5; const tipx = abx + Math.sin(st.ant + (ph === 1 ? -0.5 : 0)) * 4, tipy = aby - Math.cos(st.ant) * 4;
  line(abx, aby, tipx, tipy, P.A, 1); rect(tipx - 0.5, tipy - 1, 2, 2, P.X);
  if (ph === 5) { ctx.strokeStyle = P.T; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X(hcx) + 0.5, Y(hcy - 7) + 0.5, 4, 1.2, 0, 0, Math.PI * 2); ctx.stroke(); }
  // ---------------- front limbs ----------------
  leg(6, hy, fF, P.B, P.b);
  const hand = arm(7 + lean * 0.6, ty + 1.5, aF[0], aF[1], P.B, P.b, true);
  if (blade) { const dx = Math.sin(hand[2]), dy = Math.cos(hand[2]); const L3 = Save.data.abilities.arm2 ? 9 : 7; line(hand[0] + dx, hand[1] + dy, hand[0] + dx * L3, hand[1] + dy * L3, blade, 2); line(hand[0] + dx, hand[1] + dy, hand[0] + dx * (L3 - 1), hand[1] + dy * (L3 - 1), '#ffffff', 1); }
  return { eye: [ex, ey], tip: [tipx, tipy], hand };
}

function botPose(p) {
  if (p.rope) return 'grapple'; if (p.atkT > 0) return 'attack'; if (p.dashT > 0) return 'dash'; if (p.gliding) return 'glide';
  if (p.wallDir && !p.ground) return 'wall';
  if (!p.ground) return p.vy < 0 ? 'jump' : 'fall';
  if (p.landT > 0) return 'land'; if (Math.abs(p.vx) > 15) return 'run'; return 'idle';
}
// renders into BOT_C, outlines, then blits; returns joint info (canvas space)
function renderBot(ctx, x, y, o) {
  const [c, cx] = BOT_C, [s, sx] = BOT_S; cx.clearRect(0, 0, 48, 44);
  const info = drawBot(c, cx, o);
  sx.clearRect(0, 0, 48, 44); sx.globalCompositeOperation = 'source-over'; sx.drawImage(c, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = o.flash ? '#ffffff' : 'rgb(8,10,16)'; sx.fillRect(0, 0, 48, 44); sx.globalCompositeOperation = 'source-over';
  const face = o.face < 0 ? -1 : 1; const dx = Math.round(x - BOT_OX), dy = Math.round(y - BOT_OY);
  ctx.save(); if (face < 0) { ctx.translate(dx * 2 + 48, 0); ctx.scale(-1, 1); }
  if (o.flash) ctx.drawImage(s, dx, dy);
  else { for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(s, dx + ox, dy + oy); ctx.drawImage(c, dx, dy); }
  ctx.restore();
  return info;
}
// compatibility: old callers (menus, intro, ending, trails)
drawRobot = function (ctx, x, y, o) { return renderBot(ctx, x, y, Object.assign({ pose: 'idle' }, o, { pose: o.pose === 'shoot' ? 'shoot' : (o.pose || 'idle') })); };
ART.drawRobotBig = function (ctx, cx, cy, scale, phase, t, ab) {
  const [c, x] = makeCanvas(48, 44); renderBot(x, BOT_OX, BOT_OY, { face: 1, phase, t, pose: 'idle', ab: ab || {} });
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 10, 1, 28, 34, Math.round(cx - 14 * scale), Math.round(cy - 17 * scale), 28 * scale, 34 * scale);
};
const PLAYER_BOT = botState();
ART.drawPlayer = function (ctx, p, cam) {
  if (p.dead) return;
  if (p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0 && !p.dashT) return;
  const ab = Save.data.abilities; const pose = botPose(p);
  const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
  // contact shadow
  if (p.ground) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x - 1, y + 20, 12, 1); ctx.fillRect(x + 1, y + 21, 8, 1); }
  for (const tr of p.trail) { ctx.globalAlpha = tr.a * 0.55; renderBot(ctx, Math.round(tr.x - cam.x), Math.round(tr.y - cam.y), { face: tr.f, phase: Save.data.phase, t: 0, pose: 'dash', flash: true, ab, st: botState() }); }
  ctx.globalAlpha = 1;
  if (p.rope) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.cx - cam.x + p.face * 4, p.y + 6 - cam.y); ctx.lineTo(p.rope.x - cam.x, p.rope.y - cam.y); ctx.stroke(); }
  const sq = p.squash; ctx.save();
  if (sq) { const sx = 1 + sq * 0.15, sy = 1 - sq * 0.15; ctx.translate(x + 5, y + 20); ctx.scale(sx, sy); ctx.translate(-x - 5, -y - 20); }
  p._bot = renderBot(ctx, x, y, { face: p.face, phase: Save.data.phase, t: p.anim, pose, flash: p.hurtT > 0 && Math.floor(p.hurtT * 30) % 2 === 0, ab, hurt: p.hurtT > 0, st: PLAYER_BOT, p });
  ctx.restore();
  if (p.wallDir && !p.ground && Math.random() < 0.5) Parts.add({ x: p.cx + p.wallDir * 6, y: p.y + 6, vx: 0, vy: 20, life: 0.2, max: 0.2, col: '#ffcf8a', g: 0, size: 1, glow: true });
  if (p.atkT > 0) { // motion smear arc
    const k = 1 - p.atkT / 0.22; const r = (ab.arm2 ? 17 : 14); const cx = p.cx - cam.x + p.face * 2, cy = p.y + 10 - cam.y;
    ctx.globalAlpha = (1 - k) * 0.55; ctx.strokeStyle = p.atkCombo === 2 ? '#ffe27a' : '#cff8ff'; ctx.lineWidth = 3; ctx.beginPath();
    if (p.atkCombo === 2) { ctx.moveTo(cx + p.face * 4, cy); ctx.lineTo(cx + p.face * (r + 6), cy); }
    else { const up = p.atkCombo === 1; const a0 = -1.3, a1 = 1.1; const s0 = up ? a0 : a1, s1 = up ? a0 + (a1 - a0) * k : a1 - (a1 - a0) * k; const A = (a) => p.face > 0 ? a : Math.PI - a; ctx.arc(cx, cy, r, Math.min(A(s0), A(s1)), Math.max(A(s0), A(s1))); }
    ctx.stroke(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
  if (p.shield) { ctx.strokeStyle = 'rgba(120,230,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); const cx = p.cx - cam.x, cy = p.cy - cam.y; ctx.arc(cx, cy, 14, p.face > 0 ? -1.2 : Math.PI - 1.2, p.face > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke(); ctx.lineWidth = 1; }
  if (p.chargeT > 0.9 && ab.cannon) { ctx.strokeStyle = 'rgba(180,255,255,' + (0.5 + Math.sin(p.anim * 30) * 0.4) + ')'; ctx.beginPath(); ctx.arc(p.cx - cam.x, p.cy - cam.y, 16, 0, Math.PI * 2); ctx.stroke(); }
  if (p.repairT > 0) { ctx.strokeStyle = '#7fffa0'; ctx.beginPath(); ctx.arc(p.cx - cam.x, p.cy - cam.y, 14, -Math.PI / 2, -Math.PI / 2 + (1 - p.repairT / 0.7) * Math.PI * 2); ctx.stroke(); }
};
ART.playerLight = function (ctx, p, cam) {
  if (p.dead) return; const col = Save.data.phase >= 5 ? '255,212,92' : '110,240,255'; const b = p._bot; const f = p.face;
  glowDot(ctx, p.cx - cam.x, p.cy - cam.y, 34, col, 0.07);
  if (b) { const ex = p.x + 5 + (b.eye[0] - 5) * f, ey = p.y + b.eye[1]; glowDot(ctx, ex - cam.x, ey - cam.y, 7, col, 0.5); const tx = p.x + 5 + (b.tip[0] - 5) * f, ty2 = p.y + b.tip[1]; glowDot(ctx, tx - cam.x, ty2 - cam.y, 5, Save.data.phase === 1 ? '255,110,70' : col, 0.6); if (p.atkT > 0) glowDot(ctx, p.x + 5 + (b.hand[0] - 5) * f - cam.x, p.y + b.hand[1] - cam.y, 14, '200,250,255', 0.4); }
  glowDot(ctx, p.cx - cam.x + f, p.y + 10 - cam.y, 4, col, 0.3);
  if (p.gliding || p.dashT > 0) glowDot(ctx, p.cx - cam.x - f * 6, p.y + 16 - cam.y, 12, '255,170,60', 0.6);
};

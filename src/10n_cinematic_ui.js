// ============================================================
// Cinematic interface: dark screens, a big armoured robot drawn in vectors on the title,
// metal title with a red glow framed by thin red rules, menus in spaced capitals with a red
// bar and a red band on the selected line. Every menu screen gets the same dark grade.
// ============================================================
const CINE = { red: '#ff3b2a', redA: '226,58,42', ink: '#c4c7cc', embers: [] };

// ---------- menus ----------
// same buttons as the Chronicles of Odessa menu (Jeu2dsrl): Rajdhani 600 in capitals,
// 0.12em spacing (0.16em when chosen), grey-white text with a soft drop shadow, a 3 px red bar
// with a glow that grows from the middle, and a faint red band fading out at 80 %
Menu.draw = function (m, x, y, o) {
  o = o || {}; const lh = o.lh || 16, size = o.size || 9, w = o.w || 150, left = o.align === 'left'; m.rects = [];
  m.anim = m.anim || [];
  m.items.forEach((it, i) => {
    const yy = y + i * lh, sel = i === m.idx;
    if (it.skip) { m.rects.push(null); return; }
    const k = m.anim[i] = clamp((m.anim[i] || 0) + (sel ? 0.22 : -0.22), 0, 1);
    const label = String(it.label instanceof Function ? it.label() : it.label).toUpperCase();
    UI.spacing = size * (0.12 + 0.04 * k); const tw = UI.width(label, size, 600);
    const r = { x: left ? x - 8 : x - Math.max(w, tw + 40) / 2, y: yy - lh / 2 + 1, w: left ? Math.max(w, tw + 30) : Math.max(w, tw + 40), h: lh - 2 }; m.rects.push(r);
    if (k > 0) {
      const gr = vctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
      gr.addColorStop(0, 'rgba(255,58,36,' + (0.18 * k) + ')'); gr.addColorStop(0.8, 'rgba(255,58,36,0)');
      vctx.fillStyle = gr; vctx.fillRect(r.x, r.y, r.w, r.h);
      const bh = r.h * 0.64 * k; vctx.save(); vctx.shadowColor = '#ff3a24'; vctx.shadowBlur = 5;
      vctx.fillStyle = '#ff3a24'; vctx.fillRect(r.x, yy + 0.5 - bh / 2, 1.5, bh); vctx.restore();
    }
    const tx = left ? x : x + 6 * 0;
    vctx.save(); vctx.shadowColor = 'rgba(0,0,0,0.85)'; vctx.shadowBlur = 3; vctx.shadowOffsetY = 1;
    UI.text(label, left ? tx : r.x + 11 + (r.w - 11) / 2 - 5, yy + 0.5, size, it.disabled ? 'rgba(236,238,240,0.3)' : sel ? '#ffffff' : (it.col || 'rgba(236,238,240,0.72)'), left ? 'left' : 'center', 600, false);
    vctx.restore(); UI.spacing = 0;
  });
};
// ---------- the dark grade on every menu screen ----------
const _backdropC = backdrop;
backdrop = function (wi, t, dim) {
  _backdropC(wi, t, dim);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(6,7,10,0.55)'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W * 0.6, H * 0.45, 40, W * 0.6, H * 0.45, W * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.7)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
};

// ---------- the armoured robot of the title screen (vector art, drawn for REBOOT) ----------
function bustPoly(pts, fill, stroke, lw) {
  const c = vctx; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 0.6; c.stroke(); }
}
function plate(pts, light) {           // metal plate lit from the upper right
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const gr = vctx.createLinearGradient(x1, y0, x0, y1);
  const k = light == null ? 1 : light;
  gr.addColorStop(0, 'rgb(' + Math.round(128 * k) + ',' + Math.round(132 * k) + ',' + Math.round(140 * k) + ')');
  gr.addColorStop(0.45, 'rgb(' + Math.round(52 * k) + ',' + Math.round(55 * k) + ',' + Math.round(61 * k) + ')');
  gr.addColorStop(1, '#0d0e12');
  bustPoly(pts, gr, 'rgba(0,0,0,0.85)', 0.7);
  // rim light on the edges that face the light
  vctx.strokeStyle = 'rgba(235,240,248,' + (0.35 * k) + ')'; vctx.lineWidth = 0.6; vctx.beginPath();
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const nx = b[1] - a[1], ny = a[0] - b[0]; if (nx > 0 && ny < 0.5 * Math.abs(nx) + 1) { vctx.moveTo(a[0], a[1]); vctx.lineTo(b[0], b[1]); } }
  vctx.stroke();
}
const mir = (cx, pts) => pts.map(([x, y]) => [2 * cx - x, y]);
function drawBust(t) {
  const c = vctx, cx = 330, breathe = Math.sin(t * 1.1) * 1.2, pulse = 0.65 + 0.35 * Math.sin(t * 2.3);
  c.save(); c.translate(0, breathe);
  // back light
  let gr = c.createRadialGradient(cx + 40, 90, 10, cx + 40, 90, 230); gr.addColorStop(0, 'rgba(90,96,110,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(0, -10, W, H + 20);
  // pauldrons
  const pl = [[cx - 175, 290], [cx - 182, 214], [cx - 150, 168], [cx - 96, 160], [cx - 70, 196], [cx - 74, 290]];
  plate(pl, 0.75); plate(mir(cx, pl), 1.15);
  const pl2 = [[cx - 150, 168], [cx - 132, 132], [cx - 98, 126], [cx - 96, 160]];
  plate(pl2, 0.7); plate(mir(cx, pl2), 1.1);
  // collar and chest
  plate([[cx - 80, 290], [cx - 72, 210], [cx - 40, 186], [cx + 40, 186], [cx + 72, 210], [cx + 80, 290]], 0.95);
  plate([[cx - 30, 200], [cx, 192], [cx + 30, 200], [cx + 22, 260], [cx, 270], [cx - 22, 260]], 1.05);
  // neck rings
  for (let i = 0; i < 4; i++) bustPoly([[cx - 22 + i, 150 + i * 9], [cx + 22 - i, 150 + i * 9], [cx + 24 - i, 157 + i * 9], [cx - 24 + i, 157 + i * 9]], i % 2 ? '#1b1d22' : '#2a2d33', 'rgba(0,0,0,0.9)', 0.5);
  // helmet fins
  const fin = [[cx - 40, 92], [cx - 78, 60], [cx - 70, 104], [cx - 44, 132]];
  plate(fin, 0.6); plate(mir(cx, fin), 1.05);
  const fin2 = [[cx - 34, 58], [cx - 52, 22], [cx - 40, 18], [cx - 22, 40]];
  plate(fin2, 0.6); plate(mir(cx, fin2), 1.05);
  // helmet shell
  plate([[cx - 38, 150], [cx - 46, 96], [cx - 36, 52], [cx - 14, 30], [cx, 24], [cx + 14, 30], [cx + 36, 52], [cx + 46, 96], [cx + 38, 150], [cx + 18, 166], [cx - 18, 166]], 0.9);
  // face plate (darker, with a ridge)
  bustPoly([[cx - 22, 62], [cx, 46], [cx + 22, 62], [cx + 18, 140], [cx, 158], [cx - 18, 140]], '#16181d', 'rgba(0,0,0,0.9)', 0.7);
  bustPoly([[cx - 1.2, 48], [cx + 1.2, 48], [cx + 1.2, 156], [cx - 1.2, 156]], 'rgba(150,156,168,0.35)');
  // visor slit
  c.save(); c.shadowColor = 'rgba(255,70,40,0.9)'; c.shadowBlur = 8 * pulse;
  bustPoly([[cx - 19, 84], [cx - 3, 90], [cx + 3, 90], [cx + 19, 84], [cx + 18, 87], [cx + 3, 93], [cx - 3, 93], [cx - 18, 87]], 'rgba(255,90,50,' + (0.75 + 0.25 * pulse) + ')');
  // glowing cracks through the face and the chest
  c.strokeStyle = 'rgba(255,110,50,' + (0.55 + 0.4 * pulse) + ')'; c.lineWidth = 0.9; c.lineJoin = 'round';
  for (const path of [[[cx - 2, 94], [cx - 6, 104], [cx - 3, 112], [cx - 9, 122], [cx - 6, 134]], [[cx + 3, 94], [cx + 8, 106], [cx + 5, 116], [cx + 11, 128]], [[cx - 6, 104], [cx - 14, 108], [cx - 16, 118]], [[cx, 196], [cx - 4, 210], [cx + 3, 222], [cx - 2, 238], [cx + 4, 252]], [[cx + 3, 222], [cx + 14, 228], [cx + 18, 240]]]) {
    c.beginPath(); path.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  }
  c.restore();
  // seams and bolts
  c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(cx - 70, 236); c.lineTo(cx - 30, 240); c.moveTo(cx + 70, 236); c.lineTo(cx + 30, 240); c.stroke();
  for (const [bx, by] of [[cx - 58, 222], [cx + 58, 222], [cx - 140, 200], [cx + 140, 200]]) { c.fillStyle = '#0a0b0e'; c.beginPath(); c.arc(bx, by, 2, 0, 7); c.fill(); c.fillStyle = 'rgba(200,205,215,0.5)'; c.beginPath(); c.arc(bx + 0.5, by - 0.5, 0.8, 0, 7); c.fill(); }
  c.restore();
  // embers drifting up
  if (CINE.embers.length < 40 && Math.random() < 0.3) CINE.embers.push({ x: cx + rnd(-160, 160), y: H + 4, vy: rnd(8, 22), vx: rnd(-4, 4), a: rnd(0.3, 0.9), t: 0 });
  for (const e of CINE.embers) { e.t += 1 / 60; e.x += e.vx / 60; e.y -= e.vy / 60; c.fillStyle = 'rgba(255,' + (90 + (e.t * 30 | 0) % 60) + ',40,' + (e.a * Math.max(0, 1 - e.t / 9)) + ')'; c.fillRect(e.x, e.y, 0.9, 0.9); }
  CINE.embers = CINE.embers.filter(e => e.t < 9 && e.y > -4);
}
function cineTitle(x, y, text, sub) {
  const c = vctx;
  c.fillStyle = 'rgba(' + CINE.redA + ',0.9)'; c.fillRect(x - 4, y - 26, 190, 0.7); c.fillRect(x - 4, y + 26, 190, 0.7);
  UI.spacing = 3; UI.font(30, 'title'); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.save(); c.shadowColor = 'rgba(255,50,30,0.85)'; c.shadowBlur = 10; c.fillStyle = 'rgba(120,20,14,0.9)'; c.fillText(text, x, y - 2); c.restore();
  const gr = c.createLinearGradient(0, y - 14, 0, y + 12); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#c9ccd2'); gr.addColorStop(0.55, '#8d9199'); gr.addColorStop(1, '#e6e8ec');
  c.fillStyle = gr; c.fillText(text, x, y - 2);
  UI.spacing = 3.2; UI.text(sub, x + 2, y + 18, 7.5, '#ff5a44', 'left', 700, false); UI.spacing = 0;
}
SCENES.title.draw = function () {
  const t = Scenes.t;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#07080b'; g.fillRect(0, 0, W, H);
  blit(); UI.begin();
  const c = vctx;
  let gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d0f14'); gr.addColorStop(1, '#050608'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  drawBust(t);
  // left shade so the menu reads, and a vignette
  gr = c.createLinearGradient(0, 0, W * 0.6, 0); gr.addColorStop(0, 'rgba(4,5,7,0.92)'); gr.addColorStop(0.55, 'rgba(4,5,7,0.55)'); gr.addColorStop(1, 'rgba(4,5,7,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  gr = c.createRadialGradient(W * 0.62, H * 0.5, 80, W * 0.62, H * 0.5, W * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.65)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  const gl = Math.sin(t * 13) > 0.985 ? rnd(-1.5, 1.5) : 0;
  cineTitle(24 + gl, 44, 'REBOOT', L({ fr: 'LE DERNIER ROBOT', en: 'THE LAST ROBOT' }));
  Menu.draw(this.m, 30, 128, { align: 'left', w: 150, lh: 19, size: 10 });
  UI.spacing = 1; UI.text(L({ fr: 'ENTRÉE : JOUER', en: 'ENTER: PLAY' }), 30, H - 10, 6, 'rgba(236,238,240,0.5)', 'left', 600); UI.spacing = 0;
  UI.text((CONFIG.full ? '' : 'DEMO · ') + 'gamesffun · v1.0', W - 6, H - 6, 6, 'rgba(180,184,192,0.45)', 'right');
  if (this.confirm) { UI.panel(130, 90, 220, 90, 'rgba(8,9,12,0.96)', 'rgba(' + CINE.redA + ',0.7)', 5); UI.text(T('confirmNew'), W / 2, 112, 9, '#fff', 'center', 700); Menu.draw(this.confirm, W / 2, 140, { w: 120 }); }
  UI.end();
};

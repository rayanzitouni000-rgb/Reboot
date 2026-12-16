// ============================================================
// richer props: crates, chests, checkpoint beacons, exit gates, memory fragments,
// plus enemy polish (contact shadows, glowing eyes, idle motion)
// ============================================================
const OSPR = {};
(function () {
  OSPR.crate = spriteFrom([
    'MMMMMMMMMMMM', 'MLlllllllllM', 'MlWWWWWWWWbM', 'MlWwwwwwwwbM', 'MlWwSSwwwwbM', 'MMMMMMMMMMMM', 'MlWwwwwwwwbM', 'MlWwwwSSwwbM', 'MlWwwwwwwwbM', 'MlbbbbbbbbbM', 'MMMMMMMMMMMM'
  ], { M: '#3a2a20', L: '#c8a070', l: '#a07a52', W: '#8a6644', w: '#76563a', b: '#54402e', S: '#d0c8b0' });
  OSPR.chest = spriteFrom([
    '..MMMMMMMMMMMM..', '.MLLLLLLLLLLLLM.', 'MLHHHHHHHHHHHHbM', 'MHHHHHGGGGHHHHbM', 'MMMMMMGYYGMMMMMM', 'MKkkkkGYYGkkkkKM', 'MkBBBBGGGGBBBBkM', 'MkBBBBBBBBBBBBkM', 'MkBBBBBBBBBBBBkM', 'MKkkkkkkkkkkkkKM', 'MMMMMMMMMMMMMMMM'
  ], { M: '#16181e', L: '#8a96a8', H: '#5a6476', b: '#3a4252', G: '#c89a3a', Y: '#ffe27a', K: '#c89a3a', k: '#3a4252', B: '#2a303c' });
  OSPR.chestOpen = spriteFrom([
    '.MMMMMMMMMMMMMM.', 'MHHHHHHHHHHHHHHM', '.MMMMMMMMMMMMMM.', '................', 'MMMMMMMMMMMMMMMM', 'MKYYYYYYYYYYYYKM', 'MkBBBBGGGGBBBBkM', 'MkBBBBBBBBBBBBkM', 'MkBBBBBBBBBBBBkM', 'MKkkkkkkkkkkkkKM', 'MMMMMMMMMMMMMMMM'
  ], { M: '#16181e', H: '#5a6476', G: '#c89a3a', Y: '#ffe27a', K: '#c89a3a', k: '#3a4252', B: '#2a303c' });
  OSPR.beacon = spriteFrom([
    '...MMMMMM...', '..MLLLLLLM..', '..MGGGGGGM..', '..MGggggGM..', '..MGGGGGGM..', '...MHHHHM...', '....MHHM....', '...MTTTTM...', '....MHHM....', '....MHHM....', '....MHHM....', '...MTTTTM...', '....MHHM....', '....MHHM....', '....MHHM....', '....MHHM....', '...MTTTTM...', '....MHHM....', '....MHHM....', '....MHHM....', '...MHHHHM...', '..MHLLLLHM..', '.MHHHHHHHHM.', 'MLHHHHHHHHbM', 'MMMMMMMMMMMM'
  ], { M: '#12151a', L: '#8a96a8', H: '#4a5262', b: '#2a303a', G: '#2a3a44', g: '#1a2630', T: '#6a7486' });
  OSPR.gate = spriteFrom([
    '.......MMMMMMMMMM.......', '.....MMLLLLLLLLLLMM.....', '...MMLHHHHHHHHHHHHLMM...', '..MLHHHMMMMMMMMMMHHHLM..', '.MLHHMM..........MMHHLM.', '.MHHM..............MHHM.', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MLHM................MHLM', 'MHHM................MHHM', 'MHHM................MHHM', 'MHHM................MHHM', 'MMHHMMMMMMMMMMMMMMMMHHMM', 'MLLLLLLLLLLLLLLLLLLLLLLM', 'MbbbbbbbbbbbbbbbbbbbbbbM', 'MMMMMMMMMMMMMMMMMMMMMMMM'
  ], { M: '#12151a', L: '#8e9cb0', H: '#525c70', b: '#2e3442' });
})();
Crate.prototype.draw = function (ctx, cam) { const x = Math.round(this.x - cam.x) - 1, y = Math.round(this.y - cam.y) - 1; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 1, y + 13, 12, 1); ctx.drawImage(OSPR.crate, x, y); };
Chest.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x) - 1, y = Math.round(this.y - cam.y) - 1;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 1, y + 13, 16, 1);
  ctx.drawImage(this.opened ? OSPR.chestOpen : OSPR.chest, x, y);
  if (!this.opened) { if (Math.sin(this.t * 3) > 0.6) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 8, y + 6, 1, 1); } }
  if (!this.opened && dist(G.player.cx, G.player.cy, this.cx, this.cy) < 28) G.prompt = { x: this.cx, y: this.y - 6, text: Input.label('interact') + ' · ' + T('open') };
};
Chest.prototype.light = function (ctx, cam) { const x = this.cx - cam.x, y = this.y - cam.y; if (!this.opened) glowDot(ctx, x, y + 6, 12, '255,200,80', 0.35); else { const g2 = ctx.createLinearGradient(0, y + 4, 0, y - 30); g2.addColorStop(0, 'rgba(255,220,120,0.25)'); g2.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g2; ctx.fillRect(x - 6, y - 30, 12, 34); } };
Checkpoint.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y) + 3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 1, y + 25, 14, 1);
  ctx.drawImage(OSPR.beacon, x - 1, y - 1);
  const col = this.on ? '#6ff0ff' : '#ff8a4a'; const k = Math.floor(this.t * (this.on ? 6 : 2)) % 6;
  ctx.fillStyle = col; ctx.fillRect(x + 3, y + 2, 6, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3 + k, y + 2, 1, 2);
  if (this.on) { ctx.fillStyle = 'rgba(110,240,255,0.5)'; for (let i = 0; i < 3; i++) { const yy = y + 24 - ((this.t * 14 + i * 8) % 22); ctx.fillRect(x + 2, yy | 0, 1, 1); ctx.fillRect(x + 9, (yy + 4) | 0, 1, 1); } }
};
Checkpoint.prototype.light = function (ctx, cam) { const cx = this.cx - cam.x, cy = this.y + 6 - cam.y; glowDot(ctx, cx, cy, this.on ? 34 : 14, this.on ? '110,240,255' : '255,140,70', this.on ? 0.55 : 0.35); if (this.on) { ctx.fillStyle = 'rgba(110,240,255,0.06)'; ctx.beginPath(); ctx.moveTo(cx - 2, cy); ctx.lineTo(cx + 2, cy); ctx.lineTo(cx + 9, cy + 26); ctx.lineTo(cx - 9, cy + 26); ctx.fill(); } };
Exit.prototype.draw = function (ctx, cam) {
  if (this.hidden) return; const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
  const pulse = 0.35 + Math.sin(this.t * 3) * 0.12;
  ctx.fillStyle = '#06121a'; ctx.fillRect(x + 4, y + 4, 16, 25);
  ctx.fillStyle = 'rgba(110,240,255,' + pulse + ')'; ctx.fillRect(x + 4, y + 4, 16, 25);
  for (let i = 0; i < 6; i++) { const yy = y + 29 - ((this.t * 26 + i * 5) % 25); ctx.fillStyle = 'rgba(220,255,255,0.75)'; ctx.fillRect(x + 6 + (i * 5) % 13, yy | 0, 1, 2); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 4, y + 4 + ((this.t * 20) % 25 | 0), 16, 1);
  ctx.drawImage(OSPR.gate, x - 1, y - 2);
  ctx.fillStyle = '#6ff0ff'; ctx.fillRect(x + 9, y - 1, 6, 1); for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.floor(this.t * 4) % 3 === i ? '#ffffff' : '#2a8aa0'; ctx.fillRect(x + 1, y + 10 + i * 6, 1, 2); ctx.fillRect(x + 22, y + 10 + i * 6, 1, 2); }
};
Fragment.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y + Math.sin(this.t * 2.5) * 2);
  ctx.globalAlpha = this.got ? 0.35 : 1; const lk = this.locked() && !this.got; const c1 = lk ? '#ff9a5a' : '#6ff0ff', c2 = lk ? '#a04a2a' : '#1a8aa0';
  const w = Math.max(1, Math.round(Math.abs(Math.cos(this.t * 1.8)) * 4));
  ctx.fillStyle = '#0b1820'; ctx.fillRect(x + 5 - w - 1, y + 1, w * 2 + 2, 11); ctx.fillRect(x + 5 - w, y, w * 2, 13);
  ctx.fillStyle = c2; ctx.fillRect(x + 5 - w, y + 2, w * 2, 9); ctx.fillStyle = c1; ctx.fillRect(x + 5 - w, y + 1, Math.max(1, w), 10); ctx.fillRect(x + 5 - w + 1, y + 1, Math.max(1, w * 2 - 2), 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 5 - Math.max(1, w - 1), y + 2, 1, 3);
  for (let i = 0; i < 3; i++) { const a = this.t * 2 + i * 2.1; ctx.fillStyle = c1; ctx.fillRect(Math.round(x + 5 + Math.cos(a) * 8), Math.round(y + 6 + Math.sin(a) * 3), 1, 1); }
  ctx.globalAlpha = 1;
  if (lk) {
    const p = G.player; R_(ctx, x + 1, y - 9, 8, 7, '#2a1a1a'); R_(ctx, x + 2, y - 8, 6, 5, '#ff9a5a'); R_(ctx, x + 3, y - 11, 4, 3, '#2a1a1a'); R_(ctx, x + 4, y - 10, 2, 2, '#0b0d12'); R_(ctx, x + 4, y - 7, 2, 2, '#2a1a1a');
    if (dist(p.cx, p.cy, this.cx, this.cy) < 110) G.prompt = { x: this.cx, y: this.y - 18, text: L({ fr: 'Module requis : ', en: 'Requires: ' }) + L(ABILITIES[this.req].name) + L({ fr: ' · revenez plus tard', en: ' · come back later' }) };
  }
};

// ---------- enemy polish ----------
function groundShadow(ctx, e, cam, w) { const x = Math.round(e.x - cam.x), y = Math.round(e.y + e.h - cam.y); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x - 1, y, (w || e.w) + 2, 1); ctx.fillRect(x + 1, y + 1, (w || e.w) - 2, 1); }
for (const K of ['Spider', 'Armored', 'Hunter', 'Titan']) {
  const cls = { Spider, Armored, Hunter, Titan }[K]; const d0 = cls.prototype.draw; const l0 = cls.prototype.light;
  cls.prototype.draw = function (ctx, cam) { groundShadow(ctx, this, cam); d0.call(this, ctx, cam); };
}
{ const d0 = Drone.prototype.draw, l0 = Drone.prototype.light;
  Drone.prototype.draw = function (ctx, cam) {
    const gy = this.y + this.h + 40; ctx.fillStyle = 'rgba(0,0,0,0.12)'; // faint shadow below
    ctx.fillRect(Math.round(this.x - cam.x + 2), Math.round(gy - cam.y), this.w - 4, 1);
    const bob = Math.round(Math.sin((this.t || 0) * 5) * 1); this.y += bob; d0.call(this, ctx, cam); this.y -= bob;
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y) - 2 + bob; ctx.fillStyle = 'rgba(200,240,230,0.35)'; const w = 6 + Math.round(Math.sin(this.t * 40) * 2); ctx.fillRect(x + 6 - w, y, w, 1); ctx.fillRect(x + 10, y, w, 1);
  };
  Drone.prototype.light = function (ctx, cam) { if (l0) l0.call(this, ctx, cam); const gr = ctx.createLinearGradient(0, this.y + 12 - cam.y, 0, this.y + 50 - cam.y); gr.addColorStop(0, 'rgba(255,90,70,0.12)'); gr.addColorStop(1, 'rgba(255,90,70,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(this.cx - cam.x - 2, this.y + 12 - cam.y); ctx.lineTo(this.cx - cam.x + 2, this.y + 12 - cam.y); ctx.lineTo(this.cx - cam.x + 12, this.y + 50 - cam.y); ctx.lineTo(this.cx - cam.x - 12, this.y + 50 - cam.y); ctx.fill(); };
}

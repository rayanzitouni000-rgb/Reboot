// ============================================================
// Visual fixes
//  · background poles / pipes and tall props no longer go through the girders above them
//    (they were placed for the old layouts and skewered the new platforms);
//  · the game is brighter: night ambient lifted, lighter vignette and rain veil.
// ============================================================
const _buildDecorFix = buildDecor;
buildDecor = function (lv) {
  const out = _buildDecorFix(lv);
  // free height above a ground point, up to the first platform or solid tile
  const clear = (px, py) => { const tx = Math.floor(px / TS); let ty = Math.floor(py / TS) - 1; while (ty >= 0 && lv.t(tx, ty) === TILE.AIR) ty--; return ty < 0 ? 9999 : py - (ty + 1) * TS; };
  out.back = out.back.filter(b => {
    const c = Math.min(clear(b.x, b.y), clear(b.x + 12, b.y));
    if (c >= b.h + 4) return true;
    if (c < 30) return false;
    b.h = c - 6; return true;
  });
  out.mid = out.mid.filter(m => {
    if (m.hang || !m.spr) return true;
    const base = m.y + m.spr.height - 1;
    const c = Math.min(clear(m.x + 2, base), clear(m.x + m.spr.width / 2, base), clear(m.x + m.spr.width - 2, base));
    return c >= m.spr.height + 2;
  });
  out.lights = out.lights.filter(l => l.kind === 'lamp' || out.mid.some(m => !m.hang && m.kind === l.kind && Math.abs(m.x + m.spr.width / 2 - l.x) < 2));
  return out;
};

// ---------- brightness ----------
const AMB_LIFT = 0.42;            // how much of the night darkness is taken back
const _ambFix = ART.ambient;
ART.ambient = function (wi) {
  const s = _ambFix(wi); if (!s) return s;
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(s); if (!m) return s;
  const lift = clamp(AMB_LIFT * (Save.settings.bright == null ? 1 : Save.settings.bright), 0, 0.85); const c = [+m[1], +m[2], +m[3]].map(v => Math.round(v + (255 - v) * lift));
  return c.every(v => v > 250) ? null : 'rgb(' + c.join(',') + ')';
};
ART.drawVignette = function (ctx, pal) {
  if (!ART.vigCache2) { const [c, x] = makeCanvas(W, H); const gr = x.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, W * 0.66); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.32)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); ART.vigCache2 = c; }
  const gr = ctx.createLinearGradient(0, H - 60, 0, H); gr.addColorStop(0, 'rgba(' + pal.mist + ',0)'); gr.addColorStop(1, 'rgba(' + pal.mist + ',0.10)'); ctx.fillStyle = gr; ctx.fillRect(0, H - 60, W, 60);
  ctx.drawImage(ART.vigCache2, 0, 0);
};
// a soft lift of the darkest tones on the finished frame (screen blend), stronger at night
const _postFix = ART.postFX;
ART.postFX = function (ctx, lv, t) {
  _postFix.call(this, ctx, lv, t);
  const n = TOD.exterior(lv.world) ? TOD.colors(lv.wd.feature).night : 0.35;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; const bb = Save.settings.bright == null ? 1 : Save.settings.bright; ctx.fillStyle = 'rgba(70,78,96,' + Math.max(0, (0.1 + 0.16 * n) * (bb - 0.4) / 0.6) + ')'; ctx.fillRect(0, 0, W, H); ctx.restore();
};

// ============================================================
// Radio voice in Japanese (ElevenLabs, voice "Yamato"), one short line per event.
// The clips are embedded by build.py as window.REBOOT_VOICE = { key: dataURI }.
// ============================================================
const VOICE = { buf: {}, last: {}, loading: false };
VOICE.load = function () {
  if (this.loading || !Audio2.ctx || !window.REBOOT_VOICE) return; this.loading = true;
  for (const k in window.REBOOT_VOICE) {
    fetch(window.REBOOT_VOICE[k]).then(r => r.arrayBuffer()).then(a => Audio2.ctx.decodeAudioData(a)).then(b => { this.buf[k] = b; }).catch(() => {});
  }
};
VOICE.play = function (k, minGap) {
  if (!Audio2.ctx) return; this.load(); const b = this.buf[k]; if (!b) return;
  const now = Audio2.ctx.currentTime; if (now - (this.last[k] || -99) < (minGap || 6)) return; this.last[k] = now;
  if (this.cur) { try { this.cur.stop(); } catch (e) {} }
  const c = Audio2.ctx, src = c.createBufferSource(); src.buffer = b;
  // radio: band-limited, a little drive, a click before
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
  const gn = c.createGain(); gn.gain.value = 1.15 * ((Save.settings && Save.settings.sfx) != null ? Math.max(0.2, Save.settings.sfx) : 0.8);
  src.connect(hp); hp.connect(lp); lp.connect(gn); gn.connect(c.destination);
  Audio2.noise(0.05, 0.05, 'highpass', 2500); src.start(now + 0.05); this.cur = src;
};
// hooks
const _vStart = G.start;
G.start = function (wi, li) { const r = _vStart.call(this, wi, li); VOICE.load(); this.later(0.8, () => VOICE.play('reboot', 0)); return r; };
const _vDrop = callDrop;
callDrop = function (x, n, quick) { _vDrop(x, n, quick); VOICE.play('reinforce', 12); };
const _vBeacon = beaconFire;
beaconFire = function (b) { VOICE.play(b.kind === 'orbital' ? 'orbital' : 'supply', 2); return _vBeacon(b); };
const _vHorde = hordeUpdate;
hordeUpdate = function (dt) {
  const had = HORDE.extract, wasDone = had && had.done; _vHorde(dt);
  if (!had && HORDE.extract) VOICE.play('extract', 0);
  if (HORDE.extract && HORDE.extract.done && !wasDone && had) VOICE.play('shuttle', 0);
};
const _vEnd = Player.prototype.endFly;
Player.prototype.endFly = function () { const empty = this.en <= 0.01; _vEnd.call(this); if (empty) VOICE.play('energy', 8); };
const _vDone = G.levelComplete;
G.levelComplete = function () { const was = this.ending; const r = _vDone.call(this); if (!was) VOICE.play('done', 0); return r; };

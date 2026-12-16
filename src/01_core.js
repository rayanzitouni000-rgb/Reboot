'use strict';
// ============================================================
// REBOOT - Le dernier robot  |  core: screen, input, audio, save
// ============================================================
const W = 480, H = 270, TS = 16;
const CONFIG = window.REBOOT_CONFIG || { full: true, buyUrl: 'https://gamesffun.itch.io/reboot' };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

// ---------------- screen ----------------
const view = document.getElementById('game');
const vctx = view.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const g = buf.getContext('2d'); g.imageSmoothingEnabled = false;
const Screen = { scale: 1, ox: 0, oy: 0, dpr: 1 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cw = window.innerWidth, ch = window.innerHeight;
  view.width = Math.floor(cw * dpr); view.height = Math.floor(ch * dpr);
  view.style.width = cw + 'px'; view.style.height = ch + 'px';
  let s = Math.min(view.width / W, view.height / H);
  if (s >= 2) s = Math.floor(s);
  Screen.scale = s; Screen.dpr = dpr;
  Screen.ox = Math.floor((view.width - W * s) / 2); Screen.oy = Math.floor((view.height - H * s) / 2);
  vctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize); resize();

// UI drawing helpers on the hi-res view canvas, in game units (480x270)
const UI = {
  begin() { vctx.setTransform(Screen.scale, 0, 0, Screen.scale, Screen.ox, Screen.oy); vctx.imageSmoothingEnabled = true; },
  end() { vctx.setTransform(1, 0, 0, 1, 0, 0); vctx.imageSmoothingEnabled = false; },
  // Fontsource fonts: Orbitron for titles and big numbers, Rajdhani for menus and text,
  // Share Tech Mono for HUD figures ('mono'). Menus add letter spacing (UI.spacing).
  font(size, weight) {
    let fam, w;
    if (weight === 'mono') { fam = '"Share Tech Mono"'; w = 400; }
    else if (size >= 15 || weight === 'title') { fam = '"Orbitron"'; w = 900; }
    else { fam = '"Rajdhani"'; w = (weight || 600) >= 700 ? 700 : 600; size *= 1.12; }
    vctx.font = w + ' ' + size + 'px ' + fam + ', "Trebuchet MS", system-ui, sans-serif';
    if ('letterSpacing' in vctx) vctx.letterSpacing = (UI.spacing || 0) + 'px';
  },
  text(str, x, y, size, color, align, weight, shadow) {
    UI.font(size, weight); vctx.textAlign = align || 'left'; vctx.textBaseline = 'middle';
    if (shadow !== false) { vctx.fillStyle = 'rgba(0,0,0,0.55)'; vctx.fillText(str, x + size * 0.08, y + size * 0.1); }
    vctx.fillStyle = color || '#e8f4f8'; vctx.fillText(str, x, y);
  },
  width(str, size, weight) { UI.font(size, weight); return vctx.measureText(str).width; },
  wrap(str, x, y, maxW, size, color, lh, align) {
    const words = String(str).split(' '); let line = ''; let yy = y; UI.font(size);
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (vctx.measureText(test).width > maxW && line) { UI.text(line, x, yy, size, color, align); line = w; yy += lh || size * 1.35; UI.font(size); }
      else line = test;
    }
    if (line) UI.text(line, x, yy, size, color, align);
    return yy + (lh || size * 1.35);
  },
  rect(x, y, w, h, fill, stroke, r) {
    vctx.beginPath();
    if (r) { vctx.roundRect ? vctx.roundRect(x, y, w, h, r) : vctx.rect(x, y, w, h); } else vctx.rect(x, y, w, h);
    if (fill) { vctx.fillStyle = fill; vctx.fill(); }
    if (stroke) { vctx.strokeStyle = stroke; vctx.lineWidth = 1; vctx.stroke(); }
  },
  // plate with cut corners (the REBOOT console style)
  panel(x, y, w, h, fill, stroke, cut) {
    const c = Math.min(cut || 4, w / 3, h / 2);
    vctx.beginPath(); vctx.moveTo(x + c, y); vctx.lineTo(x + w, y); vctx.lineTo(x + w, y + h - c); vctx.lineTo(x + w - c, y + h); vctx.lineTo(x, y + h); vctx.lineTo(x, y + c); vctx.closePath();
    if (fill) { vctx.fillStyle = fill; vctx.fill(); }
    if (stroke) { vctx.strokeStyle = stroke; vctx.lineWidth = 1; vctx.stroke(); }
  },
  bar(x, y, w, h, v, col, back) {
    UI.rect(x, y, w, h, back || 'rgba(6,14,20,0.8)', 'rgba(160,220,235,0.35)', 2);
    if (v > 0) UI.rect(x + 1, y + 1, Math.max(0, (w - 2) * clamp(v, 0, 1)), h - 2, col, null, 1.5);
    if (w > 40 && h >= 5) { vctx.fillStyle = 'rgba(6,10,14,0.55)'; for (let k = 1; k < 10; k++) vctx.fillRect(x + w * k / 10, y + 1, 0.7, h - 2); }
  }
};

// ---------------- input ----------------
const DEFAULT_BINDS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], attack: ['KeyJ', 'KeyX'], shoot: ['KeyK'],
  interact: ['KeyE'], grapple: ['KeyQ', 'KeyL'], repair: ['KeyR'], shield: ['KeyF'],
  inventory: ['Tab'], pause: ['Escape', 'KeyP'], confirm: ['Enter', 'Space'], back: ['Escape', 'Backspace']
};
const Input = {
  binds: JSON.parse(JSON.stringify(DEFAULT_BINDS)),
  held: new Set(), pressed: new Set(), mouse: { x: 0, y: 0, down: false, clicked: false },
  layout: null, lastDevice: 'kb', anyKey: false, rebinding: null,
  pad: { held: {}, prev: {} },
  down(a) { const b = this.binds[a] || []; for (const c of b) if (this.held.has(c)) return true; return !!this.pad.held[a]; },
  hit(a) { const b = this.binds[a] || []; for (const c of b) if (this.pressed.has(c)) return true; return !!(this.pad.held[a] && !this.pad.prev[a]); },
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; this.mouse.moved = false; this.anyKey = false; this.pad.prev = Object.assign({}, this.pad.held); },
  label(a) {
    const c = (this.binds[a] || [])[0]; if (!c) return '?';
    return Input.codeLabel(c);
  },
  codeLabel(c) {
    if (c === 'Mouse0') return T('clickL'); if (c === 'Mouse2') return T('clickR');
    if (c === 'Space') return T('space'); if (c.startsWith('Shift')) return T('shift');
    if (c === 'Escape') return 'Échap'.replace('Échap', T('esc')); if (c === 'Tab') return 'Tab'; if (c === 'Enter') return 'Entrée'.replace('Entrée', T('enter'));
    if (c.startsWith('Arrow')) return { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[c];
    if (this.layout && this.layout.get(c)) return this.layout.get(c).toUpperCase();
    if (c.startsWith('Key')) { const k = c.slice(3); if (Save.settings.azerty) return ({ A: 'Q', Q: 'A', W: 'Z', Z: 'W', M: ',', ';': 'M' }[k] || k); return k; }
    if (c.startsWith('Digit')) return c.slice(5);
    return c;
  }
};
try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { Input.layout = m; }).catch(() => {}); } catch (e) {}
const BLOCK = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
window.addEventListener('keydown', e => {
  Audio2.unlock();
  if (Input.rebinding) { e.preventDefault(); Input.rebinding(e.code); Input.rebinding = null; return; }
  if (BLOCK.has(e.code)) e.preventDefault();
  if (!Input.held.has(e.code)) Input.pressed.add(e.code);
  Input.held.add(e.code); Input.anyKey = true; Input.lastDevice = 'kb';
});
window.addEventListener('keyup', e => { Input.held.delete(e.code); });
window.addEventListener('blur', () => { Input.held.clear(); });
function toGame(ev) { const r = view.getBoundingClientRect(); const px = (ev.clientX - r.left) * Screen.dpr, py = (ev.clientY - r.top) * Screen.dpr; return { x: (px - Screen.ox) / Screen.scale, y: (py - Screen.oy) / Screen.scale }; }
view.addEventListener('mousemove', e => { const p = toGame(e); if (Math.abs(p.x - Input.mouse.x) + Math.abs(p.y - Input.mouse.y) > 0.5) Input.mouse.moved = true; Input.mouse.x = p.x; Input.mouse.y = p.y; });
view.addEventListener('mousedown', e => {
  Audio2.unlock(); try { view.focus(); window.focus(); } catch (er) {} const c = 'Mouse' + e.button;
  if (Input.rebinding) { Input.rebinding(c); Input.rebinding = null; return; }
  const p = toGame(e); Input.mouse.x = p.x; Input.mouse.y = p.y;
  if (!Input.held.has(c)) Input.pressed.add(c); Input.held.add(c);
  if (e.button === 0) { Input.mouse.down = true; Input.mouse.clicked = true; }
  Input.lastDevice = 'mouse'; e.preventDefault();
});
window.addEventListener('mouseup', e => { Input.held.delete('Mouse' + e.button); if (e.button === 0) Input.mouse.down = false; });
view.addEventListener('contextmenu', e => e.preventDefault());
// touch -> simple tap = click
view.addEventListener('touchstart', e => { Audio2.unlock(); const t = e.changedTouches[0]; const p = toGame(t); Input.mouse.x = p.x; Input.mouse.y = p.y; Input.mouse.clicked = true; }, { passive: true });
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && pads[0];
  const h = {}; if (!p) { Input.pad.held = h; return; }
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = i => p.buttons[i] && p.buttons[i].pressed;
  h.left = ax < -0.4 || b(14); h.right = ax > 0.4 || b(15); h.up = ay < -0.5 || b(12); h.down = ay > 0.5 || b(13);
  h.jump = b(0); h.confirm = b(0); h.attack = b(2); h.shoot = b(5) || b(7); h.dash = b(1) || b(6); h.back = b(1);
  h.grapple = b(4); h.interact = b(3); h.shield = b(6); h.pause = b(9); h.inventory = b(8); h.repair = b(10);
  if (Object.values(h).some(v => v)) Input.lastDevice = 'pad';
  Input.pad.held = h;
}

// ---------------- audio (procedural) ----------------
const Audio2 = {
  ctx: null, master: null, sfxGain: null, musGain: null, noiseBuf: null, music: null,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
      this.musGain = this.ctx.createGain(); this.musGain.connect(this.master);
      const n = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate); const d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = n;
      this.applyVol();
      if (this.pendingMusic != null) { const m = this.pendingMusic; this.pendingMusic = null; this.playMusic(m); }
    } catch (e) { this.ctx = null; }
  },
  applyVol() { if (!this.ctx) return; this.sfxGain.gain.value = Save.settings.sfx * 0.5; this.musGain.gain.value = Save.settings.music * 0.32; },
  tone(type, f0, f1, dur, vol, delay) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(gn); gn.connect(this.sfxGain); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, fType, f0, f1, delay) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = fType || 'lowpass';
    f.frequency.setValueAtTime(f0 || 2000, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = c.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(gn); gn.connect(this.sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  sfx(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'jump': this.tone('square', 220, 440, 0.12, 0.12); break;
      case 'djump': this.tone('square', 330, 700, 0.14, 0.1); this.noise(0.1, 0.08, 'highpass', 3000); break;
      case 'land': this.noise(0.08, 0.12, 'lowpass', 600, 200); break;
      case 'step': this.noise(0.03, 0.03, 'bandpass', 1200); break;
      case 'swing': this.noise(0.09, 0.1, 'bandpass', 2500, 900); break;
      case 'hit': this.noise(0.1, 0.22, 'lowpass', 3000, 400); this.tone('square', 160, 60, 0.1, 0.1); break;
      case 'clank': this.tone('triangle', 900, 600, 0.12, 0.12); this.tone('square', 1400, 1100, 0.06, 0.05); break;
      case 'shoot': this.tone('sawtooth', 880, 220, 0.12, 0.09); break;
      case 'laser': this.tone('sawtooth', 1400, 300, 0.2, 0.08); break;
      case 'eshoot': this.tone('square', 600, 300, 0.1, 0.06); break;
      case 'boom': this.noise(0.5, 0.35, 'lowpass', 1500, 60); this.tone('sine', 120, 30, 0.4, 0.25); break;
      case 'bigboom': this.noise(1.2, 0.45, 'lowpass', 1200, 40); this.tone('sine', 90, 25, 1.0, 0.35); break;
      case 'pickup': this.tone('sine', 880, 0, 0.06, 0.08); this.tone('sine', 1320, 0, 0.08, 0.07, 0.05); break;
      case 'rare': this.tone('sine', 660, 0, 0.1, 0.09); this.tone('sine', 990, 0, 0.1, 0.09, 0.08); this.tone('sine', 1320, 0, 0.16, 0.09, 0.16); break;
      case 'hurt': this.tone('square', 300, 80, 0.25, 0.15); this.noise(0.2, 0.15, 'lowpass', 1500); break;
      case 'dash': this.noise(0.18, 0.14, 'highpass', 800, 4000); break;
      case 'grapple': this.tone('square', 200, 1200, 0.08, 0.06); this.noise(0.06, 0.08, 'highpass', 4000); break;
      case 'shield': this.tone('sine', 500, 900, 0.2, 0.08); break;
      case 'menu': this.tone('square', 660, 0, 0.04, 0.05); break;
      case 'select': this.tone('square', 520, 0, 0.05, 0.06); this.tone('square', 780, 0, 0.08, 0.06, 0.05); break;
      case 'deny': this.tone('square', 200, 140, 0.15, 0.08); break;
      case 'upgrade': [0, 4, 7, 12].forEach((s, i) => this.tone('square', 330 * Math.pow(2, s / 12), 0, 0.14, 0.07, i * 0.07)); break;
      case 'checkpoint': [0, 7, 12].forEach((s, i) => this.tone('triangle', 440 * Math.pow(2, s / 12), 0, 0.18, 0.1, i * 0.09)); break;
      case 'fragment': [0, 3, 7, 10, 14].forEach((s, i) => this.tone('sine', 523 * Math.pow(2, s / 12), 0, 0.25, 0.07, i * 0.06)); break;
      case 'door': this.noise(0.4, 0.12, 'lowpass', 400, 100); this.tone('square', 90, 60, 0.35, 0.06); break;
      case 'roar': this.tone('sawtooth', 110, 55, 0.8, 0.18); this.noise(0.8, 0.15, 'lowpass', 600, 100); break;
      case 'press': this.noise(0.25, 0.3, 'lowpass', 900, 80); break;
      case 'zap': this.noise(0.12, 0.1, 'highpass', 5000); this.tone('square', 1800, 900, 0.08, 0.04); break;
      case 'win': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone('triangle', 262 * Math.pow(2, s / 12), 0, 0.3, 0.09, i * 0.1)); break;
      case 'hack': for (let i = 0; i < 6; i++) this.tone('square', 600 + Math.random() * 900, 0, 0.04, 0.04, i * 0.05); break;
      case 'freeze': this.noise(0.3, 0.1, 'highpass', 6000, 2000); break;
      case 'chest': this.tone('triangle', 300, 600, 0.15, 0.1); this.tone('sine', 900, 0, 0.2, 0.07, 0.12); break;
    }
  },
  // generative ambient music per world
  playMusic(id) {
    this.pendingMusic = null; if (this.music) this.stopMusic(); return;   // no music in REBOOT: sound effects only
    if (!this.ctx) { this.pendingMusic = id; return; }
    if (this.music && this.music.id === id) return;
    this.stopMusic();
    const c = this.ctx; const out = c.createGain(); out.gain.value = 0; out.connect(this.musGain);
    out.gain.linearRampToValueAtTime(1, c.currentTime + 2);
    const M = MUSIC[id] || MUSIC.menu;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.cut; lp.Q.value = 2; lp.connect(out);
    const dl = c.createDelay(); dl.delayTime.value = 60 / M.bpm * 0.75; const fb = c.createGain(); fb.gain.value = 0.35;
    dl.connect(fb); fb.connect(dl); dl.connect(out);
    const pad = c.createOscillator(); pad.type = 'sawtooth'; pad.frequency.value = M.root / 2;
    const pad2 = c.createOscillator(); pad2.type = 'sawtooth'; pad2.frequency.value = M.root / 2 * 1.005;
    const pg = c.createGain(); pg.gain.value = 0.10; pad.connect(pg); pad2.connect(pg); pg.connect(lp);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = M.cut * 0.4; lfo.connect(lg); lg.connect(lp.frequency);
    pad.start(); pad2.start(); lfo.start();
    const mus = { id, out, nodes: [pad, pad2, lfo], step: 0, next: c.currentTime + 0.5, timer: null };
    const stepDur = 60 / M.bpm / 2;
    const tick = () => {
      if (this.music !== mus) return;
      while (mus.next < c.currentTime + 0.3) {
        const s = mus.step++; const t = mus.next;
        const n = M.seq[s % M.seq.length];
        if (n != null) {
          const o = c.createOscillator(); o.type = M.wave; o.frequency.value = M.root * Math.pow(2, n / 12);
          const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.09, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.8);
          o.connect(gn); gn.connect(lp); gn.connect(dl); o.start(t); o.stop(t + stepDur * 2);
        }
        if (M.bass && s % 8 === 0) {
          const b = M.bass[(s / 8 | 0) % M.bass.length]; const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = M.root / 4 * Math.pow(2, b / 12);
          const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.16, t + 0.05); gn.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 7.5);
          o.connect(gn); gn.connect(out); o.start(t); o.stop(t + stepDur * 8);
        }
        if (M.kick && s % 4 === 0) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); const gn = c.createGain(); gn.gain.setValueAtTime(0.22, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 0.2); }
        if (M.hat && s % 2 === 1) { const sr = c.createBufferSource(); sr.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const gn = c.createGain(); gn.gain.setValueAtTime(0.03, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.05); sr.connect(f); f.connect(gn); gn.connect(out); sr.start(t, Math.random()); sr.stop(t + 0.06); }
        mus.next += stepDur;
      }
      mus.timer = setTimeout(tick, 100);
    };
    this.music = mus; tick();
  },
  stopMusic() {
    const m = this.music; if (!m || !this.ctx) { this.music = null; return; }
    const c = this.ctx; m.out.gain.cancelScheduledValues(c.currentTime); m.out.gain.setValueAtTime(m.out.gain.value, c.currentTime); m.out.gain.linearRampToValueAtTime(0, c.currentTime + 0.8);
    clearTimeout(m.timer); setTimeout(() => { m.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); try { m.out.disconnect(); } catch (e) {} }, 900);
    this.music = null;
  }
};
const MUSIC = {
  menu: { root: 220, bpm: 70, cut: 900, wave: 'triangle', seq: [0, null, 7, null, 12, null, 10, null, 7, null, 3, null, 5, null, null, null], bass: [0, -4, -2, -5] },
  w1: { root: 196, bpm: 92, cut: 1200, wave: 'square', seq: [0, null, 3, 7, null, 10, 7, null, 0, null, 3, 8, null, 7, 3, null], bass: [0, 0, -4, -2], kick: true },
  w2: { root: 174, bpm: 110, cut: 1400, wave: 'square', seq: [0, 0, 12, null, 10, null, 7, 5, 0, 0, 12, null, 15, null, 12, 10], bass: [0, 3, -2, 5], kick: true, hat: true },
  w3: { root: 233, bpm: 100, cut: 1300, wave: 'triangle', seq: [0, 7, 12, 7, 3, 7, 10, 7, 0, 7, 12, 7, 2, 7, 8, 7], bass: [0, -4, -7, -2], kick: true },
  w4: { root: 196, bpm: 84, cut: 1000, wave: 'triangle', seq: [0, null, 5, null, 7, 10, null, 7, 5, null, 3, null, 0, null, -2, null], bass: [0, 5, 3, -2] },
  w5: { root: 261, bpm: 76, cut: 1800, wave: 'sine', seq: [12, null, 7, null, 3, null, 7, null, 15, null, 10, null, 7, null, 3, null], bass: [0, -3, -5, -7] },
  w6: { root: 165, bpm: 120, cut: 1600, wave: 'sawtooth', seq: [0, 0, 3, 0, 6, 0, 5, 3, 0, 0, 3, 0, 8, 7, 6, 3], bass: [0, 0, 1, -1], kick: true, hat: true },
  w7: { root: 247, bpm: 104, cut: 1500, wave: 'square', seq: [0, 4, 7, 11, 12, 11, 7, 4, 2, 5, 9, 12, 14, 12, 9, 5], bass: [0, -3, 2, -5], kick: true, hat: true },
  w8: { root: 185, bpm: 116, cut: 1700, wave: 'sawtooth', seq: [0, null, 1, null, 7, null, 6, null, 0, 12, 1, 13, 7, null, 6, 3], bass: [0, 1, -1, 0], kick: true, hat: true },
  boss: { root: 147, bpm: 132, cut: 2000, wave: 'sawtooth', seq: [0, 0, 12, 0, 10, 0, 7, 0, 0, 0, 12, 0, 13, 12, 10, 7], bass: [0, 0, 1, -2], kick: true, hat: true },
  hub: { root: 220, bpm: 78, cut: 1000, wave: 'triangle', seq: [0, null, 4, null, 7, null, 11, null, 12, null, 11, null, 7, null, 4, null], bass: [0, -3, -5, -1] },
  end: { root: 262, bpm: 66, cut: 1200, wave: 'sine', seq: [0, null, 4, null, 7, null, 12, null, 11, null, 7, null, 9, null, 5, null], bass: [0, -3, -7, -5] }
};

// ---------------- save ----------------
const SAVE_KEY = 'reboot_lastrobot_v1';
const Save = {
  settings: { lang: null, music: 0.7, sfx: 0.8, shake: true, flashes: true, assist: false, azerty: false, binds: null },
  data: null,
  newGame(ng) {
    return {
      v: 1, ng: ng || 0, mats: { scrap: 0, copper: 0, battery: 0, steel: 0, chip: 0, titanium: 0, crystal: 0, quantum: 0 },
      upgrades: {}, abilities: { jump: true, djump: true }, phase: 1, unlocked: { w: 0, l: 0 }, levels: {}, fragments: {}, bosses: {},
      kits: 1, introSeen: false, ending: null, playTime: 0, achievements: {}, stats: { kills: 0, deaths: 0 }, seenTips: {}
    };
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY); if (raw) { const o = JSON.parse(raw); if (o.settings) Object.assign(this.settings, o.settings); if (o.data) this.data = o.data; }
    } catch (e) {}
    if (this.settings.binds) { try { for (const k in this.settings.binds) Input.binds[k] = this.settings.binds[k].filter(c => c !== 'Mouse0' && c !== 'Mouse2'); if (!Input.binds.attack.length) Input.binds.attack = ['KeyJ']; if (!Input.binds.shoot.length) Input.binds.shoot = ['KeyK']; } catch (e) {} }
    if (!this.settings.lang) { const l = (navigator.language || 'en').slice(0, 2); this.settings.lang = l === 'fr' ? 'fr' : 'en'; this.firstLaunch = true; this.settings.azerty = l === 'fr' || l === 'be'; }
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ settings: this.settings, data: this.data })); } catch (e) {} }
};

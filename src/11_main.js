// ============================================================
// main loop
// ============================================================
// make the canvas fonts ready early (they are embedded in the page)
if (document.fonts) for (const f of ['900 20px "Orbitron"', '700 20px "Orbitron"', '600 10px "Rajdhani"', '700 10px "Rajdhani"', '400 10px "Share Tech Mono"']) document.fonts.load(f).catch(() => {});
Save.load();
if (!Save.data) Save.data = Save.newGame(0);
// migrate missing fields
(function () { const n = Save.newGame(0); for (const k in n) if (Save.data[k] == null) Save.data[k] = n[k]; for (const m in n.mats) if (Save.data.mats[m] == null) Save.data.mats[m] = 0; })();
Scenes.go(Save.firstLaunch ? 'lang' : 'title');
try { view.focus(); } catch (e) {}
let last = performance.now(), acc = 0; const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1; acc += dt;
  pollPad();
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    try { Scenes.update(STEP); } catch (e) { console.error(e); }
    acc -= STEP; steps++;
    if (steps === 1) { Input.pressed.clear(); Input.mouse.clicked = false; Input.mouse.moved = false; Input.pad.prev = Object.assign({}, Input.pad.held); }
  }
  try { Scenes.draw(); } catch (e) { console.error(e); }
}
requestAnimationFrame(frame);
window.addEventListener('beforeunload', () => Save.write());
document.addEventListener('visibilitychange', () => { if (document.hidden && Scenes.name === 'play' && !SCENES.play.pause) SCENES.play.openPause(); });

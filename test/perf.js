const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('console', m => console.log('C', m.text())); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.flyTip = 1; G.start(2, 1); Scenes.go('play'); G.player.inv = 999; Save.data.abilities.hack = true; Save.data.gun = 4; Save.data.ammo = Save.data.ammo || {}; Save.data.ammo.laser = 9999; for (const e of G.ents) if (e.enemy) e.dead = true; });
  await p.waitForTimeout(400);
  for (let k = 0; k < 40; k++) { await p.mouse.move(500 + (k % 10) * 30, 420 + (k % 3) * 20); await p.mouse.down(); await p.waitForTimeout(300); }
  await p.mouse.up();
  const r = await p.evaluate(() => { const T = (f) => { const t0 = performance.now(); for (let i = 0; i < 60; i++) f(); return ((performance.now() - t0) / 60).toFixed(2); }; const cam = Cam.get(); const out = { upd: T(() => G.update(1/60)), draw: T(() => G.draw()), scorch: T(() => ART.drawScorch(g, G.lv, cam)), rub: T(() => RUBBLE.draw(g, cam)), rl: T(() => RUBBLE.light(g, cam)) }; const ds = ART.drawScorch, rd = RUBBLE.draw; ART.drawScorch = () => {}; RUBBLE.draw = () => {}; out.drawNo = T(() => G.draw()); ART.drawScorch = ds; out.noRub = T(() => G.draw()); ART.drawScorch = () => {}; RUBBLE.draw = rd; out.noScorch = T(() => G.draw()); ART.drawScorch = ds; out.again = T(() => G.draw()); console.log(JSON.stringify(out)); const t0 = performance.now(); for (let i = 0; i < 120; i++) { G.update(1 / 60); G.draw(); } return { ms: ((performance.now() - t0) / 120).toFixed(2), holes: G.lv.holes.length, rub: RUBBLE.list.length, burns: RUBBLE.burns.length, y: G.player.y | 0 }; });
  console.log(JSON.stringify(r)); await p.screenshot({ path: 'shots/perf.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

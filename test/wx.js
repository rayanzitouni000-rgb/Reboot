const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  for (const s of process.argv.slice(2)) {
    const [w, l, fx, rain] = s.split('-').map(Number);
    await p.evaluate(([w, l, fx, rain]) => { Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; } G.start(w, l); Scenes.go('play'); const P = G.player; P.x = fx * G.lv.w * 16; P.y = 0; P.inv = 999; WX.init(G.lv); if (rain >= 0) { WX.rain = WX.target = rain / 100; WX.wet = 1; WX.nextChange = 99; } }, [w - 1, l - 1, fx / 100, rain]);
    await p.waitForTimeout(1600);
    if (rain >= 90) { await p.evaluate(() => { if (WX.prof.storm) WX.strike(); }); await p.waitForTimeout(60); }
    await p.screenshot({ path: `shots/wx_${w}_${l}_${fx}.png` });
    console.log(s, await p.evaluate(() => JSON.stringify({ rain: WX.rain.toFixed(2), wet: WX.wet.toFixed(2), pud: WX.puddles.length, n: WX.count() })));
  }
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); } requestAnimationFrame(f); }));
  console.log('fps', fps, 'errors', errs.join('\n')); await b.close();
})();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  for (const s of process.argv.slice(2)) {
    const [w, l, fx, tod, rain] = s.split('_').map(Number);
    await p.evaluate(([w, l, fx, tod, rain]) => { Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; } Save.data.tod = tod / 100; G.start(w, l); Scenes.go('play'); const P = G.player; P.x = fx * G.lv.w * 16; P.y = 0; P.inv = 999; WX.init(G.lv); WX.rain = WX.target = (rain || 0) / 100; WX.wet = rain ? 1 : 0; WX.nextChange = 99; }, [w - 1, l - 1, fx / 100, tod, rain]);
    await p.waitForTimeout(1800);
    await p.screenshot({ path: `shots/t_${s}.png` });
  }
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); } requestAnimationFrame(f); }));
  console.log('fps', fps, 'errors', errs.join('\n')); await b.close();
})();

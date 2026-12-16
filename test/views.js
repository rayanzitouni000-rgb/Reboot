const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  for (const s of process.argv.slice(2)) {
    const [w, l, fx] = s.split('-').map(Number);
    await p.evaluate(([w, l, fx]) => { Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; } G.start(w, l); Scenes.go('play'); const P = G.player; P.x = fx * G.lv.w * 16; P.y = 0; P.inv = 999; }, [w - 1, l - 1, fx / 100]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `shots/v_${w}_${l}_${fx}.png` });
  }
  console.log('errors', errs.join('\n')); await b.close();
})();

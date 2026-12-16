const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  for (const s of process.argv.slice(2)) {
    const [w, l, pi, rain] = s.split('-').map(Number);
    const info = await p.evaluate(([w, l, pi, rain]) => { Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; } G.start(w, l); Scenes.go('play'); WX.init(G.lv); WX.rain = WX.target = rain / 100; WX.wet = 1; WX.nextChange = 99; const pu = WX.puddles[pi % WX.puddles.length]; const P = G.player; P.x = pu.x - 30; P.y = pu.y - P.h - 2; P.inv = 999; return pu; }, [w - 1, l - 1, pi, rain]);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `shots/pud_${w}_${l}.png` });
    console.log(s, JSON.stringify(info));
  }
  console.log('errors', errs.join('\n')); await b.close();
})();

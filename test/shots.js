const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  const setup = (w, l, mode) => p.evaluate(([w, l, mode]) => {
    Save.settings.lang = 'en'; Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; }
    Save.data.mats = { scrap: 142, copper: 23, battery: 11, steel: 9, chip: 4, titanium: 2, crystal: 1, quantum: 0 };
    G.start(w, l); Scenes.go('play'); const P = G.player; P.inv = 999;
    if (mode === 'arena') { const a = G.ents.find(e => e.type === 'arena'); P.x = a.x + 40; P.y = 100; }
    else if (mode === 'boss') { P.x = G.boss.ax + 70; }
    else { P.x = mode * 16; P.y = 60; }
  }, [w, l, mode]);
  const list = [[0, 1, 'arena', 'shot1'], [1, 2, 'arena', 'shot2'], [3, 5, 'boss', 'shot3'], [6, 5, 'boss', 'shot4'], [2, 3, 'arena', 'shot5'], [4, 2, 'arena', 'shot6']];
  for (const [w, l, m, n] of list) { await setup(w, l, m); await p.waitForTimeout(m === 'boss' ? 4200 : 2500); await p.evaluate(() => { G.toasts = []; }); await p.screenshot({ path: 'itch/' + n + '.png' }); }
  await p.evaluate(() => { Save.data.phase = 3; Save.data.abilities = { jump: true, arm2: true, djump: true, cannon: true, dash: true, armor: true }; Save.data.bosses = { compactor: 1, guardian: 1 }; Scenes.go('hub'); });
  await p.waitForTimeout(800); await p.screenshot({ path: 'itch/shot7.png' });
  await b.close();
})();

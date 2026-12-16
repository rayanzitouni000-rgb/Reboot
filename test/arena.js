const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  for (const [w, l] of [[0, 3], [0, 4], [1, 3], [3, 4]]) {
    const r = await p.evaluate(([w, l]) => { Save.data = Save.newGame(0); G.start(w, l); Scenes.go('play'); const a = G.ents.find(e => e.type === 'arena' && e.lock); if (!a) return 'no arena'; return [a.x, a.w]; }, [w, l]);
    if (r === 'no arena') { console.log(w, l, r); continue; }
    await p.evaluate(([ax, aw]) => { const pl = G.player; pl.x = ax + aw / 2; pl.y = 50; G.respawn = { x: ax - 200, y: 50 }; }, r); await p.waitForTimeout(1500);
    const st1 = await p.evaluate(() => G.ents.find(e => e.type === 'arena' && e.lock).state);
    await p.evaluate(() => G.player.die()); await p.waitForTimeout(2600);
    const st2 = await p.evaluate(() => { const a = G.ents.find(e => e.type === 'arena' && e.lock); return [a.state, G.lv.solids.filter(s => s.gate && s.active).length, G.player.dead]; });
    // walk back in
    await p.evaluate(([ax, aw]) => { const pl = G.player; pl.x = ax + aw / 2; pl.y = 50; }, r); await p.waitForTimeout(1500);
    const st3 = await p.evaluate(() => G.ents.find(e => e.type === 'arena' && e.lock).state);
    console.log(w + 1, l + 1, st1, JSON.stringify(st2), st3);
  }
  console.log(errs.join('\n')); await b.close();
})();

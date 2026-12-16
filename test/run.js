const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html');
  await p.waitForTimeout(800); await p.screenshot({ path: 'shots/01_first.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/02_title.png' });
  const steps = process.argv.slice(2);
  for (const s of steps) {
    const [w, l] = s.split('-').map(Number);
    await p.evaluate(([w, l]) => { Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; Save.data.bosses[WORLDS[i].boss] = 1; } Save.data.unlocked = { w, l }; G.start(w, l); Scenes.go('play'); }, [w - 1, l - 1]);
    await p.waitForTimeout(700); await p.screenshot({ path: `shots/L${w}-${l}_a.png` });
    await p.keyboard.down('KeyD'); for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(300); await p.keyboard.press('KeyJ'); await p.waitForTimeout(200); }
    await p.keyboard.up('KeyD'); await p.screenshot({ path: `shots/L${w}-${l}_b.png` });
  }
  console.log('ERRORS:', errs.slice(0, 10).join('\n'));
  await b.close();
})();

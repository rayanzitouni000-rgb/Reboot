const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.settings.lang = 'fr'; Save.data = Save.newGame(0); Save.data.coins = 700; Save.data.introSeen = true; Scenes.go('map'); });
  await p.waitForTimeout(500); await p.screenshot({ path: 'shots/s_map.png' });
  await p.keyboard.press('KeyB'); await p.waitForTimeout(400); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/s_shop0.png' });
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/s_shop1.png' });
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/s_shop2.png' });
  console.log(await p.evaluate(() => JSON.stringify({ coins: Save.data.coins, gunLv: Save.data.gunLv, rev: Save.data.revives, skin: Save.data.skin })));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log(await p.evaluate(() => Scenes.name));
  // play with skin + new monsters
  for (const w of [0, 2, 6]) { await p.evaluate((w) => { Save.data.tod = 0.45; G.start(w, 2); Scenes.go('play'); G.player.inv = 999; const xs = G.ents.filter(e => ['roller','leaper','sniper','swarm'].includes(e.type)); const e = xs[0]; if (e) { G.player.x = e.x - 90; G.player.y = e.y - 30; } }, w); await p.waitForTimeout(1300); await p.screenshot({ path: 'shots/s_play' + w + '.png' }); }
  console.log(await p.evaluate(() => { const c = {}; for (let w = 0; w < 8; w++) { const d = generateLevel(w, 1, 0); for (const e of d.ents) if (ENEMY_STATS[e.t]) c[w + e.t] = (c[w + e.t] || 0) + 1; } return JSON.stringify(c); }));
  console.log(errs.join('\n')); await b.close();
})();

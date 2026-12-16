const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.4; G.start(0, 1); Scenes.go('play'); G.player.inv = 999; for (const e of G.ents) if (e.enemy) e.dead = true; });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const pl = G.player; const gy = pl.y + pl.h; G.crater(pl.x + 60, gy, 22); G.crater(pl.x + 120, gy, 26); G.crater(pl.x + 150, gy, 18); });
  await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/c1.png' });
  // walk into crater
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/c2.png' });
  console.log(await p.evaluate(() => JSON.stringify({ ground: G.player.ground, y: G.player.y.toFixed(1), ammo: Save.data.ammo, crates: G.ents.filter(e => e.ammoCrate).length })));
  // ammo use
  await p.keyboard.press('Digit4'); for (let i = 0; i < 6; i++) { await p.mouse.move(800, 300); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(1200); }
  console.log(await p.evaluate(() => JSON.stringify({ ammo: Save.data.ammo, gun: curGun().id })));
  await p.screenshot({ path: 'shots/c3.png' });
  await p.evaluate(() => { Scenes.go('shop'); SCENES.shop.tab = 3; Save.data.coins = 300; }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/c4.png' });
  console.log(errs.join('\n')); await b.close();
})();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  // all 8 worlds x 5 levels: flat ground, 3 fragments, exit, no pits
  console.log(await p.evaluate(() => { const out = []; for (let w = 0; w < 8; w++) for (let l = 0; l < 6; l++) { const d = generateLevel(w, l, 0); let pits = 0; for (let x = 1; x < d.w - 1; x++) { let s = false; for (let y = 0; y < d.h; y++) if (d.tiles[y * d.w + x] === TILE.SOLID || d.tiles[y * d.w + x] === TILE.ICE || d.tiles[y * d.w + x] === TILE.CONVR) s = true; if (!s) pits++; } out.push(w + '-' + l + ' w' + d.w + ' pits' + pits + ' fr' + d.ents.filter(e => e.t === 'fragment').length + ' en' + d.ents.filter(e => ENEMY_STATS[e.t]).length); } return out.join(' | '); }));
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.45; Save.data.flyTip = 1; Save.data.flyHint = 1; Save.data.seenTips.basic = 1; G.start(1, 2); Scenes.go('play'); G.player.inv = 9999; });
  await p.waitForTimeout(600);
  const st = () => p.evaluate(() => JSON.stringify({ x: G.player.x | 0, alive: G.ents.filter(e => e.enemy && !e.dead).length, horde: G.ents.filter(e => e.horde && !e.dead).length, drops: HORDE.drops.length, pods: HORDE.pods.length, heat: HORDE.heat.toFixed(2), ext: HORDE.extract && { t: HORDE.extract.t | 0, dur: HORDE.extract.dur, done: HORDE.extract.done }, ending: G.ending, hp: G.player.hp | 0 }));
  // let reinforcements come
  await p.evaluate(() => { for (let i = 0; i < 60 * 14; i++) { G.player.inv = 9999; G.update(1 / 60); } });
  console.log('t14', await st());
  await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/h1.png' });
  // orbital strike
  await p.mouse.move(700, 380); await p.keyboard.press('KeyV'); await p.waitForTimeout(1600); await p.screenshot({ path: 'shots/h2.png' }); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/h3.png' });
  console.log('strike', await st());
  // go to the extraction
  await p.evaluate(() => { const ex = HORDE.exit; G.player.x = ex.x - 90; G.player.y = ex.y; for (let i = 0; i < 60 * 12; i++) { G.player.inv = 9999; G.update(1 / 60); } });
  console.log('extract', await st()); await p.waitForTimeout(800); await p.screenshot({ path: 'shots/h4.png' });
  await p.evaluate(() => { for (let i = 0; i < 60 * 40 && !HORDE.extract.done; i++) { G.player.inv = 9999; G.update(1 / 60); } });
  console.log('shuttle', await st()); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/h5.png' });
  await p.evaluate(() => { const ex = HORDE.exit; G.player.x = ex.x + 4; G.player.y = ex.y + ex.h - G.player.h; for (let i = 0; i < 30; i++) G.update(1 / 60); });
  console.log('done', await st());
  // boss arena leviathan floor
  console.log(await p.evaluate(() => { G.start(6, 5); for (let i = 0; i < 120; i++) G.update(1 / 60); return 'boss ok ' + (G.boss ? G.boss.constructor.name + ' y' + (G.boss.y | 0) : 'none'); }));
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

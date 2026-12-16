const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + e.stack));
  const build = process.argv[2] || 'full';
  await p.goto('file://' + process.cwd() + '/build/' + build + '/index.html');
  const W = ms => p.waitForTimeout(ms); const shot = n => p.screenshot({ path: 'shots/f_' + n + '.png' });
  const waitScene = async (n, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { { const s = await p.evaluate(() => Scenes.name); if (s === n || (n === 'hub' && s === 'map')) return true; } await W(100); } console.log('timeout waiting', n, await p.evaluate(() => Scenes.name)); return false; };
  const press = async (k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await W(120); } };
  await W(500); await press('Enter'); await W(400); // lang
  await press('Enter'); await W(500); // new game
  await shot('intro'); await press('Escape'); await W(500); await shot('hub0');
  await p.evaluate(() => { for (const m in Save.data.mats) Save.data.mats[m] = 200; });
  await press('Enter'); await W(300); await shot('hub_build');
  await press('ArrowRight'); await shot('hub_recycle'); await press('ArrowRight'); await shot('hub_archives'); await press('ArrowRight'); await shot('hub_play');
  await press('Enter'); await W(400); await shot('map');
  await press('Enter'); await W(800); await shot('play');
  // walk to exit
  await p.evaluate(() => { const e = G.ents.find(e => e.type === 'exit'); if (HORDE.on) { HORDE.extract = { t: 0, dur: 0, done: true }; e.hidden = false; } G.player.x = e.x + 4; G.player.y = e.y + 8; });
  await W(1800); await waitScene('results'); await W(1200); await shot('results'); await press('Enter'); await waitScene('hub');
  // boss 1
  for (const [w, name] of [[0, 'compactor'], [2, 'sentinel'], [6, 'leviathan'], [7, 'omega']]) {
    await p.evaluate((w) => { Save.data.unlocked = { w, l: 5 }; G.start(w, 5); Scenes.go('play'); }, w);
    await W(500); await p.evaluate(() => { G.player.x = G.boss.ax + 60; }); await W(2600); await shot('boss_' + name);
    await p.evaluate(() => { G.player.inv = 99; });
    await W(3000); await shot('boss_' + name + '_2');
    await p.evaluate(() => { const bo = G.boss; if (bo.engines) { bo.engines.forEach((e, i) => { const s = bo.segs[e.seg]; bo.hitEngine({ x: s.x - 5, y: s.y - 5, w: 10, h: 10 }, 99999); }); } else { bo.shieldUp = false; bo.mult = 1; bo.hurt(99999, 1, 'shot'); } });
    if (name !== 'omega') { await W(2600); if (await p.evaluate(() => Scenes.name) === 'module') { await W(1000); await shot('module_' + name); await press('Enter'); await waitScene('play'); } else await W(1400); await p.evaluate(() => { const e = G.ents.find(e => e.type === 'exit'); if (e) { G.player.x = e.x + 4; G.player.y = e.y + 8; } }); await waitScene('results'); await W(1200); await shot('res_' + name); await press('Enter'); await waitScene('hub'); }
    else { await waitScene('ending'); }
  }
  await shot('ending_choose'); await press('ArrowDown'); await press('Enter'); await W(1000); await shot('ending_text');
  for (let i = 0; i < 4; i++) { await W(700); await press('Enter'); }
  await shot('credits'); await W(700); await press('Enter'); await W(600); await shot('title_ng');
  await press('ArrowDown'); await press('ArrowDown'); await press('Enter'); await W(400); await shot('settings');
  await p.evaluate(() => Scenes.go('achievements')); await W(300); await shot('ach');
  console.log('scene', await p.evaluate(() => Scenes.name), 'ng', await p.evaluate(() => Save.data.ng));
  console.log('ERRORS:\n' + errs.slice(0, 15).join('\n'));
  await b.close();
})();

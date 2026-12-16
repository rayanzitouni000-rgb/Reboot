const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.4; Save.data.flyTip = 1; G.start(0, 1); Scenes.go('play'); G.player.inv = 999; });
  await p.waitForTimeout(500);
  const st = () => p.evaluate(() => { const q = G.player; return JSON.stringify({ fly: !!q.fly, x: q.x | 0, y: q.y | 0, vx: q.vx | 0, vy: q.vy | 0, en: q.en | 0, pow: (q.flyPow || 0).toFixed(2), ground: q.ground, holes: (G.lv.holes || []).length, rub: RUBBLE.list.length }); });
  // jump, then second press -> takeoff
  await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('Space'); await p.waitForTimeout(150);
  console.log('takeoff', await st());
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(400); await p.keyboard.up('ArrowUp');
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.down('ShiftLeft'); await p.waitForTimeout(900);
  console.log('boost', await st()); await p.screenshot({ path: 'shots/f1.png' });
  await p.waitForTimeout(700); console.log('boost2', await st());
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('ArrowRight');
  await p.evaluate(() => { G.player.en = G.player.st.maxEn; });
  // dive
  await p.keyboard.down('ArrowDown'); await p.keyboard.down('ShiftLeft'); await p.waitForTimeout(1500); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('ArrowDown');
  console.log('dive', await st()); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/f2.png' });
  // laser into the ground
  await p.evaluate(() => { Save.data.abilities.hack = true; Save.data.gun = 4; Save.data.ammo = Save.data.ammo || {}; Save.data.ammo.laser = 999; });
  const pos = await p.evaluate(() => { const c = Cam.get(), q = G.player; return { x: (q.cx + 60 - c.x) * 2, y: (q.y + q.h + 6 - c.y) * 2 }; });
  await p.mouse.move(pos.x, pos.y); await p.mouse.down(); await p.waitForTimeout(1400); await p.screenshot({ path: 'shots/f3.png' }); await p.mouse.up();
  console.log('laser', await st());
  await p.waitForTimeout(600); await p.screenshot({ path: 'shots/f4.png' });
  // pierce: fly into a wall at full speed via direct setup
  const r = await p.evaluate(() => { const q = G.player, lv = G.lv; // find a thick wall to the right at player height
    for (let tx = Math.floor(q.cx / TS) + 3; tx < lv.w - 3; tx++) { let ty = Math.floor(q.cy / TS); if (lv.solidAt(tx, ty) && lv.solidAt(tx, ty + 1) && lv.solidAt(tx, ty + 2)) return { tx, ty }; } return null; });
  console.log('wall', JSON.stringify(r));
  if (r) { await p.evaluate(r => { const q = G.player; q.x = r.tx * TS - 60; q.y = r.ty * TS - 10; q.fly = true; q.flyPow = 1; q.vx = 520; q.vy = 0; q.en = 999; q.face = 1; }, r);
    await p.keyboard.down('ArrowRight'); await p.keyboard.down('ShiftLeft'); await p.waitForTimeout(350); await p.screenshot({ path: 'shots/f5.png' }); await p.waitForTimeout(500); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('ArrowRight');
    console.log('pierce', await st()); }
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  for (const [w, l, tod, x] of [[0, 1, 0.0, 30], [0, 1, 0.0, 70], [3, 2, 0.95, 50], [1, 2, 0.5, 40]]) {
    await p.evaluate(([w, l, tod, x]) => { Save.data = Save.newGame(0); Save.data.tod = tod; Save.data.seenTips.basic = 1; Save.data.flyHint = 1; Save.data.hordeTip = 1; G.start(w, l); Scenes.go('play'); G.player.inv = 9999; HORDE.next = 999; G.player.x = x * TS; }, [w, l, tod, x]);
    await p.waitForTimeout(900); await p.screenshot({ path: `shots/b_${w}_${x}.png` });
  }
  const n = await p.evaluate(() => { let bad = 0; const lv = G.lv; for (const bk of lv.decor.back) { const tx = Math.floor(bk.x / TS); for (let ty = Math.floor((bk.y - bk.h) / TS); ty < Math.floor(bk.y / TS); ty++) if (lv.t(tx, ty) === TILE.ONEWAY) bad++; } return bad; });
  console.log('poles through girders:', n); console.log(errs.join('\n') || 'no errors'); await b.close();
})();

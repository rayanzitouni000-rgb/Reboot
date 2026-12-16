const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(900);
  const shot = async (n, fn) => { await p.evaluate(fn); await p.waitForTimeout(700); await p.screenshot({ path: 'shots/ui_' + n + '.png' }); };
  await shot('title', () => { Save.settings.lang = 'fr'; Save.data = Save.newGame(0); Scenes.go('title'); });
  await shot('hub', () => Scenes.go('hub'));
  await shot('map', () => Scenes.go('map'));
  await shot('settings', () => Scenes.go('settings'));
  await shot('play', () => { Save.data.tod = 0.45; Save.data.seenTips.basic = 1; Save.data.flyHint = 1; Save.data.hordeTip = 1; G.start(0, 1); Scenes.go('play'); G.player.inv = 999; HORDE.next = 999; });
  await shot('pause', () => SCENES.play.openPause());
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();

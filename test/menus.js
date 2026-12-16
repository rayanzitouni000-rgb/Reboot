const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { Save.settings.lang = 'fr'; Save.data = Save.newGame(0); Scenes.go('hub'); }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/m_hub.png' });
  await p.evaluate(() => { Scenes.go('title'); }); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/m_title.png' });
  await p.evaluate(() => { G.moduleInfo = { abilities: ['cannon','dash'], oldPhase: 2, phase: 3, boss: 'guardian' }; Save.data.phase = 3; Scenes.go('module'); }); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/m_module.png' });
  console.log(errs.join('\n')); await b.close();
})();

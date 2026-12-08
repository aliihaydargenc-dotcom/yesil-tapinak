const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{width:390,height:844},{width:1366,height:900}]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400 && /\/src\/|\/assets\//.test(r.url())) errors.push(r.status()+' '+r.url()); });
      await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8000/', { waitUntil: 'load' });
      await page.waitForFunction(() => document.querySelectorAll('#map-grid .map-card').length === 6);
      await page.locator('#btn-start-game').click();
      await page.locator('#start-modal').waitFor({state:'hidden'});
      await page.waitForFunction(() => {
        const c=document.querySelector('#game-canvas');
        const p=c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data;
        return c.width>0 && c.height>0 && p[3]>0;
      });
      const before = Number(await page.locator('#gold-val').textContent());
      await page.keyboard.press('2');
      const canvas=page.locator('#game-canvas');
      const b=await canvas.boundingBox();
      await page.mouse.click(b.x+b.width*.578,b.y+b.height*.580);
      await page.waitForFunction(n=>Number(document.querySelector('#gold-val').textContent)<n,before);
      await page.locator('#btn-wave').click();
      await page.waitForFunction(()=>document.querySelector('#wave-val').textContent.startsWith('1/'));
      await page.locator('#btn-pause').click();
      await page.locator('#pause-overlay').waitFor({state:'visible'});
      await page.locator('#pause-overlay').click();
      await page.locator('#pause-overlay').waitFor({state:'hidden'});
      const save=await page.evaluate(()=>localStorage.getItem('ytg_v7_run'));
      assert(save,'wave-boundary save exists');
      await page.reload({waitUntil:'load'});
      await page.locator('#btn-resume-run').click();
      await page.locator('#start-modal').waitFor({state:'hidden'});
      assert.deepEqual(errors,[],'browser errors');
      console.log('PASS Chromium '+viewport.width+'x'+viewport.height+': boot, canvas, unit, wave, pause/resume, reload and checkpoint');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

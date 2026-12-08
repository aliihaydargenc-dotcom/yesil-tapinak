const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  try {
    for (const [viewport, mode] of [[{width:390,height:844},'webgl'],[{width:1366,height:900},'webgl'],[{width:390,height:844},'canvas']]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 600 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400 && /\/src\/|\/assets\//.test(r.url())) errors.push(r.status()+' '+r.url()); });
      const url=new URL(process.env.BASE_URL||'http://127.0.0.1:8000/');url.searchParams.set('debug','1');url.searchParams.set('renderer',mode);
      await page.goto(url.href, {waitUntil:'load'});
      await page.waitForFunction(() => document.querySelectorAll('#map-grid .map-card').length === 6);
      await page.locator('#btn-start-game').click();
      await page.locator('#start-modal').waitFor({state:'hidden'});
      await page.waitForFunction(expected=>document.querySelector('#game-canvas').dataset.renderer===expected,mode==='webgl'?'webgl2-hybrid':'canvas2d');
      await page.waitForFunction(()=>document.querySelector('#frame-metrics').textContent.includes('FPS'));
      const pixels=await page.evaluate(()=>{
        const c=document.querySelector('#game-canvas'),gpu=document.querySelector('#gpu-canvas');
        return {width:c.width,height:c.height,gpuHidden:gpu.hidden};
      });
      assert(pixels.width>0&&pixels.height>0);assert.equal(pixels.gpuHidden,mode==='canvas');
      if(mode==='webgl'){const glError=await page.evaluate(()=>document.querySelector('#gpu-canvas').getContext('webgl2').getError());assert.equal(glError,0,'WebGL living map shader');}
      console.log('FRAME '+mode+' '+viewport.width+'x'+viewport.height+' '+await page.locator('#frame-metrics').textContent());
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
      if(mode==='webgl'){
        await page.evaluate(()=>document.querySelector('#gpu-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
        await page.waitForFunction(()=>document.querySelector('#game-canvas').dataset.renderer==='canvas2d');
        assert(await page.locator('#gpu-canvas').isHidden());
      }
      const save=await page.evaluate(()=>localStorage.getItem('ytg_v7_run'));
      assert(save,'wave-boundary save exists');
      await page.reload({waitUntil:'load'});
      await page.locator('#btn-resume-run').click();
      await page.locator('#start-modal').waitFor({state:'hidden'});
      assert.deepEqual(errors,[],'browser errors');
      console.log('PASS Chromium '+mode+' '+viewport.width+'x'+viewport.height+': boot, canvas, unit, wave, pause/resume, reload and checkpoint');
      await page.close();
    }
    const auto=await browser.newPage({viewport:{width:390,height:844}});
    await auto.goto(process.env.BASE_URL||'http://127.0.0.1:8000/');
    await auto.waitForFunction(()=>document.querySelector('#game-canvas').dataset.renderer==='canvas2d');
    assert(await auto.locator('#gpu-canvas').isHidden());
    console.log('PASS automatic software GPU fallback');
    await auto.close();
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

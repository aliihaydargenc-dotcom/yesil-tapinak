const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl']});
const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:3000');await page.click('#home-campaign');await page.click('#btn-start-game');await page.waitForSelector('#game-canvas[data-renderer="canvas"]');
 const cdp=await context.newCDPSession(page);await cdp.send('HeapProfiler.collectGarbage');
 const before={heap:await cdp.send('Runtime.getHeapUsage'),dom:await cdp.send('Memory.getDOMCounters')};
 for(let i=0;i<10;i++){if(!await page.locator('#battle-info').evaluate(el=>el.open))await page.click('#battle-info summary');await page.click('#region-badge');await page.click('#btn-start-game');await page.waitForTimeout(150);}
 await cdp.send('HeapProfiler.collectGarbage');const after={heap:await cdp.send('Runtime.getHeapUsage'),dom:await cdp.send('Memory.getDOMCounters')};
 assert(after.dom.jsEventListeners<=before.dom.jsEventListeners+10,'bounded event listeners after ten restarts');
 assert(after.heap.usedSize-before.heap.usedSize<8*1048576,'bounded heap growth after forced GC');
 const base=require('./fixtures/v8-save.json');const run={...base.ytg_v7_run,hp:1,wave:0,units:[],bagRelics:[],gold:165,lootChoices:[],endless:false};
 await page.addInitScript(run=>{localStorage.setItem('ytg_v7_run',JSON.stringify(run));localStorage.removeItem('ytg_v7_run_backup')},run);
 await page.reload();await page.click('#btn-resume-run');await page.click('#btn-speed');await page.click('#btn-speed');await page.click('#btn-wave');
 await page.waitForTimeout(12000);console.log('DEFEAT PROBE',await page.locator('#hp-val').textContent(),await page.locator('#wave-val').textContent(),await page.locator('#pause-overlay').isVisible());await page.screenshot({path:'test-results/v11/defeat-probe.png'});
 await page.locator('#end-modal').waitFor({state:'visible',timeout:60000});assert.equal(await page.locator('#end-title').textContent(),'Savunma Kırıldı');await page.screenshot({path:'test-results/v11/defeat-mobile.png'});
 await page.setViewportSize({width:1366,height:900});await page.screenshot({path:'test-results/v11/defeat-desktop.png'});
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/v11/lifecycle.json',JSON.stringify({renderer:'Canvas, emulated mobile',iterations:10,gc:'HeapProfiler.collectGarbage before and after',before,after,errors},null,2));
 console.log('PASS ten restarts, heap/listener bounds, defeat UI, no uncaught error');
}finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

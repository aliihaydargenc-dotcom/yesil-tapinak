const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl']});const page=await browser.newPage({viewport:{width:390,height:844}});try{
 await page.goto('http://localhost:3000');await page.evaluate(()=>{window.oscillators=0;const base=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.oscillators++;return base.call(this)}});
 await page.click('#home-campaign');await page.click('#btn-start-game');await page.keyboard.press('q');const b=await page.locator('#game-canvas').boundingBox();await page.mouse.click(b.x+b.width*.5,b.y+b.height*.3);
 assert.equal(await page.evaluate(()=>window.oscillators),0,'default skill uses baked samples, no piercing oscillators');
 console.log('PASS sample-only default skill audio');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-webgl']});const p=await browser.newPage({viewport:{width:390,height:844}});try{
 await p.goto('http://localhost:3000');await p.click('#home-settings');await p.locator('#settings-modal:not([inert])').waitFor();await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'home-settings','nested dialog restores trigger');
 await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await p.click('#home-settings');await p.waitForTimeout(100);assert.equal(await p.locator('#settings-modal').evaluate(el=>el.inert),false,'bfcache restore keeps dialog activation');
 assert.equal(await p.getByRole('slider',{name:'Müzik ses seviyesi',exact:true}).count(),1);
 await p.locator('[data-auto-wave]').check();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('ytg_v4_meta')).settings.autoWave),true);await p.locator('[data-auto-wave]').uncheck();
 await p.screenshot({path:'test-results/v11/settings-mobile.png'});await p.keyboard.press('Escape');
 await p.click('#home-campaign');await p.click('#btn-start-game');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>document.activeElement.id),'game-canvas');
 console.log('PASS nested focus restoration, persisted-page lifecycle, named sliders, auto-wave settings and battlefield focus');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

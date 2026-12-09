const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 fs.mkdirSync('test-results/v11',{recursive:true});
 try{for(const [width,height] of [[360,800],[390,844],[844,390],[1366,900]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await p.goto(process.env.BASE_URL||'http://localhost:3000');await p.waitForSelector('#home-campaign',{timeout:5000});
 await p.screenshot({path:`test-results/v11/home-${width}.png`});
 await p.click('#home-settings');await p.waitForSelector('#settings-modal',{state:'visible'});
 const damage=p.locator('#settings-body [data-damage-text]');assert.equal(await damage.isChecked(),false);await damage.check();
 await p.keyboard.press('Escape');assert.equal(await p.locator('#settings-modal').isVisible(),false);
 await p.reload();await p.click('#home-settings');assert.equal(await damage.isChecked(),true);await p.keyboard.press('Escape');
 await p.click('#home-campaign');await p.screenshot({path:`test-results/v11/campaign-${width}.png`});await p.click('#btn-start-game');await p.waitForSelector('#game-canvas[data-region="1"]');
 const hud=await p.locator('#top-hud').boundingBox(), field=await p.locator('#game-canvas').boundingBox();assert(field.y>=hud.y+hud.height-1,'HUD has reserved space above battlefield');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no page overflow');
 for(const id of ['btn-speed','btn-info','btn-pause','btn-wave']){const box=await p.locator('#'+id).boundingBox();assert(box.width>=44&&box.height>=44,id+' touch size');}
 await p.keyboard.press('2');const canvas=await p.locator('#game-canvas').boundingBox();const horizontal=width>height; if(horizontal){assert(canvas.width>canvas.height,'landscape field must be wider than tall');const deck=await p.locator('#bottom-deck').boundingBox();assert(deck.x>=canvas.x+canvas.width-1,'control deck stays beside battlefield');} await p.mouse.click(canvas.x+canvas.width*(horizontal?.58:.578),canvas.y+canvas.height*(horizontal?1-.578:.58));await p.click('#btn-close-panel');await p.click('#btn-wave');await p.waitForTimeout(1000);await p.screenshot({path:`test-results/v11/battle-${width}.png`});
 assert.deepEqual(errors,[]);await context.close();console.log(`PASS V11 UI ${width}x${height}: menu, persisted settings, Escape, touch, placement, wave, network`);
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

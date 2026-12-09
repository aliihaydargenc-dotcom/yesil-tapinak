// Real DOM/canvas input only. No runtime state injection, boosted gold or damage.
const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');const {execFileSync}=require('node:child_process');
const OUT=path.resolve('test-results/v11');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const {REGIONS,UNIT_DEFS}=await import('../src/game-data.mjs');
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},recordVideo:{dir:OUT,size:{width:390,height:844}}});const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 try{
 await page.goto(process.env.BASE_URL||'http://localhost:3000');
 await page.evaluate(()=>{
  const AC=window.AudioContext;const original=AC.prototype.createDynamicsCompressor;
  AC.prototype.createDynamicsCompressor=function(){const c=original.call(this);const d=this.createMediaStreamDestination();c.connect(d);const rec=new MediaRecorder(d.stream);const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.start();window.finishAudio=()=>new Promise(resolve=>{rec.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}))};rec.stop()});return c;};
 });
 await page.click('#home-campaign');await page.click('#btn-start-game');await page.waitForSelector('#game-canvas[data-region="1"]');await page.click('#btn-speed');await page.click('#btn-speed');
 const region=REGIONS[0];const units=[];const types=['archer','shaman','mage','sage'];
 const clickAt=async(x,y)=>{const b=await page.locator('#game-canvas').boundingBox();await page.mouse.click(b.x+b.width*x,b.y+b.height*y);};
 const closePanel=async()=>{if(await page.locator('#unit-panel').isVisible())await page.click('#btn-close-panel');};
 let bossCaptured=false;const waveEvidence=[];
 for(let wave=1;wave<=20;wave++){
  if(await page.locator('#loot-modal').isVisible())await page.locator('.loot-opt').first().click();
  for(const pad of region.ranged){
   if(units.some(u=>u.x===pad.x&&u.y===pad.y))continue;
   const type=types[units.length%types.length];const gold=Number(await page.locator('#gold-val').textContent());if(gold<UNIT_DEFS[type].cost)continue;
   await page.locator(`.u-card[data-unit="${type}"]`).click();await clickAt(pad.x,pad.y);await closePanel();units.push({...pad,type,level:1});
  }
  for(const unit of units){
   if(unit.level>=3)continue;
   const gold=Number(await page.locator('#gold-val').textContent());if(gold<UNIT_DEFS[unit.type].upgradeCosts[unit.level-1])continue;
   await clickAt(unit.x,unit.y);await page.locator('#unit-panel').waitFor({state:'visible'});
   if(wave===2)await page.screenshot({path:path.join(OUT,'tower-panel-mobile.png')});
   const button=page.locator(unit.level===1?'.btn-upgrade':'.btn-spec').first();
   await button.click();unit.level++;await closePanel();
  }
  if(wave===20)fs.writeFileSync(path.join(OUT,'boss-checkpoint.json'),await page.evaluate(()=>localStorage.getItem('ytg_v7_run')));
  await page.click('#btn-wave');console.log('START wave',wave,'gold',await page.locator('#gold-val').textContent());
  if(wave===1)await page.screenshot({path:path.join(OUT,'first-wave-mobile.png')});
  let complete=false;
  for(let step=0;step<500;step++){
   await page.waitForTimeout(150);
   if(await page.locator('#end-modal').isVisible()){assert((await page.locator('#end-badge').textContent()).startsWith('ZAFER'),'campaign survives');complete=true;break;}
   if(await page.locator('#loot-modal').isVisible()){complete=true;break;}
   const label=await page.locator('#wave-btn-label').textContent();if(/^\d+\. (Dalga|BOSS)/.test(label)){complete=true;break;}
   if(!bossCaptured&&await page.locator('#boss-bar-wrap').isVisible()) {await page.screenshot({path:path.join(OUT,'boss-mobile.png')});bossCaptured=true;}
   if(step%12===0&&!await page.locator('#btn-thunder').isDisabled()){await page.click('#btn-thunder');await clickAt(.57,.3);}
   if(step%12===0&&!await page.locator('#btn-dragon-ult').isDisabled())await page.click('#btn-dragon-ult');
   if(wave===14&&step===10)await page.screenshot({path:path.join(OUT,'dense-battle-mobile.png')});
  }
  assert(complete,'wave completes within 75 seconds');waveEvidence.push({wave,hp:await page.locator('#hp-val').textContent(),gold:await page.locator('#gold-val').textContent()});
 }
 await page.locator('#end-modal').waitFor({state:'visible'});
 assert((await page.locator('#end-badge').textContent()).startsWith('ZAFER'),'final state is a real victory');
 await page.screenshot({path:path.join(OUT,'victory-mobile.png')});
 await page.setViewportSize({width:1366,height:900});await page.screenshot({path:path.join(OUT,'victory-desktop.png')});assert(bossCaptured);assert.deepEqual(errors,[]);
 const audio=await page.evaluate(()=>window.finishAudio?.());if(audio)fs.writeFileSync(path.join(OUT,'gameplay-audio.webm'),Buffer.from(audio,'base64'));
 fs.writeFileSync(path.join(OUT,'campaign-browser.json'),JSON.stringify({input:'DOM and canvas clicks, earned economy only',waves:waveEvidence,errors},null,2));
 const video=page.video();await context.close();const file=await video.path();fs.renameSync(file,path.join(OUT,'campaign-full.webm'));
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',path.join(OUT,'campaign-full.webm'),'-i',path.join(OUT,'gameplay-audio.webm'),'-t','75','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',path.join(OUT,'gameplay-75s.mp4')]);
 console.log('PASS real browser 20-wave campaign, boss, upgrades, victory and continuous 75-second gameplay video');
 }finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

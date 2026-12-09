const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const OUT=path.resolve('test-results/v11-performance');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const canvas=process.env.CANVAS_FALLBACK==='1';const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:canvas?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const [profile,width,height] of [['mobile',390,844],['desktop',1366,900]])for(const scenario of ['normal','dense']){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(scenario==='dense'){const save=JSON.parse(fs.readFileSync('test-results/v11/boss-checkpoint.json'));save.wave=13;save.lootChoices=[];await p.addInitScript(save=>localStorage.setItem('ytg_v7_run',JSON.stringify(save)),save);}
 await p.goto('http://localhost:3000');
 if(scenario==='dense')await p.click('#btn-resume-run');else {await p.click('#home-campaign');await p.click('#btn-start-game');}
 await p.click('#btn-wave');await p.waitForTimeout(2500);
 const intervals=await p.evaluate(()=>new Promise(resolve=>{const samples=[];let last,start;function tick(t){start??=t;if(last!==undefined)samples.push(t-last);last=t;if(t-start<8000)requestAnimationFrame(tick);else resolve(samples)}requestAnimationFrame(tick)}));
 const sorted=[...intervals].sort((a,b)=>a-b);const pct=q=>sorted[Math.ceil(sorted.length*q)-1];
 const summary={profile,scenario,renderer:await p.locator('#game-canvas').getAttribute('data-renderer'),gpu:canvas?'Canvas2D on cloud CPU':'SwiftShader software GPU',physicalDevice:false,viewport:{width,height},dpr:1,chromium:browser.version(),warmupMs:2500,sampleCount:intervals.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),longFrameFraction:intervals.filter(v=>v>33.3).length/intervals.length,averageFps:1000*intervals.length/intervals.reduce((a,b)=>a+b,0),towerCount:scenario==='dense'?10:0,enemyCount:'dynamic; not instrumented',errors,frameIntervalsMs:intervals};
 assert(intervals.length>15);assert.deepEqual(errors,[]);fs.writeFileSync(path.join(OUT,`${canvas?'canvas':'webgl'}-${profile}-${scenario}.json`),JSON.stringify(summary,null,2));console.log('MEASURED',JSON.stringify({...summary,frameIntervalsMs:undefined}));await context.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

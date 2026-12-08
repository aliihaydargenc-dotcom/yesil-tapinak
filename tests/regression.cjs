const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

async function main() {
const modules = {
  ...await import('../src/assets.mjs'),
  ...await import('../src/game-data.mjs'),
  ...await import('../src/renderer.mjs'),
  ...await import('../src/frame-clock.mjs'),
  ...await import('../src/gpu-scene.mjs'),
  ...await import('../src/frame-metrics.mjs'),
  ...await import('../src/combat-reactions.mjs'),
  ...await import('../src/battle-math.mjs'),
  enemyProgress: (await import('../src/battle-math.mjs')).getEnemyProgress
};
let imageDraws = 0;
const ctx = new Proxy({
  drawImage() { imageDraws++; },
  createRadialGradient() { return { addColorStop() {} }; },
  createLinearGradient() { return { addColorStop() {} }; }
}, { get(target, key) { return key in target ? target[key] : () => {}; } });

function boot(meta = null) {
  const elements = new Map();
  const storage = new Map();
  if (meta) storage.set('ytg_v4_meta', JSON.stringify(meta));
  function element() {
    const listeners = {};
    return {
      style: {}, dataset: {}, children: [], innerHTML: '', textContent: '',
      classList: { add() {}, remove() {}, toggle() {} },
      setAttribute() {}, getAttribute() { return null; },
      addEventListener(name, fn) { listeners[name] = fn; },
      click() { listeners.click?.({ target: this }); },
      appendChild(child) { this.children.push(child); },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { width: 390, height: 700 }; },
      getContext() { return ctx; }
    };
  }
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const listeners = {};
  const sandbox = {
    ...modules,
    console, performance: { now: () => 100 }, structuredClone,
    setTimeout() {}, clearTimeout() {}, Image: class { complete = true; naturalWidth = 64; }, Uint8Array,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)
    },
    window: {
      innerWidth: 390, devicePixelRatio: 1,
      addEventListener(name, fn) { listeners[name] = fn; },
      matchMedia() { return { addEventListener() {} }; }
    },
    document: {
      getElementById: getElement, querySelectorAll: () => [],
      createElement: element, addEventListener() {}
    }
  };
  let source = fs.readFileSync(path.join(__dirname, '../src/game.mjs'), 'utf8')
    .replace(/^import .*;\n/gm, '');
  source = source.replace(/\}\)\(\);\s*$/, `globalThis.game = {
    createFreshState, loadRegionData, placeUnitOnPad, startNextWave, finishGame,
    saveRunCheckpoint, loadSavedRun, restoreSavedRun, isValidSavedRun,
    pickTarget, openRelicLoot, renderMapGrid, getMaxGateHp,
    getAscendCost, computeWaveScale, spawnEnemy, update, render, addFloatText,
    get state(){return state}, set state(value){state=value},
    get meta(){return meta}, get pads(){return activePads},
    get region(){return activeRegion}, get difficulty(){return activeDifficulty}
  };})();`);
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  const game = sandbox.game;
  game.state = game.createFreshState();
  game.state.started = true;
  getElement('start-modal').style.display = 'none';
  getElement('info-modal').style.display = 'none';
  return { game, storage, getElement, listeners };
}

const { game: g, storage, getElement, listeners } = boot({
  jade: -4, cleared: {}, achs: 5, talents: { gold: 999 }, daily: { stats: 'broken' }
});
assert.equal(g.meta.jade, 0);
assert.equal(g.meta.talents.gold, 5);
assert.equal(g.meta.cleared.length, 0);
g.state.paused = true;
g.startNextWave();
assert.equal(g.state.wave, 0);
g.state.paused = false;
assert(g.placeUnitOnPad(g.pads.find(p => p.kind === 'ranged'), 'archer'));
g.state.units[0].targetMode = 'boss';
g.saveRunCheckpoint();
const checkpoint = storage.get('ytg_v7_run');
const saved = g.loadSavedRun();
assert(saved);
assert.equal(saved.units[0].targetMode, 'boss');
g.state.waveActive = true;
g.state.gold += 500;
g.saveRunCheckpoint();
assert.equal(storage.get('ytg_v7_run'), checkpoint);
assert(g.restoreSavedRun(saved));
assert.equal(g.state.gold, saved.gold);
assert.equal(g.state.units[0].targetMode, 'boss');
const bad = structuredClone(saved);
bad.units[0].type = 'unknown';
assert.equal(g.isValidSavedRun(bad), false);
assert.equal(g.restoreSavedRun(bad), false);
const duplicate = structuredClone(saved);
duplicate.units.push(duplicate.units[0]);
assert.equal(g.isValidSavedRun(duplicate), false);
const invalidCoords = structuredClone(saved);
invalidCoords.units[0].x = 999;
assert(g.restoreSavedRun(invalidCoords));
assert.equal(g.state.units[0].x, g.pads.find(p => p.id === saved.units[0].padId).x);

g.openRelicLoot();
const pending = g.loadSavedRun();
assert.equal(pending.lootChoices.length, 3);
const choices = JSON.stringify(pending.lootChoices);
assert(g.restoreSavedRun(pending));
assert.equal(JSON.stringify(g.state.lootChoices), choices);
assert.equal(g.state.lootPending, true);

g.state = g.createFreshState();
g.state.started = true;
g.state.wave = 10;
g.state.bossKills = 2;
g.state.leaks = 1;
g.state.hp = g.getMaxGateHp();
g.finishGame(true);
assert(!g.meta.achs.includes('flawless'));
const jade = g.meta.jade;
g.state.endless = true;
g.state.ended = false;
g.state.wave = 11;
g.finishGame(false);
assert.equal(g.meta.jade - jade, 6);
const paid = g.meta.jade;
g.state.ended = false;
g.finishGame(false);
assert.equal(g.meta.jade, paid);

g.state = g.createFreshState();
g.state.started = true;
const enemy = { id: 1, hp: 500, x: .5, y: .5, wp: 15 };
const boss = { id: 2, hp: 100, x: .5, y: .5, wp: 2, isBoss: true };
g.state.enemies = [enemy, boss];
assert.equal(g.pickTarget({ type: 'archer', targetMode: 'boss' }, {}, { globalRange: true }).id, 2);
g.state.enemies = [enemy];
assert.equal(g.pickTarget({ type: 'archer', targetMode: 'boss' }, {}, { globalRange: true }).id, 1);

g.renderMapGrid();
getElement('region-badge').click();
getElement('map-grid').children.at(-1).click();
assert.equal(g.region.id, 1);
getElement('btn-return-battle').click();
assert.equal(g.region.id, 1);
assert.equal(g.state.paused, false);
listeners.blur();
assert.equal(g.state.paused, true);
console.log('PASS save validation, checkpoint replay, pending loot, reward accounting, boss targeting, menu return, automatic pause');

// Endless pressure grows independently of campaign balance.
g.loadRegionData(4, 'normal');
g.state = g.createFreshState();
g.state.started = true;
g.state.wave = 10;
const campaignScale = g.computeWaveScale();
assert.equal(campaignScale, (1 + 9 * 0.22 + 6 * 0.14) * g.region.diffMult * g.difficulty.hpMult);
g.state.endless = true;
g.state.wave = 36;
assert(g.computeWaveScale() > 3 * (1 + 35 * .22 + 32 * .14) * Math.pow(1.072, 22) * g.region.diffMult);
assert.equal(g.getAscendCost({ ascend: 4 }), 440);
assert.equal(g.getAscendCost({ ascend: 14 }), 3640);
const enemyUnderControl = g.spawnEnemy('terracotta');
const startY = enemyUnderControl.y;
for (let frame = 0; frame < 100; frame++) {
  enemyUnderControl.stunTimer = 2;
  g.update(.05);
}
assert(enemyUnderControl.y !== startY, 'Endless enemies must move during their recovery windows');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
assert(html.includes('<details id="battle-info">'));
assert(!html.includes('<details id="battle-info" open'));
assert.equal((html.match(/id="mut-banner"/g) || []).length, 1);
console.log('PASS campaign scaling, endless pressure, late ascension costs, continuous-stun recovery, collapsed battle information');

// Exercise the extracted renderer through the real game wiring using a mock Canvas context.
g.state = g.createFreshState();
g.state.started = true;
assert(g.placeUnitOnPad(g.pads.find(p => p.kind === 'ranged'), 'archer'));
g.spawnEnemy('terracotta');
const beforeDraw = imageDraws;
g.render();
assert(imageDraws - beforeDraw >= 3, 'Renderer should draw map, placed unit and enemy');
assert(html.includes('src="./src/game.mjs"'));
assert(html.includes('href="./src/game.css"'));
for (const src of [...Object.values(modules.ASSET_SRCS), ...Object.values(modules.AUDIO_SRCS)]) {
  assert(fs.existsSync(path.join(__dirname, '..', src)), 'Missing asset: ' + src);
}
console.log('PASS renderer wiring, extracted entrypoints, asset manifest');
for(const hz of [30,60,120,144]){
  const clock=modules.createFrameClock();clock.reset(0);let ticks=0;
  for(let i=1;i<=hz;i++)clock.advance(i*1000/hz,dt=>{assert.equal(dt,1/60);ticks++;});
  assert.equal(ticks,60,'fixed ticks at '+hz+' Hz');
  assert.equal(clock.advance(10000,()=>{}),3);
  clock.reset(10000);assert.equal(clock.advance(10000,()=>{}),0);
}
g.state.floatTexts=[];
g.addFloatText(.4,.5,'+10','#fff');g.addFloatText(.4,.5,'+10','#fff');
assert.equal(g.state.floatTexts.length,1);assert.equal(g.state.floatTexts[0].count,2);
for(let i=0;i<100;i++)g.addFloatText(.4,.5,'+'+i,'#fff');
assert(g.state.floatTexts.length<=24);
console.log('PASS fixed clock, catch-up, combat text budget');
const metrics=modules.createFrameMetrics(4);for(let i=0;i<=6;i++)metrics.sample(i*20);assert.equal(metrics.summary().samples,4);assert.equal(metrics.summary().fps,50);assert.equal(metrics.summary().p95,20);assert.equal(modules.createGpuScene(null),null);console.log('PASS bounded metrics and unavailable GPU fallback');
const anim=await import('../src/animation.mjs');
assert.equal(anim.frameIndex(0),0);assert.equal(anim.frameIndex(.125),1);assert.equal(anim.poseFrame(1),5);
const e={id:2,wp:1};const offset=anim.enemyVisualOffset(e,[{x:0,y:0},{x:0,y:1}],360,640);assert(Math.abs(offset.x)<=5&&offset.y===0);assert.deepEqual(anim.enemyVisualOffset({...e,isBoss:true},[],360,640),{x:0,y:0});
const hot={burnTimer:1,slowTimer:1};assert.equal(modules.thermalShock(hot,100,0,{}),12);assert.equal(modules.thermalShock({...hot,isBoss:true},1000,0,{}),35);assert.equal(modules.thermalShock({...hot,nextThermalShockAt:2},100,1,{}),0);assert.equal(modules.thermalShock({burnTimer:1},100,0,{}),0);assert.equal(modules.thermalShock(hot,100,0,null),0);console.log('PASS sprite frame selection, visual lane offset and thermal shock bounds');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

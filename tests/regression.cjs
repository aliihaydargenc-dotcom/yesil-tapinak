const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

async function main() {
const modules = {
  ...await import('../src/assets.mjs'),
  ...await import('../src/campaign.mjs'),
  ...await import('../src/game-data.mjs'),
  ...await import('../src/frame-clock.mjs'),
  ...await import('../src/battle-math.mjs'),
  enemyProgress: (await import('../src/battle-math.mjs')).getEnemyProgress
};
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

    };
  }
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const listeners = {};
  let battleSource;
  const sandbox = {
    startBattle(_parent, source) { battleSource = source; },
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
    getAscendCost, computeWaveScale, spawnEnemy, damageEnemy, computeUnitStats, update, addFloatText, upgradeUnit, ascendUnit, castThunderAt, castDragonSweep,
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
  return { game, storage, getElement, listeners, get battleSource() { return battleSource; } };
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

const integration = boot();
integration.listeners.load();
const battle = integration.battleSource;
assert.equal(battle.getFrame().activeRegion.id, 1);
assert(integration.game.placeUnitOnPad(integration.game.pads.find(p => p.kind === 'ranged'), 'archer'));
integration.game.spawnEnemy('terracotta');
assert.equal(battle.getFrame().state.units[0].type, 'archer');
assert.equal(battle.getFrame().state.enemies[0].type, 'terracotta');
assert(html.includes('src="./src/game.mjs"'));
assert(html.includes('href="./src/game.css"'));
for (const src of [...Object.values(modules.ASSET_SRCS), ...Object.values(modules.AUDIO_SRCS)]) {
  assert(fs.existsSync(path.join(__dirname, '../public-v11', src)), 'Missing asset: ' + src);
}
console.log('PASS Phaser scene boundary and asset manifest');
const tactics = boot().game;
tactics.loadRegionData(3);
tactics.state = tactics.createFreshState();
tactics.state.started = true;
tactics.state.wave = 5;
const protectedEnemy = tactics.spawnEnemy('terracotta');
assert.equal(protectedEnemy.wardCharges, 2);
assert(tactics.damageEnemy(protectedEnemy, 30, '#fff', false, false, { dmgKind: 'physical' }) < 15);
assert.equal(protectedEnemy.wardCharges, 1);
assert.equal(tactics.damageEnemy(protectedEnemy, 30, '#fff', true, false, { dmgKind: 'magic' }), 30);
assert.equal(protectedEnemy.wardCharges, 0);
const [archerPad, shamanPad] = tactics.pads.filter(p => p.kind === 'ranged');
tactics.state.gold = 500;
assert(tactics.placeUnitOnPad(archerPad, 'archer'));
assert(tactics.placeUnitOnPad(shamanPad, 'shaman'));
const [archer, shaman] = tactics.state.units;
shaman.x = archer.x + .1;
shaman.y = archer.y;
assert.equal(tactics.computeUnitStats(archer).slowHit, .24);
shaman.x = archer.x + .3;
assert.equal(tactics.computeUnitStats(archer).frostVolley, false);
console.log('PASS jade ward charges, magic interruption and frost volley positioning');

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
const quiet = boot().game;
quiet.spawnEnemy('wolf');
quiet.damageEnemy(quiet.state.enemies[0], 4);
assert.equal(quiet.state.floatTexts.filter(f => /^[-+]?\d/.test(f.text)).length, 0, 'damage text defaults off');
assert.equal(quiet.meta.settings.damageText, false);
quiet.meta.settings.damageText = true;
quiet.damageEnemy(quiet.state.enemies[0], 4);
assert(quiet.state.floatTexts.some(f => f.text === '-4'), 'opt in shows damage');
assert.equal(modules.REGIONS[0].waveCount, 20, 'first campaign has twenty waves');
console.log('PASS V11 damage preference and twenty-wave campaign');
if (process.env.BALANCE === '1') {
const summaries=[];
for (const strategy of [['archer','shaman','mage','sage'],['mage','archer','sage','shaman']]) {
 const sim=boot().game;sim.state.gold=sim.region.startGold;sim.state.speed=3;
 let ticks=0;
 for(let wave=1;wave<=20&&!sim.state.ended;wave++) {
  sim.state.lootPending=false;sim.state.paused=false;
  const pads=sim.pads.filter(p=>p.kind==='ranged');
  // Spend earned income only. Build a line, then upgrade it.
  for(const pad of pads) if(!sim.state.units.some(u=>u.padId===pad.id)) {
   const type=strategy[sim.state.units.length%strategy.length];
   if(sim.state.gold>=modules.UNIT_DEFS[type].cost) sim.placeUnitOnPad(pad,type);
  }
  for(const u of sim.state.units) if(u.level<3) sim.upgradeUnit(u.id,Object.keys(modules.UNIT_DEFS[u.type].specs)[0]);
  sim.startNextWave();let safety=0;
  while(sim.state.waveActive&&!sim.state.ended&&safety++<30000) {
   sim.state.lootPending=false;sim.state.paused=false;
   if(sim.state.thunderCd<=0&&sim.state.enemies.length>=3) {const e=sim.state.enemies[0];sim.castThunderAt(e.x,e.y);}
   if(sim.state.dragonFury>=100)sim.castDragonSweep();
   sim.update(1/60);ticks++;
  }
 }
 const summary={strategy,wave:sim.state.wave,hp:sim.state.hp,gold:sim.state.gold,kills:sim.state.kills,ticks};summaries.push(summary);console.log('BALANCE',JSON.stringify(summary));
 assert.equal(sim.state.wave,20,'strategy reaches wave 20');assert(sim.state.hp>0,'strategy survives final boss');assert(sim.state.ended,'victory ends campaign');
}
fs.mkdirSync('test-results/v11',{recursive:true});fs.writeFileSync('test-results/v11/balance.json',JSON.stringify(summaries,null,2));
}
const recovery=boot();recovery.game.saveRunCheckpoint();
const backup=recovery.storage.get('ytg_v7_run');recovery.storage.set('ytg_v7_run_backup',backup);recovery.storage.set('ytg_v7_run','{corrupt');
assert(recovery.game.loadSavedRun(),'valid backup survives corrupt primary');
assert.equal(recovery.storage.get('ytg_v7_run'),'{corrupt','read does not overwrite forensic source');
const lootReplay=boot();lootReplay.game.openRelicLoot();
const pendingRng=JSON.parse(lootReplay.storage.get('ytg_v7_run'));
assert(lootReplay.game.restoreSavedRun(pendingRng));
assert.equal(JSON.parse(lootReplay.storage.get('ytg_v7_run')).rngState,pendingRng.rngState,'reopening saved loot must not advance gameplay RNG');
console.log('PASS fixed clock, catch-up, combat text budget');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

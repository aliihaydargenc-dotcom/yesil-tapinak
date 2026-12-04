const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');

function boot(meta = null) {
  const elements = new Map();
  const storage = new Map();
  if (meta) storage.set('ytg_v4_meta', JSON.stringify(meta));
  function element() {
    const listeners = {};
    return {
      style: {}, dataset: {}, children: [], innerHTML: '', textContent: '',
      classList: { add() {}, remove() {}, toggle() {}, contains(){return false} },
      setAttribute() {}, getAttribute() { return null; },
      addEventListener(name, fn) { listeners[name] = fn; },
      click() { listeners.click?.({ target: this }); },
      appendChild(child) { this.children.push(child); },
      querySelectorAll() { return []; },
      getBoundingClientRect() { return { width: 390, height: 700 }; },
      getContext() { return {}; }
    };
  }
  const getElement = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const listeners = {};
  const sandbox = {
    console, performance: { now: () => 100 }, structuredClone,
    setTimeout() {}, clearTimeout() {}, Image: class {}, Uint8Array,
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
  let source = fs.readFileSync(path.join(__dirname, '../game.js'), 'utf8');
  source = source.replace(/\}\)\(\);\s*$/, `globalThis.game = {
    createFreshState, loadRegionData, placeUnitOnPad, startNextWave, finishGame, REGIONS, UNIT_DEFS, EXTRA_SKILLS, buildEndlessWave, castThunderAt, castGoldSwordStorm, damageEnemy, computeUnitStats, upgradeUnit, buyExtraSkill, drawEnemyBars, render, addFloatText, applyOnHitEffects,
    saveRunCheckpoint, loadSavedRun, restoreSavedRun, isValidSavedRun,
    pickTarget, openRelicLoot, renderMapGrid, getMaxGateHp,
    getAscendCost, computeWaveScale, spawnEnemy, update,
    get state(){return state}, set state(value){state=value},
    get meta(){return meta}, get pads(){return activePads},
    get region(){return activeRegion}, get difficulty(){return activeDifficulty}
  };})();`);
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../art.js'),'utf8'),sandbox); sandbox.YTArt=sandbox.window.YTArt;
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../audio.js'),'utf8'),sandbox); sandbox.YTAudio=sandbox.window.YTAudio;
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
const enemy = { id: 1, hp: 500, x: .5, y: .5, wp: 4 };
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
assert.equal(campaignScale, (1 + 9 * 0.24 + 6 * 0.19) * g.region.diffMult * g.difficulty.hpMult);
g.state.endless = true;
g.state.wave = 36;
assert(g.computeWaveScale() > campaignScale * 5);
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


// V8: 11 concrete routes, non-overlapping pads, preserved legacy pad ids.
assert.equal(g.REGIONS.length,11);
assert.equal(Object.keys(g.UNIT_DEFS).length,8);
assert.equal(g.EXTRA_SKILLS.length,4);
const oldCounts=[10,9,10,11,9,9];
for(const r of g.REGIONS){
  assert.equal(r.melee.length,5);
  assert.equal(r.ranged.length,r.id<=6?oldCounts[r.id-1]:10,`ranged count ${r.id}`);
  const pts=[...r.ranged,...r.melee];
  assert.equal(new Set(pts.map(p=>p.x+':'+p.y)).size,pts.length);
  assert(pts.every(p=>p.x>0&&p.x<1&&p.y>0&&p.y<1));
  assert(r.path[0].y<.1&&r.path.at(-1).y>.9);
  g.loadRegionData(r.id,'normal');g.state=g.createFreshState();g.state.started=true;
  assert.equal(g.pads.length,pts.length);
  assert.equal(g.state.autoWave,false);
  assert(g.placeUnitOnPad(g.pads.find(p=>p.kind==='ranged'),'archer'));
  const sv=g.loadSavedRun();assert(g.restoreSavedRun(sv));
  assert.equal(g.region.id,r.id);
}
assert.equal(new Set(g.REGIONS.map(r=>JSON.stringify(r.path))).size,11);
assert.notDeepEqual(g.buildEndlessWave(50,1),g.buildEndlessWave(60,1));
assert.notDeepEqual(g.buildEndlessWave(50,1).map(e=>e.t),g.buildEndlessWave(70,1).map(e=>e.t));
assert(g.buildEndlessWave(80,1).filter(e=>e.t.startsWith('boss')).length===3);
g.loadRegionData(1,'normal');g.state=g.createFreshState();g.state.started=true;
g.state.autoWave=true;for(let i=0;i<120;i++)g.update(.05);assert.equal(g.state.wave,0,'Auto-wave must not advance');
g.state.gold=5000;
const p=g.pads.find(p=>p.kind==='ranged');
assert(g.placeUnitOnPad(p,'frost'));
const u=g.state.units[0];
g.upgradeUnit(u.id,null);g.upgradeUnit(u.id,'a');
assert(g.computeUnitStats(u).slowHit>=.62);
assert(g.computeUnitStats(u).freezeChance>=.32);
g.buyExtraSkill(u.id,'crit_rune');g.buyExtraSkill(u.id,'frost_rune');g.buyExtraSkill(u.id,'pierce_rune');
assert.equal(u.skills.length,2);
const wpad=g.pads.find(p=>p.kind==='ranged'&&p.id!==u.padId);
assert(g.placeUnitOnPad(wpad,'warden'));
const w=g.state.units[1];const wstats=g.computeUnitStats(w);
assert(wstats.antiHeal&&wstats.armorShred>=4);
g.state.wave=8;g.state.waveActive=true;
const normal=g.spawnEnemy('terracotta',{x:.5,y:.45});
const boss2=g.spawnEnemy('boss_final',{x:.53,y:.45});
const firstHp=normal.hp,bossHp=boss2.hp;
g.castThunderAt(.5,.45);
assert(normal.hp<firstHp&&boss2.hp<bossHp);assert(g.state.thunderCd>0);assert(normal.stunTimer>=2);
const hpAfter=normal.hp;g.castThunderAt(.5,.45);assert.equal(normal.hp,hpAfter);
const gold=g.state.gold;g.castGoldSwordStorm();assert.equal(g.state.gold,gold-120);assert(g.state.frostCd===24);assert(normal.stunTimer>=3);
assert(g.state.effects.some(e=>e.kind==='froststorm'));assert(g.state.effects.some(e=>e.kind==='thunder'));
g.castGoldSwordStorm();assert.equal(g.state.gold,gold-120,'Frost cooldown enforced');
const resistant=g.spawnEnemy('spirit_warden',{x:.5,y:.5});
const resistHp=resistant.hp;g.damageEnemy(resistant,100,'#fff',true,false,{dmgKind:'magic'});assert.equal(resistHp-resistant.hp,52);
g.state.floatTexts=[];g.addFloatText(.5,.5,'BOSS GELİYOR!','#fff',18);g.addFloatText(.5,.5,'-50','#fff',18);assert.equal(g.state.floatTexts.length,0);
g.meta.settings.damageNumbers=true;for(let i=0;i<10;i++)g.addFloatText(.5,.5,'-50','#fff',18);assert.equal(g.state.floatTexts.length,5);
console.log('PASS 11 unique map routes and pad migration, 8 heroes and 4 runes, no automated waves, late-wave tiers, frost and lightning actual effects, cooldown, magic resistance, number setting');

// Real simulation with no combat intervention, a two-unit starter line on all maps.
for(const r of g.REGIONS){
 g.loadRegionData(r.id,'normal');g.state=g.createFreshState();g.state.started=true;
 const first=g.pads.find(p=>p.kind==='melee');
 const nearest=g.pads.filter(p=>p.kind==='ranged').sort((a,b)=>Math.hypot(a.x-first.x,(a.y-first.y)*1.6)-Math.hypot(b.x-first.x,(b.y-first.y)*1.6))[0];
 assert(g.placeUnitOnPad(first,'monk'));assert(g.placeUnitOnPad(nearest,'archer'));
 g.startNextWave(); assert.equal(g.state.wave,1);
 for(let frame=0;frame<2400&&g.state.waveActive&&!g.state.ended;frame++)g.update(.05);
 assert.equal(g.state.waveActive,false,`wave did not resolve: ${r.name}`);
 assert(!g.state.ended,`opening is unwinnable with starter pair: ${r.name}`);
 console.log('MAP',r.id,'wave 1 resolved, hp',g.state.hp,'kills',g.state.kills);
}
console.log('PASS opening battle simulation across all 11 regions');
// Audio synthesis produces finite, non-silent, bounded samples for all combat cues.
const audioVM={window:{}};vm.createContext(audioVM);vm.runInContext(fs.readFileSync(path.join(__dirname,'../audio.js'),'utf8'),audioVM);
const buffers=audioVM.window.YTAudio.build({sampleRate:22050,createBuffer(ch,len,sr){const data=new Float32Array(len);return {getChannelData(){return data},length:len,sampleRate:sr};}});
for(const name of ['monk','archer','mage','shaman','sage','dragon_attack','frost_attack','warden','thunder','frost','dragon']){
 const data=buffers[name].getChannelData(0);let peak=0,sum=0;
 for(const v of data){assert(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v}
 assert(peak>.05&&peak<=1);assert(sum/data.length>1e-5);
}
assert.notDeepEqual(buffers.frost.getChannelData(0),buffers.thunder.getChannelData(0));
console.log('PASS audio sample bounds and distinct combat cues');

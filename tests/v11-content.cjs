const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
 const {REGIONS,ENEMY_DEFS,UNIT_DEFS}=await import('../src/game-data.mjs');
 const {SLICE_WAVES,createSeededRandom}=await import('../src/campaign.mjs');
 assert.equal(SLICE_WAVES.length,20);
 assert.equal(SLICE_WAVES[9].groups.some(g=>g.t==='boss_mini'),true);
 assert.equal(SLICE_WAVES[19].groups.some(g=>g.t==='boss_final'),true);
 assert(new Set(SLICE_WAVES.map(w=>w.lesson)).size>=12);
 for(const w of SLICE_WAVES) for(const g of w.groups) {assert(ENEMY_DEFS[g.t]);assert(g.n>0&&g.gap>0);}
 const a=createSeededRandom(7),b=createSeededRandom(7);for(let i=0;i<100;i++) assert.equal(a(),b());
 const continuation=createSeededRandom(a.state());assert.equal(a(),continuation());
 assert.equal(REGIONS.length,6);assert(Object.keys(UNIT_DEFS).length>=5);
 assert(fs.readFileSync('vite.config.ts','utf8').includes("publicDir: 'public-v11'"));
 const source=fs.readFileSync('src/engine/actors.ts','utf8');assert(!source.includes('new SkeletonPool'), 'use independent drawn sprite poses on both renderers');
 console.log('PASS V11 authored waves, deterministic RNG, original public directory and animation path');
})().catch(e=>{console.error(e);process.exitCode=1});

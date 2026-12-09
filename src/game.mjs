import { ASSET_SRCS, AUDIO_SRCS } from './assets.mjs';
import { DIFFICULTIES, TARGET_MODES, ENDLESS_MUTATIONS, REGIONS, UNIT_DEFS, EXTRA_SKILLS, RELIC_POOL, ENEMY_DEFS, SYNERGY_DEFS, TALENT_DEFS, ACH_DEFS, DAILY_QUEST_POOL, getTodayKey, getDailyQuestsForDate } from './game-data.mjs';
import { startBattle } from './engine/battle-scene.ts';
import { createFoley } from './engine/foley.ts';
import { createFrameClock } from './frame-clock.mjs';
import { getEnemyProgress as enemyProgress, selectTarget, waveScale } from './battle-math.mjs';

(function() {
  'use strict';
  // === LAYERED STEREO STUDIO AUDIO ENGINE (Parallel Decode + Volume Sliders + Compressor) ===
  let audioCtx = null, masterComp = null, bgmSource = null, bgmGain = null, sfxGain = null;
  let bgmEnabled = true, sfxEnabled = true;
  let bgmVolume = 0.34, sfxVolume = 0.75;
  const audioBuffers = {};
  let audioInitialized = false, audioInitPromise = null;
  const lastSfxAt = {};
  const MAX_VOICES = 24;
  let activeVoices = 0;
  function trackVoice(source, nodes) {
    activeVoices++;
    let released=false;
    const release=()=>{if(released)return;released=true;activeVoices--;for(const node of [source,...nodes]){try{node.disconnect();}catch(_){}}};
    source.onended=release;return release;
  }
  let lastKiaiAt = 0;
  let customBgm = null, musicRevision = 0;

  function b64ToAB(uri) {
    const idx = uri.indexOf(',');
    const bin = atob(idx >= 0 ? uri.slice(idx + 1) : uri);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function applyAudioSettings(settings) {
    if (!settings) return;
    if (typeof settings.bgmEnabled === 'boolean') bgmEnabled = settings.bgmEnabled;
    if (typeof settings.sfxEnabled === 'boolean') sfxEnabled = settings.sfxEnabled;
    if (typeof settings.bgmVolume === 'number') bgmVolume = Math.max(0, Math.min(1, settings.bgmVolume));
    if (typeof settings.sfxVolume === 'number') sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    if (bgmGain && audioCtx) bgmGain.gain.setTargetAtTime(bgmEnabled ? bgmVolume : 0, audioCtx.currentTime, 0.05);
    if (sfxGain && audioCtx) sfxGain.gain.setTargetAtTime(sfxEnabled ? sfxVolume : 0, audioCtx.currentTime, 0.05);
  }

  async function initAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      Object.assign(audioBuffers, createFoley(audioCtx));
      masterComp = audioCtx.createDynamicsCompressor();
      masterComp.threshold.value = -14;
      masterComp.knee.value = 18;
      masterComp.ratio.value = 4;
      masterComp.attack.value = 0.003;
      masterComp.release.value = 0.16;
      masterComp.connect(audioCtx.destination);

      bgmGain = audioCtx.createGain();
      bgmGain.gain.value = bgmEnabled ? bgmVolume : 0;
      bgmGain.connect(masterComp);

      sfxGain = audioCtx.createGain();
      sfxGain.gain.value = sfxEnabled ? sfxVolume : 0;
      sfxGain.connect(masterComp);
    }
    if (audioCtx.state === 'suspended') {
      try { await audioCtx.resume(); } catch (_) {}
    }
    if (audioInitialized) { startBgm(); return; }
    if (audioInitPromise) return audioInitPromise;
    audioInitialized = true;

    const entries = Object.entries(AUDIO_SRCS);
    audioInitPromise = Promise.all(entries.map(async ([k, uri]) => {
      try {
        const response = await fetch(uri);
        if (!response.ok) return;
        audioBuffers[k] = await audioCtx.decodeAudioData(await response.arrayBuffer());
        if (k === 'bgm') startBgm();
      } catch (_) {}
    }));
    return audioInitPromise;
  }

  function startBgm() {
    if (!audioCtx || !(customBgm || audioBuffers.bgm) || bgmSource) return;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = customBgm || audioBuffers.bgm;
      src.loop = true;
      src.connect(bgmGain);
      src.start(0);
      bgmSource = src;
    } catch (_) {}
  }

  function restartBgm() {
    if (bgmSource) {
      try { bgmSource.stop(); bgmSource.disconnect(); } catch (_) {}
      bgmSource = null;
    }
    startBgm();
  }

  async function chooseLocalMusic(file, status) {
    if (!file) return;
    const revision = ++musicRevision;
    if (file.size > 20 * 1024 * 1024) { status.textContent = 'En fazla 20 MB ses dosyası seç.'; return; }
    status.textContent = 'Ses dosyası okunuyor...';
    try {
      await initAudio();
      if (!audioCtx) throw new Error('Audio unavailable');
      const decoded = await audioCtx.decodeAudioData(await file.arrayBuffer());
      if (revision !== musicRevision) return;
      customBgm = decoded;
      restartBgm();
      status.textContent = 'Yerel müzik etkin (yalnızca bu oturum).';
    } catch (_) {
      if (revision === musicRevision) status.textContent = 'Dosya çalınamadı; önceki müzik korunuyor.';
    }
  }

  function playSfx(key, vol = 0.5, jitter = 0.08, pitchShift = 1.0, panX = 0.5, delaySec = 0) {
    if (!sfxEnabled || !audioCtx || audioCtx.state !== 'running' || !audioBuffers[key] || !sfxGain || activeVoices >= MAX_VOICES) return;
    const now = performance.now();
    if (delaySec === 0 && lastSfxAt[key] && now - lastSfxAt[key] < 50) return;
    if (delaySec === 0) lastSfxAt[key] = now;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffers[key];
      src.playbackRate.value = Math.max(0.55, pitchShift + (Math.random() - 0.5) * 2 * jitter);
      const g = audioCtx.createGain();
      g.gain.value = vol;
      src.connect(g);
      const nodes=[g];
      if (typeof audioCtx.createStereoPanner === 'function') {
        const pan = audioCtx.createStereoPanner();
        pan.pan.value = Math.max(-0.8, Math.min(0.8, (panX - 0.5) * 1.3));
        g.connect(pan);
        pan.connect(sfxGain); nodes.push(pan);
      } else {
        g.connect(sfxGain);
      }
      const release=trackVoice(src,nodes);
      try{src.start(audioCtx.currentTime+delaySec);}catch(error){release();throw error;}
    } catch (_) {}
  }

  // Original synthesized accents, layered over the existing samples.
  function skillTone(type, from, to, duration, volume, delay = 0, panX = 0.5) {
    if (!audioCtx || audioCtx.state !== 'running' || !sfxGain || !sfxEnabled || activeVoices >= MAX_VOICES) return;
    try {
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      const nodes=[gain];
      if (typeof audioCtx.createStereoPanner === 'function') {
        const pan = audioCtx.createStereoPanner();
        pan.pan.value = Math.max(-0.8, Math.min(0.8, (panX - 0.5) * 1.3));
        gain.connect(pan); pan.connect(sfxGain); nodes.push(pan);
      } else gain.connect(sfxGain);
      const release=trackVoice(osc,nodes);
      try{osc.start(t);osc.stop(t+duration+0.025);}catch(error){release();throw error;}
    } catch (_) {}
  }

  function playSkillSignature(skill, panX = 0.5) {
    if (skill === 'thunder') {
      playSfx('thunder', 0.68, 0.04, 0.94, panX);
      playSfx('hit_sub', 0.38, 0.03, 0.85, panX, 0.035);
      skillTone('sine', 130, 37, 0.48, 0.22, 0, panX);
      skillTone('triangle', 1500, 160, 0.20, 0.08, 0.012, panX);
      playSfx('magic', 0.18, 0.03, 1.25, panX, 0.20);
    } else if (skill === 'frost') {
      playSfx('swoosh_hi', 0.42, 0.03, 0.78, panX);
      for (let i = 0; i < 4; i++) {
        const side = 0.2 + i * 0.2;
        playSfx('chime', 0.22, 0.025, 0.88 + i * 0.17, side, 0.05 + i * 0.085);
        skillTone('sine', 1050 + i * 220, 720 + i * 110, 0.44, 0.045, 0.04 + i * 0.075, side);
      }
      playSfx('hit_sub', 0.28, 0.03, 1.06, panX, 0.24);
    } else if (skill === 'dragon') {
      playSfx('boss', 0.62, 0.04, 0.82, panX);
      skillTone('triangle', 67, 128, 0.65, 0.16, 0, panX);
      skillTone('sine', 150, 42, 0.85, 0.21, 0.13, panX);
      playSfx('swoosh_hi', 0.45, 0.03, 0.76, 0.25, 0.12);
      playSfx('hit_epic', 0.44, 0.03, 0.78, 0.75, 0.29);
      playSfx('thunder', 0.40, 0.03, 0.82, panX, 0.42);
    }
  }

  function playCritHit(panX = 0.5) {
    playSfx('hit_epic', 0.36, 0.06, 1.18, panX);
    skillTone('triangle', 680, 1120, 0.11, 0.06, 0, panX);
  }

  function playBossTelegraphSfx(bossKind, panX = 0.5) {
    playSfx('boss', 0.44, 0.03, bossKind === 'frost' ? 1.15 : 0.78, panX);
    skillTone('sawtooth', bossKind === 'frost' ? 240 : 140, 75, 0.55, 0.08, 0.02, panX);
  }

  function playLayeredAttack(type, level, ascend, panX, armoredTarget = false) {
    const varPitch = 0.94 + Math.random() * 0.12;
    playSfx(`foley_${type}`, 0.22, 0.14, varPitch, panX);
    const pitchDrop = (level === 1 ? 1.05 : (level === 2 ? 0.95 : Math.max(0.78, 0.86 - ascend * 0.015))) * varPitch;
    if (type === 'monk') {
      playSfx(armoredTarget ? 'metal' : 'staff', 0.46 + level * 0.04, 0.09, pitchDrop * 0.92, panX);
      playSfx('hit_sub', 0.16, 0.06, 0.86, panX, 0.01);
      if (level >= 2) playSfx('swoosh_hi', 0.20, 0.08, 0.88, panX);
      if (level === 3) playSfx('hit_epic', 0.32, 0.06, 0.98 - ascend * 0.02, panX, 0.02);
    } else if (type === 'archer') {
      playSfx('arrow', 0.38 + level * 0.04, 0.10, pitchDrop + 0.08, panX);
      if (level >= 2) playSfx('swoosh_hi', 0.20, 0.09, 1.32, panX);
      if (level === 3) playSfx('arrow', 0.26, 0.08, 1.24, panX, 0.055);
    } else if (type === 'mage') {
      playSfx('swoosh_hi', 0.28, 0.08, 0.76 * varPitch, panX);
      if (level >= 2) playSfx('slash', 0.22, 0.08, pitchDrop * 0.86, panX, 0.02);
      if (level === 3) playSfx('hit_sub', 0.24, 0.06, 0.90, panX);
    } else if (type === 'shaman') {
      playSfx('chime', 0.24 + level * 0.03, 0.08, 1.02 * varPitch, panX);
      if (level >= 2) playSfx('magic', 0.22, 0.08, pitchDrop * 1.08, panX, 0.02);
    } else if (type === 'sage') {
      playSfx('magic', 0.32, 0.08, pitchDrop * 1.12, panX);
      if (level >= 2) playSfx('chime', 0.20, 0.07, 1.28 * varPitch, panX, 0.015);
      if (level === 3) playSfx('hit_sub', 0.28, 0.05, 0.88, panX, 0.03);
    } else if (type === 'dragon') {
      playSfx('swoosh_hi', 0.40, 0.08, pitchDrop * 0.94, panX);
      playSfx('metal', 0.32, 0.08, 1.08 * varPitch, panX);
      if (level >= 2) playSfx('hit_epic', 0.36, 0.06, 0.94, panX, 0.02);
      if (level === 3) playSfx('hit_sub', 0.38, 0.05, 0.82, panX, 0.03);
    }
  }

  function playKiai(vol = 0.32, pitchBase = 1.0) {
    if (!sfxEnabled || !audioCtx || audioCtx.state !== 'running' || !sfxGain || activeVoices >= MAX_VOICES) return;
    const now = performance.now();
    if (now - lastKiaiAt < 1200) return;
    lastKiaiAt = now;
    const k = ['kiai1', 'kiai2', 'kiai3'][Math.floor(Math.random() * 3)];
    if (!audioBuffers[k]) return;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffers[k];
      src.playbackRate.value = pitchBase + (Math.random() - 0.5) * 0.14;
      const g = audioCtx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(sfxGain);
      const release=trackVoice(src,[g]);
      try{src.start(0);}catch(error){release();throw error;}
    } catch (_) {}
  }


  // === PERSISTENCE, WAVES, STATE & FIXED STAT COMPUTATION ===
  const META_KEY = 'ytg_v4_meta';
  const RUN_KEY = 'ytg_v7_run';

  const DEFAULT_META = {
    jade: 40,
    cleared: [],
    clearedDiffs: {},
    bestWaves: {},
    achs: [],
    talents: {
      gold: 0, dmg: 0, haste: 0, hp: 0, spell: 0, bounty: 0,
      relic_start: 0, refund: 0, early_dragon: 0
    },
    daily: { date: '', stats: {}, claimed: [] },
    settings: { bgmEnabled: true, sfxEnabled: true, bgmVolume: 0.34, sfxVolume: 0.75, autoWave: false, showDamageNumbers: true, gfxQuality: 'auto' }
  };

  let meta = JSON.parse(JSON.stringify(DEFAULT_META));
  try {
    const saved = localStorage.getItem(META_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      meta = {
        ...DEFAULT_META,
        ...parsed,
        cleared: parsed.cleared || [],
        clearedDiffs: parsed.clearedDiffs || {},
        bestWaves: parsed.bestWaves || {},
        achs: parsed.achs || [],
        talents: { ...DEFAULT_META.talents, ...(parsed.talents || {}) },
        daily: { ...DEFAULT_META.daily, ...(parsed.daily || {}) },
        settings: { ...DEFAULT_META.settings, ...(parsed.settings || {}) }
      };
    }
  } catch (_) {}

  const safeNumber = (value, fallback = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : fallback;
  meta.jade = Math.floor(safeNumber(meta.jade, 40));
  meta.cleared = Array.isArray(meta.cleared) ? meta.cleared.filter(id => REGIONS.some(r => r.id === id)) : [];
  meta.achs = Array.isArray(meta.achs) ? meta.achs.filter(id => ACH_DEFS.some(a => a.id === id)) : [];
  for (const t of TALENT_DEFS) meta.talents[t.id] = Math.floor(safeNumber(meta.talents[t.id], 0, t.max));
  const clearedDiffs = {}, bestWaves = {};
  for (const r of REGIONS) {
    const diffs = meta.clearedDiffs?.[r.id];
    clearedDiffs[r.id] = Array.isArray(diffs) ? diffs.filter(d => Object.hasOwn(DIFFICULTIES, d)) : [];
    bestWaves[r.id] = Math.floor(safeNumber(meta.bestWaves?.[r.id]));
  }
  meta.clearedDiffs = clearedDiffs;
  meta.bestWaves = bestWaves;
  if (!meta.daily || !meta.daily.stats || typeof meta.daily.stats !== "object" || !Array.isArray(meta.daily.claimed)) meta.daily = structuredClone(DEFAULT_META.daily);
  for (const key of ['kills', 'fusions', 'ults', 'bosses', 'wins', 'hardWins']) meta.daily.stats[key] = safeNumber(meta.daily.stats[key]);
  for (const key of ['bgmEnabled', 'sfxEnabled', 'autoWave']) {
    if (typeof meta.settings[key] !== 'boolean') meta.settings[key] = DEFAULT_META.settings[key];
  }
  for (const key of ['bgmVolume', 'sfxVolume']) meta.settings[key] = safeNumber(meta.settings[key], DEFAULT_META.settings[key], 1);

  applyAudioSettings(meta.settings);

  function ensureDailyState() {
    const today = getTodayKey();
    if (!meta.daily || meta.daily.date !== today) {
      meta.daily = { date: today, stats: { kills: 0, fusions: 0, ults: 0, bosses: 0, wins: 0, hardWins: 0 }, claimed: [] };
      saveMeta();
    }
    return meta.daily;
  }

  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (_) {}
  }

  function addDailyProgress(statKey, amount = 1) {
    ensureDailyState();
    meta.daily.stats[statKey] = (meta.daily.stats[statKey] || 0) + amount;
    saveMeta();
  }

  function markRegionCleared(rid, diffId) {
    if (!meta.cleared.includes(rid)) meta.cleared.push(rid);
    if (!meta.clearedDiffs[rid]) meta.clearedDiffs[rid] = [];
    if (!meta.clearedDiffs[rid].includes(diffId)) meta.clearedDiffs[rid].push(diffId);
    saveMeta();
  }

  // === ACTIVE REGION / DIFFICULTY / STATE ===
  let selectedRegionId = 1;
  let selectedDifficultyId = 'normal';
  let activeRegion = REGIONS[0];
  let activeDifficulty = DIFFICULTIES.normal;
  let activeWaves = [];
  let activePads = [];
  let state = null;
  let cw = 360, ch = 640;
  let hudDirty = true;

  function markHudDirty() { hudDirty = true; }
  function distNorm(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * (ch / cw)); }

  function getRegionBossType(rid) {
    if (rid === 3 || rid === 5) return 'boss_frost';
    if (rid === 6) return 'boss_emperor';
    return 'boss_final';
  }

  function buildWavesForRegion(count, diffMult, rid) {
    const out = [];
    const finalBoss = getRegionBossType(rid);
    for (let w = 1; w <= count; w++) {
      const isMidBoss = w === Math.floor(count / 2);
      const isFinalBoss = w === count;
      if (isFinalBoss) {
        out.push([
          { t: 'terracotta', n: 5, gap: 0.95 },
          { t: 'healer', n: 2, gap: 1.4 },
          { t: 'sky_crane', n: 4, gap: 0.75 },
          { t: finalBoss, n: 1, gap: 2.2 },
          { t: 'spirit_warden', n: 3, gap: 0.95 },
          { t: 'assassin', n: 5, gap: 0.8 },
          { t: 'wolf', n: 8, gap: 0.55 }
        ]);
      } else if (isMidBoss) {
        out.push([
          { t: 'wolf', n: 5, gap: 0.75 },
          { t: 'healer', n: 2, gap: 1.2 },
          { t: 'sky_crane', n: 3, gap: 0.8 },
          { t: 'boss_mini', n: 1, gap: 2.0 },
          { t: 'assassin', n: 3, gap: 0.9 }
        ]);
      } else if (w === 1) {
        out.push([{ t: 'wolf', n: 6, gap: 1.15 }]);
      } else if (w === 2) {
        out.push([{ t: 'wolf', n: 6, gap: 0.9 }, { t: 'terracotta', n: 3, gap: 1.6 }]);
      } else {
        const g = [];
        g.push({ t: 'terracotta', n: 3 + Math.floor(w * 0.55), gap: Math.max(0.75, 1.35 - w * 0.04) });
        if (w >= 4) g.push({ t: 'healer', n: 1 + Math.floor(w / 4), gap: 1.35 });
        if (w >= 3) g.push({ t: 'imp', n: 3 + Math.floor(w * 0.55), gap: Math.max(0.62, 1.05 - w * 0.03) });
        if (w >= 4 || rid >= 3) g.push({ t: 'sky_crane', n: 2 + Math.floor(w * 0.35), gap: 0.85 });
        if (w >= 6) g.push({ t: 'stone_golem', n: 1 + Math.floor((w - 5) / 3), gap: 1.5 });
        if (w >= 7 || (rid >= 3 && w >= 5)) g.push({ t: 'spirit_warden', n: 2 + Math.floor(w * 0.25), gap: 1.1 });
        if (w >= 5 || rid >= 2) g.push({ t: 'assassin', n: 2 + Math.floor(w * 0.42), gap: 0.85 });
        g.push({ t: 'wolf', n: 5 + Math.floor(w * 0.75), gap: Math.max(0.45, 0.85 - w * 0.03) });
        out.push(g);
      }
    }
    return { waves: out, diffMult };
  }

  function buildEndlessWave(w, rid) {
    const mut = getEndlessMutation(w);
    const mult = mut.extraCount ? 1.45 : 1.0;
    const g = [
      { t: 'terracotta', n: Math.round((4 + w * 0.42) * mult), gap: Math.max(0.45, 0.75 - w * 0.008) },
      { t: 'healer', n: Math.round((2 + w / 5) * mult), gap: 0.95 },
      { t: 'sky_crane', n: Math.round((3 + w * 0.30) * mult), gap: Math.max(0.48, 0.75 - w * 0.006) },
      { t: 'stone_golem', n: Math.max(1, Math.round((1 + w * 0.16) * mult)), gap: 1.25 },
      { t: 'spirit_warden', n: Math.round((2 + w * 0.26) * mult), gap: 0.85 },
      { t: 'assassin', n: Math.round((3 + w * 0.40) * mult), gap: Math.max(0.4, 0.68 - w * 0.008) },
      { t: 'imp', n: Math.round((4 + w * 0.34) * mult), gap: 0.55 }
    ];
    if (w % 5 === 0) {
      const bosses = ['boss_final', 'boss_frost', 'boss_emperor'];
      const b1 = bosses[(Math.floor(w / 5) + rid) % 3];
      g.splice(2, 0, { t: b1, n: 1, gap: 1.8 });
      if (w % 10 === 0) {
        const b2 = bosses[(Math.floor(w / 5) + rid + 1) % 3];
        g.splice(3, 0, { t: b2, n: 1, gap: 2.2 });
      }
    }
    return g;
  }

  function getEndlessMutation(w) {
    return ENDLESS_MUTATIONS[(w - 1) % ENDLESS_MUTATIONS.length];
  }

  function loadRegionData(rid, diffId = selectedDifficultyId) {
    selectedRegionId = rid;
    selectedDifficultyId = DIFFICULTIES[diffId] ? diffId : 'normal';
    activeRegion = REGIONS.find(r => r.id === rid) || REGIONS[0];
    activeDifficulty = DIFFICULTIES[selectedDifficultyId];
    activeWaves = buildWavesForRegion(activeRegion.waveCount, activeRegion.diffMult, activeRegion.id).waves;
    activePads = [
      ...activeRegion.ranged.map((p, i) => ({ id: `r${i + 1}`, x: p.x, y: p.y, kind: 'ranged' })),
      ...activeRegion.melee.map((p, i) => ({ id: `m${i + 1}`, x: p.x, y: p.y, kind: 'melee' }))
    ];
  }

  function getMaxGateHp() {
    return Math.max(8, 20 + (meta.talents.hp || 0) * 2 - (activeDifficulty ? activeDifficulty.hpPenalty : 0));
  }

  function getSellRefundRate() {
    return 0.70 + (meta.talents.refund || 0) * 0.05;
  }

  function getDragonUnlockWave() {
    return Math.max(1, 6 - (meta.talents.early_dragon || 0) * 2);
  }

  function isDragonUnlocked() {
    return activeRegion.id >= 3 || state.endless || state.wave >= getDragonUnlockWave();
  }

  function createFreshState() {
    loadRegionData(selectedRegionId, selectedDifficultyId);
    const startRelics = [];
    const startCount = meta.talents.relic_start || 0;
    for (let i = 0; i < startCount; i++) {
      const pick = RELIC_POOL[Math.floor(Math.random() * RELIC_POOL.length)];
      startRelics.push({ ...pick });
    }
    return {
      started: false, paused: false, ended: false, speed: 1,
      autoWave: !!meta.settings.autoWave, autoWaveTimer: 0,
      hp: getMaxGateHp(),
      gold: activeRegion.startGold + (meta.talents.gold || 0) * 20,
      wave: 0, waveActive: false, endless: false,
      bossKills: 0, skyKills: 0, runTotalDmg: 0, simElapsed: 0,
      frostSlowTimer: 0, blizzardCd: 20, blizzardTimer: 0, geyserCd: 11,
      spawnQueue: [], spawnTimer: 0,
      units: [], enemies: [], defeated: [], projectiles: [], skyStrikes: [], piercingWaves: [],
      dragonSweep: null, dragonFury: 0, effects: [], lavaZones: [], particles: [], floatTexts: [],
      bagRelics: startRelics, bagOpen: false, fuseMode: false, fusePicks: [], equippingRelicIdx: null,
      clearedObstacles: [], bridgeOpen: false,
      selectedCard: null, draggingCard: null, dragPos: null,
      unitDrag: null, activeMutation: null,
      thunderAim: false, thunderCd: 0, thunderMaxCd: 18,
      inspectedUnitId: null,
      shakeTime: 0, shakeMag: 0, hitStop: 0,
      nextId: 1, kills: 0, lootPending: false, lootChoices: [], time: 0, leaks: 0, rewardedJade: 0,
      ambient: Array.from({ length: 18 }, () => ({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012, vy: 0.008 + Math.random() * 0.012,
        r: 1.5 + Math.random() * 2.1, phase: Math.random() * Math.PI * 2,
        isLeaf: Math.random() < 0.45
      }))
    };
  }

  // === UNIT STAT & MONK HP HELPERS ===
  function recalcMonkMaxHp(u, preserveRatio = true) {
    if (u.type !== 'monk') return;
    const def = UNIT_DEFS.monk;
    const sp = u.spec ? def.specs[u.spec] : null;
    const vampMult = u.relics.some(r => r.vamp) ? 1.45 : 1;
    const ascMult = Math.pow(1.22, u.ascend || 0);
    const oldMax = u.maxHp || def.maxHp[0];
    const ratio = oldMax > 0 ? Math.min(1, (u.hp || oldMax) / oldMax) : 1;
    const newMax = Math.round((def.maxHp[u.level - 1] + (sp && sp.bonusHp ? sp.bonusHp : 0)) * vampMult * ascMult);
    u.maxHp = newMax;
    u.hp = preserveRatio ? Math.max(1, Math.min(newMax, Math.round(newMax * ratio))) : newMax;
  }

  function computeUnitStats(u) {
    const def = UNIT_DEFS[u.type];
    const idx = u.level - 1;
    const spec = u.spec ? def.specs[u.spec] : null;
    const tags = [];
    const links = [];

    let dmgBonus = u.ascend * 0.22 + (meta.talents.dmg || 0) * 0.08;
    let hasteBonus = u.ascend * 0.10 + (meta.talents.haste || 0) * 0.06;
    let flameArrows = false, shockSlam = false, healRate = 0;
    let slowHit = 0, freezeChance = 0, antiHeal = false, armorShred = 0;
    let pctHpDmg = 0, knockbackChance = 0, chainChance = 0, vamp = false;
    let critChance = (spec && spec.critChance) ? spec.critChance : 0;
    let dmgReduceBonus = 0;
    let rangeMult = (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog' && !def.globalRange) ? 0.92 : 1.0;

    // Endless high-ascend scaling (> +5 gives piercing %HP bonus so late waves stay winnable)
    if (u.ascend > 5) {
      pctHpDmg += Math.min(0.10, (u.ascend - 5) * 0.008);
    }

    if (u.skills.includes('crit_rune')) critChance += 0.25;
    if (u.skills.includes('storm_seal')) chainChance += 0.28;

    for (const r of u.relics) {
      if (r.dmgAdd) dmgBonus += r.dmgAdd;
      if (r.hasteAdd) hasteBonus += r.hasteAdd;
      if (r.slowHit) slowHit = Math.max(slowHit, r.slowHit);
      if (r.freezeChance) freezeChance = Math.min(0.65, freezeChance + r.freezeChance);
      if (r.antiHeal) antiHeal = true;
      if (r.armorShred) armorShred += r.armorShred;
      if (r.pctHpDmg) pctHpDmg += r.pctHpDmg;
      if (r.knockbackChance) knockbackChance = Math.min(0.55, knockbackChance + r.knockbackChance);
      if (r.chainChance) chainChance = Math.min(0.75, chainChance + r.chainChance);
      if (r.vamp) vamp = true;
    }

    // Track best Shaman aura separately so it ALWAYS stacks onto unit bonuses!
    let bestShamanHaste = 0;
    let bestShamanDmg = 0;
    let windCut = false;
    let celestialDragon = false;
    let shieldWall = false;
    let frostVolley = false;

    for (const other of state.units) {
      if (other.id === u.id) continue;
      const d = distNorm(u, other);
      if (other.type === 'shaman' && d <= UNIT_DEFS.shaman.range[other.level - 1] * 1.15) {
        const oi = other.level - 1;
        const oSpec = other.spec ? UNIT_DEFS.shaman.specs[other.spec] : null;
        const sHaste = ((oSpec && oSpec.auraHaste) ? oSpec.auraHaste : UNIT_DEFS.shaman.buffHaste[oi]) + other.ascend * 0.05;
        const sDmg = ((oSpec && oSpec.auraDmg) ? oSpec.auraDmg : UNIT_DEFS.shaman.buffDmg[oi]) + other.ascend * 0.04;
        bestShamanHaste = Math.max(bestShamanHaste, sHaste);
        bestShamanDmg = Math.max(bestShamanDmg, sDmg);
        if (u.type === 'monk') healRate = Math.max(healRate, (oSpec && oSpec.auraHeal) ? oSpec.auraHeal : UNIT_DEFS.shaman.healPerSec[oi]);
        tags.push('Şaman Aurası');
        links.push({ to: other, color: '#3de0a8' });
      }
      if (u.type === 'archer' && other.type === 'mage' && d <= 0.34) {
        flameArrows = true; dmgBonus += 0.25; tags.push('Alevli Ok'); links.push({ to: other, color: '#ff8a50' });
      }
      if (u.type === 'monk' && other.type === 'mage' && d <= 0.30) {
        shockSlam = true; tags.push('Alev Şoku'); links.push({ to: other, color: '#ffb74d' });
      }
      if (u.type === 'sage' && other.type === 'shaman' && d <= 0.32) {
        dmgBonus += 0.22; tags.push('Yıldız Uyumu'); links.push({ to: other, color: '#b388ff' });
      }
      if (u.type === 'archer' && other.type === 'dragon' && d <= 0.34 && !windCut) {
        windCut = true; hasteBonus += 0.18; tags.push('Rüzgar Kesişi'); links.push({ to: other, color: '#5ce1e6' });
      }
      if (u.type === 'dragon' && other.type === 'archer' && d <= 0.34 && !windCut) {
        windCut = true; critChance += 0.15; tags.push('Rüzgar Kesişi'); links.push({ to: other, color: '#5ce1e6' });
      }
      if ((u.type === 'dragon' && other.type === 'sage' || u.type === 'sage' && other.type === 'dragon') && d <= 0.36 && !celestialDragon) {
        celestialDragon = true; dmgBonus += 0.18; tags.push('Göksel Ejder Mührü'); links.push({ to: other, color: '#f5c969' });
      }
      if (u.type === 'archer' && other.type === 'shaman' && d <= 0.26 && !frostVolley) {
        frostVolley = true;
        slowHit = Math.max(slowHit, 0.24);
        tags.push('Ayaz Salvosu');
        links.push({ to: other, color: '#80deea' });
      }
      if (u.type === 'monk' && other.type === 'monk' && d <= 0.28 && !shieldWall) {
        shieldWall = true; dmgReduceBonus += 0.15; tags.push('Kalkan Duvarı'); links.push({ to: other, color: '#ffd54f' });
      }
    }

    dmgBonus += bestShamanDmg;
    hasteBonus += bestShamanHaste;

    // Region Hazards on units
    if (activeRegion.hazard) {
      if (activeRegion.hazard.id === 'bamboo_ambush' && (u.type === 'mage' || u.type === 'sage')) {
        dmgBonus += 0.15;
      }
      if (activeRegion.hazard.id === 'celestial_echo' && u.type === 'sage') {
        dmgBonus += 0.22;
      }
    }

    let cursed = false;
    for (const e of state.enemies) {
      if (e.hp > 0 && e.curseAura && distNorm(u, e) <= 0.16) { cursed = true; break; }
    }

    const specDmgMult = (spec && spec.dmgMult) ? spec.dmgMult : 1;
    const specRateMult = (spec && spec.rateMult) ? spec.rateMult : 1;
    const frostPenalty = state.frostSlowTimer > 0 ? 0.75 : 1;
    const blizzardPenalty = state.blizzardTimer > 0 ? 0.85 : 1;

    const computed = {
      tags: Array.from(new Set(tags)),
      dmg: Math.round(def.dmg[idx] * (1 + dmgBonus) * specDmgMult),
      rate: def.rate[idx] * (1 + hasteBonus) * specRateMult * (cursed ? 0.78 : 1) * frostPenalty * blizzardPenalty,
      range: def.range[idx] * rangeMult,
      flameArrows, shockSlam, healRate, slowHit, freezeChance, antiHeal,
      armorShred, pctHpDmg, knockbackChance, chainChance, vamp, frostVolley,
      critChance: Math.min(0.85, critChance), dmgReduceBonus, spec, links
    };
    u.cachedStats = computed;
    return computed;
  }

  function refreshAllUnitStats() {
    if (!state) return;
    for (const u of state.units) computeUnitStats(u);
  }

  // === CLEAN MYSTIC FUSION HELPER ===
  function createFusedRelic(r1, r2) {
    const t1 = r1.tag || r1.name.split(' ')[0];
    const t2 = r2.tag || r2.name.split(' ')[0];
    const nextTier = Math.min(4, Math.max(r1.tier || 1, r2.tier || 1) + 1);
    const stars = '★'.repeat(nextTier - 1);
    return {
      id: `mystic_${state.nextId++}`,
      tag: t1,
      tier: nextTier,
      name: `Mistik ${t1}-${t2} ${stars}`.trim(),
      rarity: 'MİSTİK',
      color: '#d8c2ff',
      short: `Mistik ${stars} (+Hasar/Hız)`,
      desc: `${r1.name} + ${r2.name} füzyonu. Ek +%30 Hasar & +%18 Hız kazandırır.`,
      dmgAdd: Number(((r1.dmgAdd || 0) + (r2.dmgAdd || 0) + 0.30).toFixed(2)),
      hasteAdd: Number(((r1.hasteAdd || 0) + (r2.hasteAdd || 0) + 0.18).toFixed(2)),
      slowHit: Math.max(r1.slowHit || 0, r2.slowHit || 0),
      freezeChance: Math.min(0.65, Number(((r1.freezeChance || 0) + (r2.freezeChance || 0)).toFixed(2))),
      antiHeal: !!(r1.antiHeal || r2.antiHeal),
      armorShred: (r1.armorShred || 0) + (r2.armorShred || 0),
      pctHpDmg: Number(((r1.pctHpDmg || 0) + (r2.pctHpDmg || 0)).toFixed(3)),
      knockbackChance: Math.min(0.55, Number(((r1.knockbackChance || 0) + (r2.knockbackChance || 0)).toFixed(2))),
      chainChance: Math.min(0.75, Number(((r1.chainChance || 0) + (r2.chainChance || 0)).toFixed(2))),
      vamp: !!(r1.vamp || r2.vamp)
    };
  }

  // === MID-RUN SAVE / RESTORE ===
  function saveRunCheckpoint() {
    if (!state || !state.started || state.ended || state.waveActive) return;
    try {
      const payload = {
        v: 7,
        savedAt: Date.now(),
        regionId: activeRegion.id,
        difficultyId: activeDifficulty.id,
        wave: state.wave,
        leaks: state.leaks, rewardedJade: state.rewardedJade,
        lootChoices: state.lootChoices,
        thunderCd: state.thunderCd,
        hp: state.hp,
        gold: state.gold,
        endless: state.endless,
        dragonFury: state.dragonFury,
        kills: state.kills,
        bossKills: state.bossKills,
        skyKills: state.skyKills,
        runTotalDmg: state.runTotalDmg,
        simElapsed: state.simElapsed,
        nextId: state.nextId,
        clearedObstacles: state.clearedObstacles || [],
        bagRelics: state.bagRelics,
        units: state.units.map(u => ({
          id: u.id, type: u.type, padId: u.padId, x: u.x, y: u.y,
          level: u.level, ascend: u.ascend, spec: u.spec, invested: u.invested,
          relics: u.relics, skills: u.skills, targetMode: u.targetMode || 'first',
          totalDmg: u.totalDmg || 0, kills: u.kills || 0,
          hp: u.hp, respawnTimer: u.respawnTimer, moveCd: u.moveCd
        }))
      };
      localStorage.setItem(RUN_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function isValidSavedRun(saved) {
    if (!saved || saved.v !== 7 || !REGIONS.some(r => r.id === saved.regionId)) return false;
    if (!Object.hasOwn(DIFFICULTIES, saved.difficultyId || 'normal')) return false;
    const region = REGIONS.find(r => r.id === saved.regionId);
    if (!Number.isInteger(saved.wave) || saved.wave < 0 || (!saved.endless && saved.wave >= region.waveCount)) return false;
    if (!Number.isFinite(saved.hp) || saved.hp <= 0 || !Number.isFinite(saved.gold) || saved.gold < 0) return false;
    if (!Array.isArray(saved.units) || !Array.isArray(saved.bagRelics)) return false;
    const validRelic = r => r && typeof r.id === 'string' && typeof r.name === 'string' &&
      typeof r.color === 'string' && Object.values(r).every(v => typeof v !== 'number' || Number.isFinite(v));
    if (!saved.bagRelics.every(validRelic)) return false;
    const pads = new Set(), ids = new Set();
    for (const u of saved.units) {
      if (!u || !Object.hasOwn(UNIT_DEFS, u.type) || !Number.isInteger(u.id) || u.id < 1 || ids.has(u.id) || pads.has(u.padId)) return false;
      const def = UNIT_DEFS[u.type];
      const positions = def.kind === 'melee' ? region.melee : region.ranged;
      const prefix = def.kind === 'melee' ? 'm' : 'r';
      if (!positions.some((p, i) => u.padId === prefix + (i + 1))) return false;
      if (!Number.isInteger(u.level) || u.level < 1 || u.level > 3 ||
          !Number.isInteger(u.ascend) || u.ascend < 0 || u.ascend > (saved.endless ? 25 : 5)) return false;
      if (u.level === 3 ? !Object.hasOwn(def.specs, u.spec) : !!u.spec) return false;
      if (!Array.isArray(u.relics) || u.relics.length > 2 || !u.relics.every(validRelic) ||
          !Array.isArray(u.skills) || !u.skills.every(id => EXTRA_SKILLS.some(sk => sk.id === id))) return false;
      ids.add(u.id); pads.add(u.padId);
    }
    return true;
  }

  function loadSavedRun() {
    try {
      const raw = localStorage.getItem(RUN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isValidSavedRun(parsed)) return null;
      return parsed;
    } catch (_) { return null; }
  }

  function clearSavedRun() {
    try { localStorage.removeItem(RUN_KEY); } catch (_) {}
  }

  function restoreSavedRun(saved) {
    if (!isValidSavedRun(saved)) return false;
    loadRegionData(saved.regionId, saved.difficultyId || 'normal');
    state = createFreshState();
    state.started = true;
    state.wave = saved.wave;
    state.leaks = Math.floor(safeNumber(saved.leaks, saved.wave > 0 ? 1 : 0));
    state.rewardedJade = safeNumber(saved.rewardedJade);
    state.thunderCd = safeNumber(saved.thunderCd, 0, state.thunderMaxCd);
    state.lootChoices = Array.isArray(saved.lootChoices) ? saved.lootChoices.filter(id => RELIC_POOL.some(r => r.id === id)).slice(0, 3) : [];
    state.hp = Math.max(1, safeNumber(saved.hp, getMaxGateHp(), Math.max(25, getMaxGateHp())));
    state.gold = typeof saved.gold === 'number' ? saved.gold : activeRegion.startGold;
    state.endless = !!saved.endless;
    state.dragonFury = safeNumber(saved.dragonFury, 0, 100);
    state.kills = safeNumber(saved.kills);
    state.bossKills = safeNumber(saved.bossKills);
    state.skyKills = safeNumber(saved.skyKills);
    state.runTotalDmg = safeNumber(saved.runTotalDmg);
    state.simElapsed = safeNumber(saved.simElapsed);
    state.nextId = Math.max(1, Math.floor(safeNumber(saved.nextId, 1)));
    state.clearedObstacles = Array.isArray(saved.clearedObstacles) ? saved.clearedObstacles.filter(id => (activeRegion.obstacles || []).some(o => o.id === id)) : [];
    state.bridgeOpen = !!(activeRegion.bridge && state.wave >= 2 && state.wave % 2 === 0);
    state.bagRelics = Array.isArray(saved.bagRelics) ? saved.bagRelics : [];
    state.units = (saved.units || []).map(su => {
      const u = {
        id: su.id, type: su.type, padId: su.padId, x: su.x, y: su.y,
        level: su.level || 1, ascend: su.ascend || 0, spec: su.spec || null,
        invested: safeNumber(su.invested, UNIT_DEFS[su.type].cost),
        relics: su.relics || [], skills: su.skills || [],
        targetMode: TARGET_MODES.some(m => m.id === su.targetMode) ? su.targetMode : 'first',
        totalDmg: safeNumber(su.totalDmg), kills: Math.floor(safeNumber(su.kills)),
        cd: 0.15, hp: 100, maxHp: 100, respawnTimer: safeNumber(su.respawnTimer, 0, 10), moveCd: safeNumber(su.moveCd, 0, 8),
        animT: 0, animDur: 0.35, facing: 1, evolveGlow: 0, cachedStats: null
      };
      if (u.type === 'monk') {
        const def = UNIT_DEFS.monk;
        u.maxHp = def.maxHp[u.level - 1];
        u.hp = u.maxHp;
        recalcMonkMaxHp(u, false);
        u.hp = safeNumber(su.hp, u.maxHp, u.maxHp);
      }
      const pad = activePads.find(p => p.id === u.padId);
      u.x = pad.x; u.y = pad.y;
      state.nextId = Math.max(state.nextId, u.id + 1);
      return u;
    });
    refreshAllUnitStats();
    if (state.lootChoices.length) openRelicLoot();
    markHudDirty();
    return true;
  }


  // === COMBAT, HAZARDS, TARGETING & SIMULATION ENGINE ===
  function addFloatText(x, y, text, color, size = 12) {
    const label = String(text);
    const numeric = /^[+−-]?\d+(?:[.,]\d+)?$/.test(label);
    if (numeric) {
      const prev = state.floatTexts.find(f => f.text === label && f.color === color && f.life > 0.55 &&
        Math.abs(f.x-x)<0.035 && Math.abs(f.y-y)<0.035);
      if (prev) { prev.count=(prev.count||1)+1; return; }
    }
    // Stagger nearby non-matching float texts so damage numbers don't overlap
    let bumps = 0;
    for (const f of state.floatTexts) {
      if (f.life > 0.35 && Math.abs(f.x - x) < 0.042 && Math.abs(f.y - y) < 0.028) {
        bumps++;
        y -= 0.022;
        x += (bumps % 2 === 0 ? 0.014 : -0.014);
        if (bumps >= 3) break;
      }
    }
    if (state.floatTexts.length >= 24) {
      const idx=state.floatTexts.findIndex(f=>f.numeric);
      state.floatTexts.splice(idx<0?0:idx,1);
    }
    state.floatTexts.push({x,y,text:label,color,size,numeric,life:0.85,maxLife:0.85});
  }

  function addEffect(kind, x, y, r, color, dur = 0.35, extra = null) {
    if (state.effects.length > 70) state.effects.shift();
    state.effects.push({ kind, x, y, r, color, life: dur, maxLife: dur, extra });
  }

  function spawnParticles(x, y, count, color, speed = 0.16, size = 3, life = 0.45) {
    const room = Math.max(0, 220 - state.particles.length);
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.9);
      state.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd * (cw / ch),
        r: size * (0.6 + Math.random() * 0.7), color,
        life: life * (0.65 + Math.random() * 0.5), maxLife: life
      });
    }
  }

  function getEnemyPath(e) {
    if (e && e.isFlying && activeRegion.airPath) return activeRegion.airPath;
    if (e && e.lane === 2 && activeRegion.path2) return activeRegion.path2;
    return activeRegion.path;
  }
  function getEnemyProgress(e) { return enemyProgress(e, getEnemyPath(e)); }
  function pickTarget(u, st, def) { return selectTarget(u, st, def, state.enemies, getEnemyPath, ch / cw); }
  function isPadBlocked(padId) {
    return (activeRegion.obstacles || []).some(o => o.padId === padId && !(state.clearedObstacles || []).includes(o.id));
  }
  function clearObstacle(obs) {
    if (!obs || (state.clearedObstacles || []).includes(obs.id)) return false;
    if (state.gold < obs.cost) {
      addFloatText(obs.x, obs.y - 0.04, `${obs.cost} Altın Gerekli`, '#ef5350', 12);
      return false;
    }
    state.gold -= obs.cost;
    state.clearedObstacles.push(obs.id);
    spawnParticles(obs.x, obs.y, 16, '#f5c969', 0.22, 3.0, 0.45);
    addEffect('burst', obs.x, obs.y, 0.11, '#f5c969', 0.35);
    addFloatText(obs.x, obs.y - 0.05, `${obs.label} Temizlendi!`, '#3de0a8', 13);
    playSfx('hit_epic', 0.5, 0.06);
    if (!state.waveActive) saveRunCheckpoint();
    markHudDirty(); syncHud(true);
    return true;
  }
  function computeWaveScale() { return waveScale(state, activeRegion, activeDifficulty); }

  function spawnEnemy(type, overrides = null) {
    const def = ENEMY_DEFS[type];
    if (!def) return null;
    const scale = computeWaveScale();
    const mut = state.activeMutation;
    const maxHp = Math.round(def.hp * scale * (overrides && overrides.hpMult ? overrides.hpMult : 1));
    const extraArmor = Math.floor(state.wave / 3) + (mut && mut.armorAdd ? mut.armorAdd : 0);
    const hazardSpd = (activeRegion.hazard && activeRegion.hazard.id === 'bamboo_ambush') ? 1.08 : 1.0;
    const spdMult = (1 + Math.min(0.32, (state.wave - 1) * 0.015)) * (mut && mut.speedMult ? mut.speedMult : 1) * activeDifficulty.spdMult * hazardSpd;
    const dmgMult = (1 + (state.wave - 1) * 0.10) * (mut && mut.dmgMult ? mut.dmgMult : 1) * activeRegion.diffMult * activeDifficulty.dmgMult;
    const endlessSpeed = state.endless ? 1 + Math.min(0.35, Math.max(0, state.wave - activeRegion.waveCount) * 0.012) : 1;
    const useLane2 = !!(activeRegion.path2 && !def.isFlying && !def.isBoss && state.wave >= 2 && (!activeRegion.bridge || state.bridgeOpen) && ((overrides && overrides.lane === 2) || (state.nextId % 5 < 2)));
    const lane = (overrides && overrides.lane) ? overrides.lane : (useLane2 ? 2 : 1);
    const spawnPath = (def.isFlying && activeRegion.airPath) ? activeRegion.airPath : (lane === 2 && activeRegion.path2 ? activeRegion.path2 : activeRegion.path);
    const p0 = spawnPath[0];
    const enemy = {
      id: state.nextId++, type, name: def.name, img: def.img, lane,
      x: (overrides && typeof overrides.x === 'number') ? overrides.x : p0.x + (Math.random() - 0.5) * 0.02,
      y: (overrides && typeof overrides.y === 'number') ? overrides.y : p0.y,
      wp: (overrides && typeof overrides.wp === 'number') ? overrides.wp : 1,
      hp: maxHp, maxHp, speed: def.speed * spdMult * endlessSpeed, armor: def.armor + extraArmor,
      magicResist: def.magicResist || 0,
      isFlying: !!def.isFlying, isMini: !!def.isMini, splitOnDeath: def.splitOnDeath || 0,
      mutated: !!mut, regenPct: (mut && mut.regenPct) ? mut.regenPct : 0,
      gold: def.gold, dmg: Math.round(def.dmg * dmgMult),
      size: def.size, leak: def.leak, isBoss: !!def.isBoss, bossKind: def.bossKind || null,
      curseAura: !!def.curseAura, isHealer: !!def.isHealer, canBlink: !!def.canBlink,
      blinked: !!(overrides && overrides.blinked), healCd: 2.8,
      burnTimer: 0, burnDps: 0, burnSourceUnit: null,
      slowTimer: 0, slowAmt: 0, stunTimer: 0, controlRecovery: 0, antiHealTimer: 0,
      hitFlash: 0, atkCd: 0.6, bossSkillCd: 5.8, bossTelegraph: 0,
      blockedBy: null, facing: (overrides && overrides.facing) || 1,
      wardCharges: type === 'terracotta' && state.wave >= 5 &&
        (activeRegion.id >= 3 || state.endless) ? 2 : 0,
      _deadAwarded: false, _enraged: false
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function awardEnemyKill(e, sourceUnit = null) {
    if (!e || e._deadAwarded) return;
    e._deadAwarded = true;
    if (state.defeated.length >= 40) state.defeated.shift();
    state.defeated.push({ ...e, defeatedAt: state.time });
    const swampBonus = (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog') ? 1.18 : 1.0;
    const endlessIncome = state.endless ? 1 / (1 + Math.max(0, state.wave - activeRegion.waveCount) * 0.035) : 1;
    const reward = Math.max(1, Math.round(e.gold * (1 + (meta.talents.bounty || 0) * 0.08) * swampBonus * endlessIncome));
    state.gold += reward;
    state.kills++;
    addDailyProgress('kills', 1);
    if (sourceUnit) sourceUnit.kills = (sourceUnit.kills || 0) + 1;
    if (e.type === 'sky_crane') {
      state.skyKills++;
      if (state.skyKills >= 15) unlockAch('sky_hunter');
    }

    addFloatText(e.x, e.y - 0.065, `+${reward}`, '#f5c969', 12);
    addEffect('burst', e.x, e.y, e.isBoss ? 0.18 : 0.065, e.isBoss ? '#ff7043' : '#c084fc', 0.36);
    spawnParticles(e.x, e.y, e.isBoss ? 28 : 10, e.isBoss ? '#ff7043' : '#b388ff', 0.24, 3.2, 0.5);
    state.dragonFury = Math.min(100, state.dragonFury + (e.isBoss ? 25 : 3.7));

    if (e.isBoss) {
      state.bossKills++;
      addDailyProgress('bosses', 1);
      playSfx('boss', 0.68, 0.04);
      state.shakeTime = 0.42;
      state.shakeMag = 8;
    }

    if (e.splitOnDeath > 0) {
      for (let s = 0; s < e.splitOnDeath; s++) {
        spawnEnemy('mini_golem', {
          x: e.x + (s === 0 ? -0.025 : 0.025),
          y: e.y + (Math.random() - 0.5) * 0.02,
          wp: e.wp,
          facing: e.facing
        });
      }
      addFloatText(e.x, e.y - 0.035, 'BÖLÜNDÜ!', '#ffd54f', 11);
    }
    markHudDirty();
  }

  function damageEnemy(e, rawDmg, color = '#fff', ignoreArmor = false, isCrit = false, opts = {}) {
    if (!e || e.hp <= 0 || e._deadAwarded) return 0;
    let effective = ignoreArmor ? rawDmg : (rawDmg - e.armor * 0.45);
    if (!ignoreArmor && opts.dmgKind === 'magic' && e.magicResist > 0) {
      effective *= (1 - e.magicResist);
    }
    // Jade armor absorbs part of two direct hits. A magic hit or armor shred clears both charges.
    if (e.wardCharges > 0) {
      const breaksWard = opts.dmgKind === 'magic' || opts.sourceUnit?.cachedStats?.armorShred > 0;
      if (breaksWard || (!ignoreArmor && opts.dmgKind !== 'true')) {
        e.wardCharges = breaksWard ? 0 : e.wardCharges - 1;
        if (!breaksWard) effective *= 0.35;
        addEffect('ring', e.x, e.y, 0.048, '#f5c969', 0.22);
      }
    }
    const dmg = Math.max(2, Math.round(effective));
    const dealt = Math.min(e.hp, dmg);
    e.hp -= dmg;
    e.hitFlash = 0.12;

    if (opts.sourceUnit) {
      opts.sourceUnit.totalDmg = (opts.sourceUnit.totalDmg || 0) + dealt;
      if (opts.sourceUnit.totalDmg >= 25000) unlockAch('damage_dealer');
    }
    state.runTotalDmg += dealt;

    if (isCrit && dmg >= 80) {
      state.hitStop = Math.max(state.hitStop || 0, 0.028);
      state.shakeTime = Math.max(state.shakeTime, 0.12);
      state.shakeMag = Math.max(state.shakeMag, 2.6);
      playCritHit(e.x);
    }
    spawnParticles(e.x, e.y, isCrit ? 9 : 4, isCrit ? '#ffd54f' : color, 0.16, isCrit ? 3.2 : 2.2, 0.32);
    addFloatText(
      e.x + (Math.random() - 0.5) * 0.03,
      e.y - 0.035,
      isCrit ? `${dmg}!` : `-${dmg}`,
      isCrit ? '#ffd54f' : color,
      isCrit ? 15 : (e.isBoss ? 14 : 11)
    );

    if (e.hp <= 0) {
      awardEnemyKill(e, opts.sourceUnit || null);
    }
    return dmg;
  }

  function applyOnHitEffects(e, fx, baseDmg, sourceUnit = null) {
    if (!e || e.hp <= 0 || e._deadAwarded) return;
    const isBlizzardMap = activeRegion.hazard && activeRegion.hazard.id === 'frost_blizzard';
    const slowDurMult = isBlizzardMap ? 1.35 : 1.0;

    if (fx.slowHit) {
      e.slowTimer = Math.max(e.slowTimer, 2.6 * slowDurMult);
      e.slowAmt = Math.max(e.slowAmt, fx.slowHit);
    }
    if (fx.antiHeal) {
      e.antiHealTimer = Math.max(e.antiHealTimer || 0, 3.5);
    }
    if (fx.armorShred) {
      e.armor = Math.max(0, e.armor - fx.armorShred);
    }
    if (fx.pctHpDmg) {
      const cap = e.isBoss ? 1400 : 650;
      const bonus = Math.min(cap, Math.round(e.hp * fx.pctHpDmg));
      if (bonus >= 4) damageEnemy(e, bonus, '#ffd54f', true, false, { sourceUnit, dmgKind: 'true' });
    }
    if (fx.freezeChance && e.hp > 0 && Math.random() < fx.freezeChance) {
      e.stunTimer = Math.max(e.stunTimer, (e.isBoss ? 0.55 : 1.45) * slowDurMult);
      addEffect('ring', e.x, e.y, 0.075, '#5ce1e6', 0.3);
      addFloatText(e.x, e.y - 0.055, 'DONDU!', '#80deea', 11);
    }
    if (fx.knockbackChance && e.hp > 0 && !e.isBoss && Math.random() < fx.knockbackChance) {
      const prevWp = Math.max(0, e.wp - 1);
      const pt = getEnemyPath(e)[prevWp];
      if (pt) {
        const dx = pt.x - e.x, dy = pt.y - e.y, d = Math.hypot(dx, dy);
        const push = Math.min(d, 0.045);
        if (d > 0.001) { e.x += (dx / d) * push; e.y += (dy / d) * push; }
        e.blockedBy = null;
        addFloatText(e.x, e.y - 0.05, 'GERİ İTİLDİ', '#a7ffeb', 10);
      }
    }
    if (fx.chainChance && Math.random() < fx.chainChance) {
      triggerChainLightning(e, baseDmg, sourceUnit);
    }
  }

  function triggerChainLightning(fromEnemy, dmg, sourceUnit = null) {
    let hits = 0;
    for (const other of state.enemies) {
      if (other.id === fromEnemy.id || other.hp <= 0) continue;
      if (distNorm(fromEnemy, other) <= 0.23) {
        damageEnemy(other, Math.round(dmg * 0.65), '#5ce1e6', true, false, { sourceUnit, dmgKind: 'magic' });
        addEffect('bolt', fromEnemy.x, fromEnemy.y, 0, '#5ce1e6', 0.22, { tx: other.x, ty: other.y });
        hits++;
        if (hits >= 2) break;
      }
    }
  }

  // === WAVE & UNIT ACTIONS ===
  function startNextWave() {
    if (!state.started || state.paused || state.lootPending || state.ended || (!state.endless && state.wave >= activeWaves.length)) return;
    initAudio();
    const isEarly = state.waveActive && state.spawnQueue.length === 0 && state.enemies.length > 0;
    if (state.waveActive && !isEarly) return;

    if (!state.waveActive) {
      saveRunCheckpoint();
    }
    if (isEarly) {
      state.gold += 18;
      addFloatText(0.5, 0.24, '+18 Erken Bonus', '#f5c969', 14);
    }
    state.wave++;
    state.waveActive = true;
    state.bridgeOpen = !!(activeRegion.bridge && state.wave >= 2 && state.wave % 2 === 0);
    if (state.bridgeOpen) addFloatText(activeRegion.bridge.x, activeRegion.bridge.y - 0.06, `${activeRegion.bridge.label} Açıldı!`, '#ffb74d', 14);
    state.autoWaveTimer = 0;
    state.activeMutation = state.endless ? getEndlessMutation(state.wave) : null;
    const campaignPace = Math.max(0.83, 1 - Math.max(0, state.wave - 2) * 0.018);
    const spawnPace = state.endless ? Math.max(0.55, 1 - Math.max(0, state.wave - activeRegion.waveCount) * 0.012) : campaignPace;
    let hasBoss = false;
    const waveGroups = state.endless ? buildEndlessWave(state.wave, activeRegion.id) : activeWaves[state.wave - 1];
    for (const g of waveGroups) {
      if (g.t.startsWith('boss')) hasBoss = true;
      for (let i = 0; i < g.n; i++) state.spawnQueue.push({ type: g.t, delay: (i === 0 ? 0.35 : g.gap) * spawnPace });
    }
    state.spawnTimer = 0.2;
    if (hasBoss) {
      playSfx('boss', 0.68, 0.03);
      addFloatText(0.5, 0.20, 'BOSS GELİYOR!', '#ff7043', 18);
      state.shakeTime = 0.36; state.shakeMag = 6;
    } else {
      playSfx('coin', 0.45, 0.05);
    }
    markHudDirty();
    syncHud(true);
  }

  function placeUnitOnPad(pad, unitType) {
    const def = UNIT_DEFS[unitType];
    if (state.gold < def.cost || state.units.some(u => u.padId === pad.id)) return false;
    state.gold -= def.cost;
    const maxHp = def.maxHp ? def.maxHp[0] : 100;
    const u = {
      id: state.nextId++, type: unitType, padId: pad.id,
      x: pad.x, y: pad.y, level: 1, ascend: 0, spec: null, invested: def.cost,
      relics: [], skills: [], targetMode: 'first', totalDmg: 0, kills: 0,
      cd: 0.15, hp: maxHp, maxHp, respawnTimer: 0, moveCd: 0,
      animT: 0, animDur: 0.35, facing: 1, evolveGlow: 0, cachedStats: null
    };
    state.units.push(u);
    state.selectedCard = null;
    state.inspectedUnitId = u.id;
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addEffect('ring', pad.x, pad.y, 0.10, def.color, 0.42);
    spawnParticles(pad.x, pad.y, 12, def.color, 0.18, 3, 0.45);
    playSfx('coin', 0.5, 0.06);
    markHudDirty();
    syncHud(true);
    return true;
  }

  function upgradeUnit(unitId, specKey) {
    const u = state.units.find(x => x.id === unitId);
    if (!u || u.level >= 3) return;
    const def = UNIT_DEFS[u.type];
    const cost = def.upgradeCosts[u.level - 1];
    if (state.gold < cost) return;
    state.gold -= cost;
    u.invested += cost;
    u.level++;
    if (u.level === 3 && specKey) u.spec = specKey;
    u.evolveGlow = 1.0;
    if (u.type === 'monk') {
      recalcMonkMaxHp(u, false);
      u.respawnTimer = 0;
    }
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addEffect('ring', u.x, u.y, u.level === 3 ? 0.18 : 0.12, u.level === 3 ? '#f5c969' : '#3de0a8', 0.55);
    spawnParticles(u.x, u.y, u.level === 3 ? 22 : 12, '#f5c969', 0.24, 3.5, 0.55);
    addFloatText(u.x, u.y - 0.05, u.level === 3 ? `USTA: ${def.specs[u.spec].name}` : 'SV.2!', '#f5c969', 14);
    playSfx('chime', 0.65, 0.03);
    if (u.level === 3) { state.shakeTime = 0.22; state.shakeMag = 4; unlockAch('master_evo'); }
    markHudDirty();
    syncHud(true);
  }

  function getAscendCost(u) {
    const lateLevels = Math.max(0, u.ascend - 4);
    return 160 + u.ascend * 70 + lateLevels * lateLevels * 25;
  }

  function ascendUnit(unitId) {
    const u = state.units.find(x => x.id === unitId);
    if (!u) return;
    const cost = getAscendCost(u);
    const maxAsc = state.endless ? 25 : 5;
    if (u.level < 3 || u.ascend >= maxAsc || state.gold < cost) return;
    state.gold -= cost;
    u.invested += cost;
    u.ascend++;
    u.evolveGlow = 1.0;
    if (u.type === 'monk') recalcMonkMaxHp(u, false);
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addEffect('ring', u.x, u.y, 0.17, '#b388ff', 0.5);
    spawnParticles(u.x, u.y, 18, '#b388ff', 0.24, 3.5, 0.5);
    addFloatText(u.x, u.y - 0.05, `AŞKINLIK +${u.ascend}!`, '#d8c2ff', 14);
    if (u.ascend >= 5) unlockAch('ascend_5');
    playSfx('chime', 0.68, 0.06);
    markHudDirty();
    syncHud(true);
  }

  function buyExtraSkill(unitId, skillId) {
    const u = state.units.find(x => x.id === unitId);
    const sk = EXTRA_SKILLS.find(x => x.id === skillId);
    if (!u || !sk || u.skills.includes(skillId) || state.gold < sk.cost) return;
    state.gold -= sk.cost;
    u.invested += sk.cost;
    u.skills.push(skillId);
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addEffect('ring', u.x, u.y, 0.13, '#b388ff', 0.42);
    addFloatText(u.x, u.y - 0.05, `${sk.name} Açıldı`, '#d8c2ff', 12);
    playSfx('magic', 0.55, 0.05);
    markHudDirty();
    syncHud(true);
  }

  function sellUnit(unitId) {
    const idx = state.units.findIndex(x => x.id === unitId);
    if (idx === -1) return;
    const u = state.units[idx];
    const refund = Math.round(u.invested * getSellRefundRate());
    state.gold += refund;
    for (const r of u.relics) state.bagRelics.push(r);
    for (const e of state.enemies) { if (e.blockedBy === u.id) e.blockedBy = null; }
    state.units.splice(idx, 1);
    state.inspectedUnitId = null;
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addFloatText(u.x, u.y - 0.03, `+${refund}`, '#f5c969', 13);
    playSfx('coin', 0.5, 0.06);
    markHudDirty();
    syncHud(true);
  }

  function equipRelicToUnit(unit, relicIdx) {
    if (!unit || !state.bagRelics[relicIdx]) return;
    if (unit.relics.length >= 2) { addFloatText(unit.x, unit.y - 0.05, 'En Fazla 2 Eşya!', '#ff8a80', 12); return; }
    const [relic] = state.bagRelics.splice(relicIdx, 1);
    unit.relics.push(relic);
    if (unit.type === 'monk') recalcMonkMaxHp(unit, true);
    state.equippingRelicIdx = null;
    state.inspectedUnitId = unit.id;
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addEffect('ring', unit.x, unit.y, 0.12, relic.color, 0.45);
    addFloatText(unit.x, unit.y - 0.06, `${relic.name}`, relic.color, 12);
    playSfx('chime', 0.6, 0.05);
    markHudDirty();
    syncHud(true);
  }

  function unequipRelicFromUnit(unit, slotIdx) {
    if (!unit || !unit.relics[slotIdx]) return;
    const [removed] = unit.relics.splice(slotIdx, 1);
    state.bagRelics.push(removed);
    if (unit.type === 'monk') recalcMonkMaxHp(unit, true);
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    addFloatText(unit.x, unit.y - 0.05, `${removed.name} Çıkarıldı`, '#c5d4ce', 11);
    playSfx('swap', 0.45, 0.04, 1.1);
    markHudDirty();
    syncHud(true);
  }

  function fuseRelicsByIndices(idxA, idxB) {
    if (idxA === idxB || !state.bagRelics[idxA] || !state.bagRelics[idxB]) return;
    initAudio();
    const hi = Math.max(idxA, idxB);
    const lo = Math.min(idxA, idxB);
    const rHi = state.bagRelics.splice(hi, 1)[0];
    const rLo = state.bagRelics.splice(lo, 1)[0];
    const mystic = createFusedRelic(rLo, rHi);
    state.bagRelics.unshift(mystic);
    state.fuseMode = false;
    state.fusePicks = [];
    state.equippingRelicIdx = 0;
    state.bagOpen = false;
    if (!state.waveActive) saveRunCheckpoint();
    playSfx('chime', 0.72, 0.03);
    playSfx('hit_sub', 0.45, 0.04);
    addFloatText(0.5, 0.35, `MİSTİK FÜZYON: ${mystic.name}!`, '#d8c2ff', 14);
    unlockAch('mystic_forge');
    addDailyProgress('fusions', 1);
    markHudDirty();
    syncHud(true);
  }

  function moveOrSwapUnit(unitId, nx, ny) {
    const u = state.units.find(x => x.id === unitId);
    if (!u) return;
    if (u.moveCd > 0) {
      addFloatText(u.x, u.y - 0.05, `Taşıma: ${Math.ceil(u.moveCd)}sn`, '#ffb74d', 12);
      return;
    }
    const wantKind = UNIT_DEFS[u.type].kind;
    let bestPad = null, bestD = 0.105;
    for (const pad of activePads) {
      if (pad.kind !== wantKind || pad.id === u.padId) continue;
      const d = distNorm({ x: nx, y: ny }, pad);
      if (d < bestD) { bestD = d; bestPad = pad; }
    }
    if (!bestPad) return;
    const other = state.units.find(x => x.padId === bestPad.id);
    if (other && other.moveCd > 0) {
      addFloatText(other.x, other.y - 0.05, `Beklemede (${Math.ceil(other.moveCd)}sn)`, '#ffb74d', 11);
      return;
    }
    for (const e of state.enemies) {
      if (e.blockedBy === u.id || (other && e.blockedBy === other.id)) e.blockedBy = null;
    }
    const cdVal = state.waveActive ? 8 : 0;
    if (other) {
      const oldPadId = u.padId, oldX = u.x, oldY = u.y;
      u.padId = other.padId; u.x = other.x; u.y = other.y; u.moveCd = cdVal;
      other.padId = oldPadId; other.x = oldX; other.y = oldY; other.moveCd = cdVal;
      addEffect('ring', u.x, u.y, 0.12, '#f5c969', 0.42);
      addEffect('ring', other.x, other.y, 0.12, '#f5c969', 0.42);
      spawnParticles(u.x, u.y, 10, '#f5c969', 0.18, 3, 0.4);
      addFloatText(u.x, u.y - 0.05, 'YER DEĞİŞTİ!', '#f5c969', 13);
      playSfx('swap', 0.55, 0.05, 1.0, u.x);
      playSfx('chime', 0.42, 0.04, 1.1, u.x);
    } else {
      u.padId = bestPad.id; u.x = bestPad.x; u.y = bestPad.y; u.moveCd = cdVal;
      addEffect('ring', u.x, u.y, 0.11, '#3de0a8', 0.38);
      spawnParticles(u.x, u.y, 8, '#3de0a8', 0.16, 2.8, 0.35);
      addFloatText(u.x, u.y - 0.05, 'TAŞINDI', '#3de0a8', 12);
      playSfx('swap', 0.52, 0.05, 1.05, u.x);
    }
    state.inspectedUnitId = u.id;
    refreshAllUnitStats();
    if (!state.waveActive) saveRunCheckpoint();
    markHudDirty();
  }

  // === ACTIVE SKILLS ===
  function castThunderAt(nx, ny) {
    state.thunderAim = false;
    state.thunderCd = state.thunderMaxCd;
    const radius = 0.18;
    const hazardMult = (activeRegion.hazard && activeRegion.hazard.id === 'celestial_echo') ? 1.22 : 1.0;
    const baseDmg = Math.round((130 + state.wave * 28) * activeRegion.diffMult * (1 + (meta.talents.spell || 0) * 0.18) * hazardMult);
    addEffect('thunder', nx, ny, radius, '#5ce1e6', 0.55);
    spawnParticles(nx, ny, 24, '#5ce1e6', 0.30, 3.6, 0.5);
    state.shakeTime = 0.34; state.shakeMag = 7;
    playSkillSignature('thunder', nx);
    playKiai(0.26, 0.92);
    for (const e of state.enemies) {
      if (distNorm({ x: nx, y: ny }, e) <= radius) {
        damageEnemy(e, baseDmg, '#5ce1e6', true, false, { dmgKind: 'magic' });
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.65 : 1.9);
      }
    }
    markHudDirty();
    syncHud(true);
  }

  function spawnSkyStrike(tx, ty, dmg, splash, swordCount, color, executeBoss, fx, isCrit, sourceUnit = null, delay = 0) {
    state.skyStrikes.push({
      tx, ty, dmg, splash, swordCount, color, executeBoss, fx, isCrit, sourceUnit,
      delay, t: 0, dur: 0.46, impacted: false,
      offsets: Array.from({ length: swordCount }, (_, i) => ({
        ox: swordCount === 1 ? 0 : (Math.random() - 0.5) * splash * 0.9,
        oy: swordCount === 1 ? 0 : (Math.random() - 0.5) * splash * 0.55,
        lag: i * 0.045
      }))
    });
  }

  function castGoldSwordStorm() {
    if (!state.started || state.paused || state.ended || state.gold < 120) return;
    initAudio();
    state.gold -= 120;
    const maxHp = getMaxGateHp();
    state.hp = Math.min(maxHp, state.hp + 3);
    addFloatText(0.5, 0.85, '+3 Tapınak Canı', '#3de0a8', 14);
    playSkillSignature('frost');
    playKiai(0.22, 1.05);
    state.shakeTime = 0.3; state.shakeMag = 6;
    const dmg = Math.round((120 + state.wave * 26) * activeRegion.diffMult * (1 + (meta.talents.spell || 0) * 0.18));
    addFloatText(0.5, 0.40, 'BUZUL FIRTINASI! (2.5sn DONDU)', '#80deea', 15);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 2.5);
      e.slowTimer = Math.max(e.slowTimer, 4.5);
      e.slowAmt = Math.max(e.slowAmt, 0.45);
      addEffect('ring', e.x, e.y, 0.09, '#5ce1e6', 0.45);
    }
    const targets = state.enemies.filter(e => e.hp > 0).slice(0, 6);
    const fxStub = { slowHit: 0.45, chainChance: 0 };
    if (targets.length === 0) {
      spawnSkyStrike(0.5, 0.45, dmg, 0.15, 5, '#5ce1e6', false, fxStub, false, null, 0);
    } else {
      targets.forEach((e, idx) => {
        spawnSkyStrike(e.x, e.y, dmg, 0.13, 3, '#5ce1e6', false, fxStub, false, null, idx * 0.07);
      });
    }
    markHudDirty();
    syncHud(true);
  }

  function castDragonSweep() {
    if (!state.started || state.paused || state.ended || state.dragonFury < 100 || state.dragonSweep) return;
    initAudio();
    state.dragonFury = 0;
    const lastPt = activeRegion.path[activeRegion.path.length - 1];
    state.dragonSweep = { wp: activeRegion.path.length - 1, x: lastPt.x, y: lastPt.y, trail: [], hitIds: new Set() };
    state.shakeTime = 0.55; state.shakeMag = 8;
    playSkillSignature('dragon');
    addFloatText(0.5, 0.42, 'YEŞİM EJDERHA ÇAĞRILDI!', '#3de0a8', 17);
    unlockAch('dragon_ult');
    addDailyProgress('ults', 1);
    markHudDirty();
    syncHud(true);
  }

  // === MAIN UPDATE LOOP ===
  function update(dt) {
    state.time += dt;
    while (state.defeated.length && state.time - state.defeated[0].defeatedAt > 0.36) {
      state.defeated.shift();
    }
    for (const p of state.ambient) {
      p.x += p.vx * dt + Math.sin(state.time + p.phase) * 0.004 * dt;
      p.y += p.vy * dt;
      if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
    }
    if (!state.started || state.paused || state.ended) return;

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return;
    }
    const simDt = dt * state.speed;
    state.simElapsed += simDt;
    if (state.frostSlowTimer > 0) state.frostSlowTimer = Math.max(0, state.frostSlowTimer - simDt);
    if (state.thunderCd > 0) state.thunderCd = Math.max(0, state.thunderCd - simDt);

    // Region Hazards during active wave
    if (state.waveActive && activeRegion.hazard) {
      if (activeRegion.hazard.id === 'frost_blizzard') {
        if (state.blizzardTimer > 0) {
          state.blizzardTimer = Math.max(0, state.blizzardTimer - simDt);
        } else {
          state.blizzardCd -= simDt;
          if (state.blizzardCd <= 0) {
            state.blizzardCd = 24;
            state.blizzardTimer = 4.0;
            addFloatText(0.5, 0.36, 'AYAZ FIRTINASI! (-%15 Birim Hızı)', '#5ce1e6', 13);
          }
        }
      } else if (activeRegion.hazard.id === 'magma_geyser') {
        state.geyserCd -= simDt;
        if (state.geyserCd <= 0) {
          state.geyserCd = 12;
          const idx = 1 + Math.floor(Math.random() * Math.max(1, activeRegion.path.length - 2));
          const pt = activeRegion.path[idx];
          if (pt) {
            state.lavaZones.push({
              x: pt.x, y: pt.y, r: 0.095,
              dps: Math.round(18 + state.wave * 6),
              life: 4.5, maxLife: 4.5, tick: 0.25, sourceUnit: null
            });
            addEffect('burst', pt.x, pt.y, 0.11, '#ff7043', 0.45);
            addFloatText(pt.x, pt.y - 0.04, 'MAGMA GAYZERİ!', '#ffab40', 11);
          }
        }
      }
    }

    // Auto-wave countdown between waves
    if (!state.waveActive && state.autoWave && !state.lootPending && (state.endless || state.wave < activeWaves.length)) {
      state.autoWaveTimer += dt;
      if (state.autoWaveTimer >= 1.35) {
        state.autoWaveTimer = 0;
        startNextWave();
      }
    }

    if (state.waveActive && state.spawnQueue.length > 0) {
      state.spawnTimer -= simDt;
      if (state.spawnTimer <= 0) {
        const next = state.spawnQueue.shift();
        spawnEnemy(next.type);
        state.spawnTimer = state.spawnQueue.length > 0 ? state.spawnQueue[0].delay : 0;
      }
    }

    // Piercing Dragon Sword Waves
    for (let i = state.piercingWaves.length - 1; i >= 0; i--) {
      const pw = state.piercingWaves[i];
      pw.life -= simDt;
      pw.x += pw.vx * simDt;
      pw.y += pw.vy * simDt;
      for (const e of state.enemies) {
        if (e.hp <= 0 || pw.hitIds.has(e.id)) continue;
        if (distNorm(pw, e) <= 0.095) {
          pw.hitIds.add(e.id);
          const pctBonus = Math.min(1200, Math.round(e.maxHp * pw.pctMaxHp));
          damageEnemy(e, pw.dmg + pctBonus, pw.color, true, pw.isCrit, { sourceUnit: pw.sourceUnit, dmgKind: 'physical' });
          applyOnHitEffects(e, pw.fx, pw.dmg, pw.sourceUnit);
          if (pw.timeFreeze && e.hp > 0) {
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.45 : 0.9);
            e.slowTimer = Math.max(e.slowTimer, 3.0);
            e.slowAmt = Math.max(e.slowAmt, 0.5);
          }
        }
      }
      if (pw.life <= 0) state.piercingWaves.splice(i, 1);
    }

    // Jade Dragon Sweep Ulti
    if (state.dragonSweep) {
      const ds = state.dragonSweep;
      ds.trail.push({ x: ds.x, y: ds.y });
      if (ds.trail.length > 26) ds.trail.shift();
      spawnParticles(ds.x, ds.y, 2, '#3de0a8', 0.14, 3.5, 0.45);
      const ultDmg = Math.round((320 + state.wave * 55) * activeRegion.diffMult * (1 + (meta.talents.spell || 0) * 0.18));
      for (const e of state.enemies) {
        if (e.hp <= 0 || ds.hitIds.has(e.id)) continue;
        if (distNorm(ds, e) <= 0.16) {
          ds.hitIds.add(e.id);
          const pct = Math.min(1800, Math.round(e.maxHp * 0.18));
          damageEnemy(e, ultDmg + pct, '#3de0a8', true, true, { dmgKind: 'true' });
          if (e.hp > 0) {
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 2.4);
            e.burnTimer = 4.0;
            e.burnDps = Math.max(e.burnDps, 45);
            addEffect('burst', e.x, e.y, 0.12, '#3de0a8', 0.35);
          }
        }
      }
      const targetPt = activeRegion.path[ds.wp];
      if (!targetPt) {
        state.dragonSweep = null;
      } else {
        const dx = targetPt.x - ds.x, dy = targetPt.y - ds.y, d = Math.hypot(dx, dy);
        const step = 0.72 * simDt;
        if (d <= step) { ds.x = targetPt.x; ds.y = targetPt.y; ds.wp--; if (ds.wp < 0) state.dragonSweep = null; }
        else { ds.x += (dx / d) * step; ds.y += (dy / d) * step; }
      }
    }

    // Lava zones
    for (let i = state.lavaZones.length - 1; i >= 0; i--) {
      const lz = state.lavaZones[i];
      lz.life -= simDt;
      lz.tick -= simDt;
      if (lz.tick <= 0) {
        lz.tick = 0.45;
        for (const e of state.enemies) {
          if (e.hp > 0 && !e.isFlying && distNorm(lz, e) <= lz.r) {
            damageEnemy(e, lz.dps, '#ff7043', true, false, { sourceUnit: lz.sourceUnit, dmgKind: 'magic' });
            e.slowTimer = Math.max(e.slowTimer, 0.8);
            e.slowAmt = Math.max(e.slowAmt, 0.35);
          }
        }
      }
      if (lz.life <= 0) state.lavaZones.splice(i, 1);
    }

    // Sky Strikes (Gök Kahini & Frost Storm — now applies FULL on-hit effects & crits!)
    for (let i = state.skyStrikes.length - 1; i >= 0; i--) {
      const sk = state.skyStrikes[i];
      if (sk.delay > 0) { sk.delay -= simDt; continue; }
      sk.t += simDt;
      if (!sk.impacted && sk.t >= sk.dur * 0.62) {
        sk.impacted = true;
        playSfx('slash', 0.44, 0.12);
        addEffect('burst', sk.tx, sk.ty, sk.splash, sk.color, 0.38);
        spawnParticles(sk.tx, sk.ty, 16, '#ffd54f', 0.25, 3.2, 0.48);
        for (const e of state.enemies) {
          if (e.hp > 0 && distNorm({ x: sk.tx, y: sk.ty }, e) <= sk.splash) {
            const mult = (sk.executeBoss && e.isBoss) ? 2.4 : 1;
            damageEnemy(
              e,
              Math.round(sk.dmg * mult),
              sk.color,
              true,
              sk.isCrit || mult > 1,
              { sourceUnit: sk.sourceUnit, dmgKind: 'magic' }
            );
            if (e.hp > 0) {
              if (sk.fx) applyOnHitEffects(e, sk.fx, sk.dmg, sk.sourceUnit);
              if (sk.swordCount >= 5 && !e.isBoss && Math.random() < 0.35) {
                e.stunTimer = Math.max(e.stunTimer, 0.7);
              }
            }
          }
        }
      }
      if (sk.t >= sk.dur) state.skyStrikes.splice(i, 1);
    }

    // Units
    for (const u of state.units) {
      if (u.animT > 0) u.animT = Math.max(0, u.animT - simDt);
      if (u.evolveGlow > 0) u.evolveGlow = Math.max(0, u.evolveGlow - simDt * 1.4);
      if (u.moveCd > 0) u.moveCd = Math.max(0, u.moveCd - simDt);

      const def = UNIT_DEFS[u.type];
      const st = computeUnitStats(u);

      if (u.type === 'monk') {
        if (u.respawnTimer > 0) {
          u.respawnTimer -= simDt;
          if (u.respawnTimer <= 0) { u.hp = u.maxHp; addEffect('ring', u.x, u.y, 0.09, '#3de0a8', 0.4); }
          continue;
        }
        const regen = 5 + st.healRate;
        if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + regen * simDt);
      }

      u.cd -= simDt;
      if (u.cd > 0) continue;

      const target = pickTarget(u, st, def);
      if (target) {
        u.cd = 1 / st.rate;
        u.animDur = Math.min(0.38, (1 / st.rate) * 0.75);
        u.animT = u.animDur;
        u.facing = target.x < u.x ? -1 : 1;
        const isCrit = st.critChance > 0 && Math.random() < st.critChance;
        const finalDmg = Math.round(st.dmg * (isCrit ? 2.0 : 1));

        if (u.type === 'monk') {
          playLayeredAttack('monk', u.level, u.ascend, u.x, target.armor >= 8);
          if (Math.random() < (u.level === 3 ? 0.55 : 0.35)) playKiai(0.30, 0.96 - u.level * 0.03);
          addEffect('slash_arc', u.x, u.y, 0.11, '#f5c969', 0.24, { dir: u.facing });
          damageEnemy(target, finalDmg, '#f5c969', false, isCrit, { sourceUnit: u, dmgKind: 'physical' });
          if (st.vamp && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + Math.round(finalDmg * 0.35));
          applyOnHitEffects(target, st, finalDmg, u);
          if (st.shockSlam || (st.spec && st.spec.shockBonus)) {
            const slamR = (st.spec && st.spec.shockBonus) ? 0.15 : 0.11;
            addEffect('ring', u.x, u.y, slamR, '#ffb74d', 0.30);
            spawnParticles(u.x, u.y, 10, '#ffb74d', 0.20, 2.8, 0.35);
            for (const e2 of state.enemies) {
              if (e2.id !== target.id && e2.hp > 0 && !e2.isFlying && distNorm(u, e2) <= slamR) {
                const slamDmg = Math.round(finalDmg * (st.spec && st.spec.shockBonus ? 0.72 : 0.52));
                damageEnemy(e2, slamDmg, '#ffb74d', false, false, { sourceUnit: u, dmgKind: 'magic' });
                applyOnHitEffects(e2, { slowHit: st.slowHit, armorShred: st.armorShred, antiHeal: st.antiHeal }, slamDmg, u);
                if (st.spec && st.spec.stunChance && !e2.isBoss && Math.random() < st.spec.stunChance) {
                  e2.stunTimer = Math.max(e2.stunTimer, 0.75);
                }
              }
            }
          }
        } else if (u.type === 'archer') {
          playLayeredAttack('archer', u.level, u.ascend, u.x);
          if (u.level === 3 && Math.random() < 0.30) playKiai(0.26, 1.12);
          spawnParticles(u.x + u.facing * 0.03, u.y - 0.02, 5, st.flameArrows ? '#ff8a50' : '#5ce1e6', 0.12, 2.2, 0.22);
          const shots = (st.spec && st.spec.multiShot) ? st.spec.multiShot : 1;
          for (let s = 0; s < shots; s++) {
            state.projectiles.push({
              kind: st.flameArrows ? 'flame_arrow' : 'arrow',
              x: u.x, y: u.y - 0.02 + s * 0.012, tx: target.x, ty: target.y, targetId: target.id,
              speed: 0.96, dmg: shots === 2 ? Math.round(finalDmg * 0.74) : finalDmg,
              isCrit, ignoreArmor: !!(st.spec && st.spec.ignoreArmor),
              burn: st.flameArrows ? Math.round(st.dmg * 0.35) : 0,
              sourceUnit: u, dmgKind: 'physical',
              slowHit: st.slowHit, freezeChance: st.freezeChance, antiHeal: st.antiHeal,
              armorShred: st.armorShred, pctHpDmg: st.pctHpDmg, knockbackChance: st.knockbackChance, chainChance: st.chainChance,
              color: isCrit ? '#ffd54f' : st.flameArrows ? '#ff8a50' : st.frostVolley ? '#b9f7ff' : '#5ce1e6', trail: []
            });
          }
        } else if (u.type === 'mage') {
          playLayeredAttack('mage', u.level, u.ascend, u.x);
          if (Math.random() < 0.35) playKiai(0.26, 0.88);
          addEffect('cast_sigil', u.x, u.y, 0.085, '#ff7043', 0.32);
          const spR = def.splash[u.level - 1] * (st.spec && st.spec.splashMult ? st.spec.splashMult : 1);
          state.projectiles.push({
            kind: 'fireball', x: u.x, y: u.y - 0.03, tx: target.x, ty: target.y, targetId: target.id,
            speed: 0.58, dmg: finalDmg, isCrit, splash: spR, burn: u.level === 3 ? 22 : 10,
            lavaZone: !!(st.spec && st.spec.lavaZone), sourceUnit: u, dmgKind: 'magic',
            slowHit: st.slowHit, freezeChance: st.freezeChance, antiHeal: st.antiHeal,
            armorShred: st.armorShred, pctHpDmg: st.pctHpDmg, knockbackChance: st.knockbackChance, chainChance: st.chainChance,
            color: '#ff7043', trail: []
          });
        } else if (u.type === 'shaman') {
          playLayeredAttack('shaman', u.level, u.ascend, u.x);
          addEffect('cast_sigil', u.x, u.y, 0.085, '#3de0a8', 0.34);
          state.projectiles.push({
            kind: 'spirit', x: u.x, y: u.y - 0.025, tx: target.x, ty: target.y, targetId: target.id,
            speed: 0.70, dmg: finalDmg, isCrit, sourceUnit: u, dmgKind: 'magic',
            slowHit: Math.max(st.slowHit, (st.spec && st.spec.slowEnemy) ? st.spec.slowEnemy : 0.18),
            freezeChance: st.freezeChance, antiHeal: st.antiHeal, armorShred: st.armorShred,
            pctHpDmg: st.pctHpDmg, knockbackChance: st.knockbackChance, chainChance: st.chainChance,
            color: '#3de0a8', trail: []
          });
        } else if (u.type === 'sage') {
          playLayeredAttack('sage', u.level, u.ascend, u.x);
          if (Math.random() < 0.38) playKiai(0.28, 1.04);
          addEffect('cast_sigil', u.x, u.y, 0.10, '#b388ff', 0.42);
          const swCount = (st.spec && st.spec.swordCount) ? st.spec.swordCount : (st.spec && st.spec.executeBoss ? 1 : (u.level >= 2 ? 3 : 2));
          const spR = def.splash[u.level - 1] * (st.spec && st.spec.splashMult ? st.spec.splashMult : 1);
          spawnSkyStrike(target.x, target.y, finalDmg, spR, swCount, '#b388ff', !!(st.spec && st.spec.executeBoss), st, isCrit, u);
        } else if (u.type === 'dragon') {
          playLayeredAttack('dragon', u.level, u.ascend, u.x);
          if (Math.random() < 0.45) playKiai(0.32, 0.90);
          addEffect('slash_arc', u.x, u.y, 0.14, '#3de0a8', 0.28, { dir: u.facing });
          const ang = Math.atan2((target.y - u.y) * ch, (target.x - u.x) * cw);
          const waveCount = (st.spec && st.spec.twinWave) ? 2 : 1;
          for (let wi = 0; wi < waveCount; wi++) {
            const a = ang + (waveCount === 2 ? (wi === 0 ? -0.14 : 0.14) : 0);
            state.piercingWaves.push({
              x: u.x, y: u.y - 0.02,
              vx: Math.cos(a) * 0.78, vy: Math.sin(a) * 0.78 * (cw / ch),
              ang: a, life: 0.65, maxLife: 0.65, hitIds: new Set(),
              dmg: finalDmg, isCrit, pctMaxHp: (st.spec && st.spec.pctMaxHp) ? st.spec.pctMaxHp : 0.04,
              timeFreeze: !!(st.spec && st.spec.timeFreeze),
              fx: st, sourceUnit: u, color: u.level === 3 ? '#f5c969' : '#3de0a8'
            });
          }
        }
      }
    }

    // Projectiles (with mid-flight retargeting so arrows aren't wasted when primary target dies!)
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 7) p.trail.shift();

      let tgt = state.enemies.find(e => e.id === p.targetId && e.hp > 0);
      if (!tgt && p.kind !== 'fireball') {
        let bestD = 0.22;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          const nd = distNorm({ x: p.tx, y: p.ty }, e);
          if (nd < bestD) { bestD = nd; tgt = e; p.targetId = e.id; }
        }
      }
      if (tgt) { p.tx = tgt.x; p.ty = tgt.y; }

      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      const step = p.speed * simDt;
      if (d <= step + 0.016) {
        if (p.kind === 'fireball') {
          playSfx(p.dmg >= 85 ? 'expl_hi' : 'fire', 0.44, 0.08, p.dmg >= 85 ? 0.92 : 1.0, p.tx);
          addEffect('burst', p.tx, p.ty, p.splash, '#ff7043', 0.38);
          spawnParticles(p.tx, p.ty, 16, '#ff8a50', 0.25, 3.2, 0.45);
          if (p.lavaZone) {
            state.lavaZones.push({
              x: p.tx, y: p.ty, r: p.splash * 0.95,
              dps: Math.round(p.dmg * 0.28), life: 3.5, maxLife: 3.5, tick: 0.25,
              sourceUnit: p.sourceUnit
            });
          }
          for (const e of state.enemies) {
            if (e.hp > 0 && distNorm({ x: p.tx, y: p.ty }, e) <= p.splash) {
              damageEnemy(e, p.dmg, '#ff8a50', true, p.isCrit, { sourceUnit: p.sourceUnit, dmgKind: 'magic' });
              if (e.hp > 0) {
                e.burnTimer = 2.6;
                e.burnDps = Math.max(e.burnDps, p.burn);
                e.burnSourceUnit = p.sourceUnit;
                applyOnHitEffects(e, p, p.dmg, p.sourceUnit);
              }
            }
          }
        } else if (tgt && tgt.hp > 0) {
          damageEnemy(tgt, p.dmg, p.color, p.ignoreArmor || p.kind === 'spirit', p.isCrit, { sourceUnit: p.sourceUnit, dmgKind: p.dmgKind });
          if (tgt.hp > 0) {
            if (p.burn) { tgt.burnTimer = 2.5; tgt.burnDps = Math.max(tgt.burnDps, p.burn); tgt.burnSourceUnit = p.sourceUnit; }
            applyOnHitEffects(tgt, p, p.dmg, p.sourceUnit);
          }
        }
        state.projectiles.splice(i, 1);
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }

    // Enemies
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) { state.enemies.splice(i, 1); continue; }
      if (e.hitFlash > 0) e.hitFlash -= simDt;
      if (e.antiHealTimer > 0) e.antiHealTimer -= simDt;
      if (e.regenPct > 0 && !(e.antiHealTimer > 0) && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regenPct * simDt);
      }
      if (e.slowTimer > 0) { e.slowTimer -= simDt; if (e.slowTimer <= 0) e.slowAmt = 0; }
      if (e.burnTimer > 0) {
        e.burnTimer -= simDt;
        const burnTick = Math.min(e.hp, e.burnDps * simDt);
        e.hp -= burnTick;
        if (e.burnSourceUnit) {
          e.burnSourceUnit.totalDmg = (e.burnSourceUnit.totalDmg || 0) + burnTick;
          if (e.burnSourceUnit.totalDmg >= 25000) unlockAch('damage_dealer');
        }
        state.runTotalDmg += burnTick;
        if (e.hp <= 0) {
          awardEnemyKill(e, e.burnSourceUnit || null);
          state.enemies.splice(i, 1);
          continue;
        }
      }
      if (state.endless) {
        e.slowAmt = Math.min(e.slowAmt, e.isBoss ? 0.35 : 0.55);
        if (e.controlRecovery > 0) {
          e.controlRecovery = Math.max(0, e.controlRecovery - simDt);
          e.stunTimer = 0;
          e.controlStunTime = 0;
        } else if (e.stunTimer > 0) {
          e.controlStunTime = (e.controlStunTime || 0) + simDt;
          if (e.controlStunTime >= (e.isBoss ? 0.7 : 1.3)) {
            e.stunTimer = 0;
            e.controlRecovery = e.isBoss ? 1.5 : 0.8;
            e.controlStunTime = 0;
          }
        } else {
          e.controlStunTime = 0;
        }
      }
      if (e.stunTimer > 0) {
        e.stunTimer -= simDt;
        if (state.endless && e.stunTimer <= 0) e.controlRecovery = e.isBoss ? 1.5 : 0.8;
        continue;
      }

      // Healer Enemy Pulse (now respects Anti-Heal!)
      if (e.isHealer) {
        e.healCd -= simDt;
        if (e.healCd <= 0) {
          e.healCd = 3.2;
          e.skillAt = state.time;
          addEffect('ring', e.x, e.y, 0.16, '#3de0a8', 0.4);
          for (const ally of state.enemies) {
            if (ally.hp > 0 && ally.hp < ally.maxHp && !(ally.antiHealTimer > 0) && distNorm(e, ally) <= 0.18) {
              const healAmt = Math.round(ally.maxHp * 0.12);
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              addFloatText(ally.x, ally.y - 0.04, `+${healAmt}`, '#3de0a8', 10);
            }
          }
        }
      }

      // Shadow Assassin Blink along road polyline
      if (e.canBlink && !e.blinked && e.hp < e.maxHp * 0.55) {
        e.blinked = true;
        e.skillAt = state.time;
        e.blockedBy = null;
        addEffect('burst', e.x, e.y, 0.08, '#b388ff', 0.3);
        let rem = 0.11;
        const blinkPath = getEnemyPath(e);
        while (rem > 0 && e.wp < blinkPath.length - 1) {
          const pt = blinkPath[e.wp];
          const dx = pt.x - e.x, dy = pt.y - e.y, d = Math.hypot(dx, dy);
          if (d <= rem) { e.x = pt.x; e.y = pt.y; e.wp++; rem -= d; }
          else { e.x += (dx / d) * rem; e.y += (dy / d) * rem; rem = 0; }
        }
        addFloatText(e.x, e.y - 0.05, 'GÖLGE SIÇRAMA!', '#d8c2ff', 11);
        spawnParticles(e.x, e.y, 10, '#b388ff', 0.18, 2.8, 0.35);
      }

      // Boss Mechanics (+ Celestial Echo Enrage)
      if (e.isBoss) {
        if (activeRegion.hazard && activeRegion.hazard.id === 'celestial_echo' && !e._enraged && e.hp < e.maxHp * 0.5) {
          e._enraged = true;
          e.speed *= 1.25;
          addEffect('ring', e.x, e.y, 0.22, '#f5c969', 0.5);
          addFloatText(e.x, e.y - 0.09, 'GÖKSEL ÖFKE!', '#f5c969', 14);
        }
        if (e.bossTelegraph > 0) {
          e.bossTelegraph -= simDt;
          if (e.bossTelegraph <= 0) {
            e.skillAt = state.time;
            const waveR = 0.24;
            const col = e.bossKind === 'frost' ? '#5ce1e6' : (e.bossKind === 'emperor' ? '#b388ff' : '#ff3d00');
            addEffect('burst', e.x, e.y, waveR, col, 0.48);
            spawnParticles(e.x, e.y, 26, col, 0.28, 3.6, 0.5);
            state.shakeTime = 0.32; state.shakeMag = 6; playSfx('fire', 0.6, 0.05);
            if (e.bossKind === 'frost') {
              state.frostSlowTimer = 3.0;
              addFloatText(0.5, 0.45, 'BUZUL DONMASI! (-%25 Hız)', '#5ce1e6', 14);
            }
            if (e.bossKind === 'emperor') {
              for (let s = 0; s < 2; s++) {
                spawnEnemy('assassin', {
                  x: e.x + (s === 0 ? -0.04 : 0.04), y: e.y, wp: e.wp,
                  hpMult: 1.5, blinked: true, facing: e.facing
                });
              }
            }
            for (const u of state.units) {
              if (u.type === 'monk' && u.respawnTimer <= 0 && distNorm(e, u) <= waveR) {
                const sp = u.spec ? UNIT_DEFS.monk.specs[u.spec] : null;
                const st = u.cachedStats || computeUnitStats(u);
                const reduce = Math.min(0.65, (sp && sp.dmgReduce ? sp.dmgReduce : 0) + (st.dmgReduceBonus || 0));
                const taken = Math.max(2, Math.round(e.dmg * 1.4 * (1 - reduce)));
                u.hp -= taken;
                addFloatText(u.x, u.y - 0.04, `-${taken}`, '#ff5252', 13);
                if (u.hp <= 0) { u.respawnTimer = 6.2; addFloatText(u.x, u.y - 0.06, 'Sersemledi', '#ffb74d', 12); }
              }
            }
          }
          continue;
        }
        e.bossSkillCd -= simDt;
        if (e.bossSkillCd <= 0) {
          e.bossSkillCd = 6.5; e.bossTelegraph = 1.1;
          playBossTelegraphSfx(e.bossKind, e.x);
          const warn = e.bossKind === 'frost' ? 'BUZUL DALGASI!' : (e.bossKind === 'emperor' ? 'GÖLGE ÇAĞRISI!' : 'ALEV DALGASI!');
          addFloatText(e.x, e.y - 0.08, warn, '#ff5252', 14);
          continue;
        }
      }

      // Blocking (Flying enemies bypass Monks!)
      let blocker = null;
      if (!e.isFlying) {
        if (e.blockedBy) {
          const u = state.units.find(x => x.id === e.blockedBy && x.respawnTimer <= 0);
          if (u && distNorm(u, e) <= 0.095) blocker = u;
          else e.blockedBy = null;
        }
        if (!blocker) {
          for (const u of state.units) {
            if (u.type !== 'monk' || u.respawnTimer > 0) continue;
            const sp = u.spec ? UNIT_DEFS.monk.specs[u.spec] : null;
            const cap = UNIT_DEFS.monk.blockCap[u.level - 1] + (sp && sp.blockAdd ? sp.blockAdd : 0);
            if (state.enemies.filter(o => o.blockedBy === u.id).length < cap && distNorm(u, e) <= 0.075) {
              e.blockedBy = u.id; blocker = u; break;
            }
          }
        }
      }

      if (blocker) {
        e.atkCd -= simDt;
        if (e.atkCd <= 0) {
          e.atkCd = 1.15;
          e.attackAt = state.time;
          const sp = blocker.spec ? UNIT_DEFS.monk.specs[blocker.spec] : null;
          const st = blocker.cachedStats || computeUnitStats(blocker);
          const reduce = Math.min(0.65, (sp && sp.dmgReduce ? sp.dmgReduce : 0) + (st.dmgReduceBonus || 0));
          const taken = Math.max(2, Math.round(e.dmg * (1 - reduce)));
          blocker.hp -= taken;
          addFloatText(blocker.x, blocker.y - 0.04, `-${taken}`, '#ff8a80', 11);
          if (blocker.hp <= 0) {
            blocker.respawnTimer = 6.2;
            addFloatText(blocker.x, blocker.y - 0.06, 'Yenileniyor', '#ffb74d', 12);
            for (const oe of state.enemies) { if (oe.blockedBy === blocker.id) oe.blockedBy = null; }
          }
        }
      } else {
        const pt = getEnemyPath(e)[e.wp];
        if (!pt) {
          state.leaks++;
          state.hp = Math.max(0, state.hp - e.leak);
          state.shakeTime = 0.25; state.shakeMag = 5;
          addFloatText(0.5, 0.85, `-${e.leak} Can`, '#ff5252', 15);
          state.enemies.splice(i, 1);
          markHudDirty();
          if (state.hp <= 0) { finishGame(false); return; }
          continue;
        }
        const dx = pt.x - e.x, dy = pt.y - e.y, d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.004) e.facing = dx < 0 ? -1 : 1;
        const step = e.speed * (1 - e.slowAmt) * simDt;
        if (d <= step) { e.x = pt.x; e.y = pt.y; e.wp++; }
        else { e.x += (dx / d) * step; e.y += (dy / d) * step; }
      }
    }

    // Particles, effects, float texts
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= simDt; p.x += p.vx * simDt; p.y += p.vy * simDt;
      p.vx *= 0.94; p.vy *= 0.94;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.effects.length - 1; i >= 0; i--) {
      state.effects[i].life -= simDt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const f = state.floatTexts[i];
      f.life -= simDt; f.y -= 0.035 * simDt;
      if (f.life <= 0) state.floatTexts.splice(i, 1);
    }

    // Wave cleared
    if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
      state.waveActive = false;
      const blessingBonus = (activeRegion.hazard && activeRegion.hazard.id === 'blessing') ? 12 : 0;
      const waveBonus = state.endless ? activeRegion.waveCount * 9 + Math.min(10, Math.max(0, state.wave - activeRegion.waveCount)) * 3 : state.wave * 9;
      const bonus = 35 + waveBonus + blessingBonus;
      state.gold += bonus;
      if (blessingBonus > 0) state.dragonFury = Math.min(100, state.dragonFury + 10);

      addFloatText(0.5, 0.45, `Dalga ${state.wave} Temiz! +${bonus}`, '#3de0a8', 15);
      playSfx('coin', 0.55, 0.04);
      if (!meta.bestWaves[activeRegion.id] || state.wave > meta.bestWaves[activeRegion.id]) {
        meta.bestWaves[activeRegion.id] = state.wave;
        saveMeta();
      }
      if (state.endless && state.wave >= 20) unlockAch('endless_20');
      if (!state.endless && state.wave >= activeWaves.length) {
        finishGame(true);
        return;
      }
      saveRunCheckpoint();
      if (state.wave % 3 === 2 || state.wave === Math.floor(activeWaves.length / 2) || (state.endless && state.wave % 3 === 0)) {
        openRelicLoot();
      }
      markHudDirty();
    }

    syncHud(false);
  }


  // === UI, INPUT, TACTICAL SIDEBAR, FUSION & BOOTSTRAP ===
  // Populate unit card portraits from ASSET_SRCS (avoids duplicate base64 in HTML)
  function getHeroPortraitSrc(unitType, level = 1) {
    const base = String(unitType || 'monk').replace(/_\d$/, '');
    return `assets/v18/portraits/${base}.webp`;
  }
  document.querySelectorAll('img[data-asset]').forEach(img => {
    const key = img.getAttribute('data-asset');
    const base = key ? key.replace(/_\d$/, '') : '';
    if (['monk','archer','mage','shaman','sage','dragon'].includes(base)) {
      img.src = getHeroPortraitSrc(base);
    } else if (ASSET_SRCS[key]) {
      img.src = ASSET_SRCS[key];
    }
  });

  // === DOM REFERENCES ===
  const canvas = document.getElementById('canvas-wrap');
  const hpVal = document.getElementById('hp-val');
  const goldVal = document.getElementById('gold-val');
  const waveVal = document.getElementById('wave-val');
  const regionBadge = document.getElementById('region-badge');
  const hazardBadge = document.getElementById('hazard-badge');
  const relicBar = document.getElementById('relic-bar');
  const mutBanner = document.getElementById('mut-banner');
  const bossBarWrap = document.getElementById('boss-bar-wrap');
  const bossNameLabel = document.getElementById('boss-name-label');
  const bossHpLabel = document.getElementById('boss-hp-label');
  const bossBarFill = document.getElementById('boss-bar-fill');
  const hintBanner = document.getElementById('hint-banner');
  const unitPanel = document.getElementById('unit-panel');
  const upAvatar = document.getElementById('up-avatar');
  const upName = document.getElementById('up-name');
  const upSub = document.getElementById('up-sub');
  const upStatsGrid = document.getElementById('up-stats-grid');
  const btnTogglePanel = document.getElementById('btn-toggle-panel');
  const upTargetRow = document.getElementById('up-target-row');
  const upTags = document.getElementById('up-tags');
  const upEquipRow = document.getElementById('up-equip-row');
  const upActions = document.getElementById('up-actions');
  const btnClosePanel = document.getElementById('btn-close-panel');
  const btnThunder = document.getElementById('btn-thunder');
  const thunderLabel = document.getElementById('thunder-label');
  const btnRepair = document.getElementById('btn-repair');
  const repairLabel = document.getElementById('repair-label');
  const btnDragonUlt = document.getElementById('btn-dragon-ult');
  const dragonUltLabel = document.getElementById('dragon-ult-label');
  const dragonRoleLbl = document.getElementById('dragon-role-lbl');
  const btnWave = document.getElementById('btn-wave');
  const waveBtnLabel = document.getElementById('wave-btn-label');
  const btnSpeed = document.getElementById('btn-speed');
  const btnAuto = document.getElementById('btn-auto');
  const btnInfo = document.getElementById('btn-info');
  const btnBgm = document.getElementById('btn-bgm');
  const btnSfx = document.getElementById('btn-sfx');
  const btnPause = document.getElementById('btn-pause');

  const startModal = document.getElementById('start-modal');
  const jadeWalletVal = document.getElementById('jade-wallet-val');
  const resumeRunBox = document.getElementById('resume-run-box');
  const resumeRunInfo = document.getElementById('resume-run-info');
  const btnResumeRun = document.getElementById('btn-resume-run');
  const btnDiscardRun = document.getElementById('btn-discard-run');
  const diffRow = document.getElementById('diff-row');
  const mapGrid = document.getElementById('map-grid');
  const talentGrid = document.getElementById('talent-grid');
  const dailyList = document.getElementById('daily-list');
  const achList = document.getElementById('ach-list');
  const achToast = document.getElementById('ach-toast');
  const modalGuideContent = document.getElementById('modal-guide-content');
  const tabMaps = document.getElementById('tab-maps');
  const tabTalents = document.getElementById('tab-talents');
  const tabAchs = document.getElementById('tab-achs');
  const tabGuide = document.getElementById('tab-guide');
  const viewMaps = document.getElementById('view-maps');
  const viewTalents = document.getElementById('view-talents');
  const viewAchs = document.getElementById('view-achs');
  const viewGuide = document.getElementById('view-guide');
  const btnStartGame = document.getElementById('btn-start-game');

  const lootModal = document.getElementById('loot-modal');
  const lootList = document.getElementById('loot-list');
  const endModal = document.getElementById('end-modal');
  const endBadge = document.getElementById('end-badge');
  const endTitle = document.getElementById('end-title');
  const endDesc = document.getElementById('end-desc');
  const endMvpCard = document.getElementById('end-mvp-card');
  const btnRestart = document.getElementById('btn-restart');
  const btnChooseRegion = document.getElementById('btn-choose-region');
  const btnEndless = document.getElementById('btn-endless');
  const btnRetryWave = document.getElementById('btn-retry-wave');

  const infoModal = document.getElementById('info-modal');
  const btnCloseInfo = document.getElementById('btn-close-info');
  const mobileInfoBody = document.getElementById('mobile-info-body');
  const mTabLive = document.getElementById('m-tab-live');
  const mTabEncy = document.getElementById('m-tab-ency');
  const mTabAudio = document.getElementById('m-tab-audio');

  const sidePanelBody = document.getElementById('side-panel-body');
  const spRegionTag = document.getElementById('sp-region-tag');
  const dTabLive = document.getElementById('d-tab-live');
  const dTabEncy = document.getElementById('d-tab-ency');
  const dTabAudio = document.getElementById('d-tab-audio');

  const cardBtns = Array.from(document.querySelectorAll('.u-card'));

  let desktopTab = 'live';
  let mobileTab = 'live';
  let lastBagSig = '';
  let lastUnitSig = '';
  let lastFastSig = '';
  let lastSideSyncAt = 0;
  let toastTimer = null;
  const frameClock = createFrameClock();

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    cw = Math.max(1, rect.width);
    ch = Math.max(1, rect.height);
  }

  function showToast(msg) {
    achToast.textContent = msg;
    achToast.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { achToast.style.display = 'none'; }, 3200);
  }

  function unlockAch(id) {
    if (meta.achs.includes(id)) return;
    const def = ACH_DEFS.find(a => a.id === id);
    if (!def) return;
    meta.achs.push(id);
    meta.jade += def.reward;
    saveMeta();
    showToast(`Başarım: ${def.name} (+${def.reward} Yeşim)`);
    playSfx('chime', 0.65, 0.03);
  }

  function formatCompact(num) {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return String(Math.round(num));
  }

  // === START MODAL RENDERERS ===
  function renderResumeBanner() {
    const saved = loadSavedRun();
    if (!saved) {
      resumeRunBox.style.display = 'none';
      return;
    }
    const r = REGIONS.find(x => x.id === saved.regionId) || REGIONS[0];
    const d = DIFFICULTIES[saved.difficultyId || 'normal'] || DIFFICULTIES.normal;
    resumeRunBox.style.display = 'flex';
    resumeRunInfo.innerHTML = `<strong>Kayıtlı Oyun Bulundu</strong>${r.name} (${d.name}) · Tamamlanan Dalga ${saved.wave}${saved.endless ? ' (Sonsuz)' : ''} · ${saved.hp} Can · ${Math.floor(saved.gold)} Altın`;
  }

  function renderDiffRow() {
    diffRow.innerHTML = '';
    for (const d of Object.values(DIFFICULTIES)) {
      const b = document.createElement('button');
      b.className = 'diff-btn' + (selectedDifficultyId === d.id ? ' active' : '');
      b.style.borderColor = selectedDifficultyId === d.id ? d.color : '';
      b.innerHTML = `<span style="color:${d.color}">${d.name}</span><small>${d.sub}</small>`;
      b.addEventListener('click', () => {
        selectedDifficultyId = d.id;
        renderDiffRow();
        renderMapGrid();
      });
      diffRow.appendChild(b);
    }
  }

  function renderMapGrid() {
    jadeWalletVal.textContent = `${meta.jade} Yeşim Taşı`;
    renderResumeBanner();
    renderDiffRow();
    mapGrid.innerHTML = '';
    for (const r of REGIONS) {
      const card = document.createElement('button');
      card.className = 'map-card' + (r.id === selectedRegionId ? ' selected' : '');
      const diffs = meta.clearedDiffs[r.id] || (meta.cleared.includes(r.id) ? ['normal'] : []);
      const best = meta.bestWaves[r.id] || 0;
      const diffTags = ['normal', 'master', 'nightmare'].filter(k => diffs.includes(k)).map(k => k[0].toUpperCase()).join('·');
      const badgeTxt = best > r.waveCount ? `D.${best}${diffTags ? ' ' + diffTags : ''}` : (diffTags ? `Geçildi (${diffTags})` : '');
      card.innerHTML = `
        <img class="map-thumb" src="${ASSET_SRCS[r.imgKey]}" alt="${r.name}">
        ${badgeTxt ? `<span class="map-cleared">${badgeTxt}</span>` : ''}
        <div class="map-meta">
          <div class="map-meta-name">${r.id}. ${r.name}</div>
          <div class="map-meta-sub">${r.sub}</div>
          <div class="map-meta-haz">${r.hazard.name}</div>
        </div>`;
      card.addEventListener('click', () => {
        selectedRegionId = r.id;
        renderMapGrid();
      });
      mapGrid.appendChild(card);
    }
  }

  function renderTalentGrid() {
    jadeWalletVal.textContent = `${meta.jade} Yeşim Taşı`;
    talentGrid.innerHTML = '';
    for (const t of TALENT_DEFS) {
      const lv = meta.talents[t.id] || 0;
      const isMax = lv >= t.max;
      const cost = isMax ? 0 : t.costs[lv];
      const btn = document.createElement('button');
      btn.className = 'talent-card';
      btn.disabled = isMax || meta.jade < cost;
      btn.innerHTML = `
        <div class="t-top"><span>${t.name}</span><span>Sv.${lv}/${t.max}</span></div>
        <div class="t-desc">${t.desc}</div>
        <div class="t-cost">${isMax ? 'MAKSİMUM' : `Yükselt · ${cost} Yeşim`}</div>`;
      btn.addEventListener('click', () => {
        if (lv >= t.max || meta.jade < cost) return;
        initAudio();
        meta.jade -= cost;
        meta.talents[t.id] = lv + 1;
        saveMeta();
        playSfx('chime', 0.62, 0.04);
        renderTalentGrid();
      });
      talentGrid.appendChild(btn);
    }
  }

  function renderDailyAndAchs() {
    jadeWalletVal.textContent = `${meta.jade} Yeşim Taşı`;
    const daily = ensureDailyState();
    const quests = getDailyQuestsForDate(daily.date);
    dailyList.innerHTML = '<div class="section-subhead" style="margin-top:0;">Günlük Tapınak Görevleri</div>';
    for (const q of quests) {
      const prog = Math.min(q.target, daily.stats[q.stat] || 0);
      const claimed = daily.claimed.includes(q.id);
      const ready = !claimed && prog >= q.target;
      const row = document.createElement('div');
      row.className = 'ach-item' + (claimed ? ' done' : '');
      row.innerHTML = `
        <div>
          <div class="ach-title">${q.name} (${prog}/${q.target})</div>
          <div class="ach-sub">${q.desc}</div>
        </div>`;
      if (ready) {
        const cb = document.createElement('button');
        cb.className = 'btn-claim';
        cb.textContent = `Al (+${q.reward})`;
        cb.addEventListener('click', () => {
          initAudio();
          daily.claimed.push(q.id);
          meta.jade += q.reward;
          saveMeta();
          playSfx('chime', 0.68, 0.04);
          showToast(`Günlük Görev: +${q.reward} Yeşim Taşı!`);
          renderDailyAndAchs();
        });
        row.appendChild(cb);
      } else {
        const rew = document.createElement('div');
        rew.className = 'ach-rew';
        rew.textContent = claimed ? 'Alındı' : `+${q.reward} Yeşim`;
        row.appendChild(rew);
      }
      dailyList.appendChild(row);
    }

    achList.innerHTML = '';
    for (const a of ACH_DEFS) {
      const done = meta.achs.includes(a.id);
      const row = document.createElement('div');
      row.className = 'ach-item' + (done ? ' done' : '');
      row.innerHTML = `
        <div><div class="ach-title">${a.name}</div><div class="ach-sub">${a.desc}</div></div>
        <div class="ach-rew">${done ? 'Alındı' : `+${a.reward} Yeşim`}</div>`;
      achList.appendChild(row);
    }
  }

  // === SHARED TACTICAL & ENCYCLOPEDIA RENDERERS (Desktop Sidebar + Mobile Modal + Guide Tab) ===
  function buildEncyclopediaHtml() {
    let html = '<div class="info-card"><div class="info-card-title">Birim Sinerjileri (7 Adet)</div><div class="info-card-body">';
    html += SYNERGY_DEFS.map(s => `<div class="guide-item"><strong>${s.name}</strong> (${s.pair})<br>${s.desc}</div>`).join('');
    html += '<div class="guide-item"><strong>Yeşim Zırhı</strong> · Üçüncü ve sonraki bölgelerde, 5. dalgadan itibaren Toprak Muhafızları iki fiziksel vuruşu zayıflatır. Büyü veya zırh kırma kalkanı söker.</div>';
    html += '</div></div>';

    html += '<div class="info-card"><div class="info-card-title">Kahramanlar &amp; Roller</div><div class="info-card-body">';
    for (const [key, u] of Object.entries(UNIT_DEFS)) {
      html += `<div class="guide-item"><strong>${u.name}</strong> (${u.cost} Altın · ${u.dmgKind === 'magic' ? 'Büyü' : 'Fiziksel'})<br>${u.desc}</div>`;
    }
    html += '</div></div>';

    html += '<div class="info-card"><div class="info-card-title">Düşman Ansiklopedisi</div><div class="info-card-body">';
    for (const e of Object.values(ENEMY_DEFS)) {
      html += `<div class="guide-item"><strong>${e.name}</strong> (Can ${e.hp} · Zırh ${e.armor}${e.magicResist ? ' · Büyü Direnci' : ''}${e.isFlying ? ' · Uçan' : ''})<br>${e.desc}</div>`;
    }
    html += '</div></div>';
    return html;
  }

  function renderAudioAndHotkeysHtml(container) {
    container.innerHTML = `
      <div class="info-card">
        <div class="info-card-title">Ses Kontrolleri</div>
        <div class="info-card-body">
          <div class="vol-row">
            <span>Müzik (${Math.round(bgmVolume * 100)}%)</span>
            <input type="range" min="0" max="100" value="${Math.round(bgmVolume * 100)}" data-vol="bgm">
          </div>
          <div class="vol-row">
            <span>Efektler (${Math.round(sfxVolume * 100)}%)</span>
            <input type="range" min="0" max="100" value="${Math.round(sfxVolume * 100)}" data-vol="sfx">
          </div>
          <div class="guide-item"><strong>Yerel ana müzik</strong> — Kullanım hakkına sahip olduğun bir ses dosyasını seç. Dosya sunucuya yüklenmez.</div>
          <input type="file" accept="audio/*" data-local-music aria-label="Yerel ana müzik seç" style="max-width:100%">
          <button type="button" class="act-btn" data-reset-music>Varsayılan müzik</button>
          <div data-music-status role="status">${customBgm ? 'Yerel müzik etkin.' : 'Varsayılan müzik etkin.'}</div>
        </div>
      </div>
      <div class="info-card">
        <div class="info-card-title">Grafik Kalitesi</div>
        <div class="info-card-body">
          <div class="gfx-row">
            ${[['auto','Oto'],['low','Düşük'],['medium','Orta'],['high','Yüksek']].map(([k, lbl]) =>
              `<button type="button" class="gfx-btn ${(meta.settings.gfxQuality || 'auto') === k ? 'active' : ''}" data-gfx="${k}">${lbl}</button>`
            ).join('')}
          </div>
          <div style="font-size:9.5px;color:#9eb0a9;">Düşük ve Orta ayarlar mobil cihazlarda pil ve FPS kararlılığını artırır.</div>
        </div>
      </div>
      <div class="info-card">
        <div class="info-card-title">Klavye Kısayolları &amp; İpuçları</div>
        <div class="info-card-body">
          <div class="guide-item"><strong>1 - 6</strong>: Birim kartı seç</div>
          <div class="guide-item"><strong>Q</strong>: Gök Yıldırımı hedefle</div>
          <div class="guide-item"><strong>W</strong>: Buzul Fırtınası (120 Altın)</div>
          <div class="guide-item"><strong>E</strong>: Yeşim Ejderha Ultisi</div>
          <div class="guide-item"><strong>Space</strong>: Sıradaki Dalga / Duraklat</div>
          <div class="guide-item"><strong>F</strong>: Oyun hızını değiştir (1x / 2x / 3x)</div>
          <div class="guide-item"><strong>Esc</strong>: Seçimi / Paneli iptal et</div>
        </div>
      </div>`;
    const musicStatus = container.querySelectorAll('[data-music-status]')[0];
    container.querySelectorAll('[data-local-music]').forEach(inp => {
      inp.addEventListener('change', () => { if (musicStatus) chooseLocalMusic(inp.files[0], musicStatus); });
    });
    container.querySelectorAll('[data-reset-music]').forEach(btn => {
      btn.addEventListener('click', () => {
        musicRevision++; customBgm = null; restartBgm(); initAudio();
        if (musicStatus) musicStatus.textContent = 'Varsayılan müzik etkin.';
        container.querySelectorAll('[data-local-music]').forEach(inp => { inp.value = ''; });
      });
    });
    container.querySelectorAll('button[data-gfx]').forEach(btn => {
      btn.addEventListener('click', () => {
        meta.settings.gfxQuality = btn.dataset.gfx;
        saveMeta();
        container.querySelectorAll('button[data-gfx]').forEach(b => b.classList.toggle('active', b.dataset.gfx === meta.settings.gfxQuality));
        showToast(`Grafik Kalitesi: ${btn.textContent}`);
      });
    });
    container.querySelectorAll('input[data-vol]').forEach(inp => {
      inp.addEventListener('input', (ev) => {
        initAudio();
        const val = Number(ev.target.value) / 100;
        if (inp.dataset.vol === 'bgm') {
          meta.settings.bgmVolume = val;
          meta.settings.bgmEnabled = val > 0;
        } else {
          meta.settings.sfxVolume = val;
          meta.settings.sfxEnabled = val > 0;
        }
        applyAudioSettings(meta.settings);
        saveMeta();
        const lbl = inp.previousElementSibling;
        if (lbl) lbl.textContent = `${inp.dataset.vol === 'bgm' ? 'Müzik' : 'Efektler'} (${Math.round(val * 100)}%)`;
        syncAudioIcons();
      });
    });
  }

  function renderLiveTab(container) {
    if (!state) return;
    const haz = activeRegion.hazard;
    let html = `
      <div class="info-card">
        <div class="info-card-title"><span>${activeRegion.name}</span><span style="color:${activeDifficulty.color}">${activeDifficulty.name}</span></div>
        <div class="info-card-body"><strong>${haz.name}:</strong> ${haz.desc}</div>
      </div>`;

    // Next wave preview
    const hasMore = state.endless || state.wave < activeWaves.length;
    if (hasMore) {
      const nw = state.wave + 1;
      const nextGroups = state.endless ? buildEndlessWave(nw, activeRegion.id) : activeWaves[nw - 1];
      const counts = new Map();
      for (const g of nextGroups) counts.set(g.t, (counts.get(g.t) || 0) + g.n);
      html += `<div class="info-card"><div class="info-card-title"><span>Sıradaki Dalga (D.${nw})</span><span>${state.endless ? getEndlessMutation(nw).label.replace('MUTASYON: ', '') : ''}</span></div><div class="info-card-body">`;
      for (const [type, cnt] of counts.entries()) {
        const def = ENEMY_DEFS[type];
        const tag = def.isBoss ? 'BOSS' : (def.isFlying ? 'UÇAN' : (def.magicResist ? 'BÜYÜ KALKANI' : (def.splitOnDeath ? 'BÖLÜNÜR' : '')));
        html += `<div style="display:flex;justify-content:space-between;padding:2px 0;"><span>${cnt}× ${def.name}</span><span style="color:${def.isBoss ? '#ff7043' : (def.isFlying ? '#5ce1e6' : '#9eb0a9')};font-weight:800;">${tag}</span></div>`;
      }
      html += `</div></div>`;
    }

    // Live DPS Meter
    const sorted = [...state.units].sort((a, b) => (b.totalDmg || 0) - (a.totalDmg || 0));
    const maxDmg = Math.max(1, sorted[0] ? (sorted[0].totalDmg || 0) : 1);
    const elapsed = Math.max(1, state.simElapsed || 1);
    html += `<div class="info-card"><div class="info-card-title"><span>Canlı Hasar Tablosu (DPS)</span><span>Top: ${formatCompact(state.runTotalDmg)}</span></div><div class="info-card-body">`;
    if (sorted.length === 0) {
      html += `<span style="color:#8fa09a;">Haritaya birim yerleştirdikçe hasar istatistikleri burada görünür.</span>`;
    } else {
      for (const u of sorted) {
        const def = UNIT_DEFS[u.type];
        const td = u.totalDmg || 0;
        const dps = Math.round(td / elapsed);
        const pct = Math.max(3, Math.round((td / maxDmg) * 100));
        html += `
          <div class="dps-row">
            <div class="dps-row-top">
              <span style="color:${def.color}">${def.name} Sv.${u.level}${u.ascend > 0 ? ' +' + u.ascend : ''}</span>
              <span>${formatCompact(td)} (${dps}/sn · ${u.kills || 0} öld.)</span>
            </div>
            <div class="dps-bar-bg"><div class="dps-bar-fill" style="width:${pct}%;background:${def.color};"></div></div>
          </div>`;
      }
    }
    html += `</div></div>`;
    container.innerHTML = html;
  }

  function renderPanelTab(container, tab) {
    if (tab === 'live') renderLiveTab(container);
    else if (tab === 'ency') container.innerHTML = buildEncyclopediaHtml();
    else renderAudioAndHotkeysHtml(container);
  }

  function syncAudioIcons() {
    btnBgm.classList.toggle('active', bgmEnabled);
    btnBgm.classList.toggle('muted', !bgmEnabled);
    btnSfx.classList.toggle('active', sfxEnabled);
    btnSfx.classList.toggle('muted', !sfxEnabled);
  }

  // === DIRTY-CHECKED HUD SYNC (Eliminates 60 FPS DOM Thrashing!) ===
  function syncHud(force = false) {
    if (!state) return;
    syncPauseState();
    const dragonOpen = isDragonUnlocked();
    const unlockW = getDragonUnlockWave();
    const furyPct = Math.min(100, Math.floor(state.dragonFury));
    const hasMore = state.endless || state.wave < activeWaves.length;
    const canEarly = state.waveActive && state.spawnQueue.length === 0 && state.enemies.length > 0 && hasMore;

    const fastSig = [
      state.hp, Math.floor(state.gold), state.wave, state.endless ? 1 : 0,
      activeRegion.id, activeDifficulty.id, dragonOpen ? 1 : 0, unlockW,
      furyPct, state.dragonSweep ? 1 : 0, Math.ceil(state.thunderCd),
      state.thunderAim ? 1 : 0, state.waveActive ? 1 : 0, canEarly ? 1 : 0,
      state.started ? 1 : 0, state.paused ? 1 : 0, state.ended ? 1 : 0, state.autoWave ? 1 : 0,
      state.selectedCard || '', state.draggingCard || '',
      state.equippingRelicIdx === null ? -1 : state.equippingRelicIdx,
      state.unitDrag && state.unitDrag.dragging ? 1 : 0,
      state.blizzardTimer > 0 ? 1 : 0
    ].join('|');

    if (force || fastSig !== lastFastSig) {
      lastFastSig = fastSig;
      hpVal.textContent = state.hp;
      goldVal.textContent = Math.floor(state.gold);
      waveVal.textContent = state.endless ? `${state.wave}/∞` : `${state.wave}/${activeWaves.length}`;
      regionBadge.textContent = `Bölge ${activeRegion.id} · ${activeDifficulty.name}`;
      spRegionTag.textContent = `Bölge ${activeRegion.id} · ${activeDifficulty.name}`;
      hazardBadge.textContent = state.blizzardTimer > 0
        ? `AKTİF: ${activeRegion.hazard.name}!`
        : `Özellik: ${activeRegion.hazard.name}`;
      hazardBadge.style.borderColor = activeRegion.hazard.color;
      if (dragCancelZone) {
        dragCancelZone.style.display = (state.draggingCard || (state.unitDrag && state.unitDrag.dragging)) ? 'flex' : 'none';
      }

      dragonRoleLbl.textContent = dragonOpen ? 'Efsanevi' : `D.${unlockW} Açılır`;
      for (const btn of cardBtns) {
        const key = btn.dataset.unit;
        const locked = key === 'dragon' && !dragonOpen;
        btn.classList.toggle('locked-unit', locked);
        btn.classList.toggle('selected', state.selectedCard === key || state.draggingCard === key);
        btn.classList.toggle('cant-afford', locked || state.gold < UNIT_DEFS[key].cost);
      }

      btnDragonUlt.disabled = !state.started || state.paused || state.ended || furyPct < 100 || !!state.dragonSweep;
      btnDragonUlt.classList.toggle('ready', furyPct >= 100 && !state.dragonSweep);
      btnDragonUlt.style.setProperty?.('--cd-pct', `${furyPct}%`);
      dragonUltLabel.textContent = furyPct >= 100 ? 'EJDER ÇAĞIR!' : `Ejder %${furyPct}`;

      if (state.thunderCd > 0) {
        btnThunder.disabled = true; btnThunder.classList.remove('selected');
        const tPct = Math.max(0, Math.min(100, Math.round((1 - state.thunderCd / 18) * 100)));
        btnThunder.style.setProperty?.('--cd-pct', `${tPct}%`);
        thunderLabel.textContent = `${Math.ceil(state.thunderCd)}s`;
      } else {
        btnThunder.disabled = !state.started || state.paused || state.ended;
        btnThunder.classList.toggle('selected', state.thunderAim);
        btnThunder.style.setProperty?.('--cd-pct', '100%');
        thunderLabel.textContent = state.thunderAim ? 'Hedef Seç' : 'Yıldırım';
      }

      btnRepair.disabled = !state.started || state.paused || state.ended || state.gold < 120;
      btnRepair.style.setProperty?.('--cd-pct', `${Math.min(100, Math.round((state.gold / 120) * 100))}%`);
      repairLabel.textContent = 'Buzul 120';

      btnAuto.classList.toggle('auto-on', state.autoWave);
      btnSpeed.textContent = `${state.speed}x`;
      btnSpeed.classList.toggle('active', state.speed > 1);
      syncAudioIcons();

      btnWave.classList.toggle('early-call', canEarly);
      if (canEarly) {
        btnWave.disabled = state.paused; waveBtnLabel.textContent = 'Erken (+25)';
      } else if (state.waveActive) {
        btnWave.disabled = true; waveBtnLabel.textContent = `Dalga ${state.wave}`;
      } else if (!hasMore) {
        btnWave.disabled = true; waveBtnLabel.textContent = 'Tamamlandı';
      } else {
        btnWave.disabled = !state.started || state.paused || state.ended;
        const nw = state.wave + 1;
        const isB = state.endless ? (nw % 5 === 0) : (nw === Math.floor(activeWaves.length / 2) || nw === activeWaves.length);
        waveBtnLabel.textContent = isB ? `${nw}. BOSS` : `${nw}. Dalga`;
      }

      if (state.equippingRelicIdx !== null && state.bagRelics[state.equippingRelicIdx]) {
        hintBanner.style.display = 'block';
        hintBanner.textContent = `${state.bagRelics[state.equippingRelicIdx].name} için bir birime dokun`;
      } else if (state.thunderAim) {
        hintBanner.style.display = 'block';
        hintBanner.textContent = 'Gök Yıldırımı için haritada düşmanlara dokun';
      } else if (state.unitDrag && state.unitDrag.dragging) {
        hintBanner.style.display = 'block';
        hintBanner.textContent = 'Boş kaideye taşı veya başka birimle YER DEĞİŞTİR';
      } else if (state.selectedCard || state.draggingCard) {
        const def = UNIT_DEFS[state.selectedCard || state.draggingCard];
        hintBanner.style.display = 'block';
        hintBanner.textContent = def.kind === 'melee'
          ? `${def.name} — koridordaki kalkan noktasına bırak`
          : (def.globalRange ? `${def.name} (Tüm Harita) — taş kaideye bırak` : `${def.name} — taş kaideye bırak`);
      } else if (state.started && !state.waveActive && !state.ended && hasMore) {
        const nextGroups = state.endless ? buildEndlessWave(state.wave + 1, activeRegion.id) : activeWaves[state.wave];
        const names = Array.from(new Set(nextGroups.map(g => ENEMY_DEFS[g.t].name))).slice(0, 3);
        hintBanner.style.display = 'block';
        hintBanner.textContent = state.wave === 0 && state.units.length === 0 ? 'Önce bir kart seç, sonra boş kaideye dokun' : `D.${state.wave + 1} · ${nextGroups.reduce((n, g) => n + g.n, 0)} düşman · ${names.join(' · ')}`;
      } else {
        hintBanner.style.display = 'none';
      }

      if (state.endless && state.activeMutation && state.waveActive) {
        mutBanner.style.display = 'block';
        mutBanner.textContent = state.activeMutation.label;
      } else {
        mutBanner.style.display = 'none';
      }
    }

    // Boss HP Bar (always smooth)
    const boss = state.enemies.find(e => e.isBoss);
    if (boss) {
      bossBarWrap.style.display = 'block';
      bossNameLabel.textContent = boss.name;
      bossHpLabel.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
      bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      bossBarWrap.style.display = 'none';
    }

    // Bag Drawer (rebuilt ONLY on state change)
    const bagSig = [
      state.bagOpen ? 1 : 0, state.fuseMode ? 1 : 0,
      state.equippingRelicIdx === null ? -1 : state.equippingRelicIdx,
      state.fusePicks.join(','),
      state.bagRelics.map(r => r.id).join(',')
    ].join('|');

    if (force || hudDirty || bagSig !== lastBagSig) {
      lastBagSig = bagSig;
      renderBagDrawer();
    }

    // Inspector Drawer (rebuilt ONLY on structural/affordability change; live DPS text updates cheaply)
    const inspected = state.inspectedUnitId ? state.units.find(x => x.id === state.inspectedUnitId) : null;
    if (inspected) {
      const def = UNIT_DEFS[inspected.type];
      const st = inspected.cachedStats || computeUnitStats(inspected);
      const elapsed = Math.max(1, state.simElapsed || 1);
      const dps = Math.round((inspected.totalDmg || 0) / elapsed);
      upSub.textContent = inspected.type === 'monk'
        ? `Hasar: ${st.dmg} · Can: ${Math.ceil(inspected.hp)}/${inspected.maxHp} · Top: ${formatCompact(inspected.totalDmg || 0)} (${dps}/sn)`
        : `Hasar: ${st.dmg} · Hız: ${st.rate.toFixed(2)}/sn · Top: ${formatCompact(inspected.totalDmg || 0)} (${dps}/sn)`;

      const upgCost = inspected.level < 3 ? def.upgradeCosts[inspected.level - 1] : getAscendCost(inspected);
      const unitSig = [
        inspected.id, inspected.level, inspected.ascend, inspected.spec || '',
        inspected.targetMode || 'first',
        inspected.relics.map(r => r.id).join(','),
        inspected.skills.join(','),
        st.tags.join(','),
        state.bagRelics.map(r => r.id).join(','),
        state.gold >= upgCost ? 1 : 0,
        state.gold >= 120 ? 1 : 0,
        state.gold >= 140 ? 1 : 0,
        state.endless ? 1 : 0
      ].join('|');

      if (force || hudDirty || unitSig !== lastUnitSig) {
        lastUnitSig = unitSig;
        renderInspectorDrawer(inspected, def, st);
      }
      unitPanel.style.display = 'block';
    } else {
      lastUnitSig = '';
      unitPanel.style.display = 'none';
    }

    // Throttled live sidebar / mobile info refresh (~4 Hz when live tab active)
    const now = performance.now();
    if (force || hudDirty || (now - lastSideSyncAt > 250)) {
      lastSideSyncAt = now;
      if (desktopTab === 'live' && window.innerWidth >= 960) renderLiveTab(sidePanelBody);
      if (infoModal.style.display === 'flex' && mobileTab === 'live') renderLiveTab(mobileInfoBody);
    }
    hudDirty = false;
  }

  function renderBagDrawer() {
    relicBar.innerHTML = '';
    if (state.bagRelics.length === 0) {
      state.bagOpen = false;
      state.fuseMode = false;
      state.fusePicks = [];
      return;
    }
    const tb = document.createElement('button');
    tb.className = 'bag-toggle-btn';
    tb.textContent = state.bagOpen ? `Kapat (${state.bagRelics.length})` : `Çanta (${state.bagRelics.length})`;
    tb.addEventListener('click', () => {
      state.bagOpen = !state.bagOpen;
      if (!state.bagOpen) { state.fuseMode = false; state.fusePicks = []; }
      markHudDirty();
      syncHud(true);
    });
    relicBar.appendChild(tb);

    if (!state.bagOpen) return;

    const dr = document.createElement('div');
    dr.className = 'bag-drawer';
    const head = document.createElement('div');
    head.className = 'bag-head';
    head.innerHTML = `<span>${state.fuseMode ? '2 Eşya Seç' : 'Kuşan / Füzyon'}</span>`;
    if (state.bagRelics.length >= 2) {
      const mb = document.createElement('button');
      mb.className = 'bag-mode-btn' + (state.fuseMode ? ' active' : '');
      mb.textContent = state.fuseMode ? 'İptal' : 'Füzyon Seç';
      mb.addEventListener('click', () => {
        state.fuseMode = !state.fuseMode;
        state.fusePicks = [];
        state.equippingRelicIdx = null;
        markHudDirty();
        syncHud(true);
      });
      head.appendChild(mb);
    }
    dr.appendChild(head);

    state.bagRelics.forEach((r, idx) => {
      const c = document.createElement('button');
      const pickOrder = state.fusePicks.indexOf(idx);
      const isSelected = state.fuseMode ? (pickOrder !== -1) : (state.equippingRelicIdx === idx);
      c.className = 'relic-chip' + (state.fuseMode && isSelected ? ' fuse-pick' : (isSelected ? ' selected' : ''));
      c.innerHTML = `
        <span class="relic-chip-main">
          <span class="r-dot" style="background:${r.color}"></span>
          <span>${r.name} · ${r.short}</span>
        </span>
        ${state.fuseMode && pickOrder !== -1 ? `<span class="fuse-badge">${pickOrder + 1}</span>` : ''}`;
      c.addEventListener('click', () => {
        if (state.fuseMode) {
          const pos = state.fusePicks.indexOf(idx);
          if (pos !== -1) state.fusePicks.splice(pos, 1);
          else if (state.fusePicks.length < 2) state.fusePicks.push(idx);
          else { state.fusePicks.shift(); state.fusePicks.push(idx); }
          markHudDirty();
          syncHud(true);
        } else {
          state.selectedCard = null;
          state.thunderAim = false;
          state.inspectedUnitId = null;
          state.equippingRelicIdx = state.equippingRelicIdx === idx ? null : idx;
          state.bagOpen = false;
          markHudDirty();
          syncHud(true);
        }
      });
      dr.appendChild(c);
    });

    if (state.fuseMode) {
      if (state.fusePicks.length === 2) {
        const r1 = state.bagRelics[state.fusePicks[0]];
        const r2 = state.bagRelics[state.fusePicks[1]];
        if (r1 && r2) {
          const prev = createFusedRelic(r1, r2);
          state.nextId--; // preview only!
          const pv = document.createElement('div');
          pv.className = 'fuse-preview';
          pv.innerHTML = `<strong>${prev.name}</strong><br>+${Math.round(prev.dmgAdd * 100)}% Hasar · +${Math.round(prev.hasteAdd * 100)}% Hız${prev.freezeChance ? ` · %${Math.round(prev.freezeChance * 100)} Dondur` : ''}${prev.armorShred ? ` · -${prev.armorShred} Zırh` : ''}`;
          dr.appendChild(pv);
        }
      }
      const fuseBtn = document.createElement('button');
      fuseBtn.className = 'btn-fuse';
      fuseBtn.disabled = state.fusePicks.length !== 2;
      fuseBtn.textContent = state.fusePicks.length === 2 ? 'Mistik Füzyonu Tamamla' : `Füzyon için ${2 - state.fusePicks.length} eşya daha seç`;
      fuseBtn.addEventListener('click', () => fuseRelicsByIndices(state.fusePicks[0], state.fusePicks[1]));
      dr.appendChild(fuseBtn);
    }
    relicBar.appendChild(dr);
  }

  function renderInspectorDrawer(u, def, st) {
    upAvatar.src = getHeroPortraitSrc(u.type, u.level);
    const ascTxt = u.ascend > 0 ? ` +${u.ascend}` : '';
    const spTxt = u.spec ? ` · ${def.specs[u.spec].name}` : '';
    upName.textContent = `${def.name} Sv.${u.level}${ascTxt}${spTxt}`;

    if (upStatsGrid) {
      let nextSt = null;
      if (u.level < 3) {
        const clone = { ...u, level: u.level + 1, spec: u.level === 2 ? 'a' : u.spec };
        nextSt = computeUnitStats(clone);
      } else if (u.ascend < (state.endless ? 25 : 5)) {
        const clone = { ...u, ascend: u.ascend + 1 };
        nextSt = computeUnitStats(clone);
      }
      const rngTxt = def.globalRange ? 'Tüm Harita' : `${Math.round(st.range * 100)}`;
      const nextRngTxt = nextSt && !def.globalRange && Math.round(nextSt.range * 100) !== Math.round(st.range * 100)
        ? `<span class="up-diff">→${Math.round(nextSt.range * 100)}</span>` : '';
      const dmgDiff = nextSt && nextSt.dmg > st.dmg ? `<span class="up-diff">→${nextSt.dmg}</span>` : '';
      const rateDiff = nextSt && nextSt.rate > st.rate + 0.01 ? `<span class="up-diff">→${nextSt.rate.toFixed(2)}</span>` : '';
      const roleShort = u.type === 'monk' ? 'Blok/Şok' : u.type === 'archer' ? 'Kritik/Hızlı' : u.type === 'mage' ? 'Alan/Yakma' : u.type === 'shaman' ? 'Sinerji/Hız' : u.type === 'sage' ? 'Gök Kılıcı' : 'Ejder Kesimi';
      upStatsGrid.innerHTML = `
        <div class="up-stat-chip"><span>⚔️ Hasar</span><span><strong>${st.dmg}</strong>${dmgDiff}</span></div>
        <div class="up-stat-chip"><span>⚡ Hız</span><span><strong>${st.rate.toFixed(2)}/s</strong>${rateDiff}</span></div>
        <div class="up-stat-chip"><span>🎯 Menzil</span><span><strong>${rngTxt}</strong>${nextRngTxt}</span></div>
        <div class="up-stat-chip"><span>✨ Özel</span><span><strong>${roleShort}</strong></span></div>`;
    }

    // Target Mode buttons
    upTargetRow.innerHTML = '<span class="up-target-lbl">Hedef:</span>';
    for (const tm of TARGET_MODES) {
      const tb = document.createElement('button');
      tb.className = 'tgt-btn' + ((u.targetMode || 'first') === tm.id ? ' active' : '');
      tb.textContent = tm.label;
      tb.addEventListener('click', () => {
        u.targetMode = tm.id;
        saveRunCheckpoint();
        markHudDirty();
        syncHud(true);
      });
      upTargetRow.appendChild(tb);
    }

    // Tags + Equipped Relics (with Unequip button!)
    upTags.innerHTML = '';
    for (const t of st.tags) {
      const sp = document.createElement('span');
      sp.className = 'syn-tag';
      sp.textContent = t;
      upTags.appendChild(sp);
    }
    u.relics.forEach((r, idx) => {
      const rt = document.createElement('span');
      rt.className = 'rel-tag';
      rt.textContent = r.name;
      const xBtn = document.createElement('button');
      xBtn.className = 'rel-unequip-btn';
      xBtn.title = 'Çantaya çıkar';
      xBtn.textContent = '×';
      xBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        unequipRelicFromUnit(u, idx);
      });
      rt.appendChild(xBtn);
      upTags.appendChild(rt);
    });
    for (const skId of u.skills) {
      const sd = EXTRA_SKILLS.find(x => x.id === skId);
      if (sd) {
        const stg = document.createElement('span');
        stg.className = 'skill-tag';
        stg.textContent = sd.name;
        upTags.appendChild(stg);
      }
    }
    if (upTags.children.length === 0) {
      upTags.innerHTML = '<span style="font-size:10px;color:#8fa09a;">Sinerji, eşya veya ek skill ile güçlendir</span>';
    }

    // Inline bag equip + extra skills
    upEquipRow.innerHTML = '';
    if (u.relics.length < 2 && state.bagRelics.length > 0) {
      const seenR = new Map();
      state.bagRelics.forEach((r, idx) => { if (!seenR.has(r.id)) seenR.set(r.id, { r, idx }); });
      for (const { r, idx } of seenR.values()) {
        const eb = document.createElement('button');
        eb.className = 'btn-equip-inline';
        eb.textContent = `+ Tak: ${r.name}`;
        eb.addEventListener('click', () => equipRelicToUnit(u, idx));
        upEquipRow.appendChild(eb);
      }
    }
    if (u.level >= 2) {
      for (const sk of EXTRA_SKILLS) {
        if (u.skills.includes(sk.id)) continue;
        const sb = document.createElement('button');
        sb.className = 'btn-skill-buy';
        sb.disabled = state.gold < sk.cost;
        sb.textContent = `+ ${sk.name} (${sk.cost})`;
        sb.addEventListener('click', () => buyExtraSkill(u.id, sk.id));
        upEquipRow.appendChild(sb);
      }
    }

    // Actions
    upActions.innerHTML = '';
    if (u.level === 1) {
      const uc = def.upgradeCosts[0];
      const b = document.createElement('button');
      b.className = 'btn-upgrade'; b.disabled = state.gold < uc;
      b.textContent = `Sv.2 Yükselt (${uc})`;
      b.addEventListener('click', () => upgradeUnit(u.id, null));
      upActions.appendChild(b);
    } else if (u.level === 2) {
      const uc = def.upgradeCosts[1];
      for (const spKey of ['a', 'b']) {
        const sp = def.specs[spKey];
        const b = document.createElement('button');
        b.className = 'btn-spec' + (spKey === 'b' ? ' spec-b' : '');
        b.disabled = state.gold < uc;
        b.innerHTML = `<span>${sp.name} (${uc})</span><small>${sp.sub}</small>`;
        b.addEventListener('click', () => upgradeUnit(u.id, spKey));
        upActions.appendChild(b);
      }
    } else {
      const maxAsc = state.endless ? 25 : 5;
      if (u.ascend < maxAsc) {
        const ascCost = getAscendCost(u);
        const b = document.createElement('button');
        b.className = 'btn-ascend'; b.disabled = state.gold < ascCost;
        b.textContent = `Aşkınlık +${u.ascend + 1} (${ascCost})`;
        b.addEventListener('click', () => ascendUnit(u.id));
        upActions.appendChild(b);
      } else {
        const b = document.createElement('button');
        b.className = 'btn-ascend'; b.disabled = true;
        b.textContent = `EFSANEVİ +${u.ascend} (MAKS)`;
        upActions.appendChild(b);
      }
    }

    const sellB = document.createElement('button');
    sellB.className = 'btn-sell';
    const refund = Math.round(u.invested * getSellRefundRate());
    sellB.textContent = `Sat (+${refund})`;
    sellB.addEventListener('click', () => sellUnit(u.id));
    upActions.appendChild(sellB);
  }

  function openRelicLoot() {
    state.lootPending = true;
    state.paused = true;
    const owned = new Set([...state.bagRelics.map(r => r.id), ...state.units.flatMap(u => u.relics.map(r => r.id))]);
    const fresh = RELIC_POOL.filter(r => !owned.has(r.id)).sort(() => Math.random() - 0.5);
    const rest = RELIC_POOL.filter(r => owned.has(r.id)).sort(() => Math.random() - 0.5);
    const picks = state.lootChoices.length ? state.lootChoices.map(id => RELIC_POOL.find(r => r.id === id)) : [...fresh, ...rest].slice(0, 3);
    state.lootChoices = picks.map(r => r.id);
    saveRunCheckpoint();
    lootList.innerHTML = '';
    for (const r of picks) {
      const btn = document.createElement('button');
      btn.className = 'loot-opt';
      btn.innerHTML = `<div class="loot-opt-head"><span class="loot-opt-name" style="color:${r.color}">${r.name}</span><span class="loot-rarity" style="background:${r.color}22;color:${r.color};border:1px solid ${r.color}66">${r.rarity}</span></div><div class="loot-opt-desc">${r.desc}</div>`;
      btn.addEventListener('click', () => {
        if (!state.lootPending) return;
        state.bagRelics.push({ ...r });
        state.lootChoices = [];
        playSfx('chime', 0.6, 0.04);
        lootModal.style.display = 'none';
        state.lootPending = false;
        state.paused = false;
        saveRunCheckpoint();
        markHudDirty();
        syncHud(true);
      });
      lootList.appendChild(btn);
    }
    lootModal.style.display = 'flex';
  }

  function finishGame(victory) {
    if (state.ended) return;
    state.ended = true;
    state.selectedCard = null; state.draggingCard = null; state.thunderAim = false;
    state.inspectedUnitId = null; state.equippingRelicIdx = null;
    clearSavedRun();

    if (victory) state.victoryBonus = true;
    const baseJade = state.wave * 6 + state.bossKills * 25 + (state.victoryBonus || state.endless ? 55 : 0);
    const jadeEarned = Math.max(0, Math.round(baseJade * activeDifficulty.jadeMult) - state.rewardedJade);
    state.rewardedJade += jadeEarned;
    meta.jade += jadeEarned;
    if (!meta.bestWaves[activeRegion.id] || state.wave > meta.bestWaves[activeRegion.id]) {
      meta.bestWaves[activeRegion.id] = state.wave;
    }
    if (victory) {
      markRegionCleared(activeRegion.id, activeDifficulty.id);
      unlockAch('first_win');
      addDailyProgress('wins', 1);
      if (state.leaks === 0) unlockAch('flawless');
      if (activeRegion.id === 6) unlockAch('emperor_win');
      if (activeDifficulty.id === 'master' || activeDifficulty.id === 'nightmare') {
        unlockAch('master_win');
        addDailyProgress('hardWins', 1);
      }
      if (activeDifficulty.id === 'nightmare') unlockAch('nightmare_win');
    }
    saveMeta();

    endBadge.textContent = victory ? `ZAFER (${activeDifficulty.name.toUpperCase()}) · +${jadeEarned} YEŞİM` : `SONUÇ · +${jadeEarned} YEŞİM`;
    endTitle.textContent = victory ? `${activeRegion.name} Kurtarıldı!` : (state.endless ? `Sonsuz Mod: Dalga ${state.wave}` : 'Savunma Kırıldı');
    endDesc.textContent = victory
      ? `${activeWaves.length} dalgayı ${activeDifficulty.name} zorlukta savundun (${state.kills} düşman kesildi) ve +${jadeEarned} Yeşim Taşı kazandın!`
      : `${state.wave}. dalgaya ulaştın (${state.kills} düşman kesildi) ve +${jadeEarned} Yeşim Taşı kazandın. Tapınak Ocağı'nda kalıcı güçlenip tekrar dene!`;

    const mvp = [...state.units].sort((a, b) => (b.totalDmg || 0) - (a.totalDmg || 0))[0];
    if (mvp && (mvp.totalDmg || 0) > 0) {
      const mDef = UNIT_DEFS[mvp.type];
      const share = state.runTotalDmg > 0 ? Math.round((mvp.totalDmg / state.runTotalDmg) * 100) : 100;
      endMvpCard.style.display = 'block';
      endMvpCard.innerHTML = `<strong>MVP Birim:</strong> ${mDef.name} Sv.${mvp.level}${mvp.ascend > 0 ? ' +' + mvp.ascend : ''}<br>Toplam Hasar: <strong>${formatCompact(mvp.totalDmg)}</strong> (%${share}) · Öldürme: <strong>${mvp.kills || 0}</strong>`;
    } else {
      endMvpCard.style.display = 'none';
    }

    btnEndless.style.display = victory ? 'block' : 'none';
    btnRetryWave.style.display = (!victory && state.endless) ? 'block' : 'none';
    endModal.style.display = 'flex';
    markHudDirty();
    syncHud(true);
  }

  // === CAMERA & INPUT: TAP + DRAG & DROP + ZOOM/PAN ===
  const WORLD_W = 1600, WORLD_H = 900;
  let camZoom = 1, camPanX = 0, camPanY = 0;
  const camZoomLbl = document.getElementById('cam-zoom-lbl');
  const btnCamIn = document.getElementById('btn-cam-in');
  const btnCamOut = document.getElementById('btn-cam-out');
  const btnCamReset = document.getElementById('btn-cam-reset');
  const btnDmgNums = document.getElementById('btn-dmg-nums');

  function syncDmgBtn() {
    if (!btnDmgNums) return;
    const on = meta.settings.showDamageNumbers !== false;
    btnDmgNums.classList.toggle('active', on);
    btnDmgNums.classList.toggle('muted', !on);
  }
  syncDmgBtn();
  if (btnDmgNums) {
    btnDmgNums.addEventListener('click', () => {
      meta.settings.showDamageNumbers = meta.settings.showDamageNumbers === false;
      saveMeta();
      syncDmgBtn();
      showToast(meta.settings.showDamageNumbers ? 'Hasar Sayıları: Açık' : 'Hasar Sayıları: Kapalı');
    });
  }

  function clampCamera() {
    camZoom = Math.max(1, Math.min(2.2, camZoom));
    if (camZoom <= 1.01) {
      camZoom = 1;
      camPanX = 0;
      camPanY = 0;
    } else {
      const maxX = (WORLD_W * 0.5) * (1 - 1 / camZoom);
      const maxY = (WORLD_H * 0.5) * (1 - 1 / camZoom);
      camPanX = Math.max(-maxX, Math.min(maxX, camPanX));
      camPanY = Math.max(-maxY, Math.min(maxY, camPanY));
    }
    if (camZoomLbl) camZoomLbl.textContent = `${camZoom.toFixed(1)}×`;
  }

  function setCameraZoom(nextZoom, anchorX, anchorY) {
    const prevZoom = camZoom;
    const rect = canvas.getBoundingClientRect();
    const baseZoom = Math.max(0.01, Math.min(rect.width / WORLD_W, rect.height / WORLD_H));
    camZoom = Math.max(1, Math.min(2.2, nextZoom));
    if (anchorX !== undefined && anchorY !== undefined && rect.width > 0 && rect.height > 0 && camZoom !== prevZoom) {
      const dx = anchorX - rect.left - rect.width * 0.5;
      const dy = anchorY - rect.top - rect.height * 0.5;
      camPanX += dx * (1 / (baseZoom * prevZoom) - 1 / (baseZoom * camZoom));
      camPanY += dy * (1 / (baseZoom * prevZoom) - 1 / (baseZoom * camZoom));
    }
    clampCamera();
  }

  if (btnCamIn) btnCamIn.addEventListener('click', () => setCameraZoom(camZoom + 0.3));
  if (btnCamOut) btnCamOut.addEventListener('click', () => setCameraZoom(camZoom - 0.3));
  if (btnCamReset) btnCamReset.addEventListener('click', () => { camZoom = 1; camPanX = 0; camPanY = 0; clampCamera(); });

  function clientToNorm(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0.5, y: 0.5 };
    const baseZoom = Math.max(0.01, Math.min(rect.width / WORLD_W, rect.height / WORLD_H));
    const effZoom = baseZoom * camZoom;
    const wx = WORLD_W * 0.5 + camPanX + (cx - rect.left - rect.width * 0.5) / effZoom;
    const wy = WORLD_H * 0.5 + camPanY + (cy - rect.top - rect.height * 0.5) / effZoom;
    return { x: wx / WORLD_W, y: wy / WORLD_H };
  }

  let camPanDrag = null;
  const activeTouches = new Map();
  let pinchStartDist = 0, pinchStartZoom = 1;

  canvas.addEventListener('wheel', (ev) => {
    if (!state?.started || state.ended || startModal.style.display === 'flex') return;
    ev.preventDefault();
    const delta = ev.deltaY < 0 ? 0.2 : -0.2;
    setCameraZoom(camZoom + delta, ev.clientX, ev.clientY);
  }, { passive: false });

  function findNearestValidPad(nx, ny, kind) {
    let best = null, bestD = 0.095;
    for (const pad of activePads) {
      if (pad.kind !== kind || isPadBlocked(pad.id) || state.units.some(u => u.padId === pad.id)) continue;
      const d = distNorm({ x: nx, y: ny }, pad);
      if (d < bestD) { bestD = d; best = pad; }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.target.id !== 'game-canvas' || !state.started || state.ended || state.paused) return;
    initAudio();
    const { x: nx, y: ny } = clientToNorm(ev.clientX, ev.clientY);
    if (state.thunderAim) { castThunderAt(nx, ny); return; }
    if (state.equippingRelicIdx !== null) {
      let hit = null, bestD = 0.09;
      for (const u of state.units) { const d = distNorm({ x: nx, y: ny }, u); if (d < bestD) { bestD = d; hit = u; } }
      if (hit) equipRelicToUnit(hit, state.equippingRelicIdx);
      else { state.equippingRelicIdx = null; markHudDirty(); syncHud(true); }
      return;
    }
    if (state.selectedCard) {
      const pad = findNearestValidPad(nx, ny, UNIT_DEFS[state.selectedCard].kind);
      if (pad) { placeUnitOnPad(pad, state.selectedCard); return; }
      state.selectedCard = null; markHudDirty(); syncHud(true); return;
    }
    let hitUnit = null, bestUD = 0.088;
    for (const u of state.units) { const d = distNorm({ x: nx, y: ny }, u); if (d < bestUD) { bestUD = d; hitUnit = u; } }
    if (hitUnit) {
      state.unitDrag = { unitId: hitUnit.id, startX: ev.clientX, startY: ev.clientY, dragging: false };
      state.dragPos = { x: nx, y: ny };
    } else {
      const hitObs = (activeRegion.obstacles || []).find(o => !(state.clearedObstacles || []).includes(o.id) && distNorm({ x: nx, y: ny }, o) <= 0.065);
      if (hitObs) { clearObstacle(hitObs); return; }
      activeTouches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (activeTouches.size === 2) {
        const pts = [...activeTouches.values()];
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartZoom = camZoom;
        camPanDrag = null;
      } else if (camZoom > 1.02) {
        camPanDrag = { id: ev.pointerId, lastX: ev.clientX, lastY: ev.clientY, moved: false };
      }
      state.inspectedUnitId = null;
      markHudDirty();
      syncHud(true);
    }
  });

  const dragCancelZone = document.getElementById('drag-cancel-zone');
  function dragClientPos(ev) {
    return ev.pointerType === 'touch'
      ? { x: ev.clientX, y: ev.clientY - 46 }
      : { x: ev.clientX, y: ev.clientY };
  }
  function isOverCancelZone(ev) {
    if (!dragCancelZone || dragCancelZone.style.display !== 'flex') return false;
    const r = dragCancelZone.getBoundingClientRect();
    return ev.clientX >= r.left - 8 && ev.clientX <= r.right + 8 && ev.clientY >= r.top - 8 && ev.clientY <= r.bottom + 8;
  }
  let dragStartPt = null;
  for (const btn of cardBtns) {
    btn.addEventListener('pointerdown', (ev) => {
      if (!state.started || state.paused || state.ended) return;
      initAudio();
      const key = btn.dataset.unit;
      if (key === 'dragon' && !isDragonUnlocked()) {
        addFloatText(0.5, 0.78, `Ejder Ustası ${getDragonUnlockWave()}. Dalgada Açılır!`, '#3de0a8', 13);
        return;
      }
      if (state.gold < UNIT_DEFS[key].cost) { addFloatText(0.5, 0.78, 'Yetersiz Altın', '#ff8a80', 13); return; }
      dragStartPt = { x: ev.clientX, y: ev.clientY, key, moved: false };
    });
  }

  window.addEventListener('pointermove', (ev) => {
    if (activeTouches.has(ev.pointerId)) {
      activeTouches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (activeTouches.size === 2 && pinchStartDist > 0) {
        const pts = [...activeTouches.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        setCameraZoom(pinchStartZoom * (dist / pinchStartDist), midX, midY);
        return;
      }
    }
    if (camPanDrag && camPanDrag.id === ev.pointerId) {
      const rect = canvas.getBoundingClientRect();
      const baseZoom = Math.max(0.01, Math.min(rect.width / WORLD_W, rect.height / WORLD_H));
      const effZoom = baseZoom * camZoom;
      const dx = ev.clientX - camPanDrag.lastX;
      const dy = ev.clientY - camPanDrag.lastY;
      camPanDrag.lastX = ev.clientX;
      camPanDrag.lastY = ev.clientY;
      if (Math.hypot(dx, dy) > 1) camPanDrag.moved = true;
      camPanX -= dx / effZoom;
      camPanY -= dy / effZoom;
      clampCamera();
      return;
    }
    if (state && state.unitDrag) {
      if (!state.unitDrag.dragging && Math.hypot(ev.clientX - state.unitDrag.startX, ev.clientY - state.unitDrag.startY) > 14) {
        state.unitDrag.dragging = true;
        state.inspectedUnitId = null;
        markHudDirty();
        syncHud(true);
      }
      if (state.unitDrag.dragging) { const pt = dragClientPos(ev); state.dragPos = clientToNorm(pt.x, pt.y); }
      return;
    }
    if (!dragStartPt) return;
    if (!dragStartPt.moved && Math.hypot(ev.clientX - dragStartPt.x, ev.clientY - dragStartPt.y) > 12) {
      dragStartPt.moved = true;
      state.draggingCard = dragStartPt.key;
      state.selectedCard = null; state.thunderAim = false; state.inspectedUnitId = null;
      markHudDirty();
      syncHud(true);
    }
    if (dragStartPt.moved) { const pt = dragClientPos(ev); state.dragPos = clientToNorm(pt.x, pt.y); }
  });

  window.addEventListener('pointerup', (ev) => {
    activeTouches.delete(ev.pointerId);
    if (activeTouches.size < 2) pinchStartDist = 0;
    if (camPanDrag && camPanDrag.id === ev.pointerId) { camPanDrag = null; }
    if (state && state.unitDrag) {
      const ud = state.unitDrag; state.unitDrag = null;
      if (ud.dragging && !isOverCancelZone(ev)) {
        const pt = dragClientPos(ev);
        const pos = clientToNorm(pt.x, pt.y);
        moveOrSwapUnit(ud.unitId, pos.x, pos.y);
      } else {
        state.inspectedUnitId = state.inspectedUnitId === ud.unitId ? null : ud.unitId;
      }
      state.dragPos = null;
      markHudDirty();
      syncHud(true);
      return;
    }
    if (!dragStartPt) return;
    const info = dragStartPt; dragStartPt = null;
    if (info.moved && state.draggingCard) {
      if (!isOverCancelZone(ev)) {
        const pt = dragClientPos(ev);
        const pos = clientToNorm(pt.x, pt.y);
        const pad = findNearestValidPad(pos.x, pos.y, UNIT_DEFS[state.draggingCard].kind);
        if (pad && pos.y >= 0 && pos.y <= 1) placeUnitOnPad(pad, state.draggingCard);
      }
      state.draggingCard = null; state.dragPos = null;
      markHudDirty();
      syncHud(true);
    } else {
      state.thunderAim = false; state.inspectedUnitId = null; state.equippingRelicIdx = null;
      state.selectedCard = state.selectedCard === info.key ? null : info.key;
      markHudDirty();
      syncHud(true);
    }
  });

  // === BUTTON LISTENERS ===
  btnThunder.addEventListener('click', () => {
    if (!state.started || state.paused || state.ended || state.thunderCd > 0) return;
    initAudio(); state.selectedCard = null; state.inspectedUnitId = null; state.equippingRelicIdx = null;
    state.thunderAim = !state.thunderAim;
    markHudDirty(); syncHud(true);
  });
  btnRepair.addEventListener('click', castGoldSwordStorm);
  btnDragonUlt.addEventListener('click', castDragonSweep);
  btnWave.addEventListener('click', startNextWave);
  btnClosePanel.addEventListener('click', () => { state.inspectedUnitId = null; markHudDirty(); syncHud(true); });
  if (btnTogglePanel) {
    btnTogglePanel.addEventListener('click', () => {
      const collapsed = unitPanel.classList.toggle('collapsed');
      btnTogglePanel.textContent = collapsed ? '▴' : '▾';
    });
  }

  hazardBadge.addEventListener('click', () => {
    showToast(`${activeRegion.hazard.name}: ${activeRegion.hazard.desc}`);
  });

  regionBadge.addEventListener('click', () => { document.getElementById('battle-info')?.removeAttribute?.('open');
    state.paused = true;
    cancelDrag();
    document.getElementById('btn-return-battle').style.display = state.started && !state.ended ? 'block' : 'none';
    saveRunCheckpoint();
    renderMapGrid();
    renderTalentGrid();
    startModal.style.display = 'flex';
  });

  btnSpeed.addEventListener('click', () => {
    state.speed = state.speed === 1 ? 2 : (state.speed === 2 ? 3 : 1);
    markHudDirty(); syncHud(true);
  });

  btnAuto.addEventListener('click', () => {
    state.autoWave = !state.autoWave;
    meta.settings.autoWave = state.autoWave;
    saveMeta();
    markHudDirty(); syncHud(true);
  });

  btnBgm.addEventListener('click', () => {
    initAudio();
    bgmEnabled = !bgmEnabled;
    meta.settings.bgmEnabled = bgmEnabled;
    applyAudioSettings(meta.settings);
    saveMeta();
    syncAudioIcons();
  });

  btnSfx.addEventListener('click', () => {
    initAudio();
    sfxEnabled = !sfxEnabled;
    meta.settings.sfxEnabled = sfxEnabled;
    applyAudioSettings(meta.settings);
    saveMeta();
    syncAudioIcons();
  });

  function togglePause() {
    if (!state.started || state.ended || state.lootPending || startModal.style.display === 'flex' || infoModal.style.display === 'flex') return;
    state.paused = !state.paused;
    frameClock.reset(performance.now());
    if (!state.paused) initAudio();
    btnPause.classList.toggle('active', state.paused);
    btnPause.innerHTML = state.paused
      ? '<svg class="svg-ico-sm" viewBox="0 0 24 24" fill="none"><path d="M7 5L19 12L7 19V5Z" fill="currentColor"/></svg>'
      : '<svg class="svg-ico-sm" viewBox="0 0 24 24" fill="none"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';
  }
  btnPause.addEventListener('click', () => { togglePause(); markHudDirty(); syncHud(true); });

  // Desktop & Mobile Panel Tabs
  function switchDesktopTab(tab) {
    desktopTab = tab;
    dTabLive.classList.toggle('active', tab === 'live');
    dTabEncy.classList.toggle('active', tab === 'ency');
    dTabAudio.classList.toggle('active', tab === 'audio');
    renderPanelTab(sidePanelBody, tab);
  }
  dTabLive.addEventListener('click', () => switchDesktopTab('live'));
  dTabEncy.addEventListener('click', () => switchDesktopTab('ency'));
  dTabAudio.addEventListener('click', () => switchDesktopTab('audio'));

  function switchMobileTab(tab) {
    mobileTab = tab;
    mTabLive.classList.toggle('active', tab === 'live');
    mTabEncy.classList.toggle('active', tab === 'ency');
    mTabAudio.classList.toggle('active', tab === 'audio');
    renderPanelTab(mobileInfoBody, tab);
  }
  mTabLive.addEventListener('click', () => switchMobileTab('live'));
  mTabEncy.addEventListener('click', () => switchMobileTab('ency'));
  mTabAudio.addEventListener('click', () => switchMobileTab('audio'));

  btnInfo.addEventListener('click', () => {
    infoWasPaused = state.paused;
    state.paused = true;
    switchMobileTab(mobileTab);
    infoModal.style.display = 'flex';
  });
  btnCloseInfo.addEventListener('click', () => {
    infoModal.style.display = 'none';
    if (state.started && !state.ended && !state.lootPending && startModal.style.display === 'none') {
      state.paused = infoWasPaused;
      markHudDirty(); syncHud(true);
    }
  });

  // Start Modal Tabs
  function setStartTab(tab) {
    tabMaps.classList.toggle('active', tab === 'maps');
    tabTalents.classList.toggle('active', tab === 'talents');
    tabAchs.classList.toggle('active', tab === 'achs');
    tabGuide.classList.toggle('active', tab === 'guide');
    viewMaps.style.display = tab === 'maps' ? 'block' : 'none';
    viewTalents.style.display = tab === 'talents' ? 'block' : 'none';
    viewAchs.style.display = tab === 'achs' ? 'block' : 'none';
    viewGuide.style.display = tab === 'guide' ? 'block' : 'none';
    if (tab === 'maps') renderMapGrid();
    else if (tab === 'talents') renderTalentGrid();
    else if (tab === 'achs') renderDailyAndAchs();
    else modalGuideContent.innerHTML = buildEncyclopediaHtml();
  }
  tabMaps.addEventListener('click', () => setStartTab('maps'));
  tabTalents.addEventListener('click', () => setStartTab('talents'));
  tabAchs.addEventListener('click', () => setStartTab('achs'));
  tabGuide.addEventListener('click', () => setStartTab('guide'));

  btnStartGame.addEventListener('click', () => {
    initAudio();
    state = createFreshState();
    state.started = true;
    startModal.style.display = 'none';
    endModal.style.display = 'none';
    btnPause.classList.remove('active');
    saveRunCheckpoint();
    playSfx('chime', 0.55, 0.03);
    markHudDirty(); syncHud(true);
    renderPanelTab(sidePanelBody, desktopTab);
  });

  btnResumeRun.addEventListener('click', () => {
    const saved = loadSavedRun();
    if (!saved) return;
    initAudio();
    restoreSavedRun(saved);
    startModal.style.display = 'none';
    endModal.style.display = 'none';
    playSfx('chime', 0.62, 0.03);
    syncHud(true);
    renderPanelTab(sidePanelBody, desktopTab);
  });

  btnDiscardRun.addEventListener('click', () => {
    clearSavedRun();
    renderResumeBanner();
  });

  btnRestart.addEventListener('click', () => {
    initAudio();
    state = createFreshState();
    state.started = true;
    endModal.style.display = 'none';
    btnPause.classList.remove('active');
    saveRunCheckpoint();
    markHudDirty(); syncHud(true);
    renderPanelTab(sidePanelBody, desktopTab);
  });

  btnRetryWave.addEventListener('click', () => {
    initAudio();
    state.ended = false;
    state.waveActive = false;
    state.wave = Math.max(activeRegion.waveCount, state.wave - 1);
    state.hp = Math.max(10, 10 + (meta.talents.hp || 0));
    state.gold += 85;
    state.enemies = []; state.defeated = []; state.spawnQueue = []; state.projectiles = [];
    state.skyStrikes = []; state.lavaZones = [];
    state.piercingWaves = []; state.dragonSweep = null; state.activeMutation = null;
    state.blizzardTimer = 0; state.frostSlowTimer = 0;
    state.effects = []; state.particles = []; state.floatTexts = [];
    state.units.forEach(u => { if (u.type === 'monk') { u.hp = u.maxHp; u.respawnTimer = 0; } });
    endModal.style.display = 'none';
    saveRunCheckpoint();
    addFloatText(0.5, 0.44, 'AYNI ORDUYLA TEKRAR DENE! (+85 Altın)', '#5ce1e6', 14);
    playSfx('chime', 0.62, 0.04);
    markHudDirty(); syncHud(true);
  });

  btnEndless.addEventListener('click', () => {
    initAudio();
    state.endless = true; state.ended = false;
    endModal.style.display = 'none';
    saveRunCheckpoint();
    addFloatText(0.5, 0.42, 'SONSUZ MOD BAŞLADI!', '#d8c2ff', 16);
    playSfx('chime', 0.65, 0.04);
    markHudDirty(); syncHud(true);
  });

  btnChooseRegion.addEventListener('click', () => {
    document.getElementById('btn-return-battle').style.display = 'none';
    endModal.style.display = 'none';
    setStartTab('maps');
    startModal.style.display = 'flex';
  });

  // === KEYBOARD SHORTCUTS ===
  window.addEventListener('keydown', (ev) => {
    if (!state || !state.started || state.ended || startModal.style.display === 'flex' || lootModal.style.display === 'flex') return;
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const k = ev.key.toLowerCase();
    if (k === 'p') { ev.preventDefault(); btnPause.click(); return; }
    if (state.paused && k !== 'escape' && k !== ' ') return;
    const unitKeys = ['monk', 'archer', 'mage', 'shaman', 'sage', 'dragon'];
    if (k >= '1' && k <= '6') {
      const uk = unitKeys[Number(k) - 1];
      if (uk === 'dragon' && !isDragonUnlocked()) { showToast(`Ejderha ${getDragonUnlockWave()}. Dalgada Açılır`); return; }
      if (state.gold < UNIT_DEFS[uk].cost) { showToast('Yetersiz Altın'); return; }
      state.thunderAim = false; state.inspectedUnitId = null; state.equippingRelicIdx = null;
      state.selectedCard = state.selectedCard === uk ? null : uk;
      markHudDirty(); syncHud(true);
    } else if (k === 'q') {
      btnThunder.click();
    } else if (k === 'w') {
      castGoldSwordStorm();
    } else if (k === 'e') {
      castDragonSweep();
    } else if (k === 'f') {
      btnSpeed.click();
    } else if (k === ' ') {
      ev.preventDefault();
      if (state.paused) { btnPause.click(); return; }
      if (/BUTTON|SELECT|SUMMARY/.test(ev.target.tagName)) return;
      if (!state.waveActive || (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length > 0)) {
        startNextWave();
      } else {
        btnPause.click();
      }
    } else if (k === 'escape') {
      document.getElementById('battle-info').open = false;
      if (infoModal.style.display === 'flex') { btnCloseInfo.click(); return; }
      state.selectedCard = null; state.thunderAim = false; state.equippingRelicIdx = null;
      state.inspectedUnitId = null; state.bagOpen = false;
      markHudDirty(); syncHud(true);
    }
  });

  let infoWasPaused = false;
  function cancelDrag() {
    dragStartPt = null;
    if (!state) return;
    state.unitDrag = null; state.draggingCard = null; state.dragPos = null;
  }
  function syncPauseState() {
    btnPause.classList.toggle('active', state.paused);
    btnPause.setAttribute('aria-label', state.paused ? 'Devam et' : 'Duraklat');
    btnPause.innerHTML = state.paused ? '▶' : 'Ⅱ';
    document.getElementById('pause-overlay').hidden = !state.paused || state.lootPending ||
      startModal.style.display !== 'none' || infoModal.style.display === 'flex';
  }
  document.getElementById('pause-overlay').addEventListener('click', () => btnPause.click());
  document.getElementById('btn-return-battle').addEventListener('click', () => {
    selectedRegionId = activeRegion.id; selectedDifficultyId = activeDifficulty.id;
    startModal.style.display = 'none'; state.paused = false;
    initAudio(); markHudDirty(); syncHud(true);
  });
  window.addEventListener('pointercancel', () => { cancelDrag(); markHudDirty(); });
  function pauseForBackground() {
    if (!state?.started || state.ended) return;
    cancelDrag(); state.paused = true;
    saveRunCheckpoint(); saveMeta(); markHudDirty(); syncHud(true);
  }
  window.addEventListener('blur', pauseForBackground);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseForBackground();
      if (audioCtx?.state === 'running') audioCtx.suspend();
    }
    frameClock.reset(performance.now());
  });
  window.addEventListener('pagehide', () => { saveRunCheckpoint(); saveMeta(); });

  function closeMobileInfoIfDesktop() {
    if (infoModal.style.display === 'flex') {
      renderPanelTab(mobileInfoBody, mobileTab);
    }
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    closeMobileInfoIfDesktop();
  });
  if (window.matchMedia) {
    window.matchMedia('(min-width: 960px)').addEventListener('change', closeMobileInfoIfDesktop);
  }

  window.addEventListener('load', () => {
    ensureDailyState();
    state = createFreshState();
    resizeCanvas();
    setStartTab('maps');
    syncHud(true);
    renderPanelTab(sidePanelBody, desktopTab);



    frameClock.reset(performance.now());
    startBattle(canvas, {
      advance: time => frameClock.advance(time, update),
      getFrame: () => ({ cw, ch, state, camera: { zoom: camZoom, panX: camPanX, panY: camPanY }, showDamageNumbers: meta.settings.showDamageNumbers !== false, gfxQuality: meta.settings.gfxQuality || 'auto', activeRegion, activePads }),
      unitDefinitions: UNIT_DEFS, computeUnitStats, findNearestValidPad
    });
  });

})();

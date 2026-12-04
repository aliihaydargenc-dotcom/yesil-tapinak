(function() {
  'use strict';
const ASSET_SRCS = {
    map_1: "assets/07.webp",
    map_2: "assets/08.webp",
    map_3: "assets/09.webp",
    map_4: "assets/10.webp",
    map_5: "assets/11.webp",
    map_6: "assets/12.webp",
    monk_1: "assets/01.webp",
    archer_1: "assets/02.webp",
    mage_1: "assets/03.webp",
    shaman_1: "assets/04.webp",
    sage_1: "assets/05.webp",
    dragon_1: "assets/06.webp",
    monk_3: "assets/13.webp",
    archer_3: "assets/14.webp",
    mage_3: "assets/15.webp",
    shaman_3: "assets/16.webp",
    sage_3: "assets/17.webp",
    dragon_3: "assets/18.webp",
    wolf: "assets/19.webp",
    terracotta: "assets/20.webp",
    imp: "assets/21.webp",
    healer: "assets/22.webp",
    assassin: "assets/23.webp",
    boss: "assets/24.webp",
    boss_frost: "assets/25.webp",
    boss_emperor: "assets/26.webp"
  };

const AUDIO_SRCS = {
    bgm: "assets/27.mp3",
    arrow: "assets/28.mp3",
    slash: "assets/29.mp3",
    staff: "assets/30.mp3",
    metal: "assets/31.mp3",
    fire: "assets/32.mp3",
    thunder: "assets/33.mp3",
    boss: "assets/34.mp3",
    coin: "assets/35.mp3",
    chime: "assets/36.mp3",
    magic: "assets/37.mp3",
    kiai1: "assets/38.mp3",
    kiai2: "assets/39.mp3",
    kiai3: "assets/40.mp3",
    swoosh_hi: "assets/41.mp3",
    hit_epic: "assets/42.mp3",
    hit_sub: "assets/43.mp3",
    expl_hi: "assets/44.mp3",
    swap: "assets/45.mp3"
  };

  // === DATA DEFINITIONS ===
  const DIFFICULTIES = {
    normal: { id: 'normal', name: 'Normal', sub: '1.0x Ödül', hpMult: 1.10, dmgMult: 1.06, spdMult: 1.04, jadeMult: 1.0, hpPenalty: 0, color: '#3de0a8' },
    master: { id: 'master', name: 'Usta', sub: '1.5x Yeşim', hpMult: 1.45, dmgMult: 1.30, spdMult: 1.11, jadeMult: 1.5, hpPenalty: 0, color: '#f5c969' },
    nightmare: { id: 'nightmare', name: 'Kabus', sub: '2.2x Yeşim', hpMult: 1.85, dmgMult: 1.55, spdMult: 1.20, jadeMult: 2.2, hpPenalty: 4, color: '#ef5350' }
  };

  const TARGET_MODES = [
    { id: 'first', label: 'İlk' },
    { id: 'last', label: 'Son' },
    { id: 'strong', label: 'Güçlü' },
    { id: 'weak', label: 'Zayıf' },
    { id: 'boss', label: 'Boss' }
  ];

  const ENDLESS_MUTATIONS = [
    { id: 'iron', label: 'MUTASYON: Demir Zırh (+10 Zırh)', armorAdd: 10 },
    { id: 'haste', label: 'MUTASYON: Gölge Hızı (+%22 Hız)', speedMult: 1.22 },
    { id: 'regen', label: 'MUTASYON: Lanetli Yenilenme (Can Yeniler)', regenPct: 0.010 },
    { id: 'fury', label: 'MUTASYON: Kızıl Öfke (+%40 Düşman Hasarı)', dmgMult: 1.40 },
    { id: 'swarm', label: 'Sürü baskını', extraCount: true },
    { id:'sunder',label:'Ağır hücum',armorAdd:6,dmgMult:1.25 },
    { id:'mist',label:'Hızlı yenilenme',speedMult:1.14,regenPct:.006 },
    { id:'onslaught',label:'Karma kuşatma',extraCount:true,dmgMult:1.18 }
  ];

  const REGIONS = [
    {
      id: 1, name: 'Yeşim Tapınak Geçidi', sub: 'Kıvrımlı Köprü · 10 Dalga', imgKey: 'map_1',
      waveCount: 10, diffMult: 1.0, startGold: 165, ambientCol: '#ffe082', leafCol: '#e65100',
      hazard: { id: 'blessing', name: 'Tapınak Bereketi', desc: 'Her dalga temizliğinde +12 altın ve +%10 Ejder Öfkesi kazandırır.', color: '#3de0a8' },
      path: [
        {x:0.495,y:0.135},{x:0.500,y:0.195},{x:0.578,y:0.228},{x:0.610,y:0.268},{x:0.575,y:0.305},
        {x:0.440,y:0.330},{x:0.340,y:0.358},{x:0.310,y:0.405},{x:0.365,y:0.450},{x:0.475,y:0.458},
        {x:0.570,y:0.472},{x:0.670,y:0.515},{x:0.735,y:0.572},{x:0.695,y:0.625},{x:0.570,y:0.642},
        {x:0.420,y:0.645},{x:0.335,y:0.678},{x:0.320,y:0.722},{x:0.390,y:0.762},{x:0.475,y:0.798},{x:0.505,y:0.870}
      ],
      ranged: [
        {x:0.440,y:0.268},{x:0.752,y:0.268},{x:0.256,y:0.308},{x:0.663,y:0.352},{x:0.495,y:0.384},
        {x:0.578,y:0.580},{x:0.172,y:0.706},{x:0.495,y:0.702},{x:0.326,y:0.816},{x:0.663,y:0.806}
      ],
      melee: [{x:0.595,y:0.278},{x:0.318,y:0.410},{x:0.518,y:0.452},{x:0.700,y:0.618},{x:0.478,y:0.800}]
    },
    {
      id: 2, name: 'Kızıl Bambu Labirenti', sub: 'Bambu Koridoru · 12 Dalga', imgKey: 'map_2',
      waveCount: 12, diffMult: 1.15, startGold: 185, ambientCol: '#ffd54f', leafCol: '#d84315',
      hazard: { id: 'bamboo_ambush', name: 'Bambu Pususu', desc: 'Düşmanlar +%8 hızlıdır; Alev Büyücüsü ve Gök Kahini alan hasarı +%15 artar.', color: '#ffb74d' },
      path: [
        {x:0.84,y:0.11},{x:0.78,y:0.14},{x:0.18,y:0.14},{x:0.145,y:0.195},{x:0.18,y:0.25},
        {x:0.82,y:0.25},{x:0.855,y:0.305},{x:0.82,y:0.36},{x:0.18,y:0.36},{x:0.145,y:0.42},
        {x:0.18,y:0.485},{x:0.82,y:0.485},{x:0.855,y:0.545},{x:0.82,y:0.605},{x:0.18,y:0.608},
        {x:0.145,y:0.67},{x:0.18,y:0.74},{x:0.82,y:0.74},{x:0.855,y:0.81},{x:0.82,y:0.88},
        {x:0.26,y:0.88},{x:0.18,y:0.92}
      ],
      ranged: [
        {x:0.285,y:0.198},{x:0.735,y:0.310},{x:0.285,y:0.425},{x:0.502,y:0.550},{x:0.732,y:0.550},
        {x:0.282,y:0.688},{x:0.502,y:0.688},{x:0.502,y:0.820},{x:0.732,y:0.820}
      ],
      melee: [{x:0.50,y:0.14},{x:0.50,y:0.25},{x:0.50,y:0.36},{x:0.50,y:0.48},{x:0.50,y:0.74}]
    },
    {
      id: 3, name: 'Buzul Pagoda Sarmalı', sub: 'Buzlu Avlu · 12 Dalga', imgKey: 'map_3',
      waveCount: 12, diffMult: 1.28, startGold: 195, ambientCol: '#b3e5fc', leafCol: '#e1f5fe',
      hazard: { id: 'frost_blizzard', name: 'Ayaz Fırtınası', desc: 'Her 24 sn’de 4 sn birim hızı -%15 düşer; düşman yavaşlatma/buz süresi +%35 uzar.', color: '#5ce1e6' },
      path: [
        {x:0.50,y:0.16},{x:0.50,y:0.22},{x:0.60,y:0.24},{x:0.68,y:0.19},{x:0.82,y:0.20},
        {x:0.84,y:0.34},{x:0.84,y:0.49},{x:0.76,y:0.49},{x:0.74,y:0.41},{x:0.64,y:0.35},
        {x:0.50,y:0.33},{x:0.35,y:0.35},{x:0.26,y:0.42},{x:0.25,y:0.52},{x:0.30,y:0.60},
        {x:0.42,y:0.64},{x:0.58,y:0.64},{x:0.70,y:0.62},{x:0.82,y:0.64},{x:0.83,y:0.76},
        {x:0.73,y:0.82},{x:0.58,y:0.80},{x:0.50,y:0.78},{x:0.50,y:0.87}
      ],
      ranged: [
        {x:0.275,y:0.248},{x:0.730,y:0.248},{x:0.375,y:0.425},{x:0.625,y:0.425},{x:0.500,y:0.498},
        {x:0.375,y:0.578},{x:0.625,y:0.578},{x:0.750,y:0.672},{x:0.275,y:0.755},{x:0.725,y:0.765}
      ],
      melee: [{x:0.84,y:0.34},{x:0.50,y:0.33},{x:0.25,y:0.50},{x:0.50,y:0.64},{x:0.50,y:0.79}]
    },
    {
      id: 4, name: 'Lav Ejderha Kanyonu', sub: 'Lav Köprüleri · 14 Dalga', imgKey: 'map_4',
      waveCount: 14, diffMult: 1.42, startGold: 210, ambientCol: '#ffab40', leafCol: '#ff5722',
      hazard: { id: 'magma_geyser', name: 'Magma Gayzeri', desc: 'Her 12 sn’de yol üzerinde magma patlaması olur; geçen düşmanları yakar.', color: '#ff7043' },
      path: [
        {x:0.20,y:0.14},{x:0.34,y:0.20},{x:0.76,y:0.21},{x:0.84,y:0.29},{x:0.75,y:0.35},
        {x:0.48,y:0.32},{x:0.24,y:0.34},{x:0.16,y:0.43},{x:0.25,y:0.51},{x:0.20,y:0.62},
        {x:0.28,y:0.69},{x:0.16,y:0.77},{x:0.26,y:0.84},{x:0.46,y:0.83},{x:0.64,y:0.74},
        {x:0.81,y:0.76},{x:0.80,y:0.84},{x:0.50,y:0.89}
      ],
      ranged: [
        {x:0.642,y:0.162},{x:0.500,y:0.292},{x:0.662,y:0.278},{x:0.332,y:0.388},{x:0.870,y:0.412},
        {x:0.332,y:0.458},{x:0.142,y:0.552},{x:0.708,y:0.548},{x:0.345,y:0.642},{x:0.305,y:0.808},{x:0.702,y:0.808}
      ],
      melee: [{x:0.54,y:0.205},{x:0.20,y:0.36},{x:0.62,y:0.39},{x:0.38,y:0.54},{x:0.46,y:0.83}]
    },
    {
      id: 5, name: 'Lanetli Gölge Bataklığı', sub: 'Bataklık Geçidi · 14 Dalga', imgKey: 'map_5',
      waveCount: 14, diffMult: 1.55, startGold: 220, ambientCol: '#b388ff', leafCol: '#64ffda',
      hazard: { id: 'swamp_fog', name: 'Lanet Sisi', desc: 'Birim menzili -%8 daralır ama kesilen her düşmandan +%18 altın kazanılır.', color: '#b388ff' },
      path: [
        {x:0.24,y:0.17},{x:0.42,y:0.26},{x:0.68,y:0.26},{x:0.75,y:0.32},{x:0.74,y:0.40},
        {x:0.60,y:0.47},{x:0.42,y:0.53},{x:0.26,y:0.61},{x:0.26,y:0.73},{x:0.38,y:0.80},
        {x:0.62,y:0.80},{x:0.78,y:0.87}
      ],
      ranged: [
        {x:0.485,y:0.205},{x:0.812,y:0.232},{x:0.610,y:0.362},{x:0.832,y:0.445},{x:0.180,y:0.562},
        {x:0.435,y:0.630},{x:0.648,y:0.735},{x:0.195,y:0.798},{x:0.530,y:0.868}
      ],
      melee: [{x:0.54,y:0.26},{x:0.74,y:0.36},{x:0.48,y:0.51},{x:0.26,y:0.68},{x:0.58,y:0.80}]
    },
    {
      id: 6, name: 'Göksel İmparator Sarayı', sub: 'Final Bölgesi · 16 Dalga', imgKey: 'map_6',
      waveCount: 16, diffMult: 1.72, startGold: 240, ambientCol: '#fff59d', leafCol: '#80deea',
      hazard: { id: 'celestial_echo', name: 'Göksel Yankı', desc: 'Yıldırım & Gök Kahini +%22 hasar vurur; Boss’lar %50 canda kısa öfke patlaması yaşar.', color: '#f5c969' },
      path: [
        {x:0.50,y:0.21},{x:0.53,y:0.28},{x:0.68,y:0.33},{x:0.76,y:0.38},{x:0.66,y:0.43},
        {x:0.44,y:0.45},{x:0.26,y:0.50},{x:0.21,y:0.57},{x:0.30,y:0.64},{x:0.50,y:0.68},
        {x:0.72,y:0.72},{x:0.80,y:0.79},{x:0.68,y:0.86},{x:0.50,y:0.88}
      ],
      ranged: [
        {x:0.675,y:0.270},{x:0.605,y:0.375},{x:0.360,y:0.390},{x:0.730,y:0.485},{x:0.390,y:0.535},
        {x:0.615,y:0.612},{x:0.210,y:0.695},{x:0.835,y:0.655},{x:0.240,y:0.885}
      ],
      melee: [{x:0.62,y:0.315},{x:0.48,y:0.448},{x:0.22,y:0.558},{x:0.62,y:0.692},{x:0.77,y:0.790}]
    }
  ];


  // V8: new corridors use the same coordinate space as art and combat.
  const route = pts => pts.map(([x,y]) => ({x,y}));
  const newRegions = [
    [7,'Sisli Vinç Manastırı','Uçurum Terasları',16,1.80,245,'#9dd8ba','bamboo_ambush', [[.22,.07],[.22,.22],[.76,.22],[.76,.42],[.30,.42],[.30,.65],[.72,.65],[.72,.91]]],
    [8,'Kumtaşı Ruh Kapısı','Çöl Kervan Yolu',18,1.88,255,'#e2c28f','swamp_fog', [[.76,.07],[.76,.20],[.50,.34],[.20,.34],[.20,.54],[.69,.54],[.69,.78],[.50,.91]]],
    [9,'Ayışığı Göl Tapınağı','Ay Avlusu',18,1.96,265,'#b9a4ef','frost_blizzard', [[.50,.07],[.18,.23],[.18,.45],[.50,.57],[.80,.45],[.80,.68],[.50,.81],[.50,.94]]],
    [10,'Safir Şelale Köprüsü','Su Kanalları',20,2.04,275,'#87cbd0','celestial_echo', [[.19,.07],[.19,.29],[.78,.29],[.78,.49],[.42,.49],[.42,.69],[.19,.69],[.19,.91]]],
    [11,'Kayıp Ejder Hisarı','İç Kale',22,2.12,285,'#e2b381','magma_geyser', [[.52,.06],[.83,.19],[.83,.39],[.17,.39],[.17,.58],[.52,.58],[.52,.75],[.80,.75],[.80,.92]]]
  ];
  for(const [id,name,sub,waveCount,diffMult,startGold,color,hazardId,pts] of newRegions){
    const hazard=[
      {id:'cliff_gust',name:'Vinç Akımı',desc:'Uçan düşmanlar %22 daha hızlıdır.',color:'#9dd8ba'},
      {id:'sand_armor',name:'Kum Zırhı',desc:'Yer düşmanlarına +8 zırh. Büyü veya zırh kırıcılar kullan.',color:'#e2c28f'},
      {id:'moon_shadow',name:'Ay Gölgesi',desc:'Suikastçılar yolda %55 daha uzağa sıçrar.',color:'#b9a4ef'},
      {id:'water_current',name:'Safir Akıntı',desc:'Yolun orta bölümünde düşmanlar %18 hızlanır; yıldırım %20 güçlenir.',color:'#87cbd0'},
      {id:'dragon_seal',name:'Hisar Mührü',desc:'Bosslar %65 canda öfkelenir, %25 daha sık yetenek kullanır.',color:'#e2b381'}
    ][id-7];
    REGIONS.push({id,name,sub:sub+' · '+waveCount+' Dalga',imgKey:'map_'+id,waveCount,diffMult,startGold,ambientCol:color,leafCol:color,hazard:{...hazard},path:route(pts),ranged:Array(10).fill(null),melee:Array(5).fill(null)});
  }
  const revisedRoutes=[
    [[.50,.07],[.50,.20],[.22,.29],[.22,.47],[.75,.47],[.75,.67],[.50,.75],[.50,.93]],
    [[.78,.07],[.78,.19],[.20,.19],[.20,.38],[.78,.38],[.78,.58],[.20,.58],[.20,.77],[.72,.77],[.72,.93]],
    [[.50,.07],[.80,.20],[.80,.38],[.50,.44],[.20,.38],[.20,.60],[.50,.68],[.80,.60],[.80,.81],[.50,.93]],
    [[.19,.07],[.19,.23],[.78,.23],[.78,.41],[.50,.49],[.20,.49],[.20,.72],[.65,.72],[.65,.93]],
    [[.22,.07],[.22,.21],[.75,.29],[.75,.43],[.25,.57],[.25,.75],[.75,.82],[.75,.93]],
    [[.50,.07],[.78,.18],[.78,.37],[.23,.37],[.23,.56],[.78,.56],[.78,.75],[.50,.93]]
  ];
  const roadDistance=(p,path)=>Math.min(...path.slice(1).map((b,i)=>{
    const a=path[i],dx=b.x-a.x,dy=(b.y-a.y)*1.6;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*1.6*dy)/(dx*dx+dy*dy)));
    return Math.hypot(p.x-a.x-t*dx,(p.y-a.y)*1.6-t*dy);
  }));
  function designPads(path,rangedCount,meleeCount){
    const segments=path.slice(1).map((b,i)=>({a:path[i],b,len:Math.hypot(b.x-path[i].x,(b.y-path[i].y)*1.6)}));
    const total=segments.reduce((n,g)=>n+g.len,0);
    const pointAt=f=>{let t=f*total;for(const g of segments){if(t<=g.len){const q=t/g.len;return {x:g.a.x+(g.b.x-g.a.x)*q,y:g.a.y+(g.b.y-g.a.y)*q};}t-=g.len;}return path.at(-1);};
    const melee=Array.from({length:meleeCount},(_,i)=>pointAt((i+1)/(meleeCount+1)));
    const ranged=[], candidates=[];
    for(let y=.14;y<=.87;y+=.075) for(let x=.11;x<=.91;x+=.09){
      const point={x,y},d=roadDistance(point,path);
      if(d>=.095&&d<=.20) candidates.push({point,d});
    }
    while(ranged.length<rangedCount&&candidates.length){
      candidates.sort((a,b)=>{
        const score=c=>Math.min(.36,...[...ranged,...melee].map(p=>Math.hypot(p.x-c.point.x,(p.y-c.point.y)*1.6)))-Math.abs(c.d-.145)*.5;
        return score(b)-score(a);
      });ranged.push(candidates.shift().point);
    }
    return {ranged,melee};
  }
  for(const r of REGIONS){
    if(r.id<=6) r.path=route(revisedRoutes[r.id-1]);
    Object.assign(r,designPads(r.path,r.ranged.length,r.melee.length));
    ASSET_SRCS[r.imgKey]=YTArt.map(r);
    r.sub=r.sub.replace('Final Bölgesi','Saray Avlusu');
  }

  const UNIT_DEFS = {
    monk: {
      name: 'Asalı Keşiş', kind: 'melee', cost: 65, upgradeCosts: [90, 165],
      dmg: [24, 44, 78], rate: [1.05, 1.25, 1.55], range: [0.105, 0.118, 0.145],
      maxHp: [240, 400, 650], blockCap: [2, 3, 4], color: '#f5c969', dmgKind: 'physical',
      desc: 'Yol üzerinde yer düşmanlarını durduran yakın dövüş tankı. Uçan birimleri tutamaz.',
      specs: {
        a: { name: 'Demir Dağ', sub: '+300 Can · +1 Blok · -%32 Hasar', bonusHp: 300, blockAdd: 1, dmgReduce: 0.32 },
        b: { name: 'Ejder Şoku', sub: 'Geniş Şok & Sersemletme', shockBonus: 0.68, stunChance: 0.28 }
      }
    },
    archer: {
      name: 'Rüzgar Okçusu', kind: 'ranged', cost: 75, upgradeCosts: [100, 180],
      dmg: [18, 34, 58], rate: [1.55, 1.95, 2.55], range: [0.25, 0.28, 0.34], color: '#5ce1e6', dmgKind: 'physical',
      desc: 'Hızlı fiziksel okçu. Uçan ve büyü dirençli hedeflere karşı çok etkilidir.',
      specs: {
        a: { name: 'Çift Rüzgar', sub: 'Çift Hızlı Ok', multiShot: 2, rateMult: 1.15 },
        b: { name: 'Zırh Delen', sub: 'Zırh Yok + %38 Kritik', ignoreArmor: true, critChance: 0.38 }
      }
    },
    mage: {
      name: 'Alev Büyücüsü', kind: 'ranged', cost: 95, upgradeCosts: [125, 210],
      dmg: [32, 56, 94], rate: [0.72, 0.85, 1.05], range: [0.23, 0.255, 0.295],
      splash: [0.085, 0.105, 0.14], color: '#ff7043', dmgKind: 'magic',
      desc: 'Alan hasarı ve yanma uygular. Bölünen ve kalabalık dalgaları eritir.',
      specs: {
        a: { name: 'Anka Meteoru', sub: 'Dev Alan & +%35 Hasar', splashMult: 1.35, dmgMult: 1.35 },
        b: { name: 'Lav Zemini', sub: 'Yakan & Yavaşlatan Alan', lavaZone: true }
      }
    },
    shaman: {
      name: 'Ruh Şamanı', kind: 'ranged', cost: 85, upgradeCosts: [110, 185],
      dmg: [12, 22, 36], rate: [0.95, 1.1, 1.3], range: [0.24, 0.27, 0.315],
      buffHaste: [0.22, 0.34, 0.50], buffDmg: [0.12, 0.20, 0.32], healPerSec: [14, 24, 42], color: '#3de0a8', dmgKind: 'magic',
      desc: 'Menzilindeki dost birimlere ek hasar, hız ve Keşişlere şifa verir.',
      specs: {
        a: { name: 'Savaş Davulu', sub: '+%62 Hız & +%40 Hasar', auraHaste: 0.62, auraDmg: 0.40 },
        b: { name: 'Yeşim Kaynağı', sub: 'Yüksek Şifa & %42 Yavaş', auraHeal: 72, slowEnemy: 0.42 }
      }
    },
    sage: {
      name: 'Gök Kahini', kind: 'ranged', cost: 130, upgradeCosts: [140, 230],
      dmg: [34, 62, 108], rate: [0.58, 0.72, 0.92], range: [2.5, 2.5, 2.5],
      splash: [0.095, 0.115, 0.145], color: '#b388ff', globalRange: true, dmgKind: 'magic',
      desc: 'Tüm haritaya gökten kılıç yağdırır; tüm eşya ve rün etkilerini tetikler.',
      specs: {
        a: { name: 'Yıldız Fırtınası', sub: '5 Kılıç Geniş Yağmur', swordCount: 5, splashMult: 1.35 },
        b: { name: 'İmparator Kılıcı', sub: 'Boss İnfaz 2.4x Hasar', executeBoss: true, dmgMult: 1.4 }
      }
    },
    dragon: {
      name: 'Ejderha Kılıç Ustası', kind: 'ranged', cost: 210, upgradeCosts: [210, 320],
      dmg: [68, 125, 220], rate: [0.95, 1.18, 1.45], range: [0.34, 0.38, 0.44],
      color: '#3de0a8', unlockWave: 6, dmgKind: 'physical',
      desc: 'Efsanevi delici dalga ustası. Zırh yok sayar ve maksimum can yüzdesi vurur.',
      specs: {
        a: { name: 'Ejderha Kesimi', sub: 'Çift Delici + %6 Can', twinWave: true, pctMaxHp: 0.06 },
        b: { name: 'Zaman Mührü', sub: 'Delici + 0.9sn Dondur', timeFreeze: true, pctMaxHp: 0.04 }
      }
    }
  };

  Object.assign(UNIT_DEFS,{
    frost:{name:'Buz Muhafızı',kind:'ranged',cost:105,upgradeCosts:[120,210],dmg:[19,35,60],rate:[.92,1.13,1.3],range:[.24,.28,.32],color:'#9deaff',dmgKind:'magic',desc:'Buz parçaları ile düzenli yavaşlatır. Uçan düşmanları da kontrol eder.',specs:{a:{name:'Derin Ayaz',sub:'%62 yavaşlatma · %32 dondurma',slowEnemy:.62,freezeChance:.32},b:{name:'Kristal Mızrak',sub:'+%55 hasar · %25 dondurma',dmgMult:1.55,freezeChance:.25}}},
    warden:{name:'Mühür Avcısı',kind:'ranged',cost:110,upgradeCosts:[125,220],dmg:[32,54,88],rate:[.85,1.08,1.3],range:[.26,.30,.34],color:'#f0c48c',dmgKind:'physical',desc:'Şifacıları ve yenilenen düşmanları mühürler; fiziksel atışı zırhı aşındırır.',specs:{a:{name:'Kırık Mühür',sub:'Zırhı 9 azaltır · +%30 hasar',armorShred:9,dmgMult:1.3},b:{name:'İnfaz Oku',sub:'Zırh yok sayılır · %35 kritik',ignoreArmor:true,critChance:.35}}}
  });
  for(const key of Object.keys(UNIT_DEFS)) for(const lv of [1,3]) ASSET_SRCS[key+'_'+lv]=YTArt.hero(key,lv===3);

  const EXTRA_SKILLS = [
    { id: 'crit_rune', name: 'Kritik Rünü', cost: 120, desc: '+%25 Kritik (2x)' },
    { id: 'storm_seal', name: 'Şimşek Mührü', cost: 140, desc: '%28 ihtimalle 2 hedefe %65 ek hasar' },
    { id:'frost_rune', name:'Ayaz Rünü',cost:135,desc:'%25 dondurma şansı ve %25 yavaşlatma' },
    { id:'pierce_rune', name:'Kırıcı Rün',cost:150,desc:'Her vuruşta 3 zırh azaltır; şifayı engeller' }
  ];

  const RELIC_POOL = [
    { id: 'dragon_seal', tag: 'Ejder', name: 'Kızıl Ejder Mührü', rarity: 'Destansı', color: '#ff7043', short: '+%35 Hasar', desc: 'Takıldığı birimin saldırı hasarını %35 artırır.', dmgAdd: 0.35 },
    { id: 'wind_jade', tag: 'Rüzgar', name: 'Rüzgar Yeşimi', rarity: 'Nadir', color: '#3de0a8', short: '+%32 Hız', desc: 'Takıldığı birimin saldırı hızını %32 artırır.', hasteAdd: 0.32 },
    { id: 'frost_orb', tag: 'Buzul', name: 'Buzul Mührü', rarity: 'Destansı', color: '#5ce1e6', short: '%24 Dondur & Yavaş', desc: 'Vuruşlarda %24 ihtimalle 1.4 sn DONDURUR ve 2.5 sn %45 yavaşlatır.', slowHit: 0.45, freezeChance: 0.24 },
    { id: 'gravity_stone', tag: 'Yerçekimi', name: 'Yerçekimi Taşı', rarity: 'Destansı', color: '#80deea', short: '%55 Yavaş + Anti-Şifa', desc: 'Düşmanı 3 sn %55 yavaşlatır ve düşman yenilenmesi/şifacısını durdurur.', slowHit: 0.55, antiHeal: true },
    { id: 'shred_dagger', tag: 'Kıran', name: 'Zırh Kıran Hançer', rarity: 'Efsanevi', color: '#ffd54f', short: 'Zırh Kır + %3 Can', desc: 'Vuruşta düşman zırhını -6 kırar ve mevcut canının %3 oranında ek hasar vurur.', armorShred: 6, pctHpDmg: 0.03 },
    { id: 'gale_charm', tag: 'Fırtına', name: 'Fırtına İtici', rarity: 'Destansı', color: '#a7ffeb', short: '%22 Geri İtme', desc: 'Vuruşlarda %22 ihtimalle düşmanı koridorda geriye savurur.', knockbackChance: 0.22 },
    { id: 'blood_stone', tag: 'Kan', name: 'Vampirik Kan Taşı', rarity: 'Efsanevi', color: '#ef5350', short: 'Can Çal / +Can', desc: 'Keşişe +%45 Max Can, vuruşta can çalma ve +%18 Hasar.', dmgAdd: 0.18, vamp: true },
    { id: 'storm_charm', tag: 'Kıvılcım', name: 'Gök Kıvılcımı', rarity: 'Efsanevi', color: '#f5c969', short: 'Şimşek Zinciri', desc: 'Vuruşlarda %30 ihtimalle yakındaki 2 düşmana şimşek sektirir.', chainChance: 0.30 }
  ];

  const ENEMY_DEFS = {
    wolf: { name: 'Gölge Kurdu', img: 'wolf', hp: 82, speed: 0.098, armor: 1, gold: 12, dmg: 16, size: 0.086, leak: 1, desc: 'Hızlı sürü düşmanı. Keşişlerle durdurulup alan hasarıyla kolay eritilir.' },
    terracotta: { name: 'Terrakota Muhafız', img: 'terracotta', hp: 270, speed: 0.047, armor: 14, gold: 21, dmg: 25, size: 0.10, leak: 2, desc: 'Yüksek zırhlı tank. Büyü, Şaman, Zırh Delen Okçu veya Ejderha etkilidir.' },
    imp: { name: 'Lanet Ruhu', img: 'imp', hp: 130, speed: 0.075, armor: 4, gold: 16, dmg: 15, size: 0.082, leak: 1, curseAura: true, desc: 'Yakındaki birimlerin saldırı hızını -%22 düşüren lanet aurası taşır.' },
    healer: { name: 'Lanet Şifacısı', img: 'healer', hp: 185, speed: 0.056, armor: 4, gold: 24, dmg: 14, size: 0.092, leak: 2, isHealer: true, desc: 'Yakındaki düşmanları iyileştirir. Yerçekimi Taşı (Anti-Şifa) ile engellenir.' },
    assassin: { name: 'Gölge Suikastçısı', img: 'assassin', hp: 140, speed: 0.112, armor: 2, gold: 22, dmg: 26, size: 0.088, leak: 1, canBlink: true, desc: 'Canı %55’in altına inince yolda ileri sıçrar.' },
    sky_crane: { name: 'Gölge Turnası', img: 'imp', hp: 118, speed: 0.088, armor: 2, gold: 18, dmg: 12, size: 0.084, leak: 2, isFlying: true, desc: 'UÇAN DÜŞMAN: Keşişleri atlayarak uçar! Yalnızca menzilli birimler vurabilir.' },
    stone_golem: { name: 'Taş Golem', img: 'terracotta', hp: 350, speed: 0.038, armor: 18, gold: 24, dmg: 30, size: 0.112, leak: 3, splitOnDeath: 2, desc: 'Ağır zırhlı dev. Öldüğünde 2 hızlı Kaya Parçası’na bölünür.' },
    mini_golem: { name: 'Kaya Parçası', img: 'terracotta', hp: 92, speed: 0.086, armor: 5, gold: 8, dmg: 12, size: 0.068, leak: 1, isMini: true, desc: 'Taş Golem’in bölünmesiyle ortaya çıkan hızlı kaya parçası.' },
    spirit_warden: { name: 'Rün Muhafızı', img: 'terracotta', hp: 255, speed: 0.052, armor: 6, gold: 23, dmg: 22, size: 0.098, leak: 2, magicResist: 0.48, desc: 'BÜYÜ KALKANLI: Büyü/alev hasarını %48 azaltır; fiziksel Okçu ve Ejderha tam vurur.' },
    boss_mini: { name: 'Kızıl Öncü Oni', img: 'boss', hp: 1700, speed: 0.036, armor: 14, gold: 140, dmg: 44, size: 0.145, leak: 5, isBoss: true, bossKind: 'flame', desc: 'Ara Boss. Periyodik alev dalgasıyla yakındaki Keşişlere ağır hasar verir.' },
    boss_final: { name: 'Kızıl İblis General', img: 'boss', hp: 4800, speed: 0.032, armor: 18, gold: 320, dmg: 64, size: 0.165, leak: 10, isBoss: true, bossKind: 'flame', desc: 'Alev Ordusu Lideri. Yüksek can ve yıkıcı alev patlamaları kullanır.' },
    boss_frost: { name: 'Buzul Ejderha Lordu', img: 'boss_frost', hp: 5400, speed: 0.030, armor: 22, gold: 360, dmg: 60, size: 0.172, leak: 10, isBoss: true, bossKind: 'frost', desc: 'Buzul dalgasıyla tüm birimlerin saldırı hızını geçici olarak %25 yavaşlatır.' },
    boss_emperor: { name: 'Göksel Gölge İmparatoru', img: 'boss_emperor', hp: 6600, speed: 0.031, armor: 24, gold: 450, dmg: 76, size: 0.178, leak: 12, isBoss: true, bossKind: 'emperor', desc: 'Final Boss. Gölge Çağrısı yaptığında yanına 2 ölçekli Suikastçı çağırır.' }
  };

  for(const [key,e] of Object.entries(ENEMY_DEFS)){
    e.img=e.isBoss?e.img:key;
    ASSET_SRCS[e.img]=YTArt.enemy(e.img);
  }

  const SYNERGY_DEFS = [
    { name: 'Şaman Aurası', pair: 'Ruh Şamanı + Yakın Birimler', desc: 'Menzilindeki tüm birimlere ek hasar ve hız verir (artık diğer bonusların üzerine eklenir!); Keşişleri iyileştirir.' },
    { name: 'Alevli Ok', pair: 'Okçu + Alev Büyücüsü', desc: 'Oklar düşmanı yakar ve Okçu hasarını +%25 artırır.' },
    { name: 'Alev Şoku', pair: 'Keşiş + Alev Büyücüsü', desc: 'Keşiş vuruşları yakındaki düşmanlara alan şoku vurur.' },
    { name: 'Yıldız Uyumu', pair: 'Gök Kahini + Ruh Şamanı', desc: 'Gök Kahini hasarını +%22 artırır.' },
    { name: 'Rüzgar Kesişi', pair: 'Ejderha + Okçu', desc: 'Okçu +%18 saldırı hızı, Ejderha +%15 kritik şansı kazanır.' },
    { name: 'Göksel Ejder Mührü', pair: 'Ejderha + Gök Kahini', desc: 'İki birimin de saldırı hasarını +%18 artırır.' },
    { name: 'Kalkan Duvarı', pair: 'Keşiş + Keşiş', desc: 'Yan yana duran Keşişler %15 daha az hasar alır.' }
  ];

  const TALENT_DEFS = [
    { id: 'gold', name: 'Zengin Kasa', desc: '+20 Başlangıç Altını / sv', max: 5, costs: [25, 45, 70, 100, 140] },
    { id: 'dmg', name: 'Ejderha Kudreti', desc: '+%8 Tüm Birim Hasarı / sv', max: 5, costs: [30, 55, 85, 120, 165] },
    { id: 'haste', name: 'Rüzgar İradesi', desc: '+%6 Saldırı Hızı / sv', max: 5, costs: [30, 55, 85, 120, 165] },
    { id: 'hp', name: 'Yeşim Sur', desc: '+2 Tapınak Canı / sv', max: 5, costs: [25, 45, 70, 100, 140] },
    { id: 'spell', name: 'Gök Mührü', desc: '+%18 Yıldırım & Fırtına & Ulti / sv', max: 5, costs: [25, 50, 80, 115, 155] },
    { id: 'bounty', name: 'Bereket Tılsımı', desc: '+%8 Altın Kazancı / sv', max: 5, costs: [30, 55, 85, 120, 165] },
    { id: 'relic_start', name: 'Kadim Sandık', desc: 'Oyuna çantada +1 rastgele eşya ile başla / sv', max: 2, costs: [65, 130] },
    { id: 'refund', name: 'Geri Dönüşüm Mührü', desc: 'Birim satış iadesi +%5 (%70→%85) / sv', max: 3, costs: [40, 75, 120] },
    { id: 'early_dragon', name: 'Ejderha Çağrısı', desc: 'Ejderha birimi 2 dalga erken açılır / sv', max: 2, costs: [55, 115] }
  ];

  const ACH_DEFS = [
    { id: 'first_win', name: 'İlk Zafer', desc: 'Herhangi bir bölgeyi tamamla', reward: 40 },
    { id: 'flawless', name: 'Hasarsız Savunma', desc: 'Tapınak canı kaybetmeden bölge geç', reward: 75 },
    { id: 'master_evo', name: 'Usta Evrimi', desc: 'Herhangi bir birimi Sv.3 Usta yap', reward: 35 },
    { id: 'ascend_5', name: 'Efsanevi +5', desc: 'Bir birimi +5 Aşkınlığa çıkar', reward: 60 },
    { id: 'dragon_ult', name: 'Ejderha Çağırıcısı', desc: 'Yeşim Ejderha Ultisi kullan', reward: 45 },
    { id: 'mystic_forge', name: 'Mistik Demirci', desc: 'Çantada 2 eşyayı birleştirip Mistik eşya yap', reward: 50 },
    { id: 'endless_20', name: 'Sonsuz Savaşçı', desc: 'Sonsuz Modda 20. dalgaya ulaş', reward: 90 },
    { id: 'emperor_win', name: 'Saray Fatihi', desc: '6. Bölge Göksel Sarayı tamamla', reward: 150 },
    { id: 'master_win', name: 'Usta Stratejist', desc: 'Herhangi bir bölgeyi Usta zorlukta geç', reward: 70 },
    { id: 'nightmare_win', name: 'Kabus Fatihi', desc: 'Herhangi bir bölgeyi Kabus zorlukta geç', reward: 140 },
    { id: 'sky_hunter', name: 'Gök Avcısı', desc: 'Tek oyunda 15 Gölge Turnası düşür', reward: 45 },
    { id: 'damage_dealer', name: 'Efsanevi Güç', desc: 'Tek birimin toplam hasarı 25.000’i geçsin', reward: 65 }
  ];

  const DAILY_QUEST_POOL = [
    { id: 'dq_kills', name: 'Gölge Avı', desc: 'Toplam 120 düşman yok et', target: 120, stat: 'kills', reward: 45 },
    { id: 'dq_fuse', name: 'Mistik Simya', desc: 'Bugün 1 kez Mistik Füzyon yap', target: 1, stat: 'fusions', reward: 40 },
    { id: 'dq_ult', name: 'Ejderha Gazabı', desc: 'Bugün 2 kez Yeşim Ejderha Ultisi kullan', target: 2, stat: 'ults', reward: 45 },
    { id: 'dq_boss', name: 'General Avcısı', desc: 'Bugün 3 Boss yok et', target: 3, stat: 'bosses', reward: 55 },
    { id: 'dq_win', name: 'Tapınak Muhafızı', desc: 'Bugün herhangi bir bölgeyi tamamla', target: 1, stat: 'wins', reward: 50 },
    { id: 'dq_master', name: 'Usta Meydan Okuması', desc: 'Usta veya Kabus zorlukta 1 bölge geç', target: 1, stat: 'hardWins', reward: 70 }
  ];

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDailyQuestsForDate(dateKey) {
    let hash = 0;
    for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    const pool = [...DAILY_QUEST_POOL];
    const picked = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      const idx = (hash + i * 7) % pool.length;
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }


  // === LAYERED STEREO STUDIO AUDIO ENGINE (Parallel Decode + Volume Sliders + Compressor) ===
  let audioCtx = null, masterComp = null, bgmSource = null, bgmGain = null, sfxGain = null;
  let bgmEnabled = true, sfxEnabled = true;
  let bgmVolume = 0.34, sfxVolume = 0.75;
  const audioBuffers = {};
  let audioInitialized = false, audioInitPromise = null;
  const lastSfxAt = {};
  let activeSfx=0;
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

    Object.assign(audioBuffers,YTAudio.build(audioCtx));
    const entries = Object.entries(AUDIO_SRCS).filter(([k])=>k==='bgm');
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
    if (!sfxEnabled || !audioCtx || !audioBuffers[key] || !sfxGain) return;
    const now = performance.now();
    if (activeSfx>=9 && !['thunder','frost','dragon'].includes(key)) return;
    if (delaySec === 0 && lastSfxAt[key] && now - lastSfxAt[key] < 115) return;
    if (delaySec === 0) lastSfxAt[key] = now;
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuffers[key];
      src.playbackRate.value = Math.max(0.55, pitchShift + (Math.random() - 0.5) * 2 * jitter);
      const g = audioCtx.createGain();
      g.gain.value = vol;
      src.connect(g);
      if (typeof audioCtx.createStereoPanner === 'function') {
        const pan = audioCtx.createStereoPanner();
        pan.pan.value = Math.max(-0.8, Math.min(0.8, (panX - 0.5) * 1.3));
        g.connect(pan);
        pan.connect(sfxGain);
      } else {
        g.connect(sfxGain);
      }
      src.start(audioCtx.currentTime + delaySec);activeSfx++;src.onended=()=>{activeSfx=Math.max(0,activeSfx-1);};
    } catch (_) {}
  }

  function playSkillSignature(skill,panX=.5){
    playSfx(skill==='frost'?'frost':skill==='dragon'?'dragon':'thunder',.83,.015,1,panX);
  }


  function playLayeredAttack(type,level,ascend,panX,armoredTarget=false){
    playSfx(['dragon','frost'].includes(type)?type+'_attack':type,Math.min(.34,.18+level*.035),.045,1-level*.025,panX);
  }


  function playKiai() { /* intentional: no synthetic voice spam */ }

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
    settings: { bgmEnabled: true, sfxEnabled: true, bgmVolume: 0.34, sfxVolume: 0.75, autoWave: false, damageNumbers: false, reducedEffects: false }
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
  for (const key of ['bgmEnabled', 'sfxEnabled', 'autoWave', 'damageNumbers', 'reducedEffects']) {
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
  let cw = 360, ch = 640, dpr = 1;
  let hudDirty = true;

  function markHudDirty() { hudDirty = true; }
  function distNorm(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * (ch / cw)); }

  function getRegionBossType(rid) {
    if ([3,5,9,10].includes(rid)) return 'boss_frost';
    if ([6,7,11].includes(rid)) return 'boss_emperor';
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
    // Region-specific formations; new regions are not merely renamed copies.
    if(rid>=7) for(let i=2;i<out.length-1;i++){
      const group=['sky_crane','spirit_warden','healer','assassin','stone_golem'][rid-7];
      out[i].splice(1,0,{t:group,n:2+Math.floor(i/4),gap:.78});
    }
    return { waves: out, diffMult };
  }

  function buildEndlessWave(w, rid) {
    const tier=Math.floor(w/10), pressure=Math.min(12,tier), mut=getEndlessMutation(w);
    const types=['wolf','terracotta','healer','sky_crane','stone_golem','spirit_warden','assassin','imp'];
    const rotated=types.slice((tier+rid)%types.length).concat(types.slice(0,(tier+rid)%types.length));
    const groups=rotated.slice(0,5+Math.min(3,Math.floor(tier/2))).map((t,i)=>({
      t,n:Math.min(22,4+Math.floor(w*.17)+Math.floor(pressure*.55)+(i%2)*2+(mut.extraCount?2:0)),
      gap:Math.max(.32,.88-tier*.045+(i%3)*.08)
    }));
    if(w%5===0){
      const bosses=['boss_final','boss_frost','boss_emperor'];
      groups.splice(2,0,{t:bosses[(tier+rid+w/5)%3],n:1,gap:1.2});
      if(w>=30) groups.splice(5,0,{t:bosses[(tier+rid+w/5+1)%3],n:1,gap:1.5});
      if(w>=70) groups.push({t:bosses[(tier+rid+w/5+2)%3],n:1,gap:1.8});
    }
    return groups;
  }


  function getEndlessMutation(w) {
    return ENDLESS_MUTATIONS[(w-1+Math.floor(w/10))%ENDLESS_MUTATIONS.length];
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
      autoWave: false, autoWaveTimer: 0, focusCd:0, frostCd:0, waveElapsed:0,
      hp: getMaxGateHp(),
      gold: activeRegion.startGold + (meta.talents.gold || 0) * 20,
      wave: 0, waveActive: false, endless: false,
      bossKills: 0, skyKills: 0, runTotalDmg: 0, simElapsed: 0,
      frostSlowTimer: 0, blizzardCd: 20, blizzardTimer: 0, geyserCd: 11,
      spawnQueue: [], spawnTimer: 0,
      units: [], enemies: [], projectiles: [], skyStrikes: [], piercingWaves: [],
      dragonSweep: null, dragonFury: 0, effects: [], lavaZones: [], particles: [], floatTexts: [],
      bagRelics: startRelics, bagOpen: false, fuseMode: false, fusePicks: [], equippingRelicIdx: null,
      selectedCard: null, draggingCard: null, dragPos: null,
      unitDrag: null, activeMutation: null,
      thunderAim: false, thunderCd: 0, thunderMaxCd: 18,
      inspectedUnitId: null,
      shakeTime: 0, shakeMag: 0,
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

    let dmgBonus = u.ascend * 0.13 + (meta.talents.dmg || 0) * 0.08;
    let hasteBonus = u.ascend * 0.055 + (meta.talents.haste || 0) * 0.06;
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
    if(u.skills.includes('frost_rune')) {freezeChance+=.25;slowHit=Math.max(slowHit,.25);}
    if(u.skills.includes('pierce_rune')) {armorShred+=3;antiHeal=true;}
    if(u.type==='frost'){slowHit=Math.max(slowHit,spec?.slowEnemy||.36);freezeChance+=spec?.freezeChance||.12;}
    if(u.type==='warden'){antiHeal=true;armorShred+=spec?.armorShred||4;}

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
        if(!flameArrows) dmgBonus += 0.25; flameArrows = true; tags.push('Alevli Ok'); links.push({ to: other, color: '#ff8a50' });
      }
      if (u.type === 'monk' && other.type === 'mage' && d <= 0.30) {
        shockSlam = true; tags.push('Alev Şoku'); links.push({ to: other, color: '#ffb74d' });
      }
      if (u.type === 'sage' && other.type === 'shaman' && d <= 0.32) {
        if(!tags.includes('Yıldız Uyumu')) dmgBonus += 0.22; tags.push('Yıldız Uyumu'); links.push({ to: other, color: '#b388ff' });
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
      rate: def.rate[idx] * (1 + Math.min(1.9,hasteBonus)) * specRateMult * (cursed ? 0.78 : 1) * frostPenalty * blizzardPenalty,
      range: def.range[idx] * rangeMult,
      flameArrows, shockSlam, healRate, slowHit, freezeChance, antiHeal,
      armorShred, pctHpDmg, knockbackChance, chainChance, vamp,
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
        thunderCd: state.thunderCd, frostCd:state.frostCd, focusCd:state.focusCd,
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
    state.frostCd=safeNumber(saved.frostCd,0,24); state.focusCd=safeNumber(saved.focusCd,0,12);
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
  function addFloatText(x,y,text,color,size=12){
    if(meta.settings.damageNumbers && /^-\d+$|^\d+!$/.test(text)){
      if(state.floatTexts.length>=5)state.floatTexts.shift();
      state.floatTexts.push({x,y:y-.015,text,color:'#fff0ca',size:10,life:.45,maxLife:.45});
    } else if(/Yetersiz Altın|Dalgada Açılır|Yetersiz|taşınamaz/i.test(text)) showToast(text);
  }


  function addEffect(kind, x, y, r, color, dur = 0.35, extra = null) {
    if (state.effects.length >= 36) state.effects.shift();
    state.effects.push({ kind, x, y, r, color, life: dur, maxLife: dur, extra });
  }

  function spawnParticles(x, y, count, color, speed = 0.16, size = 3, life = 0.45) {
    const room = Math.max(0, 70 - state.particles.length);
    const n = Math.min(meta.settings.reducedEffects?0:Math.ceil(count*.28),room);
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

  function getEnemyProgress(e) {
    const path = activeRegion.path;
    const prev = path[Math.max(0, e.wp - 1)];
    const next = path[e.wp];
    if (!next || !prev) return e.wp;
    const segLen = Math.hypot(next.x - prev.x, next.y - prev.y);
    if (segLen <= 0.0001) return e.wp;
    const distRem = Math.hypot(next.x - e.x, next.y - e.y);
    return e.wp - Math.min(1, distRem / segLen);
  }

  function pickTarget(u, st, def) {
    const mode = u.targetMode || 'first';
    let best = null;
    let bestScore = mode === 'last' || mode === 'weak' ? Infinity : -Infinity;

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (u.type === 'monk' && e.isFlying) continue;
      if (u.type === 'monk' && e.blockedBy === u.id) return e;
      if (!def.globalRange && distNorm(u, e) > st.range) continue;
      if(e.focusTimer>0) return e;

      let score;
      if (mode === 'boss') score = (e.isBoss ? activeRegion.path.length + 1 : 0) + getEnemyProgress(e);
      else if (mode === 'first' || mode === 'last') score = getEnemyProgress(e);
      else score = e.hp;

      if (mode === 'last' || mode === 'weak') {
        if (score < bestScore) { bestScore = score; best = e; }
      } else {
        if (score > bestScore) { bestScore = score; best = e; }
      }
    }
    return best;
  }

  function computeWaveScale() {
    const baseScale = 1 + (state.wave - 1) * 0.24 + (state.wave >= 5 ? (state.wave - 4) * 0.19 : 0);
    // Each endless wave adds pressure beyond the completed campaign.
    const endlessExp = state.endless ? Math.pow(1.095, Math.min(150,Math.max(0,state.wave-activeRegion.waveCount))) * (1+Math.max(0,state.wave-150)*.08) : 1;
    return baseScale * endlessExp * activeRegion.diffMult * activeDifficulty.hpMult;
  }

  function spawnEnemy(type, overrides = null) {
    const def = ENEMY_DEFS[type];
    if (!def) return null;
    const scale = computeWaveScale();
    const mut = state.activeMutation;
    const maxHp = Math.round(def.hp * scale * (overrides && overrides.hpMult ? overrides.hpMult : 1));
    const extraArmor = Math.floor(state.wave / 3) + (mut && mut.armorAdd ? mut.armorAdd : 0)+(activeRegion.hazard.id==='sand_armor'&&!def.isFlying?8:0);
    const hazardSpd = activeRegion.hazard.id==='bamboo_ambush'?1.08:activeRegion.hazard.id==='cliff_gust'&&def.isFlying?1.22:1;
    const spdMult = (1 + Math.min(0.32, (state.wave - 1) * 0.015)) * (mut && mut.speedMult ? mut.speedMult : 1) * activeDifficulty.spdMult * hazardSpd;
    const dmgMult = (1 + (state.wave - 1) * 0.10) * (mut && mut.dmgMult ? mut.dmgMult : 1) * activeRegion.diffMult * activeDifficulty.dmgMult;
    const endlessSpeed = state.endless ? 1 + Math.min(0.35, Math.max(0, state.wave - activeRegion.waveCount) * 0.012) : 1;
    const p0 = activeRegion.path[0];
    const enemy = {
      id: state.nextId++, type, name: def.name, img: def.img,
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
      _deadAwarded: false, _enraged: false
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function awardEnemyKill(e, sourceUnit = null) {
    if (!e || e._deadAwarded) return;
    e._deadAwarded = true;
    const swampBonus = (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog') ? 1.18 : 1.0;
    const endlessIncome = state.endless ? 1 / (1 + Math.max(0, state.wave - activeRegion.waveCount) * 0.035) : 1;
    const reward = Math.max(1, Math.round(.83 * e.gold * (1 + (meta.talents.bounty || 0) * 0.08) * swampBonus * endlessIncome));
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
    state.dragonFury = Math.min(100, state.dragonFury + (e.isBoss ? 18 : 2.4));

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
    let effective = ignoreArmor || opts.dmgKind==='magic' ? rawDmg : (rawDmg * 100/(100+e.armor*3));
    if (opts.dmgKind === 'magic' && e.magicResist > 0) {
      effective *= (1 - e.magicResist);
    }
    const dmg = Math.max(2, Math.round(effective * (e.focusTimer>0?1.25:1)));
    const dealt = Math.min(e.hp, dmg);
    e.hp -= dmg;
    e.hitFlash = 0.12;

    if (opts.sourceUnit) {
      opts.sourceUnit.totalDmg = (opts.sourceUnit.totalDmg || 0) + dealt;
      if (opts.sourceUnit.totalDmg >= 25000) unlockAch('damage_dealer');
    }
    state.runTotalDmg += dealt;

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
      const pt = activeRegion.path[prevWp];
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
    const isEarly = false;
    if (state.waveActive || state.units.length===0) { if(!state.units.length) showToast("Önce bir savunmacı yerleştir."); return; }

    if (!state.waveActive) {
      saveRunCheckpoint();
    }
    if (isEarly) {
      state.gold += 18;
      addFloatText(0.5, 0.24, '+18 Erken Bonus', '#f5c969', 14);
    }
    state.wave++;
    state.waveActive = true;
    state.waveElapsed=0; state.inspectedUnitId=null; state.bagOpen=false;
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
    if (!def || !pad || def.kind!==pad.kind || state.gold < def.cost || state.units.some(u => u.padId === pad.id)) return false;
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
    state.inspectedUnitId = null;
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
    if (!u || u.level >= 3 || (u.level===2&&!['a','b'].includes(specKey))) return;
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
    if (!u || u.level<2 || !sk || u.skills.includes(skillId) || u.skills.length>=2 || state.gold < sk.cost) return;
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
  function castThunderAt(nx,ny) {
    if(!state.started||state.paused||state.ended||!state.waveActive||state.thunderCd>0)return;
    state.thunderAim=false;
    const radius=.20;
    const targets=state.enemies.filter(e=>e.hp>0&&distNorm({x:nx,y:ny},e)<=radius);
    if(!targets.length){showToast('Yıldırım boşa düştü; tekrar hedefle.');syncHud(true);return;}
    state.thunderCd=state.thunderMaxCd;
    const bonus=1+(meta.talents.spell||0)*.18;
    const hazardMult=activeRegion.hazard.id==='celestial_echo'?1.22:activeRegion.hazard.id==='water_current'?1.20:1;
    
    for(const e of targets){
      const dmg=Math.round((155+state.wave*32)*activeRegion.diffMult*bonus*hazardMult+e.maxHp*(e.isBoss?.065:.13));
      damageEnemy(e,dmg,'#b6f8ff',true,false,{dmgKind:'true'});
      e.stunTimer=Math.max(e.stunTimer,e.isBoss?1.05:2.0);e.slowTimer=Math.max(e.slowTimer,2.5);e.slowAmt=Math.max(e.slowAmt,.30);
      addEffect('bolt',nx,ny,0,'#e1fdff',.5,{tx:e.x,ty:e.y});
    }
    addEffect('thunder',nx,ny,radius,'#b8f8ff',.86);playSkillSignature('thunder',nx);markHudDirty();syncHud(true);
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

  function castGoldSwordStorm(){
    if(!state.started||state.paused||state.ended||!state.waveActive||state.frostCd>0||state.gold<120)return;
    const targets=state.enemies.filter(e=>e.hp>0);
    if(!targets.length){showToast('Buzul için düşman bekle.');return;}
    initAudio();state.gold-=120;state.frostCd=24;state.hp=Math.min(getMaxGateHp(),state.hp+3);
    
    for(const e of targets){
      const dmg=Math.round((90+state.wave*18)*activeRegion.diffMult*(1+(meta.talents.spell||0)*.18)+e.maxHp*(e.isBoss?.035:.075));
      damageEnemy(e,dmg,'#a9efff',true,false,{dmgKind:'true'});
      e.stunTimer=Math.max(e.stunTimer,e.isBoss?1.15:3);
      e.slowTimer=Math.max(e.slowTimer,5);e.slowAmt=Math.max(e.slowAmt,.65);
      addEffect('iceburst',e.x,e.y,.07,'#baf5ff',.75);
    }
    addEffect('froststorm',.5,.5,.5,'#baf5ff',1.3);playSkillSignature('frost');markHudDirty();syncHud(true);
  }


  function castDragonSweep() {
    if (!state.started || state.paused || state.ended || !state.waveActive || state.dragonFury < 100 || state.dragonSweep) return;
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
    for (const p of state.ambient) {
      p.x += p.vx * dt + Math.sin(state.time + p.phase) * 0.004 * dt;
      p.y += p.vy * dt;
      if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
    }
    if (!state.started || state.paused || state.ended) return;

    const simDt = dt * state.speed;
    state.simElapsed += simDt;
    if(state.waveActive) state.waveElapsed+=simDt;
    state.focusCd=Math.max(0,state.focusCd-simDt); state.frostCd=Math.max(0,state.frostCd-simDt);
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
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
          const pct = Math.round(e.maxHp * (e.isBoss ? .08 : .18));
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

    // Refresh dynamic auras/curses at a bounded cadence; immediate refresh on upgrades.
    state.statsRefresh=(state.statsRefresh||0)-simDt;
    const refreshStats=state.statsRefresh<=0;if(refreshStats)state.statsRefresh=.18;
    for (const u of state.units) {
      if (u.animT > 0) u.animT = Math.max(0, u.animT - simDt);
      if (u.evolveGlow > 0) u.evolveGlow = Math.max(0, u.evolveGlow - simDt * 1.4);
      if (u.moveCd > 0) u.moveCd = Math.max(0, u.moveCd - simDt);

      const def = UNIT_DEFS[u.type];
      const st = refreshStats||!u.cachedStats?computeUnitStats(u):u.cachedStats;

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
              color: isCrit ? '#ffd54f' : (st.flameArrows ? '#ff8a50' : '#5ce1e6'), trail: []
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
        } else if (u.type === 'frost' || u.type === 'warden') {
          playLayeredAttack(u.type,u.level,u.ascend,u.x);
          state.projectiles.push({kind:u.type==='frost'?'spirit':'arrow',x:u.x,y:u.y-.02,tx:target.x,ty:target.y,targetId:target.id,speed:.85,dmg:finalDmg,isCrit,ignoreArmor:!!st.spec?.ignoreArmor,sourceUnit:u,dmgKind:def.dmgKind,
            slowHit:st.slowHit,freezeChance:st.freezeChance,antiHeal:st.antiHeal,armorShred:st.armorShred,pctHpDmg:st.pctHpDmg,knockbackChance:st.knockbackChance,chainChance:st.chainChance,color:def.color,trail:[]});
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
      e.focusTimer=Math.max(0,(e.focusTimer||0)-simDt);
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
      if (state.endless || e.isBoss) {
        e.slowAmt = Math.min(e.slowAmt, e.isBoss ? 0.48 : 0.65);
        if (e.controlRecovery > 0) {
          e.controlRecovery = Math.max(0, e.controlRecovery - simDt);
          e.stunTimer = 0;
          e.controlStunTime = 0;
        } else if (e.stunTimer > 0) {
          e.controlStunTime = (e.controlStunTime || 0) + simDt;
          if (e.controlStunTime >= (e.isBoss ? 1.25 : 1.8)) {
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
        if ((state.endless || e.isBoss) && e.stunTimer <= 0) e.controlRecovery = e.isBoss ? 1.5 : 0.8;
        continue;
      }

      // Healer Enemy Pulse (now respects Anti-Heal!)
      if (e.isHealer) {
        e.healCd -= simDt;
        if (e.healCd <= 0) {
          e.healCd = 3.2;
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
        e.blockedBy = null;
        addEffect('burst', e.x, e.y, 0.08, '#b388ff', 0.3);
        let rem = activeRegion.hazard.id==='moon_shadow'?.1705:.11;
        while (rem > 0 && e.wp < activeRegion.path.length - 1) {
          const pt = activeRegion.path[e.wp];
          const dx = pt.x - e.x, dy = pt.y - e.y, d = Math.hypot(dx, dy);
          if (d <= rem) { e.x = pt.x; e.y = pt.y; e.wp++; rem -= d; }
          else { e.x += (dx / d) * rem; e.y += (dy / d) * rem; rem = 0; }
        }
        addFloatText(e.x, e.y - 0.05, 'GÖLGE SIÇRAMA!', '#d8c2ff', 11);
        spawnParticles(e.x, e.y, 10, '#b388ff', 0.18, 2.8, 0.35);
      }

      // Boss Mechanics (+ Celestial Echo Enrage)
      if (e.isBoss) {
        if (!e._enraged && e.hp < e.maxHp * (activeRegion.hazard.id==='dragon_seal'?.65:.5)) {
          e._enraged = true;
          e.speed *= 1.25; e.dmg=Math.round(e.dmg*1.25);
          addEffect('ring', e.x, e.y, 0.22, '#f5c969', 0.5);
          addFloatText(e.x, e.y - 0.09, 'GÖKSEL ÖFKE!', '#f5c969', 14);
        }
        if (e.bossTelegraph > 0) {
          e.bossTelegraph -= simDt;
          if (e.bossTelegraph <= 0) {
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
          e.bossSkillCd = activeRegion.hazard.id==='dragon_seal'?5.2:6.5; e.bossTelegraph = 1.1;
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
          e.atkCd = e.isBoss && e._enraged ? .72 : 1.15;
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
        const pt = activeRegion.path[e.wp];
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
        const current=activeRegion.hazard.id==='water_current'&&e.wp>activeRegion.path.length*.33&&e.wp<activeRegion.path.length*.75?1.18:1;
        const step = e.speed * current * (1 - e.slowAmt) * simDt;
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
      const bonus = 24 + Math.round(waveBonus*.76) + blessingBonus;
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


  // === RENDERER (60 FPS, Zero ctx.filter, Custom Hazard & New Enemy Visuals) ===
  function drawShieldEmblem(px, py, r, strokeCol, fillCol) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.85, py - r * 0.45);
    ctx.lineTo(px + r * 0.72, py + r * 0.35); ctx.lineTo(px, py + r);
    ctx.lineTo(px - r * 0.72, py + r * 0.35); ctx.lineTo(px - r * 0.85, py - r * 0.45);
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }

  function drawStar(cx, cy, r, col) {
    ctx.save(); ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      else ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 1.4;
    ctx.stroke(); ctx.fill(); ctx.restore();
  }

  function drawUnit(u) {
    const px = u.x * cw, py = u.y * ch;
    const im = IMGS[`${u.type}_${u.level === 3 ? 3 : 1}`];
    const size = cw * (u.level === 3 ? 0.118 : 0.108);
    const idleBreath = 1 + Math.sin(state.time * 4 + u.id) * 0.032;

    let offX = 0, offY = 0, rot = 0, sx = 1, sy = idleBreath, chargeGlow = 0;
    if (u.animT > 0) {
      const p = 1 - u.animT / u.animDur;
      if (p < 0.24) {
        const a = p / 0.24; chargeGlow = a;
        if (u.type === 'monk') { offY = a * 4; offX = -a * 5 * u.facing; rot = -a * 0.22 * u.facing; sx = 1 + a * 0.10; sy = 1 - a * 0.12; }
        else if (u.type === 'archer') { offX = -a * 8 * u.facing; rot = -a * 0.14 * u.facing; sx = 1 - a * 0.08; sy = 1 + a * 0.08; }
        else if (u.type === 'mage' || u.type === 'sage') { offY = -a * 10; sx = 1 - a * 0.06; sy = 1 + a * 0.12; }
        else { offY = -a * 6; rot = -a * 0.10; }
      } else if (p < 0.58) {
        const s = Math.sin(((p - 0.24) / 0.34) * Math.PI); chargeGlow = 1;
        if (u.type === 'monk') { offY = -s * 18; offX = s * 14 * u.facing; rot = s * 0.42 * u.facing; sx = 1 + s * 0.16; sy = 1 - s * 0.10; }
        else if (u.type === 'archer') { offX = s * 7 * u.facing; rot = s * 0.12 * u.facing; sx = 1 + s * 0.14; sy = 1 - s * 0.08; }
        else if (u.type === 'mage' || u.type === 'sage') { offY = -10 - s * 9; sx = 1 + s * 0.16; sy = 1 + s * 0.14; }
        else { offY = -6 - s * 7; rot = s * 0.18 * u.facing; sx = 1 + s * 0.12; sy = 1 + s * 0.10; }
      } else {
        const r = (p - 0.58) / 0.42;
        const bounce = Math.sin(r * Math.PI) * (1 - r);
        offY = bounce * 4; sx = 1 + bounce * 0.08; sy = 1 - bounce * 0.07;
      }
    }

    if (u.level === 3) {
      const orbCol = UNIT_DEFS[u.type].color;
      for (let oi = 0; oi < 2; oi++) {
        const ang = state.time * 2.8 + oi * Math.PI + u.id;
        const ox = px + Math.cos(ang) * size * 0.44;
        const oy = py - size * 0.12 + Math.sin(ang) * size * 0.22;
        ctx.save(); ctx.fillStyle = orbCol; ctx.shadowColor = orbCol; ctx.shadowBlur = 8;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(ox, oy, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (chargeGlow > 0.2) {
      ctx.save(); ctx.beginPath();
      ctx.arc(px + offX, py - size * 0.15 + offY, size * 0.32 * chargeGlow, 0, Math.PI * 2);
      ctx.strokeStyle = UNIT_DEFS[u.type].color; ctx.globalAlpha = 0.35 * chargeGlow; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const shadowScale = Math.max(0.65, 1 + offY * 0.02);
    ctx.beginPath();
    ctx.ellipse(px, py + size * 0.22, size * 0.34 * shadowScale, size * 0.13 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();

    if (u.level >= 2) {
      ctx.save(); ctx.translate(px, py + size * 0.2); ctx.scale(1, 0.42);
      ctx.rotate(state.time * (u.level === 3 ? 2.0 : 1.0));
      ctx.beginPath(); ctx.arc(0, 0, size * (u.level === 3 ? 0.52 : 0.42), 0, Math.PI * 2);
      ctx.strokeStyle = u.ascend > 0 ? '#b388ff' : (u.level === 3 ? '#f5c969' : '#3de0a8');
      ctx.lineWidth = u.level === 3 ? 3 : 2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.restore();
    }

    if (u.type === 'monk' && u.respawnTimer > 0) ctx.globalAlpha = 0.35;

    if (im && im.complete && im.naturalWidth > 0) {
      ctx.save();
      ctx.translate(px + offX, py - size * 0.12 + offY);
      ctx.rotate(rot);
      ctx.scale(u.facing * sx, sy);
      if (u.evolveGlow > 0 || u.animT > 0) {
        ctx.shadowColor = u.evolveGlow > 0 ? '#f5c969' : UNIT_DEFS[u.type].color;
        ctx.shadowBlur = u.evolveGlow > 0 ? 22 * u.evolveGlow : 12;
      }
      ctx.drawImage(im, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    // Small rank pips, no labels over the battlefield.
    for(let i=0;i<u.level;i++){ctx.fillStyle=u.level===3?'#ffda83':'#8fe9bf';ctx.beginPath();ctx.arc(px+(i-(u.level-1)/2)*6,py+size*.37,2.2,0,Math.PI*2);ctx.fill();}
    if(u.ascend>0){ctx.strokeStyle='#e1bc78';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py+size*.1,size*.45,0,Math.PI*2);ctx.stroke();}
    if (u.type === 'monk' && u.respawnTimer <= 0 && u.hp < u.maxHp) {
      const bw = size * 0.68;
      ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(px - bw / 2, py - size * 0.58, bw, 4);
      ctx.fillStyle = '#3de0a8'; ctx.fillRect(px - bw / 2, py - size * 0.58, bw * Math.max(0, u.hp / u.maxHp), 4);
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const px = e.x * cw, py = e.y * ch;
    const im = IMGS[e.img];
    const size = cw * (e.isBoss?Math.max(.19,e.size):Math.max(.105,e.size*1.14));
    const lift = e.isFlying ? 10 + Math.sin(state.time * 7 + e.id) * 2 : 0;
    const bob = e.isFlying ? 0 : Math.abs(Math.sin(state.time * (e.isBoss ? 5 : 9) + e.id)) * 3.5;

    ctx.save();
    if (e.isBoss && e.bossTelegraph > 0) {
      const p = 1 - e.bossTelegraph / 1.1;
      ctx.beginPath(); ctx.arc(px, py, cw * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,61,0,.07)'; ctx.fill();
      ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(px, py + size * 0.26, size * (e.isFlying ? 0.24 : 0.35), size * (e.isFlying ? 0.09 : 0.14), 0, 0, Math.PI * 2);
    ctx.fillStyle = e.isFlying ? 'rgba(0,0,0,0.36)' : 'rgba(0,0,0,0.5)';
    ctx.fill();

    if (e.mutated) {
      ctx.beginPath(); ctx.ellipse(px, py + size * 0.24, size * 0.42, size * 0.16, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(179, 136, 255, 0.72)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    if (e.slowTimer > 0) {
      ctx.beginPath(); ctx.ellipse(px, py + size * 0.22, size * 0.40, size * 0.15, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2; ctx.stroke();
    }

    // Flying Wings behind sprite
    if (e.isFlying) {
      const flap = Math.sin(state.time * 16 + e.id) * 7;
      ctx.save();
      ctx.translate(px, py - size * 0.12 - lift);
      ctx.fillStyle = 'rgba(92, 225, 230, 0.34)';
      ctx.strokeStyle = '#80deea'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-size * 0.55, -14 + flap, -size * 0.65, -2 + flap);
      ctx.lineTo(-size * 0.2, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * 0.55, -14 + flap, size * 0.65, -2 + flap);
      ctx.lineTo(size * 0.2, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Magic Shield (Spirit Warden)
    if (e.magicResist > 0) {
      ctx.save();
      ctx.translate(px, py - size * 0.1 - lift - bob);
      ctx.rotate(state.time * 2.4);
      ctx.beginPath(); ctx.arc(0, 0, size * 0.48, 0, Math.PI * 1.4);
      ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, size * 0.48, Math.PI, Math.PI * 2.2);
      ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.restore();
    }

    // Stone Golem rocky glow
    if (e.splitOnDeath > 0 || e.isMini) {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py - size * 0.08 - bob, size * 0.40, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffab40'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]); ctx.stroke();
      ctx.restore();
    }

    // Sprite (zero ctx.filter!)
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.save();
      ctx.translate(px, py - size * 0.1 - bob - lift);
      ctx.scale(e.facing, 1);
      if (e.type === 'stone_golem' || e.isMini) ctx.scale(1.12, 0.94);
      if (e.type === 'spirit_warden') ctx.scale(0.95, 1.05);
      ctx.drawImage(im, -size / 2, -size / 2, size, size);
      if (e.hitFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 240, 190, 0.42)';
        ctx.beginPath(); ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Freeze / Stun Ice Crystal Overlay
    if (e.stunTimer > 0) {
      const cy = py - size * 0.12 - bob - lift;
      ctx.save();
      ctx.fillStyle = 'rgba(92,225,230,0.10)';
      ctx.strokeStyle = '#e0fcff'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px, cy - size * 0.36); ctx.lineTo(px + size * 0.26, cy);
      ctx.lineTo(px, cy + size * 0.34); ctx.lineTo(px - size * 0.26, cy);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    if(e.focusTimer>0){ctx.strokeStyle='#ffe08b';ctx.lineWidth=2.5;ctx.setLineDash([5,4]);ctx.beginPath();ctx.ellipse(px,py+size*.25,size*.5,size*.22,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
    ctx.restore();
  }

  function drawEnemyBars(){
    const used=[];
    for(const e of state.enemies.filter(e=>e.hp>0).sort((a,b)=>Number(b.isBoss)-Number(a.isBoss)||a.y-b.y)){
      const px=e.x*cw,py=e.y*ch,size=cw*(e.isBoss?Math.max(.19,e.size):Math.max(.105,e.size*1.14));
      const lift=e.isFlying?12:0,bw=Math.max(24,size*(e.isBoss?.92:.70)),bh=e.isBoss?6:4;
      let x=Math.max(bw/2+2,Math.min(cw-bw/2-2,px)),y=Math.max(3,py-size*.68-lift);
      // Stagger overlapping bars; never draw unreadable stacks on the same row.
      for(let attempt=0;attempt<5&&used.some(r=>Math.abs(x-r.x)<(bw+r.w)/2+2&&Math.abs(y-r.y)<bh+4);attempt++)y=Math.max(3,y-8);
      used.push({x,y,w:bw});
      ctx.fillStyle='#111719';ctx.fillRect(x-bw/2-1,y-1,bw+2,bh+2);
      ctx.fillStyle='#4d3337';ctx.fillRect(x-bw/2,y,bw,bh);
      ctx.fillStyle=e.stunTimer>0?'#a5edff':e.isBoss?'#ffc171':'#ff6b64';
      ctx.fillRect(x-bw/2,y,bw*Math.max(0,e.hp/e.maxHp),bh);
    }
  }

  function render() {
    ctx.save();
    // Keep camera stable: effects never displace hit targets.

    const mapIm = IMGS[activeRegion.imgKey];
    if (mapIm && mapIm.complete && mapIm.naturalWidth > 0) ctx.drawImage(mapIm, 0, 0, cw, ch);
    else { ctx.fillStyle = '#101d1a'; ctx.fillRect(0, 0, cw, ch); }

    // Pre-wave animated path flow
    if (!state.waveActive && !state.ended) {
      ctx.save(); ctx.beginPath();
      activeRegion.path.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x * cw, pt.y * ch); else ctx.lineTo(pt.x * cw, pt.y * ch); });
      ctx.strokeStyle = 'rgba(245, 201, 105, 0.38)'; ctx.lineWidth = 3;
      ctx.setLineDash([8, 14]); ctx.lineDashOffset = -state.time * 42; ctx.stroke(); ctx.restore();
    }

    // Region Hazard Visuals
    if (state.blizzardTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(92, 225, 230, 0.12)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(224, 252, 255, 0.35)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const sx = ((state.time * 180 + i * 73) % (cw + 80)) - 40;
        const sy = ((state.time * 240 + i * 97) % (ch + 80)) - 40;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 18, sy + 24); ctx.stroke();
      }
      ctx.restore();
    } else if (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog' && state.waveActive) {
      ctx.save();
      const fg = ctx.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.25, cw * 0.5, ch * 0.5, ch * 0.72);
      fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(65, 28, 92, 0.22)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    // Lava zones
    for (const lz of state.lavaZones) {
      const lx = lz.x * cw, ly = lz.y * ch, lr = lz.r * cw;
      ctx.save();
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      g.addColorStop(0, 'rgba(255, 112, 67, 0.58)'); g.addColorStop(0.65, 'rgba(216, 67, 21, 0.32)'); g.addColorStop(1, 'rgba(216, 67, 21, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    // Pads
    const activeCard = state.draggingCard || state.selectedCard;
    const selDef = activeCard ? UNIT_DEFS[activeCard] : null;
    for (const pad of activePads) {
      if (state.units.some(u => u.padId === pad.id)) continue;
      const px = pad.x * cw, py = pad.y * ch;
      if (selDef && selDef.kind === pad.kind) {
        const pulse = 0.72 + Math.sin(state.time * 6) * 0.25;
        ctx.save(); ctx.beginPath(); ctx.arc(px, py, cw * 0.055, 0, Math.PI * 2);
        ctx.fillStyle = pad.kind === 'melee' ? `rgba(245,201,105,${0.26 * pulse})` : `rgba(61,224,168,${0.26 * pulse})`;
        ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = pad.kind === 'melee' ? '#f5c969' : '#3de0a8'; ctx.stroke();
        if (pad.kind === 'melee') drawShieldEmblem(px, py, 8, '#fff7d6', 'rgba(245,201,105,0.45)');
        else { ctx.strokeStyle = '#eafff7'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(px - 6, py); ctx.lineTo(px + 6, py); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 6); ctx.stroke(); }
        ctx.restore();
      } else if (!selDef) {
        ctx.save();ctx.fillStyle='#17282b';ctx.strokeStyle=pad.kind==='melee'?'#d3b67b':'#88b1a5';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(px,py,10,5,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
      }
    }

    // Synergy arcs (reads cachedStats!)
    for (const u of state.units) {
      const st = u.cachedStats || computeUnitStats(u);
      for (const link of (state.inspectedUnitId===u.id?st.links:[])) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(u.x * cw, u.y * ch); ctx.lineTo(link.to.x * cw, link.to.y * ch);
        ctx.strokeStyle = link.color; ctx.globalAlpha = 0.34 + Math.sin(state.time * 4) * 0.12;
        ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.restore();
      }
    }

    // Inspected range OR Equip highlight
    if (state.equippingRelicIdx !== null) {
      for (const u of state.units) {
        if (u.relics.length >= 2) continue;
        ctx.save(); ctx.beginPath(); ctx.arc(u.x * cw, u.y * ch, cw * 0.075, 0, Math.PI * 2);
        ctx.strokeStyle = '#3de0a8'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.restore();
      }
    } else if (state.inspectedUnitId) {
      const iu = state.units.find(x => x.id === state.inspectedUnitId);
      if (iu && !UNIT_DEFS[iu.type].globalRange) {
        const st = iu.cachedStats || computeUnitStats(iu);
        const rng = st.range * cw;
        ctx.save(); ctx.beginPath(); ctx.arc(iu.x * cw, iu.y * ch, rng, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 201, 105, 0.10)'; ctx.fill();
        ctx.strokeStyle = 'rgba(245, 201, 105, 0.78)'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
      }
    }

    // Depth-sorted units & enemies (flying enemies drawn above ground units!)
    const drawList = [];
    for (const u of state.units) drawList.push({ y: u.y, fly: 0, kind: 'unit', obj: u });
    for (const e of state.enemies) if(e.hp>0) drawList.push({ y: e.y, fly: e.isFlying ? 1 : 0, kind: 'enemy', obj: e });
    drawList.sort((a, b) => (a.fly - b.fly) || (a.y - b.y));
    // Render actors after effects, below the final HP layer.

    // Projectiles
    for (const p of state.projectiles) {
      const px = p.x * cw, py = p.y * ch;
      ctx.save();
      if (p.trail.length > 1) {
        ctx.beginPath();
        p.trail.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x * cw, pt.y * ch); else ctx.lineTo(pt.x * cw, pt.y * ch); });
        ctx.lineTo(px, py);
        ctx.strokeStyle = p.color; ctx.globalAlpha = 0.45; ctx.lineWidth = p.kind === 'fireball' ? 6 : 2.5; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (p.kind === 'fireball') {
        const g = ctx.createRadialGradient(px, py, 2, px, py, 11);
        g.addColorStop(0, '#fff7cc'); g.addColorStop(0.5, '#ff7043'); g.addColorStop(1, 'rgba(255,61,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spirit') {
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        const ang = Math.atan2((p.ty - p.y) * ch, (p.tx - p.x) * cw);
        ctx.translate(px, py); ctx.rotate(ang);
        ctx.strokeStyle = p.color; ctx.lineWidth = p.isCrit ? 4 : 3;
        ctx.shadowColor = p.color; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Piercing Dragon Sword Waves
    for (const pw of state.piercingWaves) {
      ctx.save();
      ctx.translate(pw.x * cw, pw.y * ch); ctx.rotate(pw.ang);
      ctx.globalAlpha = Math.min(1, pw.life / (pw.maxLife * 0.45));
      ctx.strokeStyle = pw.color; ctx.shadowColor = pw.color; ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(-6, 0, 22, -0.95, 0.95); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-4, 0, 20, -0.75, 0.75); ctx.stroke();
      ctx.restore();
    }

    // Jade Dragon Ulti
    if (state.dragonSweep && state.dragonSweep.trail.length > 2) {
      const ds = state.dragonSweep;
      ctx.save();
      for (let ti = 0; ti < ds.trail.length; ti++) {
        const pt = ds.trail[ti];
        const frac = (ti + 1) / ds.trail.length;
        ctx.beginPath();
        ctx.arc(pt.x * cw, pt.y * ch, 5 + frac * 16, 0, Math.PI * 2);
        ctx.fillStyle = ti % 2 === 0 ? `rgba(61, 224, 168, ${frac * 0.75})` : `rgba(245, 201, 105, ${frac * 0.65})`;
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(ds.x * cw, ds.y * ch, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#eafff7'; ctx.shadowColor = '#3de0a8'; ctx.shadowBlur = 26; ctx.fill();
      ctx.strokeStyle = '#f5c969'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    // Sky Strikes
    for (const sk of state.skyStrikes) {
      if (sk.delay > 0) continue;
      const p = Math.min(1, sk.t / sk.dur);
      const sx = sk.tx * cw, sy = sk.ty * ch;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(sx, sy, sk.splash * cw * (0.4 + 0.6 * Math.min(1, p * 1.5)), sk.splash * cw * 0.45, 0, 0, Math.PI * 2);
      ctx.strokeStyle = sk.color; ctx.globalAlpha = (1 - p) * 0.85; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.setLineDash([]);
      for (const off of sk.offsets) {
        const lp = Math.max(0, Math.min(1, (p - off.lag) / 0.62));
        if (lp <= 0 || lp >= 1.15) continue;
        const bx = (sk.tx + off.ox) * cw;
        const targetY = (sk.ty + off.oy) * ch;
        const startY = targetY - ch * 0.32;
        const curY = startY + (targetY - startY) * Math.min(1, lp * 1.25);
        const fade = lp > 0.8 ? (1 - (lp - 0.8) / 0.35) : 1;
        ctx.globalAlpha = Math.max(0, fade);
        ctx.strokeStyle = '#e0f7fa'; ctx.shadowColor = sk.color; ctx.shadowBlur = 14;
        ctx.lineWidth = sk.executeBoss ? 6 : 3.2;
        ctx.beginPath(); ctx.moveTo(bx, curY - 38); ctx.lineTo(bx, curY); ctx.stroke();
        ctx.strokeStyle = '#f5c969'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(bx - 7, curY - 26); ctx.lineTo(bx + 7, curY - 26); ctx.stroke();
      }
      ctx.restore();
    }

    // Effects
    for (const fx of state.effects) {
      if(meta.settings.reducedEffects&&!['thunder','froststorm','iceburst','bolt'].includes(fx.kind))continue;
      const t = 1 - fx.life / fx.maxLife;
      const fxX = fx.x * cw, fxY = fx.y * ch;
      ctx.save();
      if(fx.kind==='froststorm'||fx.kind==='iceburst'){
        const r=fx.kind==='froststorm'?Math.min(cw,ch)*(.2+t*.7):fx.r*cw*(.65+t*.45);
        ctx.globalAlpha=(1-t)*.8;ctx.strokeStyle='#c5f5ff';ctx.lineWidth=2.2;
        for(let i=0;i<(fx.kind==='froststorm'?12:6);i++){const ang=i*Math.PI/3+t*.3,ex=fxX+Math.cos(ang)*r,ey=fxY+Math.sin(ang)*r;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-8,ey-13);ctx.lineTo(ex+1,ey-22);ctx.lineTo(ex+8,ey-8);ctx.closePath();ctx.stroke();}
        ctx.beginPath();ctx.arc(fxX,fxY,r,0,Math.PI*2);ctx.stroke();
      } else if (fx.kind === 'thunder') {
        ctx.strokeStyle = '#e0fcff'; ctx.shadowColor = '#5ce1e6'; ctx.shadowBlur = 20;
        ctx.lineWidth = Math.max(1, 6 * (1 - t));
        ctx.globalAlpha=1-t*.8;ctx.beginPath();ctx.moveTo(fxX+12,0);
        for(let i=1;i<=7;i++)ctx.lineTo(fxX+(i===7?0:Math.sin(i*5.8)*19),fxY*i/7);
        ctx.stroke();ctx.lineWidth=1.7;
        for(let i=1;i<=3;i++){const yy=fxY*i/4;ctx.beginPath();ctx.moveTo(fxX,yy);ctx.lineTo(fxX+(i%2?28:-30),yy+19);ctx.lineTo(fxX+(i%2?44:-42),yy+32);ctx.stroke();}
        ctx.globalAlpha=1-t;
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(92,225,230,${1 - t})`; ctx.lineWidth = 3.5; ctx.stroke();
      } else if (fx.kind === 'slash_arc' && fx.extra) {
        const dir = fx.extra.dir;
        ctx.translate(fxX, fxY - 8);
        ctx.beginPath();
        const a0 = dir > 0 ? -1.1 + t * 0.8 : Math.PI - 0.8 - t * 0.8;
        ctx.arc(0, 0, fx.r * cw, a0, a0 + 1.5);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 5 * (1 - t * 0.5);
        ctx.shadowColor = fx.color; ctx.shadowBlur = 12; ctx.stroke();
      } else if (fx.kind === 'cast_sigil') {
        ctx.translate(fxX, fxY + 8); ctx.scale(1, 0.45); ctx.rotate(t * 3.5);
        ctx.beginPath(); ctx.arc(0, 0, fx.r * cw * (0.6 + 0.5 * t), 0, Math.PI * 2);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 2.6; ctx.setLineDash([6, 4]); ctx.stroke();
      } else if (fx.kind === 'bolt' && fx.extra) {
        ctx.strokeStyle = '#5ce1e6'; ctx.lineWidth = 2.6; ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        const mx = (fxX + fx.extra.tx * cw) / 2 + (Math.random() - 0.5) * 14;
        const my = (fxY + fx.extra.ty * ch) / 2 + (Math.random() - 0.5) * 14;
        ctx.moveTo(fxX, fxY); ctx.lineTo(mx, my); ctx.lineTo(fx.extra.tx * cw, fx.extra.ty * ch); ctx.stroke();
      } else if (fx.kind === 'burst') {
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.28 + 0.72 * t), 0, Math.PI * 2);
        ctx.fillStyle = fx.color; ctx.globalAlpha = 0.12 * (1 - t); ctx.fill();
        ctx.globalAlpha = 0.88 * (1 - t); ctx.strokeStyle = fx.color; ctx.lineWidth = 2.6; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(fxX, fxY, fx.r * cw * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.strokeStyle = fx.color; ctx.globalAlpha = 1 - t; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
    }

    // Dynamic Particles
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x * cw, p.y * ch, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const item of drawList) { if (item.kind === 'unit') drawUnit(item.obj); else drawEnemy(item.obj); }

    // Unit Reposition / Swap Ghost
    if (state.unitDrag && state.unitDrag.dragging && state.dragPos) {
      const du = state.units.find(x => x.id === state.unitDrag.unitId);
      if (du) {
        const wantKind = UNIT_DEFS[du.type].kind;
        for (const pad of activePads) {
          if (pad.kind !== wantKind || pad.id === du.padId) continue;
          const occ = state.units.find(x => x.padId === pad.id);
          ctx.save(); ctx.beginPath(); ctx.arc(pad.x * cw, pad.y * ch, cw * 0.06, 0, Math.PI * 2);
          ctx.fillStyle = occ ? 'rgba(245, 201, 105, 0.28)' : 'rgba(61, 224, 168, 0.26)';
          ctx.fill(); ctx.lineWidth = 2.5;
          ctx.strokeStyle = occ ? '#f5c969' : '#3de0a8'; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(occ ? '⇄' : '↓', pad.x * cw, pad.y * ch);
          ctx.restore();
        }
        const im = IMGS[`${du.type}_${du.level === 3 ? 3 : 1}`];
        if (im && im.complete) {
          const s = cw * 0.16;
          ctx.save(); ctx.globalAlpha = 0.88;
          ctx.drawImage(im, state.dragPos.x * cw - s / 2, state.dragPos.y * ch - s * 0.65, s, s);
          ctx.restore();
        }
      }
    }

    // Card Drag Ghost
    if (state.draggingCard && state.dragPos) {
      const def = UNIT_DEFS[state.draggingCard];
      const snap = findNearestValidPad(state.dragPos.x, state.dragPos.y, def.kind);
      const gx = (snap ? snap.x : state.dragPos.x) * cw, gy = (snap ? snap.y : state.dragPos.y) * ch;
      ctx.save();
      if (!def.globalRange) {
        const rangeMult = (activeRegion.hazard && activeRegion.hazard.id === 'swamp_fog') ? 0.92 : 1;
        ctx.beginPath(); ctx.arc(gx, gy, def.range[0] * rangeMult * cw, 0, Math.PI * 2);
        ctx.fillStyle = snap ? 'rgba(61,224,168,0.14)' : 'rgba(239,83,80,0.10)'; ctx.fill();
        ctx.strokeStyle = snap ? '#3de0a8' : '#ef5350'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.stroke();
      }
      const im = IMGS[`${state.draggingCard}_1`];
      if (im && im.complete) { const s = cw * 0.15; ctx.globalAlpha = snap ? 0.92 : 0.6; ctx.drawImage(im, gx - s / 2, gy - s * 0.62, s, s); }
      ctx.restore();
    }

    // Ambient region particles
    for (const p of state.ambient) {
      ctx.save(); ctx.globalAlpha = 0.12;
      ctx.fillStyle = p.isLeaf ? activeRegion.leafCol : activeRegion.ambientCol;
      ctx.beginPath(); ctx.arc(p.x * cw, p.y * ch, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawEnemyBars();

    // Floating texts
    for (const f of state.floatTexts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life / (f.maxLife * 0.5));
      ctx.font = `900 ${f.size}px Inter, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.strokeText(f.text, f.x * cw, f.y * ch);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x * cw, f.y * ch);
      ctx.restore();
    }

    ctx.restore();
  }


  // === UI, INPUT, TACTICAL SIDEBAR, FUSION & BOOTSTRAP ===
  const IMGS = {};
  for (const [k, src] of Object.entries(ASSET_SRCS)) {
    const im = new Image();
    im.src = src;
    IMGS[k] = im;
  }

  // Populate unit card portraits from ASSET_SRCS (avoids duplicate base64 in HTML)
  document.querySelectorAll('img[data-asset]').forEach(img => {
    const key = img.getAttribute('data-asset');
    if (ASSET_SRCS[key]) img.src = ASSET_SRCS[key];
  });

  // === DOM REFERENCES ===
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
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
  let rafId = null, lastTs = 0;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    cw = Math.max(1, rect.width);
    ch = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
          <div class="map-meta-name">${r.name}</div>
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
  function buildEncyclopediaHtml(){
    let html='<div class="library-heading">Karakterler <span>8 savunmacı</span></div>';
    for(const [key,u] of Object.entries(UNIT_DEFS)){
      html+=`<details class="hero-guide"><summary><img src="${ASSET_SRCS[key+'_1']}" alt=""><div><strong>${u.name}</strong><small>${u.cost} altın · ${u.kind==='melee'?'Yakın dövüş':'Menzilli'} · ${u.dmgKind==='magic'?'Büyü':'Fiziksel'}</small></div></summary><div class="hero-details"><p>${u.desc}</p><table><thead><tr><th>Seviye</th><th>Hasar</th><th>Saldırı/sn</th><th>Menzil</th></tr></thead><tbody>${u.dmg.map((d,i)=>`<tr><td>${i+1}</td><td>${d}</td><td>${u.rate[i]}</td><td>${u.globalRange?'Tümü':Math.round(u.range[i]*100)+'% genişlik'}</td></tr>`).join('')}</tbody></table><p>Yükseltme: ${u.upgradeCosts.join(' / ')} altın${u.unlockWave?' · Açılır: dalga '+u.unlockWave:''}</p>${Object.values(u.specs).map(sp=>`<div class="guide-item"><strong>${sp.name}</strong><br>${sp.sub}</div>`).join('')}<div class="guide-item">Seviye 2: 4 ründen en fazla 2 seçim. 2 eşya yuvası.</div></div></details>`;
    }
    html+='<details class="hero-guide"><summary>Ek geliştirmeler ve sinerjiler</summary>'+EXTRA_SKILLS.map(r=>`<div class="guide-item"><strong>${r.name} · ${r.cost}</strong><br>${r.desc}</div>`).join('')+SYNERGY_DEFS.map(r=>`<div class="guide-item"><strong>${r.name}</strong><br>${r.pair}: ${r.desc}</div>`).join('')+'</details>';
    html+='<details class="hero-guide"><summary>Düşmanlar</summary>'+Object.entries(ENEMY_DEFS).map(([key,e])=>`<div class="guide-enemy"><img src="${ASSET_SRCS[e.img]}" alt=""><div><strong>${e.name}</strong><small>Temel can ${e.hp} · Zırh ${e.armor}</small><p>${e.desc}</p></div></div>`).join('')+'</details>';
    return html;
  }


  function renderAudioAndHotkeysHtml(container) {
    container.innerHTML = `
      <div class="info-card">
        <div class="info-card-title">Görünüm ve ses</div>
        <div class="visual-options"><label><input type="checkbox" data-setting="damageNumbers" ${meta.settings.damageNumbers?'checked':''}> Hasar sayıları</label><label><input type="checkbox" data-setting="reducedEffects" ${meta.settings.reducedEffects?'checked':''}> Azaltılmış efektler</label></div>
        <div class="sound-preview"><button class="act-btn" data-sound="thunder">Yıldırımı dinle</button><button class="act-btn" data-sound="frost">Buzulu dinle</button><button class="act-btn" data-sound="dragon">Ejderi dinle</button></div>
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
        <div class="info-card-title">Klavye Kısayolları &amp; İpuçları</div>
        <div class="info-card-body">
          <div class="guide-item"><strong>1 - 8</strong>: Birim kartı seç</div>
          <div class="guide-item"><strong>Komuta:</strong> Düşmana dokun: 6 sn hedef önceliği ve +%25 hasar, 12 sn bekleme.</div>
          <div class="guide-item"><strong>Q</strong>: Gök Yıldırımı hedefle</div>
          <div class="guide-item"><strong>W</strong>: Buzul Fırtınası (120 Altın)</div>
          <div class="guide-item"><strong>E</strong>: Yeşim Ejderha Ultisi</div>
          <div class="guide-item"><strong>Space</strong>: Sıradaki Dalga / Duraklat</div>
          <div class="guide-item"><strong>F</strong>: Oyun hızını değiştir (1x / 1,5x)</div>
          <div class="guide-item"><strong>Esc</strong>: Seçimi / Paneli iptal et</div>
        </div>
      </div>`;
    container.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener('change',()=>{meta.settings[el.dataset.setting]=el.checked;saveMeta();}));
    container.querySelectorAll('[data-sound]').forEach(el=>el.addEventListener('click',async()=>{await initAudio();playSkillSignature(el.dataset.sound);}));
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
    const canEarly = false;

    const fastSig = [
      state.hp, Math.floor(state.gold), state.wave, state.endless ? 1 : 0,
      activeRegion.id, activeDifficulty.id, dragonOpen ? 1 : 0, unlockW,
      furyPct, state.dragonSweep ? 1 : 0, Math.ceil(state.thunderCd), Math.ceil(state.frostCd),Math.ceil(state.focusCd),state.enemies.length,state.units.length,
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

      dragonRoleLbl.textContent = dragonOpen ? 'Efsanevi' : `D.${unlockW} Açılır`;
      for (const btn of cardBtns) {
        const key = btn.dataset.unit;
        const locked = key === 'dragon' && !dragonOpen;
        btn.classList.toggle('locked-unit', locked);
        btn.classList.toggle('selected', state.selectedCard === key || state.draggingCard === key);
        btn.classList.toggle('cant-afford', locked || state.gold < UNIT_DEFS[key].cost);
      }

      btnDragonUlt.disabled = !state.started || state.paused || state.ended || !state.waveActive || furyPct < 100 || !!state.dragonSweep;
      btnDragonUlt.classList.toggle('ready', furyPct >= 100 && !state.dragonSweep);
      dragonUltLabel.textContent = furyPct >= 100 ? 'Ejder hazır' : `Ejder %${furyPct}`;

      if (state.thunderCd > 0) {
        btnThunder.disabled = true; btnThunder.classList.remove('selected');
        thunderLabel.textContent = `${Math.ceil(state.thunderCd)}s`;
      } else {
        btnThunder.disabled = !state.started || state.paused || state.ended || !state.waveActive || !state.enemies.length;
        btnThunder.classList.toggle('selected', state.thunderAim);
        thunderLabel.textContent = state.thunderAim ? 'Hedef Seç' : 'Yıldırım';
      }

      btnRepair.disabled = !state.started || state.paused || state.ended || !state.waveActive || !state.enemies.length || state.frostCd>0 || state.gold < 120;
      repairLabel.textContent = state.frostCd>0?'Buzul '+Math.ceil(state.frostCd)+'s':'Buzul 120';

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
        btnWave.disabled = !state.started || state.paused || state.ended || !state.units.length;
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
        hintBanner.textContent = state.wave === 0 && state.units.length === 0 ? 'Kart seç → boş kaideye dokun' : `Sonraki dalga · ${nextGroups.reduce((n,g)=>n+g.n,0)} düşman`;
      } else {
        hintBanner.style.display = 'block';
        hintBanner.textContent=state.waveActive?(state.focusCd>0?'Komuta '+Math.ceil(state.focusCd)+'s':'Komuta hazır · düşmana dokun'):'Savunma';
      }

      if (state.endless && state.activeMutation && state.waveActive) {
        mutBanner.style.display = 'block';
        mutBanner.textContent = state.activeMutation.label;
      } else {
        mutBanner.style.display = 'none';
      }
    }

    // Boss HP Bar (always smooth)
    const boss = state.enemies.find(e => e.isBoss && e.hp>0);
    if (boss) {
      bossBarWrap.style.display = 'block';bossBarWrap.classList.add('boss-live');
      bossNameLabel.textContent = boss.name+(state.enemies.filter(e=>e.isBoss&&e.hp>0).length>1?' + '+(state.enemies.filter(e=>e.isBoss&&e.hp>0).length-1):'');
      bossHpLabel.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
      bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      bossBarWrap.style.display = 'block';
      bossNameLabel.textContent=state.waveActive?'Savunma sürüyor':'Hazırlık'; bossHpLabel.textContent=state.waveActive?state.enemies.filter(e=>e.hp>0).length+' düşman':'';bossBarFill.style.width='0%';
      bossBarWrap.classList.remove('boss-live');
    }

    // Bag Drawer (rebuilt ONLY on state change)
    const bagSig = [
      state.bagOpen ? 1 : 0, state.fuseMode ? 1 : 0,
      state.equippingRelicIdx === null ? -1 : state.equippingRelicIdx,
      state.fusePicks.join(','),
      state.bagRelics.map(r => r.id).join(',')
    ].join('|');

    if (force || bagSig !== lastBagSig) {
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
      if (desktopTab === 'live' && window.innerWidth >= 960 && document.getElementById('workspace-layout').classList.contains('show-side')) renderLiveTab(sidePanelBody);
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
    upAvatar.src = ASSET_SRCS[`${u.type}_${u.level === 3 ? 3 : 1}`];
    const ascTxt = u.ascend > 0 ? ` +${u.ascend}` : '';
    const spTxt = u.spec ? ` · ${def.specs[u.spec].name}` : '';
    upName.textContent = `${def.name} Sv.${u.level}${ascTxt}${spTxt}`;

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
        eb.innerHTML = `<strong>${r.name}</strong><small>${r.short||r.desc}</small>`;
        eb.addEventListener('click', () => equipRelicToUnit(u, idx));
        upEquipRow.appendChild(eb);
      }
    }
    if (u.level >= 2 && u.skills.length<2) {
      for (const sk of EXTRA_SKILLS) {
        if (u.skills.includes(sk.id)) continue;
        const sb = document.createElement('button');
        sb.className = 'btn-skill-buy';
        sb.disabled = state.gold < sk.cost;
        sb.innerHTML = `<strong>${sk.name} · ${sk.cost}</strong><small>${sk.desc}</small>`;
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
      b.innerHTML = `<strong>Seviye 2 · ${uc}</strong><small>Hasar ${def.dmg[0]} → ${def.dmg[1]} · hız ${def.rate[0]} → ${def.rate[1]}/sn</small>`;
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
        b.innerHTML = `<strong>Ustalık +${u.ascend+1} · ${ascCost}</strong><small>+%13 temel hasar · +%5,5 hız</small>`;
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
    btnRetryWave.style.display = 'none';
    endModal.style.display = 'flex';
    markHudDirty();
    syncHud(true);
  }

  // === INPUT: TAP + DRAG & DROP ===
  function clientToNorm(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    return { x: (cx - rect.left) / rect.width, y: (cy - rect.top) / rect.height };
  }

  function findNearestValidPad(nx, ny, kind) {
    let best = null, bestD = 0.095;
    for (const pad of activePads) {
      if (pad.kind !== kind || state.units.some(u => u.padId === pad.id)) continue;
      const d = distNorm({ x: nx, y: ny }, pad);
      if (d < bestD) { bestD = d; best = pad; }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (!state.started || state.ended || state.paused) return;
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
      state.inspectedUnitId = null;
      if(state.waveActive&&state.focusCd<=0){
        const enemy=state.enemies.filter(e=>e.hp>0&&distNorm({x:nx,y:ny},e)<(e.isBoss?.15:.09)).sort((a,b)=>distNorm({x:nx,y:ny},a)-distNorm({x:nx,y:ny},b))[0];
        if(enemy){for(const e of state.enemies)e.focusTimer=0;enemy.focusTimer=6;state.focusCd=12;addEffect('ring',enemy.x,enemy.y,.09,'#ffdc83',.4);playSfx('chime',.35);}
      }
      markHudDirty();
      syncHud(true);
    }
  });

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
    if (state && state.unitDrag) {
      if (!state.unitDrag.dragging && Math.hypot(ev.clientX - state.unitDrag.startX, ev.clientY - state.unitDrag.startY) > 14) {
        state.unitDrag.dragging = true;
        state.inspectedUnitId = null;
        markHudDirty();
        syncHud(true);
      }
      if (state.unitDrag.dragging) state.dragPos = clientToNorm(ev.clientX, ev.clientY);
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
    if (dragStartPt.moved) state.dragPos = clientToNorm(ev.clientX, ev.clientY);
  });

  window.addEventListener('pointerup', (ev) => {
    if (state && state.unitDrag) {
      const ud = state.unitDrag; state.unitDrag = null;
      if (ud.dragging) {
        const pos = clientToNorm(ev.clientX, ev.clientY);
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
      const pos = clientToNorm(ev.clientX, ev.clientY);
      const pad = findNearestValidPad(pos.x, pos.y, UNIT_DEFS[state.draggingCard].kind);
      if (pad && pos.y >= 0 && pos.y <= 1) placeUnitOnPad(pad, state.draggingCard);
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
    if (!state.started || state.paused || state.ended || !state.waveActive || state.thunderCd > 0) return;
    initAudio(); state.selectedCard = null; state.inspectedUnitId = null; state.equippingRelicIdx = null;
    state.thunderAim = !state.thunderAim;
    markHudDirty(); syncHud(true);
  });
  btnRepair.addEventListener('click', castGoldSwordStorm);
  btnDragonUlt.addEventListener('click', castDragonSweep);
  btnWave.addEventListener('click', startNextWave);
  btnClosePanel.addEventListener('click', () => { state.inspectedUnitId = null; markHudDirty(); syncHud(true); });

  hazardBadge.addEventListener('click', () => {
    showToast(`${activeRegion.hazard.name}: ${activeRegion.hazard.desc}`);
  });

  regionBadge.addEventListener('click', () => {
    state.paused = true;
    cancelDrag();
    document.getElementById('btn-return-battle').style.display = state.started && !state.ended ? 'block' : 'none';
    saveRunCheckpoint();
    renderMapGrid();
    renderTalentGrid();
    startModal.style.display = 'flex';
  });

  btnSpeed.addEventListener('click', () => {
    state.speed = state.speed === 1 ? 1.5 : 1;
    markHudDirty(); syncHud(true);
  });

  btnAuto.addEventListener('click', () => {
    state.autoWave = false;
    meta.settings.autoWave = false;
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
    if (window.innerWidth >= 960) { document.getElementById('workspace-layout').classList.toggle('show-side'); resizeCanvas(); return; }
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
    else { modalGuideContent.innerHTML=buildEncyclopediaHtml()+'<div id="start-settings"></div>';renderAudioAndHotkeysHtml(modalGuideContent.querySelector('#start-settings')); }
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
    const unitKeys = Object.keys(UNIT_DEFS);
    if (k >= '1' && k <= '8') {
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
      if (!state.waveActive) {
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
    lastTs = performance.now();
  });
  window.addEventListener('pagehide', () => { saveRunCheckpoint(); saveMeta(); });

  // === MAIN LOOP & PWA REGISTRATION ===
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function closeMobileInfoIfDesktop() {
    if (window.innerWidth >= 960) {
      if (infoModal.style.display === 'flex') {
        infoModal.style.display = 'none';
        if (state && state.started && !state.ended && !state.lootPending && startModal.style.display === 'none') {
          state.paused = infoWasPaused;
        }
      }
      renderPanelTab(sidePanelBody, desktopTab);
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



    if (rafId) cancelAnimationFrame(rafId);
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  });

})();

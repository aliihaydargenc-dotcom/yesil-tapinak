  // === DATA DEFINITIONS ===
export const DIFFICULTIES = {
    normal: { id: 'normal', name: 'Normal', sub: '1.0x Ödül', hpMult: 1.10, dmgMult: 1.06, spdMult: 1.04, jadeMult: 1.0, hpPenalty: 0, color: '#3de0a8' },
    master: { id: 'master', name: 'Usta', sub: '1.5x Yeşim', hpMult: 1.45, dmgMult: 1.30, spdMult: 1.11, jadeMult: 1.5, hpPenalty: 0, color: '#f5c969' },
    nightmare: { id: 'nightmare', name: 'Kabus', sub: '2.2x Yeşim', hpMult: 1.85, dmgMult: 1.55, spdMult: 1.20, jadeMult: 2.2, hpPenalty: 4, color: '#ef5350' }
  };

export const TARGET_MODES = [
    { id: 'first', label: 'İlk' },
    { id: 'last', label: 'Son' },
    { id: 'strong', label: 'Güçlü' },
    { id: 'weak', label: 'Zayıf' },
    { id: 'boss', label: 'Boss' }
  ];

export const ENDLESS_MUTATIONS = [
    { id: 'iron', label: 'MUTASYON: Demir Zırh (+10 Zırh)', armorAdd: 10 },
    { id: 'haste', label: 'MUTASYON: Gölge Hızı (+%22 Hız)', speedMult: 1.22 },
    { id: 'regen', label: 'MUTASYON: Lanetli Yenilenme (Can Yeniler)', regenPct: 0.010 },
    { id: 'fury', label: 'MUTASYON: Kızıl Öfke (+%40 Düşman Hasarı)', dmgMult: 1.40 },
    { id: 'swarm', label: 'MUTASYON: Çift Dalga İstilası', extraCount: true }
  ];

export const REGIONS = [
    {
      id: 1, name: 'Yeşim Tapınak Geçidi', sub: 'Klasik Köprü · 10 Dalga', imgKey: 'map_1',
      waveCount: 10, diffMult: 1.0, startGold: 165, ambientCol: '#ffe082', leafCol: '#e65100',
      hazard: { id: 'blessing', name: 'Tapınak Bereketi', desc: 'Her dalga temizliğinde +12 altın ve +%10 Ejder Öfkesi kazandırır.', color: '#3de0a8' },
      path: [
        {x:0.06,y:0.52},{x:0.15,y:0.53},{x:0.20,y:0.48},{x:0.21,y:0.39},{x:0.26,y:0.33},
        {x:0.34,y:0.35},{x:0.37,y:0.43},{x:0.34,y:0.51},{x:0.25,y:0.57},{x:0.25,y:0.68},
        {x:0.28,y:0.77},{x:0.37,y:0.76},{x:0.43,y:0.68},{x:0.46,y:0.57},{x:0.50,y:0.49},
        {x:0.56,y:0.43},{x:0.62,y:0.36},{x:0.70,y:0.36},{x:0.74,y:0.43},{x:0.72,y:0.52},
        {x:0.67,y:0.62},{x:0.68,y:0.73},{x:0.75,y:0.76},{x:0.80,y:0.67},{x:0.80,y:0.55},
        {x:0.85,y:0.46},{x:0.90,y:0.39}
      ],
      airPath: [{x:0.06,y:0.52},{x:0.32,y:0.36},{x:0.54,y:0.38},{x:0.76,y:0.41},{x:0.90,y:0.39}],
      ranged: [
        {x:0.28,y:0.22},{x:0.37,y:0.27},{x:0.58,y:0.26},{x:0.28,y:0.42},{x:0.66,y:0.44},
        {x:0.80,y:0.39},{x:0.13,y:0.66},{x:0.34,y:0.68},{x:0.74,y:0.68},{x:0.90,y:0.60},
        {x:0.19,y:0.75},{x:0.87,y:0.80}
      ],
      obstacles: [
        { id: 'obs_1_1', padId: 'r11', x: 0.19, y: 0.75, cost: 45, kind: 'bamboo', label: 'Bambu Öbeği' },
        { id: 'obs_1_2', padId: 'r12', x: 0.87, y: 0.80, cost: 50, kind: 'rock', label: 'Yosunlu Kaya' }
      ],
      melee: [{x:0.20,y:0.51},{x:0.37,y:0.44},{x:0.51,y:0.48},{x:0.69,y:0.57},{x:0.83,y:0.49}]
    },
    {
      id: 2, name: 'Kızıl Bambu Labirenti', sub: 'Çift Rota · 12 Dalga', imgKey: 'map_2',
      waveCount: 12, diffMult: 1.15, startGold: 185, ambientCol: '#ffd54f', leafCol: '#d84315',
      hazard: { id: 'bamboo_ambush', name: 'Bambu Pususu & Çift Rota', desc: 'Düşmanlar +%8 hızlıdır; bazı dalgalarda güney patikasından sızarlar. Alan hasarı +%15.', color: '#ffb74d' },
      path: [
        {x:0.08,y:0.43},{x:0.13,y:0.48},{x:0.20,y:0.46},{x:0.23,y:0.35},{x:0.24,y:0.22},
        {x:0.30,y:0.15},{x:0.38,y:0.19},{x:0.40,y:0.29},{x:0.36,y:0.42},{x:0.28,y:0.56},
        {x:0.26,y:0.71},{x:0.29,y:0.82},{x:0.38,y:0.83},{x:0.45,y:0.73},{x:0.49,y:0.56},
        {x:0.53,y:0.38},{x:0.58,y:0.24},{x:0.66,y:0.21},{x:0.72,y:0.27},{x:0.72,y:0.39},
        {x:0.65,y:0.52},{x:0.60,y:0.67},{x:0.62,y:0.80},{x:0.69,y:0.86},{x:0.76,y:0.81},
        {x:0.78,y:0.68},{x:0.82,y:0.54},{x:0.88,y:0.45},{x:0.91,y:0.40}
      ],
      path2: [
        {x:0.08,y:0.43},{x:0.13,y:0.48},{x:0.20,y:0.46},{x:0.26,y:0.56},{x:0.26,y:0.71},
        {x:0.29,y:0.82},{x:0.38,y:0.83},{x:0.48,y:0.74},{x:0.60,y:0.67},{x:0.62,y:0.80},
        {x:0.69,y:0.86},{x:0.76,y:0.81},{x:0.78,y:0.68},{x:0.82,y:0.54},{x:0.91,y:0.40}
      ],
      ranged: [
        {x:0.45,y:0.18},{x:0.77,y:0.19},{x:0.32,y:0.29},{x:0.66,y:0.34},{x:0.36,y:0.70},
        {x:0.69,y:0.71},{x:0.22,y:0.81},{x:0.54,y:0.80},{x:0.84,y:0.80},{x:0.49,y:0.36}
      ],
      obstacles: [
        { id: 'obs_2_1', padId: 'r8', x: 0.54, y: 0.80, cost: 50, kind: 'bamboo', label: 'Kızıl Bambu' },
        { id: 'obs_2_2', padId: 'r10', x: 0.49, y: 0.36, cost: 55, kind: 'rock', label: 'Tapınak Taşı' }
      ],
      melee: [{x:0.23,y:0.38},{x:0.37,y:0.39},{x:0.51,y:0.47},{x:0.63,y:0.58},{x:0.81,y:0.56}]
    },
    {
      id: 3, name: 'Buzul Pagoda Sarmalı', sub: 'Hava Koridoru · 12 Dalga', imgKey: 'map_3',
      waveCount: 12, diffMult: 1.28, startGold: 195, ambientCol: '#b3e5fc', leafCol: '#e1f5fe',
      hazard: { id: 'frost_blizzard', name: 'Ayaz Fırtınası & Hava Yolu', desc: 'Her 24 sn’de 4 sn birim hızı -%15 düşer; uçan düşmanlar gökyüzü kestirmesinden uçar.', color: '#5ce1e6' },
      path: [
        {x:0.07,y:0.45},{x:0.16,y:0.45},{x:0.23,y:0.38},{x:0.29,y:0.26},{x:0.37,y:0.18},
        {x:0.48,y:0.16},{x:0.59,y:0.18},{x:0.65,y:0.25},{x:0.65,y:0.37},{x:0.61,y:0.46},
        {x:0.50,y:0.50},{x:0.36,y:0.51},{x:0.28,y:0.56},{x:0.31,y:0.66},{x:0.38,y:0.75},
        {x:0.44,y:0.83},{x:0.55,y:0.86},{x:0.67,y:0.83},{x:0.73,y:0.72},{x:0.78,y:0.60},
        {x:0.84,y:0.50},{x:0.91,y:0.43}
      ],
      airPath: [{x:0.07,y:0.45},{x:0.34,y:0.38},{x:0.62,y:0.34},{x:0.91,y:0.43}],
      ranged: [
        {x:0.32,y:0.15},{x:0.22,y:0.27},{x:0.52,y:0.26},{x:0.38,y:0.30},{x:0.51,y:0.41},
        {x:0.20,y:0.60},{x:0.45,y:0.58},{x:0.66,y:0.70},{x:0.53,y:0.77},{x:0.86,y:0.65},
        {x:0.74,y:0.87}
      ],
      obstacles: [
        { id: 'obs_3_1', padId: 'r9', x: 0.53, y: 0.77, cost: 55, kind: 'ice', label: 'Buz Kristali' },
        { id: 'obs_3_2', padId: 'r11', x: 0.74, y: 0.87, cost: 60, kind: 'ice', label: 'Donmuş Kaya' }
      ],
      melee: [{x:0.22,y:0.40},{x:0.63,y:0.21},{x:0.51,y:0.50},{x:0.36,y:0.73},{x:0.79,y:0.58}]
    },
    {
      id: 4, name: 'Lav Ejderha Kanyonu', sub: 'Geçici Köprü · 14 Dalga', imgKey: 'map_4',
      waveCount: 14, diffMult: 1.42, startGold: 210, ambientCol: '#ffab40', leafCol: '#ff5722',
      hazard: { id: 'magma_geyser', name: 'Magma & Geçici Demir Köprü', desc: 'Her 12 sn’de magma patlaması; çift dalgalarda alt Demir Köprü açılarak ikinci rota oluşturur.', color: '#ff7043' },
      path: [
        {x:0.07,y:0.39},{x:0.16,y:0.44},{x:0.26,y:0.45},{x:0.29,y:0.35},{x:0.34,y:0.27},
        {x:0.45,y:0.22},{x:0.56,y:0.22},{x:0.63,y:0.29},{x:0.62,y:0.39},{x:0.56,y:0.46},
        {x:0.47,y:0.51},{x:0.45,y:0.60},{x:0.49,y:0.69},{x:0.57,y:0.69},{x:0.65,y:0.63},
        {x:0.75,y:0.63},{x:0.82,y:0.56},{x:0.86,y:0.47},{x:0.91,y:0.41}
      ],
      path2: [
        {x:0.07,y:0.39},{x:0.14,y:0.45},{x:0.15,y:0.62},{x:0.14,y:0.77},{x:0.22,y:0.82},
        {x:0.33,y:0.78},{x:0.44,y:0.76},{x:0.57,y:0.69},{x:0.65,y:0.63},{x:0.75,y:0.63},
        {x:0.82,y:0.56},{x:0.86,y:0.47},{x:0.91,y:0.41}
      ],
      bridge: { x: 0.33, y: 0.78, label: 'Alt Demir Köprü' },
      airPath: [{x:0.07,y:0.39},{x:0.36,y:0.42},{x:0.66,y:0.44},{x:0.91,y:0.41}],
      ranged: [
        {x:0.50,y:0.13},{x:0.65,y:0.17},{x:0.55,y:0.31},{x:0.23,y:0.46},{x:0.11,y:0.59},
        {x:0.54,y:0.58},{x:0.90,y:0.57},{x:0.76,y:0.72},{x:0.48,y:0.87},{x:0.65,y:0.87}
      ],
      obstacles: [
        { id: 'obs_4_1', padId: 'r9', x: 0.48, y: 0.87, cost: 60, kind: 'obsidian', label: 'Obsidyen Sütun' },
        { id: 'obs_4_2', padId: 'r10', x: 0.65, y: 0.87, cost: 65, kind: 'obsidian', label: 'Lav Kayası' }
      ],
      melee: [{x:0.22,y:0.44},{x:0.34,y:0.27},{x:0.62,y:0.35},{x:0.46,y:0.57},{x:0.82,y:0.54}]
    },
    {
      id: 5, name: 'Lanetli Gölge Bataklığı', sub: 'Z-Geçit & Uçuş · 14 Dalga', imgKey: 'map_5',
      waveCount: 14, diffMult: 1.55, startGold: 220, ambientCol: '#b388ff', leafCol: '#64ffda',
      hazard: { id: 'swamp_fog', name: 'Lanet Sisi & Hava Kestirmesi', desc: 'Menzil -%8 daralır, +%18 altın kazanılır; uçan düşmanlar bataklık üstünden uçar.', color: '#b388ff' },
      path: [
        {x:0.09,y:0.29},{x:0.15,y:0.35},{x:0.24,y:0.35},{x:0.33,y:0.30},{x:0.42,y:0.24},
        {x:0.52,y:0.23},{x:0.60,y:0.28},{x:0.61,y:0.37},{x:0.54,y:0.45},{x:0.46,y:0.54},
        {x:0.36,y:0.64},{x:0.32,y:0.74},{x:0.35,y:0.84},{x:0.44,y:0.86},{x:0.54,y:0.80},
        {x:0.62,y:0.70},{x:0.70,y:0.61},{x:0.79,y:0.54},{x:0.86,y:0.46},{x:0.90,y:0.41}
      ],
      airPath: [{x:0.09,y:0.29},{x:0.38,y:0.36},{x:0.66,y:0.40},{x:0.90,y:0.41}],
      ranged: [
        {x:0.36,y:0.18},{x:0.63,y:0.18},{x:0.51,y:0.32},{x:0.69,y:0.32},{x:0.59,y:0.51},
        {x:0.76,y:0.52},{x:0.24,y:0.72},{x:0.44,y:0.73},{x:0.79,y:0.72},{x:0.66,y:0.85}
      ],
      obstacles: [
        { id: 'obs_5_1', padId: 'r7', x: 0.24, y: 0.72, cost: 55, kind: 'totem', label: 'Lanet Totemi' },
        { id: 'obs_5_2', padId: 'r10', x: 0.66, y: 0.85, cost: 65, kind: 'totem', label: 'Bataklık Harabesi' }
      ],
      melee: [{x:0.26,y:0.34},{x:0.57,y:0.25},{x:0.46,y:0.54},{x:0.35,y:0.81},{x:0.75,y:0.57}]
    },
    {
      id: 6, name: 'Göksel İmparator Sarayı', sub: 'Çift Rota & Final · 16 Dalga', imgKey: 'map_6',
      waveCount: 16, diffMult: 1.72, startGold: 240, ambientCol: '#fff59d', leafCol: '#80deea',
      hazard: { id: 'celestial_echo', name: 'Göksel Yankı & İmparator Geçidi', desc: 'Yıldırım & Kahin +%22 hasar; çift dalgalarda merkez mermer geçit açılır.', color: '#f5c969' },
      path: [
        {x:0.07,y:0.48},{x:0.18,y:0.47},{x:0.24,y:0.40},{x:0.26,y:0.28},{x:0.32,y:0.21},
        {x:0.39,y:0.24},{x:0.40,y:0.35},{x:0.34,y:0.47},{x:0.29,y:0.60},{x:0.31,y:0.74},
        {x:0.38,y:0.81},{x:0.45,y:0.74},{x:0.48,y:0.58},{x:0.52,y:0.42},{x:0.57,y:0.27},
        {x:0.63,y:0.22},{x:0.69,y:0.27},{x:0.69,y:0.38},{x:0.63,y:0.51},{x:0.59,y:0.65},
        {x:0.61,y:0.77},{x:0.67,y:0.81},{x:0.73,y:0.73},{x:0.75,y:0.58},{x:0.80,y:0.49},
        {x:0.90,y:0.49}
      ],
      path2: [
        {x:0.07,y:0.48},{x:0.18,y:0.47},{x:0.34,y:0.47},{x:0.50,y:0.50},
        {x:0.63,y:0.51},{x:0.80,y:0.49},{x:0.90,y:0.49}
      ],
      bridge: { x: 0.50, y: 0.50, label: 'Merkez Mermer Geçit' },
      airPath: [{x:0.07,y:0.48},{x:0.35,y:0.34},{x:0.65,y:0.34},{x:0.90,y:0.49}],
      ranged: [
        {x:0.70,y:0.18},{x:0.45,y:0.29},{x:0.18,y:0.37},{x:0.33,y:0.37},{x:0.62,y:0.37},
        {x:0.76,y:0.39},{x:0.23,y:0.60},{x:0.38,y:0.65},{x:0.67,y:0.65},{x:0.82,y:0.63},
        {x:0.55,y:0.78}
      ],
      obstacles: [
        { id: 'obs_6_1', padId: 'r11', x: 0.55, y: 0.78, cost: 70, kind: 'urn', label: 'Altın Vazo' },
        { id: 'obs_6_2', padId: 'r1', x: 0.70, y: 0.18, cost: 65, kind: 'urn', label: 'Yeşim Sütun' }
      ],
      melee: [{x:0.19,y:0.46},{x:0.35,y:0.45},{x:0.50,y:0.50},{x:0.62,y:0.55},{x:0.81,y:0.49}]
    }
  ];

export const UNIT_DEFS = {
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

export const EXTRA_SKILLS = [
    { id: 'crit_rune', name: 'Kritik Rünü', cost: 120, desc: '+%25 Kritik (2x)' },
    { id: 'storm_seal', name: 'Şimşek Mührü', cost: 140, desc: 'Vuruşta Şimşek Sıçratır' }
  ];

export const RELIC_POOL = [
    { id: 'dragon_seal', tag: 'Ejder', name: 'Kızıl Ejder Mührü', rarity: 'Destansı', color: '#ff7043', short: '+%35 Hasar', desc: 'Takıldığı birimin saldırı hasarını %35 artırır.', dmgAdd: 0.35 },
    { id: 'wind_jade', tag: 'Rüzgar', name: 'Rüzgar Yeşimi', rarity: 'Nadir', color: '#3de0a8', short: '+%32 Hız', desc: 'Takıldığı birimin saldırı hızını %32 artırır.', hasteAdd: 0.32 },
    { id: 'frost_orb', tag: 'Buzul', name: 'Buzul Mührü', rarity: 'Destansı', color: '#5ce1e6', short: '%24 Dondur & Yavaş', desc: 'Vuruşlarda %24 ihtimalle 1.4 sn DONDURUR ve 2.5 sn %45 yavaşlatır.', slowHit: 0.45, freezeChance: 0.24 },
    { id: 'gravity_stone', tag: 'Yerçekimi', name: 'Yerçekimi Taşı', rarity: 'Destansı', color: '#80deea', short: '%55 Yavaş + Anti-Şifa', desc: 'Düşmanı 3 sn %55 yavaşlatır ve düşman yenilenmesi/şifacısını durdurur.', slowHit: 0.55, antiHeal: true },
    { id: 'shred_dagger', tag: 'Kıran', name: 'Zırh Kıran Hançer', rarity: 'Efsanevi', color: '#ffd54f', short: 'Zırh Kır + %3 Can', desc: 'Vuruşta düşman zırhını -6 kırar ve mevcut canının %3 oranında ek hasar vurur.', armorShred: 6, pctHpDmg: 0.03 },
    { id: 'gale_charm', tag: 'Fırtına', name: 'Fırtına İtici', rarity: 'Destansı', color: '#a7ffeb', short: '%22 Geri İtme', desc: 'Vuruşlarda %22 ihtimalle düşmanı koridorda geriye savurur.', knockbackChance: 0.22 },
    { id: 'blood_stone', tag: 'Kan', name: 'Vampirik Kan Taşı', rarity: 'Efsanevi', color: '#ef5350', short: 'Can Çal / +Can', desc: 'Keşişe +%45 Max Can, vuruşta can çalma ve +%18 Hasar.', dmgAdd: 0.18, vamp: true },
    { id: 'storm_charm', tag: 'Kıvılcım', name: 'Gök Kıvılcımı', rarity: 'Efsanevi', color: '#f5c969', short: 'Şimşek Zinciri', desc: 'Vuruşlarda %30 ihtimalle yakındaki 2 düşmana şimşek sektirir.', chainChance: 0.30 }
  ];

export const ENEMY_DEFS = {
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

export const SYNERGY_DEFS = [
    { name: 'Ayaz Salvosu', pair: 'Okçu + Şaman', desc: 'Yakındaki Şaman, okların hedefi %24 yavaşlatmasını sağlar.' },
    { name: 'Şaman Aurası', pair: 'Ruh Şamanı + Yakın Birimler', desc: 'Menzilindeki tüm birimlere ek hasar ve hız verir (artık diğer bonusların üzerine eklenir!); Keşişleri iyileştirir.' },
    { name: 'Alevli Ok', pair: 'Okçu + Alev Büyücüsü', desc: 'Oklar düşmanı yakar ve Okçu hasarını +%25 artırır.' },
    { name: 'Alev Şoku', pair: 'Keşiş + Alev Büyücüsü', desc: 'Keşiş vuruşları yakındaki düşmanlara alan şoku vurur.' },
    { name: 'Yıldız Uyumu', pair: 'Gök Kahini + Ruh Şamanı', desc: 'Gök Kahini hasarını +%22 artırır.' },
    { name: 'Rüzgar Kesişi', pair: 'Ejderha + Okçu', desc: 'Okçu +%18 saldırı hızı, Ejderha +%15 kritik şansı kazanır.' },
    { name: 'Göksel Ejder Mührü', pair: 'Ejderha + Gök Kahini', desc: 'İki birimin de saldırı hasarını +%18 artırır.' },
    { name: 'Kalkan Duvarı', pair: 'Keşiş + Keşiş', desc: 'Yan yana duran Keşişler %15 daha az hasar alır.' }
  ];

export const TALENT_DEFS = [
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

export const ACH_DEFS = [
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

export const DAILY_QUEST_POOL = [
    { id: 'dq_kills', name: 'Gölge Avı', desc: 'Toplam 120 düşman yok et', target: 120, stat: 'kills', reward: 45 },
    { id: 'dq_fuse', name: 'Mistik Simya', desc: 'Bugün 1 kez Mistik Füzyon yap', target: 1, stat: 'fusions', reward: 40 },
    { id: 'dq_ult', name: 'Ejderha Gazabı', desc: 'Bugün 2 kez Yeşim Ejderha Ultisi kullan', target: 2, stat: 'ults', reward: 45 },
    { id: 'dq_boss', name: 'General Avcısı', desc: 'Bugün 3 Boss yok et', target: 3, stat: 'bosses', reward: 55 },
    { id: 'dq_win', name: 'Tapınak Muhafızı', desc: 'Bugün herhangi bir bölgeyi tamamla', target: 1, stat: 'wins', reward: 50 },
    { id: 'dq_master', name: 'Usta Meydan Okuması', desc: 'Usta veya Kabus zorlukta 1 bölge geç', target: 1, stat: 'hardWins', reward: 70 }
  ];

export function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

export function getDailyQuestsForDate(dateKey) {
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



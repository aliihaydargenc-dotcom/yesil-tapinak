/** Authored teaching beats. Existing later-region generators remain intact. */
const group=(t,n,gap=1)=>({t,n,gap});
export const SLICE_WAVES = [
 ['İlk savunma: yol kıvrımına okçu yerleştir',group('wolf',6,1.15)],
 ['Zırh: keşişle tut, büyüyle kır',group('wolf',6,.9),group('terracotta',3,1.6)],
 ['Kalabalık: alev alanını dene',group('imp',7,.7),group('wolf',6,.8)],
 ['Şifacıyı önce hedefle',group('terracotta',5,1.1),group('healer',2,1.5),group('wolf',5,.7)],
 ['Gökyüzü: uçanlara menzil kur',group('sky_crane',5,1),group('wolf',8,.65)],
 ['Ayaz salvosu: okçu ve şamanı yaklaştır',group('wolf',12,.5),group('assassin',4,1)],
 ['Taş zırh: destek ile zırh del',group('stone_golem',3,2),group('terracotta',6,1)],
 ['Ruh kalkanı: fiziksel okları hazırla',group('spirit_warden',5,1.2),group('imp',8,.7)],
 ['İki hat: kara ve hava',group('sky_crane',5,.8),group('terracotta',7,.9),group('healer',2,1.2)],
 ['Öncü Oni: komutan yıldırımını sakla',group('wolf',6,.7),group('boss_mini',1,2),group('assassin',4,1)],
 ['Hız baskısı: öndeki kıvrımı güçlendir',group('assassin',9,.7),group('wolf',12,.5)],
 ['İyileşme hattını kes',group('stone_golem',3,1.7),group('healer',4,1),group('imp',9,.6)],
 ['Kanatlar: hedef önceliğini değiştir',group('sky_crane',11,.7),group('spirit_warden',4,1)],
 ['Yeşim zırhı: büyü ve ok birlikte',group('terracotta',12,.8),group('healer',3,1.3),group('wolf',8,.5)],
 ['Ejderha: iki hattı birleştir',group('stone_golem',4,1.6),group('assassin',8,.7),group('sky_crane',5,.8)],
 ['Uzun kuşatma: ekonomi ve yükseltme',group('imp',15,.5),group('spirit_warden',6,1),group('healer',3,1.2)],
 ['Kanatlı akın: küresel menzil',group('sky_crane',14,.6),group('wolf',14,.45)],
 ['Demir yürüyüş: zırh kıran hat',group('stone_golem',6,1.7),group('terracotta',12,.8),group('assassin',6,.7)],
 ['Son hazırlık: bütün karşı stratejiler',group('spirit_warden',6,1),group('healer',4,1.1),group('sky_crane',8,.7),group('imp',12,.5)],
 ['Tapınağın sınavı: Kızıl General',group('terracotta',8,.9),group('healer',3,1.4),group('boss_final',1,2.2),group('sky_crane',8,.7),group('assassin',8,.7)]
].map(([lesson,...groups])=>({lesson,groups}));
export function createSeededRandom(seed=61723) {
 let value=seed>>>0;
 const next=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
 next.state=()=>value;
 return next;
}

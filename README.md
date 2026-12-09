# Yeşim Tapınak Geçidi V10

Altı bölge, üç zorluk, günlük görevler, efsanevi eşyalar ve sonsuz mod içeren Türkçe kule savunma oyunu.

## Çalıştırma

Node.js 24 önerilir. Kurulum ve yerel sunucu için:

```sh
npm ci
npm run dev
```

Oyun 3000 numaralı portta çalışır. Dağıtım çıktısı için `npm run build`, çıktıyı yerel doğrulamak için `npm run preview` çalıştırın. Vercel önizlemesi için de aynı derleme komutu kullanılır ve çıktı `dist/` dizinindedir.

## Oynanış

Kart seçip uygun kaideye dokunun. Birime dokunarak yükseltin, hedef önceliğini seçin veya sürükleyerek taşıyın.

- 1–6 birim seçer
- Q yıldırım, W buzul fırtınası, E ejderha ultisi
- F oyun hızını değiştirir
- P duraklatır ve devam ettirir
- Boşluk uygun durumda dalgayı başlatır, aktif dalgada duraklatır
- Esc seçimi ve açık bilgileri kapatır

Yakın Şaman ve Okçu, Ayaz Salvosu ile düşmanları yavaşlatır. Üçüncü bölge ve sonrasında, beşinci dalgadan başlayarak Toprak Muhafızları Yeşim Zırhı taşır. İlk iki fiziksel vuruşu zayıflatan bu zırhı büyü ve zırh kıran birimler kaldırabilir.

## Savaş animasyonu

[Defense Legend 5](https://play.google.com/store/apps/details?id=com.Gcenter.DefenseLegend.TowerDefense.TD.survivor.V5) ve [Pro](https://play.google.com/store/apps/details?id=com.Gcenter.DefenseLegend.TowerDefense.TD.survivor.V5.Pro) mağaza sayfaları, araziye göre taktik değiştirme, savunma birimi yerleştirme ve düşman dalgalarını karşılama döngüsü için referans alındı. Tapınak’ın altı bölgesinde hazırlık rotasındaki oklar dalganın yönünü gösterir.

| Hareket | Gövde ve efekt |
| --- | --- |
| Keşiş ve Kılıç Ustası | Omuzlar hazırlanır, gövde hedefe yüklenir. Temas anında kesme yayı veya delici dalga çıkar. |
| Okçu | Yay çekilirken kollar ve gövde geriye yüklenir. Bırakışta ok çıkar, hasar hedefe vardığında işlenir. |
| Alev Büyücüsü, Şaman ve Gök Kahini | Kollar büyüyü toplar. Bırakışta mühür, mermi ya da gökten vuruş başlar. |
| Düşman | Yürüyüş, yakın saldırı, yetenek ve yenilme pozları ayrı ilerler. Darbede gövde tepki verir. Savurma tetiklenince görüntü yol üzerinde yeni konuma kayar. |

Saldırı klibinin %53'ü temas ve bırakış anıdır. Oyun hızı animasyon ve temas için aynı simülasyon saatini kullanır. Menzil dışına çıkan veya yenilen hedef, bırakış anında aynı hedefleme kurallarıyla değiştirilir.

## Kayıtlar

Önceki sürümlerle aynı `ytg_v4_meta` ve `ytg_v7_run` anahtarları kullanılır. Aynı site adresinde ve tarayıcıda eski ilerleme okunur. Kayıt dalga sınırlarında alınır. Devam eden dalgada çıkılırsa son dalga başlangıcına dönülür. Vercel önizleme adresinin tarayıcı depolaması canlı site adresinden ayrıdır.

## Mimari ve varlıklar

- Phaser 4.2.1, TypeScript ve Vite. Phaser sahnesi sabit 60 Hz simülasyonu çalıştırır. Savaş mantığı ve kayıt şeması mevcut ES modüllerinde bulunur.
- Sahne katmanları arazi, hareketli yüzey, atmosfer, taktik işaretleri, gölge, savaş efektleri, karakterler ve can barları için ayrıdır.
- Altı orijinal harita zemini korunur. Haritalar orijinal çizimlerden 2× dokulara yükseltilmiştir. Su ve lav vurguları resimlerden çıkarılarak ayrı dokuya alınmıştır. Sis, ışık ve yapraklar ayrı geçişte işlenir.
- WebGL'de her karakterin mevcut yüksek çözünürlüklü çizimi, baş, gövde, iki kol ve iki bacak kemiğine ağırlıklarla bağlanan bir Phaser `Mesh2D` üzerinde çizilir. Bekleme, yürüme, saldırı, yetenek ve yenilme pozları simülasyon zamanından her kare yeniden hesaplanır. Karakter türleri farklı hareket profillerine sahiptir. Hazır atlas kareleri Canvas geri dönüşü için korunur.
- Karakterler dört atlas sayfasından, efektler ayrı savaş atlasından çizilir. Görsel nesneler havuzlanır. Sahne cihazın piksel yoğunluğuna göre, en fazla 2× çözünürlükte çizilir. Kare süresi yükseldiğinde efekt ve atmosfer yoğunluğu düşer. Phaser Canvas geri dönüşü desteklenir.

Phaser'ın yayın paketindeki beceriler ve `phaserjs/phaser` deposundaki çekirdek beceri incelendi. Yükleyici, katman, atlas ve `Mesh2D` API'leri 4.2.1 kaynak kodu ve tipleriyle doğrulandı. `phaserjs/examples` atlas örneğinin kodu referans alındı. DragonBonesJS Phaser adaptörünün belgelenen uyumluluğu Phaser 3.12+ olduğu için çalışma zamanı ağı Phaser 4'ün kendi API'siyle kuruldu. Kaynak çizimler tek parça olduğundan ağın deformasyonu örtüşen uzuvları ve aksesuarları birbirinden ayıramaz; katmanlı kaynak çizimler elde edildiğinde bağımsız parçalara geçilebilir.

Atlası ve yüzey dokularını yeniden üretmek için Python ve Pillow 13 ile `python tools/build-art.py` çalıştırın. Derleme, depodaki hazır çıktıları kullanır. Yeni dış kaynaklı görsel veya ses dosyası eklenmedi. Türetilmiş atlas ve yüzey dokuları mevcut sanatın haklarına tabidir. Eski sanat ve MP3 dosyalarının lisans kökeni depoda belgelenmemiştir. Foley katmanı kodla üretilir. Phaser MIT lisanslıdır.

## Doğrulama

```sh
npm test
npm run build
npm run preview
```

Önizleme çalışırken ikinci bir terminalden:

```sh
SOFTWARE_GPU=1 npm run test:browser
CANVAS_FALLBACK=1 npm run test:browser
SOFTWARE_GPU=1 BENCHMARK=1 npm run test:browser
SOFTWARE_GPU=1 RECORD=1 npm run test:browser
```

Playwright Chromium kurulumu için `npx playwright install chromium` kullanın. Mevcut Chromium için `CHROMIUM_PATH` verilebilir. Video kaydı FFmpeg gerektirir. Ekran görüntüleri, video ve ham performans örnekleri `test-results/` dizinine yazılır. Görsel karşılaştırma kontrollü Chromium ekran görüntülerini kullanır. `UPDATE_VISUALS=1` yalnızca incelenmiş yeni referans görüntüleri kaydetmek için kullanılır.

Performans örneklemesi savaş sırasında yapılır ve video kaydından ayrı çalışır. Bellek metriği Chromium'un JavaScript heap ve backing storage ölçümüdür. SwiftShader ölçümleri fiziksel cihaz performansını temsil etmez.

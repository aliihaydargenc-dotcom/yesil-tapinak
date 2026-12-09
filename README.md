# Yeşim Tapınak Geçidi V11 · Geliştirme Önizlemesi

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

## Kayıtlar

Önceki sürümlerle aynı `ytg_v4_meta` ve `ytg_v7_run` anahtarları kullanılır. Aynı site adresinde ve tarayıcıda eski ilerleme okunur. Kayıt dalga sınırlarında alınır. Devam eden dalgada çıkılırsa son dalga başlangıcına dönülür. Vercel önizleme adresinin tarayıcı depolaması canlı site adresinden ayrıdır.

## Mimari ve varlıklar

## V11 sanat ve önizleme

Gerçek Flare izometrik sprite/tileset varlıkları, kaynak animasyon kareleri, katmanlı ekipmanlar ve lisanslı savaş efektleri kullanılır. İlk harita dokulu orman, taş rota/platformlar ve tapınak geçidiyle yeniden oluşturuldu. Geometrik prototip sanat seti nihai varlık değildir. Motor Phaser 4.2.1 olarak korunmuştur.

Sanat: CC BY-SA 3.0, Clint Bellanger ve Flare katkıcıları. Kaynaklar, değişiklikler ve ticari kullanım koşulları [ASSET_LICENSES.md](ASSET_LICENSES.md), dağıtılan lisanslar `public-v11/licenses/` içindedir. Flare motor kodu kullanılmaz. Bilinmeyen eski varlıklar `public/` altında karantinadadır; Vite yalnızca `public-v11/` sunar.

`python tools/build-licensed-art.py FLARE_CHECKOUT` ve `python tools/pack-licensed-effects.py FLARE_CHECKOUT` atlasları yeniden üretir. Kaynak revizyonu `artifacts/flare-source-revision.txt`; hashler `ASSET_MANIFEST.json`. Eski `tools/build-v11-art.py` yalnızca reddedilen prototipin kaydıdır; nihai varlıkların üstüne çalıştırmayın.

Kritik kontroller: `npm test`, `npm run build`, `node tests/v11-ui.cjs`, `node tests/v11-campaign.cjs`. Chromium için `CHROMIUM_PATH`; browser testleri için README'nin önceki sürümü Git geçmişindedir. Kayıt anahtarları korunur. Fiziksel cihazda 60 FPS henüz doğrulanmadı.

Canlı sürüm değişmez; yalnızca feature/v11-tower-defense-overhaul dalı ve Draft PR #3 kullanılır. Son durum [docs/V11_HANDOFF.md](docs/V11_HANDOFF.md).

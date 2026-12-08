# Yeşim Tapınak Geçidi

Altı bölge, bölge tehlikeleri, üç zorluk, günlük görevler, efsanevi eşyalar ve sonsuz mod içeren Türkçe kule savunma oyunu.

## Çalıştırma

Proje dizininde `python -m http.server 8000` çalıştır ve `http://localhost:8000` adresini aç.

## Kontroller

Kart seçip kaideye dokun. Birime dokunarak yükselt, hedef önceliğini seç veya sürükleyerek taşı.

- 1–6 birim seçer
- Q yıldırım, W buzul fırtınası, E ejderha ultisi
- F oyun hızını değiştirir
- P duraklatır ve devam ettirir
- Boşluk uygun durumda dalgayı başlatır, aktif dalgada duraklatır
- Esc seçimi ve açık bilgileri kapatır

## V7 revizyonu

Gönderilen V7 sürümü temel alınmıştır. Hedef seçimi, menzil önizlemesi, canlı istatistikler, zorluklar ve bölge mekanikleri bu sürümde bulunur.

Bu revizyonda boss önceliği, mevcut savaşa dönüş, arka planda otomatik duraklatma ve kayıt doğrulama eklendi. Ganimet seçenekleri kayda alındı. Sonsuz modda ödüllerin tekrarlanması ve can onarımıyla hasarsız savunma başarımı alınması düzeltildi.

Kayıt dalga sınırlarında alınır. Devam eden dalgada çıkılırsa son dalga başlangıcına dönülür. İlerleme aynı site adresinde ve tarayıcıda saklanır.

## Doğrulama

`node tests/regression.cjs`

Kayıt doğrulama, dalga başına dönüş, ganimetin korunması, artımlı Yeşim ödülleri, boss hedefleme ve menüden mevcut savaşa dönüş kontrollerini çalıştırır.

## V8 — Altyapı temeli (geliştirme dalı)

Bu aşamada mevcut Canvas 2D motoru, oyun kuralları, kayıt anahtarları ve varlıklar korunur. Harici paket veya derleme adımı gerekmez.

- `index.html`: HTML arayüzü
- `src/game.css`: arayüz stilleri
- `src/assets.mjs`: görsel ve ses varlık haritası
- `src/game-data.mjs`: bölge, birim, düşman, eşya, zorluk ve günlük görev tanımları
- `src/renderer.mjs`: açık bağımlılıklarla bağımsız Canvas çizim modülü
- `src/game.mjs`: oyun simülasyonu, ses, kayıt, arayüz ve giriş orkestrasyonu

Node.js 18+ ile `npm test` komutu sözdizimi, mevcut regresyonlar, varlık yolları ve sahte Canvas bağlamıyla renderer bağlantı testini çalıştırır. Gerçek tarayıcı görsel karşılaştırması ve FPS ölçümü bu testin kapsamında değildir.

V8 ikinci aşama: sabit 60 Hz simülasyon adımı, bağımsız savaş matematiği, ön plan can barları, sınırlı savaş metni, 24 ses kanalı üst sınırı ve ses düğümü temizliği. Canvas 2D ve mevcut varlıklar korunur. Sabit adım 60 FPS garantisi değildir.

GitHub Actions ayrıca Chromium'da 390×844 ve 1366×900 ekranlarda açılış, birim yerleştirme, dalga, duraklatma ve dalga sınırı kaydını test eder. Tarayıcı testinin Playwright bağımlılığı yalnız CI için kurulur; oyun çalışma zamanı bağımlılıksızdır.

## V9 önizleme (production dışı)
WebGL2 harita dokusu ve tek draw-call ortam parçacıkları, Canvas2D taktik çizimleriyle birlikte çalışır. GPU bağlamı kaybolursa otomatik Canvas2D geri dönüşü yapılır. `?renderer=canvas` zorunlu geri dönüş; `?debug=1` sınırlı örneklemli FPS/p95 göstergesi. Yeni düşman yürüyüş deformasyonu ve mevcut örneklerden hazırlanan skill ses katmanları. Gerçek cihaz performansı, ses kalitesi ve yeni sprite sheet üretimi doğrulanmış değildir. Headless Chromium SwiftShader testi donanım GPU ölçümü değildir.

Yazılımsal GPU (SwiftShader/llvmpipe/softpipe) algılandığında varsayılan olarak Canvas seçilir. `?renderer=webgl` tanılama amaçlı zorunlu WebGL yoludur; gerçek cihazda GPU hızlandırması veya 60 FPS doğrulanmış değildir.

### V9.1 canlı sahne önizlemesi
İlk bölgedeki gerçek harita çiziminden hareketli su shader'ı, Canvas su çizgileri ve fener ışıkları. Mevcut saydam sprite'lardan runtime 6 kareli idle/walk/attack atlasları (yeni elle çizilmiş kareler değil). Görsel şerit ofsetleri simülasyon konumunu değiştirmez. Termal Şok kombinasyonu: yanma + yavaşlama/donma ile doğrudan birim hasarına sınırlı bonus; 1,5 sn bekleme. Aktif yetenekte müzik kısa süreli kısılır. Fiziksel cihaz ve işitsel kalite doğrulaması hâlâ gerekli.

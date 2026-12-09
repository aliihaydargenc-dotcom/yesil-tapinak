# YEŞİL TAPINAK V11 — CODEX × REA MASTER EXECUTION BRIEF

## 0. Görev ve sınırlar

Repo: https://github.com/aliihaydargenc-dotcom/yesil-tapinak
Canlı: https://yesil-tapinak.vercel.app/
Referanslar:
- https://play.google.com/store/apps/details?id=com.Gcenter.DefenseLegend.TowerDefense.TD.survivor.V5
- https://play.google.com/store/apps/details?id=com.Gcenter.DefenseLegend.TowerDefense.TD.survivor.V5.Pro

Görevin yeni bir CSS teması yapmak değil: Yeşim Tapınak Geçidi'ni özgün sanat yönetimine sahip, mobil öncelikli, profesyonel ve akıcı fantastik tower defense deneyimine dönüştürmek. Defense Legend 5'in kamuya açık oyun görüntülerinden ve açıklamalarından stratejik yerleşim, okunabilirlik, komutan seçimi, geliştirme ve harita çeşitliliği için kalite hedefleri çıkar. Referansın kodunu, özel verilerini, APK'sını veya telifli varlıklarını çıkarma/kopyalama; kendi oyunumuza özgü mekanikler ve lisanslı varlıklar kullan. Oyun içi şiddet stilize, grafik olmayan düzeyde kalsın.

**Yayın kuralı:** main ve canlı sürüme dokunma. En güncel main SHA'yı kaydet; ayrı `feature/v11-tower-defense-overhaul` dalı/worktree kullan (mevcutsa üzerine yazmadan incele). Draft PR ve sadece Vercel Preview oluştur. Kullanıcı onayı olmadan merge veya production deploy yapma. Mevcut kullanıcı ilerlemesini, kayıt anahtarlarını ve geri dönüş yolunu koru. Ücretli servis/asset satın alma veya yeni ücretli API bağımlılığı oluşturma.

**Çalışma kuralı:** Bu belgeyi bir planlama isteği değil yürütme görevi olarak kabul et. Fazları bağımlılık sırasıyla uygula, sonuçları commit et; gerçek engeller dışında her fazda onay isteme. Tek başına ekran görüntüsü, mockup veya test geçişi başarı değildir. Gerçek oynanabilir preview teslim et. Tamamlanmamış işleri açıkça işaretle; test uydurma, başarısız testi silme, başarı iddiasında bulunma.

## 1. Doğrulanmış başlangıç noktası (9 Aralık 2026)

GitHub main üzerindeki README ve package.json: V10, Phaser 4.2.1, Vite, TypeScript, 60 Hz simülasyon, altı bölge, WebGL/Canvas fallback. Mesh2D animasyonları tek parça kaynak çizimlerinden türetilmiş; örtüşen uzuvlar ve aksesuarlar bağımsız hareket edemiyor. Yeni dış sanat/ses varlığı eklenmemiş. Eski sanat/MP3 lisans kökeni README'de belgelenmemiş. `src/game.mjs` ses, oyun durumu ve UI ile ilişkili mantık içeriyor; `src/engine/battle-scene.ts` render tarafının girişlerinden biri. `tests/regression.cjs` VM/DOM stub ile iş mantığı çalıştırıyor; `tests/browser.cjs` gerçek Chromium, sabit RNG, PNG karşılaştırma ve legacy save fixture içeriyor. Bu inceleme tam depo ve canlı runtime denetimi değildir; Codex mevcut HEAD'de doğrulasın.

Kaynaklar: repo `/blob/main/README.md`, `/blob/main/package.json`, `/blob/main/src/game.mjs`, `/blob/main/tests/browser.cjs`, `/blob/main/tests/regression.cjs`. Mevcut kayıt anahtarları `ytg_v4_meta` ve `ytg_v7_run`.

## 2. Araçları göreve bağla

- **Superpowers:** brainstorming yerine ölçülebilir tasarım kararı, worktree, TDD, sistematik debugging, verification-before-completion. Yerel kurulumunu keşfet; belgelenmemiş komut uydurma.
- **REA:** https://github.com/morluto/rea — reverse engineering/uygulama analizi aracı; yalnızca kendi yetkili Yeşil Tapınak kodu ve kendi derleme çıktılarımız üzerinde kullan. Önce `rea --help`, `rea doctor --json`; varsa `rea analyze-javascript-application --help` ile sürümün gerçek komut ve parametrelerini doğrula. Kurulu sürüm destekliyorsa kaynak ve dist analizini yap, modül bağımlılığı, DOM bağları, yinelenen kod, bundle ve davranış izlerini çıkar. Ham çıktıları `artifacts/rea/` altında sakla (gizli veri içermesin). REA'yı referans APK'sını çözmek, özel varlık çıkarmak veya erişim kontrolü aşmak için kullanma. REA hazır değilse engeli ve gerçek statik inceleme alternatifini kaydet; analiz yapılmış gibi davranma.
- **Context7:** Phaser 4.2.1, Vite, TypeScript sürüm uyumlu API ve örnekleri doğrula; Phaser 3 örneklerini 4 ile otomatik uyumlu varsayma. Gerekirse kurulu paketin tipleri ve kaynak koduna bak.
- **Playwright:** var olan tarayıcı senaryolarını genişlet; input, screenshot, video, performans, save migration. Yazılım GPU ile fiziksel telefon ölçümlerini ayır.
- **UI/UX Pro Max / OpenAI Skills:** mevcutsa mobil okunabilirlik, tasarım sistemi ve oyun geliştirme skill'lerini seçerek kullan. Skill/eklenti yüklemelerini doğrulamadan mevcut sayma; erişim yoksa çalışmayı sürdür ve not et.

## 3. Faz A — baseline / forensic audit

1. Git status, HEAD, branch, bağımlılık ve asset envanteri; mevcut package scripts ve engine yapısı. `npm ci`, `npm test`, `npm run build`. Mevcut browser testlerini mümkünse WebGL ve Canvas ile çalıştır. Çıktı ve varsa baseline başarısızlıklarını kaydet.
2. Başlangıç ekranı, bölüm seçimi, savaş başlangıcı, yoğun dalga, boss, kule seçimi, geliştirme, ayarlar, sonuç ekranı; desktop ve 390×844, 360×800 mobil görüntü/video. Landscape 844×390 da test et. Tarayıcı viewport/cihaz emülasyonu gerçek cihaz testi değildir.
3. REA ve kaynak incelemesini birleştir; bağımlılık haritası, input/render/UI/simülasyon/save/audio sorumlulukları ve hot path'ler. Büyük fonksiyonları ölçmeden yeniden yazma. Hataları `evidence → root cause → fix → verification` matrisiyle kaydet.
4. Resmî mağaza görselleri ve erişilebilir tanıtım videolarına göre referans davranış matrisi: yerleşim, seçili kule paneli, upgrade akışı, kamera, düşman tanınabilirliği, HUD, komutan ve harita ilerleyişi. Gözlemlenmiş özellikleri tasarım varsayımlarından ayır. Referans oyunla birebir klon hedefleme.
5. `docs/V11_BASELINE.md`, `docs/V11_REFERENCE_MATRIX.md`, `docs/V11_ARCHITECTURE.md` yaz. Motor kararı: Phaser 4'ü varsayılan olarak koru. Ancak küçük bir aynı sahne prototipi ile performans/görsel kalite açısından açık yetersizlik ispatlanırsa alternatif öner. Motor değişikliği kullanıcı onayı olmadan main'e yansıtılmaz; mümkünse ayrı spike dalı.

## 4. Faz B — sanat yönü ve tek haritalık vertical slice

İlk hedef bir tam oynanabilir bölüm. Yeşim/orman/antik tapınak temasına özgü renk ve siluet dili. Savaş alanının görünürlüğü en üst öncelik.

- Katmanlı arazi: belirgin yürüyüş rotası, yapısal engeller, okunur kule platformları, dekorun oyun alanına taşmaması; izometrik hissi olan tutarlı kamera/projeksiyon. Dekor ve gölgeler karakteri yutmasın. Ölçek ve ışık yönü her assette tutarlı olsun.
- Özgün karakterler: gerçek çok kareli sprite animasyonu veya bağımsız uzuvlara sahip rig; idle, yürüyüş, saldırı, yetenek, düşme animasyonları. Mevcut tek parça deformasyonunu tek başına kalite yükseltmesi sayma. Kuleler üç gelişim seviyesinde görünür değişim göstersin; düşmanlar şekil, ölçek, hareket ve işlevle ayrışsın. Renk tek ayırıcı olmasın.
- Lisanslı kaynak araştır: https://kenney.nl/assets, https://quaternius.com/, https://opengameart.org/content/tower-defense-assets-isometric. Her paketin tekil lisansını doğrula; bir paket CC0 diye bütün sitenin CC0 olduğunu varsayma. Görsel tutarlılık için uygun kaynak seç; 3D asset gerekirse lisanslı çevrimdışı Blender ile özgün 2D sprite atlasına render edilebilir. Blender yoksa mevcut araçlarla özgün çizim/atlas. `ASSET_LICENSES.md`: kaynak URL, yazar, lisans, hash, değişiklik, attribution. Kaynağı belirsiz eski varlıkları yayın önizlemesinde güvenilir alternatifle değiştir veya karantinaya al; kayıt verisini silme.
- Combat feedback: kısa, ölçekli ve sınırlı efektler; sadece anlamlı vuruş tepkisi; düşük ayarda parçacık azalt. Hasar yazıları varsayılan kapalı, aç/kapat ayarı kalıcı. Kritik/boss/skill için ayarlanabilir ayrı seçenek ancak HUD kalabalığına izin verme. Normal düşman üstünde sürekli isim yok. Can barı görünür ve küçük; boss barı sabit üst HUD'da savaş alanını örtmesin.
- Ses: müzik, ambience, kule, yetenek, UI ayrı miks; kullanıcı hareketi sonrası AudioContext resume; eşzamanlı ses sınırı; orijinal/lisanslı sesler, ses kapatma ve volume ayarları. Mute ve yeniden yükleme testleri. Tiz/robotik sentezi varsayılan ses olarak bırakma.

Vertical slice için hedef: 1 tamamlanmış harita, 5 özgün işlevli kule (tek hedef, alan, yavaşlatma, destek, zırh karşıtı), 8 düşman arketipi, 1 kontrol edilebilir/aktif yetenekli komutan, 20 tasarlanmış dalga (mini boss + final boss). Bunlar önerilen minimum tasarım hedefleridir; mevcut daha geniş içerik silinmez. Her dalga yalnızca sayı/HP artırmak yerine karşı strateji öğretir. En az iki uygulanabilir savunma kombinasyonu gösteren seed'li dengeleme testleri; anlaşılır tutorial, net kaybetme/kazanma koşulları.

## 5. Faz C — UI/UX ve mobil kontrol

- Ana menü: devam et, sefer, geliştirmeler, ayarlar; kampanya ilerlemesi ve bölüm seçimi ayrı. Savaş sırasında gereksiz menüler kaldırılmalı.
- Savaş ekranı: üstte küçük kaynak/can/dalga/tempo/duraklat; alt kısımda kompakt kule kartları ve komutan yeteneği. Seçili kule için kapatılabilir bağlamsal panel; menzil önizlemesi, fiyat, hedefleme, upgrade, satış ve net geri bildirim. Kule yerleştirme iptal edilebilir; yanlış dokunma kaynak harcamamalı.
- Mobil: 44 CSS px hedef dokunma boyutu (mümkün olduğunda); güvenli alanlar, orientation, ekran okuyucuyla temel menü/ayar erişimi. Modal focus/escape, arka plan scroll kilidi; ses ve hasar ayarı ayrı. Kule paneli açıldığında savaş alanı kritik noktaları kapatılmasın; boss yazısı karakterin üstüne binmesin. 360×800, 390×844, 844×390, 1366×900'da yatay taşma yok.
- Arayüz testleri screenshot + insan tarafından gözden geçirilebilir yan yana karşılaştırma. Görsel test baseline'ını yeni tasarıma geçirmek ancak fark raporu ve gözden geçirme sonrası; karşılaştırma eşiğini hatayı saklamak için gevşetme.

## 6. Faz D — altyapı ve içerik genişletme

Vertical slice çalışırsa aynı sanat diliyle altı bölgeye uygula. Farklı rotalar, platform kombinasyonları ve bölgesel mekanikler; her harita yeni taktik talep etsin. Mevcut modlar, eşyalar, günlük görevler ve üç zorluk korunmalı veya açık uyumluluk/migration ile eşdeğeri sunulmalı.

Simülasyonu render/DOM/audio'dan ölçülü şekilde ayır; veri odaklı `TowerDef`, `EnemyDef`, `WaveDef`, `MapDef` şemaları, deterministic RNG/seed, sabit timestep, event kanalı. Object pool, texture atlas, görünmeyen nesne culling, kontrollü particle budget. Kule hedefleme için gerekiyorsa spatial grid; önce profille. Sahne geçişlerinde listener/audio/texture temizliği. Bir karedeki simülasyon catch-up sınırı ve pause/resume tutarlılığı. UI'yi her kare yeniden kurma; event-driven güncelleme. Kaydetme sürümünü doğrula, geçersiz veride güvenli fallback, yedek ve idempotent migration. Güncel browser fixture'larını koru.

## 7. Faz E — doğrulama, performans ve teslim kriterleri

Her hedef için ölçüm ve gerçek delil:
- `npm ci`, `npm test`, `npm run build`, typecheck ve Playwright; varsa önceki testlerin tamamı. README'deki `SOFTWARE_GPU=1`, `CANVAS_FALLBACK=1`, `BENCHMARK=1`, `RECORD=1` seçeneklerini mevcut test koduna göre uygula. Preview build'i test et.
- 20 dalgayı oyun akışından oyna: yerleştirme, yükseltme, hedef seçimi, pause, hız, ses/hasar ayarı, kayıt, restart, zafer, yenilgi, boss, bölüm seçimi. Seed'li simülasyon testleriyle tekrarlanabilir ekonomi ve dalga davranışı. İki stratejinin oynanabilirliği; gerçek gameplay videosu.
- 0 uncaught page error, 0 eksik asset/404, 0 kritik save kaybı, 0 kritik HUD/input hatası. Ağ kesintisinde mümkün olan mevcut local/offline özellikleri koru. Harici CDN zorunluluğu ekleme.
- Performans hedefi: 60 FPS hedef, p95 frame time ≤16.7ms hedeflenen fiziksel cihazda normal yük; yoğun dalga için en az 30 FPS (p95 ≤33.3ms hedef). Bunlar garanti değil kabul hedefleri. Cihaz/GPU/browser/DPR, düşman ve kule sayısı, ısınma, örnek sayısı, p50/p95/p99 ve uzun kare oranını raporla. Software GPU sonucu fiziksel cihaz başarısı sayılmaz. Gerçek telefon yoksa `NOT TESTED`; emülasyon ayrı sütun. 10 tekrar/sahne geçişinde bellek/listener birikimini ölç; başlangıç ve son ölçümü, GC koşullarını açıkla.
- Görsel teslim: başlangıç, bölüm seçimi, ilk dalga, yoğun savaş, boss, kule paneli, ayarlar, sonuç ekranı — mobil + desktop; 60–90 saniye gerçek oyun videosu (montaj değil). Önce/sonra görüntüleri, ölçümler, lisans tablosu. Görsel kalite için sayısal otomatik test tek başına yeterli değil; insan incelemesi için açık delil sun.
- `docs/V11_TEST_REPORT.md`, `docs/V11_CHANGELOG.md`, `docs/V11_KNOWN_ISSUES.md`, `ASSET_LICENSES.md`, `docs/V11_ROLLBACK.md`, REA raporu, screenshot/video linkleri, ham benchmark JSON. Her kriter PASS/FAIL/NOT TESTED ve delil bağlantısı. Geçmeyen kritik testler varsa preview'ı incelemeye hazır değil diye belirt.
- Küçük, mantıksal commit'ler. Draft PR'da özet, branch, HEAD, test komutları, ölçümler, önizleme URL'si, sınırlamalar, rollback. Production URL'sine deploy etme. Kullanıcı önce oynayıp onaylayacak.

## 8. Codex için son talimat

Çalışmayı burada bırakıp sadece roadmap yazma. Önce baseline'ı kaydet, ardından fazları kodla ve gerçek bir oynanabilir preview çıkar. Kota/ortam/erişim engeli oluşursa tamamlanan kodu ayrı dalda koru, `docs/V11_HANDOFF.md` içinde son commit, çalışan/çalışmayan testler, kesin sonraki adımlar ve engeli yaz. Uydurma başarı raporu verme. Mevcut oyunun canlı adresini ve kullanıcı kayıtlarını koru.

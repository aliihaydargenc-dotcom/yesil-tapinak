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

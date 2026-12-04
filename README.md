# Yeşim Tapınak Geçidi — VIII: Kadim Sınırlar

Türkçe, bağımlılıksız Canvas 2D kule savunması. 11 bölge, 8 savunmacı, 3 zorluk, 4 rün, eşya/füzyon, günlük görevler ve sonsuz mod.

## Çalıştırma

`python -m http.server 8000` → `http://localhost:8000`. Statik Vercel projesi, derleme gerektirmez.

## Kontroller
- Kart seçip uygun boş kaideye dokun; birime dokunarak seviye, uzmanlık, hedef önceliği, rün ve eşyayı yönet.
- 1–8: birim seç; Q: hedefli yıldırım; W: 120 altın karşılığında Buzul (24 sn bekleme); E: Ejder çağrısı.
- Düşmana dokun: 6 sn komuta işareti (+%25 alınan hasar; menzildeki dostların önceliği), 12 sn bekleme.
- Dalga düğmesi veya Space: sonraki dalga. Otomatik dalga kaldırıldı; aktif dalgalar üst üste başlamaz.
- F: 1x / 1,5x hız; P: duraklat; Esc: panel/seçimi kapat.
- Ana menü → Ayarlar: sekiz karakterin istatistikleri/uzmanlıkları, rünler, düşmanlar, ses örnekleri ve görsel seçenekler.
- Hasar yazıları varsayılan kapalı. Boss barı oyun alanı dışında, düşman barları ayrı son çizim katmanında.
- V7 tarayıcı kayıt anahtarları korunur. Eski kaide kimlikleri yeni konumlarla eşlenir; kayıt dalga sınırlarında alınır.

## Bölge ekleri
7 Sisli Vinç Manastırı (uçan düşman hız bonusu), 8 Kumtaşı Ruh Kapısı (zırh), 9 Ayışığı Göl Tapınağı (suikastçı sıçraması), 10 Safir Şelale Köprüsü (akıntı), 11 Kayıp Ejder Hisarı (erken boss öfkesi). Her biri farklı yol ve kaideler.
Buz Muhafızı ve Mühür Avcısı, mevcut altı sınıfa eklenmiştir.

## Kaynak
- `index.html`: arayüz ve giriş
- `game.js`: veri tanımları, kayıt, savaş, girdi, Canvas
- `art.js`: özgün SVG harita ve karakterleri
- `audio.js`: özgün, geçici ses tamponları (filtrelenmiş gürültü/rezonans, seslendirme yok)
- `v8.css`: sade düzen ve duyarlı arayüz
- `assets/`: önceki sürüm varlıkları, varsayılan müzik korunur.

## Test
`node tests/regression.cjs`: kayıt, ganimet, ödül, hedefleme, bölge/pad geçişi, 11 haritanın ilk dalgası, hasar/efekt, rün ve yetenek bekleme süreleri, sonsuz dalga oluşumu ve otomatik ilerlememe.

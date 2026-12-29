# KamuHavuzu teknik denetimi — 29.12.2026

Bu rapor, depo kodu, GitHub Actions yapılandırması ve Cloudflare'da dağıtılmış Worker mimarisi üzerinde yapılan salt-okunur incelemenin kaydıdır. Statik testlerin başarılı olması tüm gerçek kullanıcı akışlarının hatasız olduğunu kanıtlamaz.

## Bulunan ve ana dala alınan düzeltmeler

1. **Aktif örgün eğitim şartı (PR #111 ve #113):** Genel “öğrenciyim” bilgisinden ayrı bir profil alanı eklendi. “Aktif örgün eğitim öğrencisi olarak kaydı bulunmamak”, “örgün öğretim öğrencisi olmamak” ve “örgün eğitim programına kayıtlı olmamak” gibi ifadeler tanınır. Bilgi belirtilmemişse ilan otomatik uygun sayılmaz.
2. **Service worker sözdizimi (PR #111):** Bildirim seçenekleri dizisindeki mevcut sözdizimi hatası düzeltildi.
3. **PWA cache (PR #112):** Cache sürümü v106'ya çıkarıldı.
4. **İlan tarama aralığı (PR #112):** Cron 7, 22, 37 ve 52. dakikalara alındı; hedef aralık 15 dakika.
5. **Yerel bağlantılar (PR #114):** Depodaki tüm HTML sayfalarının yerel `href` ve `src` bağlantıları CI'da taranıyor.
6. **Android TWA yapılandırması (PR #116):** Kurulum talimatlarındaki paket kimliği, `.well-known/assetlinks.json` içindeki `io.github.kamuhavuzu.twa` değeriyle eşitlendi. APK imza parmak izinin gerçekten eşleştiği ayrıca doğrulanmalı.
7. **KPSS tarayıcı testi rotası (PR #117):** Uçtan uca testte bulunmayan `/tercih/` adresi yerine gerçek `/tercih/simulasyon.html` sayfası kullanılıyor.

## Otomatik kontroller

- JavaScript dosyaları ve HTML içi JavaScript sözdizimi.
- CSS blok dengesi, PWA önbellek dosyaları ve sitemap dosyaları.
- Tüm HTML sayfalarında yerel bağlantılar.
- JSON ve webmanifest bütünlüğü (bu PR ile CI'a ekleniyor).
- Resmî alan adı sınıflandırma, ilan durumu ve aktif örgün eğitim eşleştirme testleri.
- Profil alanının okunması, saklanması ve hesap senkronuna dahil edilmesi.
- Android TWA paket kimliği ile Digital Asset Links eşleşmesi.
- KPSS simülasyonunda üç öğrenim düzeyi için gerçek tarayıcı testi.

Ana dalda 29.12.2026 tarihinde JavaScript/site CI ve GitHub Pages dağıtımı başarılı çalıştı. KPSS tarayıcı uçtan uca testi, son rota düzeltmesinden sonra ayrıca tetiklendi; sonucu tamamlanmadan başarılı kabul edilmemeli.

## Cloudflare / veri güvenliği incelemesi

- Hesap Worker kaynak kodunda PBKDF2 ile parola özeti, AES-GCM ile hesap tercih verisi şifreleme, oturum doğrulama ve istek sınırlandırma görüldü.
- Push Worker kaynak kodunda izinli origin kontrolü, abonelik doğrulaması, istek sınırlandırma ve analitik için IP'nin günlük değişen özetini kullanma görüldü.
- Dağıtılmış `kamuhavuzu-push` Worker'ında logs ve traces kapalı; `kamuhavuzu-hesap` Worker'ında logs açık, traces kapalı. Gizlilik ve maliyet etkisi değerlendirilmeden gözlem ayarları değiştirilmedi.
- Depodaki eski `cloudflare/istatistik-worker` prototipi için hesapta dağıtılmış aynı isimli Worker bulunamadı; canlı servis gibi değerlendirilmedi.

## Henüz uçtan uca doğrulanmayanlar

- Gerçek kullanıcı hesabıyla kayıt, giriş, parola sıfırlama, hesap silme ve cihazlar arası senkron.
- Gerçek cihazda Web Push izin ve teslimatı.
- APK'nın imza sertifikasının assetlinks dosyasındaki SHA-256 parmak iziyle eşleşmesi.
- Her ilanın eğitim, yaş, KPSS, ehliyet ve özel şartlarının resmî PDF/metinle tek tek karşılaştırılması.
- Lighthouse/Core Web Vitals, gerçek cihaz erişilebilirlik ve görsel regresyon testleri.
- Harici Worker'ların üretim API uçtan uca testleri.
- AdSense hesap/site onayı, KVKK/çerez onay altyapısı ve içerik kalite şartları. Reklam kodu bu nedenle etkinleştirilmedi.
- Instagram yayın sistemi bu denetim kapsamında değiştirilmedi.

## Yayın notu

PR #111, #112, #113, #114, #116 ve #117 ana dala birleştirildi. Son birleştirmelerin GitHub Pages dağıtımı ve CI sonuçları ayrıca takip edilmelidir. “Sitenin tamamı hatasız” sonucu, yukarıdaki uçtan uca doğrulamalar tamamlanmadan verilmemelidir.

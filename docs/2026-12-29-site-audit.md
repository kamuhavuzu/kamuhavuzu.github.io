# KamuHavuzu teknik denetimi — 29.12.2026

Bu rapor, depo içeriği ve GitHub Actions yapılandırması üzerinden yapılan statik incelemenin kaydıdır. Tarayıcıda gerçek kullanıcı hesabıyla uçtan uca test, harici Worker servislerinin kod incelemesi veya canlı trafik testi yapıldığı anlamına gelmez.

## Bulunan ve bu dalda ele alınan konular

1. **Aktif örgün eğitim şartı eşleştirmesi:** Bazı ilanlarda geçen “aktif örgün eğitim öğrencisi olarak kaydı bulunmamak” koşulu, genel “öğrenci” alanıyla güvenilir biçimde temsil edilmiyordu. Ayrı profil alanı, belirsiz durumda otomatik uygun saymama davranışı ve regresyon testi PR #111 ile ana dala alındı.
2. **Service worker sözdizimi:** Önceki `sw.js` sürümünde bildirim seçenekleri dizisinde hatalı bir virgül/özellik ayırımı vardı. PR #111 ile düzeltildi.
3. **PWA önbellek sürümü:** Service worker kabuğu değişikliklerinden sonra eski cache adının kalmaması için bu dalda sürüm v106'ya çıkarılıyor.
4. **İlan tarama aralığı:** `ilan-guncelle.yml` cron'u 7 ve 37. dakikalarda, yani 30 dakikada bir çalışıyordu. Bu dalda 7, 22, 37 ve 52. dakikalara alınarak 15 dakikalık aralık uygulanıyor.

## Kontrol kapsamı

- JavaScript dosyaları ve HTML içindeki satır içi JavaScript sözdizimi.
- CSS blok dengesi.
- Service worker önbellek dosyalarının varlığı.
- Sitemap adreslerinin depo dosyalarıyla eşleşmesi.
- Resmî alan adı sınıflandırma ve ilan durumu regresyon testleri.
- Aktif örgün eğitim şartı için örnek metin testleri.
- Profil alanının okunması, saklanması ve hesap senkron anahtarında tutulması.
- İlan tarama cron'u ve PWA cache sürümü.

## Bilinen sınırlar / henüz doğrulanmayanlar

- Hesap, push, istatistik ve ilan motoru Worker'larının canlı API davranışı bu depo CI testiyle doğrulanmaz.
- Gerçek kullanıcı hesabıyla kayıt, giriş, parola sıfırlama, hesap silme ve cihazlar arası senkron uçtan uca denenmedi.
- Android APK/TWA kurulumu ve gerçek cihaz bildirim izni/teslimatı bu kontrolde test edilmedi.
- Her ilanın eğitim/yaş/KPSS/ehliyet/özel şart metni kaynak belgesiyle tek tek karşılaştırılmadı. Otomatik metin ayrıştırma hataları ayrıca örneklem denetimi gerektirir.
- Mobil performans, Lighthouse/Core Web Vitals, erişilebilirlik ve görsel regresyon ölçümü yapılmadı.
- AdSense bilerek etkinleştirilmedi. `docs/ADSENSE_READINESS.md` içindeki hesap, KVKK/çerez onayı ve içerik kalitesi koşulları tamamlanmadan reklam kodu eklenmemeli.
- Instagram yayın iş akışı ve yayın dosyaları bu bakım kapsamına alınmadı; mevcut yayın düzenine müdahale edilmedi.

## Yayın kapısı

Bu dal, kendi GitHub Actions kontrolü başarılı olduktan sonra birleştirilebilir. Birleştirme sonrası ana dal CI ve GitHub Pages dağıtım sonucu ayrıca doğrulanmalıdır. Yukarıdaki sınırlar kapanmadan “sitenin tamamı hatasız” sonucu çıkarılmamalıdır.

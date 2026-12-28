# KamuHavuzu yenileme denetimi

## Canlıya geçiş durumu — 27.12.2026

- Ana site yenilemesi PR #76 ile `main` dalına birleştirildi; GitHub Pages dağıtımı başarılı.
- İstatistik/sitemap düzeltmesi PR #85 ile birleştirildi; GitHub Pages build ve deploy başarılı. Tarihi belirsiz ve arşiv sayaçları görünür; sitemap `/tercih/simulasyon.html` adresini kullanıyor.
- Kaynak rozeti düzeltmesi PR #89 ile birleştirildi: üniversite, belediye, TSK, polis ve doğrulanmış kamu kurumu alan adları resmî olarak sınıflandırılıyor; üçüncü taraf alan adları otomatik resmî sayılmıyor. PWA cache v96.
- Motor kaynak bakımı PR #22, #26, #27, #30 ve #32 ile genişletildi: doğrulanmış alternatif kaynak adresleri, alternatif URL davranış testi, KGM/TÜSEB duyuru sayfaları ve hızlı taramada sertifika doğrulamasını kapatmayan TLS/curl fallback. PR #34 ile sitemap'in gerçek üreticisi de düzeltildi; artık sonraki ilan güncellemesi `/tercih/simulasyon.html` adresini yazmalı.
- Hızlı tarayıcıdaki ilk TLS fallback denemesinde üretim ortamında `curl_cffi` bağımlılığının kurulmadığı tespit edildi; PR #32 ile hızlı tarama workflow'una gerekli bağımlılıklar eklendi. Bu düzeltmenin etkisi, bağımlılık eklemesinden sonraki ilk başarılı üretim taramasında ölçülecek. DNS/bağlantı/read timeout ve 403 sorunları tamamen çözülmüş kabul edilmiyor.
- PR #32 sonrasındaki ilk hızlı tarama 97 kaynağı kontrol etti ve hata sayısı 24'ten 20'ye indi; `curl_cffi` eksikliği artık raporlanmıyor. Kalan hatalar ağırlıklı olarak bağlantı/okuma zaman aşımı ve 403. KGM/TÜSEB yeni URL'leri bir sonraki taramada ayrıca doğrulanacak.
- PR #36 ile okuma zaman aşımı için tek curl tekrar denemesi, PR #37 ile 45 günden eski tarihli duyuruların hızlı bildirim adaylarından çıkarılması eklendi. Ayrıca TİKA alan uzmanı alımının Kariyer Kapısı ve kurum kaynağındaki kopyaları aynı tarih/kurum/rol eşleşmesiyle tek ilana indirgeniyor. 28 Aralık 08:33 UTC taramasında 97 kaynağın 16'sında erişim hatası vardı; 0 yeni aday üretildi. Hata sayısı ağ/kurum erişimine göre değişebildiği için kalan 16 kaynak erişilebilir kabul edilmiyor.
- Yönetici paneli PR #15 ile özel motor deposuna birleştirildi ve Cloudflare Worker `kamuhavuzu-push` için version 34 olarak dağıtıldı.
- Worker'ın önceki üretim sürümü version 33 (`498b9eb6-ebce-4ad5-ae6a-7787c6e9b3e8`) geri dönüş noktası olarak korunuyor; motor deposunda `backup/pre-admin-ui-deploy-2026-12-27` dalı da mevcut.
- Kaynak sağlığı verisi KV'de `admin:kaynak-durum` anahtarıyla 7 gün tutuluyor; yalnızca yönetici oturumundan okunabiliyor. Worker version 34 dağıtımından sonraki ilk tarama 97 kaynak / 24 erişim hatası / 0 yeni aday verisini KV'ye başarıyla yazdı; kayıt API üzerinden doğrulandı.
- Motor onarımı PR #14, kaynak kataloğu PR #16, yavaş kaynak zaman aşımı PR #17 ve resmî BDDK/Antalya/Türksat adres düzeltmeleri PR #18 özel motorun `main` dalına birleştirildi.
- Son ana ilan güncelleme yeniden çalıştırması hâlâ devam ediyor; ilan JSON'larının yeni commit'i oluştuğunda sonuç tekrar doğrulanmalı.


Tarih: 27.12.2026
İncelenen temel sürüm: `main` @ `b961222fb70a36697526e9892159ffe8c0af2133`
Güvenli geri dönüş dalı: `backup/pre-redesign-2026-12-27`
Çalışma dalı: `redesign/kamuhavuzu-next`

## Güvenlik ve kapsam

- Canlı `main` dalına bu çalışma kapsamında henüz dokunulmadı.
- Yenileme ayrı dalda yapılacak; yayın ancak inceleme ve kabul sonrasında.
- Logo görseli ve marka oranları korunacak.
- İlan verileri, tercih simülasyonu, hesap, bildirim, başvuru takibi, Instagram yayın otomasyonu ve ilişkili Worker servisleri izinsiz yeniden yazılmayacak.
- Geri dönüş yalnızca HTML/CSS/JS dosyalarını değil; veri şeması, Worker/D1 değişiklikleri ve PWA önbellek sürümünü de kapsayacak şekilde planlanmalı.

## Mevcut mimari

- GitHub Pages üzerinde statik site; depo kökünde `index.html`, `app.js`, `uygulama.js`, `uygulama.css` ve ayrı sayfa/araçlar bulunuyor.
- Depoda 185 dosya var. Ana sayfa yaklaşık 1117 satır / 109 KB; `app.js` yaklaşık 132 KB.
- İlan verileri büyük JSON dosyalarında tutuluyor: `ilanlar.json` yaklaşık 12.6 MB, `ilanlar-site.json` yaklaşık 3.8 MB.
- İsteğe bağlı hesap servisi `kamuhavuzu-hesap` Worker'ına, push bildirimleri `kamuhavuzu-push` Worker'ına bağlı.
- Service worker statik kabuğu ve ilan JSON'larını önbelleğe alıyor.
- Otomasyonlar GitHub Actions üzerinden çalışıyor.

## Zaten mevcut olan ve korunacak işlevler

- Kurum, unvan, şehir ve gelişmiş ilan filtreleri.
- Eğitim, bölüm, KPSS, yaş, ehliyet, SGK, staj ve belge bazlı kişisel eşleştirme.
- Başvuru takibi, uygun değil listesi, favoriler ve kayıtlı aramalar.
- İlan karşılaştırma, istatistikler, yaklaşan ilanlar ve arşiv.
- Web Push bildirim ayarları ve isteğe bağlı hesap/senkronizasyon.
- KPSS Tercih Simülasyonu ve rehber/keşfet sayfaları.
- PWA kurulum ve çevrimdışı kabuk.
- Instagram içerik havuzu ve yayın otomasyonu.

Bu nedenle yenileme, çalışan özellikleri baştan yazmak yerine tasarım katmanını iyileştirmeli; veri/iş mantığı değişiklikleri ayrı ve gerekçeli PR'larda ele alınmalı.

## İlk denetimde görülen riskler ve düzeltme öncelikleri

1. **Stil dağınıklığı:** Ana sayfanın CSS'i büyük ölçüde HTML içinde ve çok sayıda ardışık `style` bloğunda. Yeni tasarım ayrı, sürümlenebilir bir CSS dosyasında tutulmalı; eski CSS ilk aşamada silinmemeli.
2. **Güncelleme sıklığı tutarsızlığı:** Ana sayfa SSS'si ilanların yaklaşık 15 dakikada bir tarandığını söylüyor; `.github/workflows/ilan-guncelle.yml` cron'u `7,37 * * * *` (saatte iki kez). Gerçek çalışma sıklığı ve kaynak bazlı istisnalar doğrulanmadan kullanıcıya 15 dakika vaadi verilmemeli.
3. **Gizlilik metni / reklam uyumu:** `cerez.js` mevcut durumda reklam ve davranış takibi kodu yüklenmediğini belirtiyor. AdSense etkinleştirilmeden önce çerez/gizlilik açıklaması, rıza yönetimi ve reklam teknolojileriyle tutarlı hâle getirilmeli.
4. **Hesap ve başvuru takibi metinleri:** Ana sayfadaki bazı metinler başvuru takibinin hesapla eşitlenmediğini söylüyor; `hesap.js` senkron anahtarlarında `k_basvuru` da bulunuyor. Gerçek davranış test edilip açıklama tekleştirilmeli.
5. **Ana dal koruması:** `main` dalı için GitHub branch protection kapalı görünüyor. PR incelemesi ve gerekli kontroller olmadan doğrudan yayın riski var. Koruma ayarı kullanıcı/organizasyon kararı gerektirdiği için ayrıca ele alınmalı.
6. **PWA önbelleği:** `sw.js` sürümlü cache kullanıyor. CSS/JS değişikliklerinde cache sürümü ve eski istemci davranışı test edilmeli; kullanıcıya eski tasarımın takılı kalması önlenmeli.
7. **Büyük veri dosyaları:** 12 MB üzerindeki ilan JSON'u mobil ağ ve ilk açılış performansı için ölçülmeli. Sıkıştırma, veri bölme veya indeksleme kararı gerçek yükleme ölçümlerine göre verilmeli.
8. **İçerik doğruluğu:** Otomatik ayrıştırılan yaş, KPSS, eğitim, kontenjan ve son tarih alanları kaynak metniyle karşılaştırılmalı; bilinmeyen değerler kesin uygunluk gibi gösterilmemeli.

## Yenileme tasarım ilkeleri

- Daha açık, ferah, modern ve mobil öncelikli arayüz; lacivert baskın tema olmayacak.
- Logo ve mevcut marka kimliği korunacak.
- Ana sayfada ilk sırada arama ve kullanıcıya en çok gereken kısa yollar.
- Kişisel eşleştirme, başvuru takibi ve ilan listesi bilgi mimarisi sadeleştirilecek; işlevler kaybolmayacak.
- Renkler anlamlı durumlar için kullanılacak; her butonun ayrı ve tutarlı tasarım dili olacak.
- Erişilebilir kontrast, klavye odağı, okunabilir yazı boyutları ve düşük hareket tercihi gözetilecek.
- Reklam alanları içerikten ve tıklama kontrollerinden ayrılacak; reklam yoğunluğu kullanıcı deneyimini bozmayacak.

## Ek doğrulama bulguları ve düzeltmeler

- Sitemap içindeki `/tercih/` adresinin depoda karşılık gelen bir `tercih/index.html` dosyası yoktu. Adres, gerçek araç sayfası olan `/tercih/simulasyon.html` olarak düzeltildi; 61 sitemap URL'sinin tamamı depo dosyalarıyla eşleşiyor.
- Service worker önbellek listesinde mevcut olmayan `./tercih/index.html` bulunuyordu. `cache.addAll()` bu dosya bulunamadığında kurulum önbelleğini bütünüyle başarısız kılabilir. Kırık yol kaldırıldı; gerçek simülasyon sayfası, keşfet ve rehber giriş sayfaları eklendi.
- PWA renkleri yeni açık tema ile eşitlendi; otomatik koyu tema ve manuel koyu tema stilleri ayrı ayrı ele alındı.
- Rehber, keşfet, bilgi ve Tercih Simülasyonu giriş sayfaları ortak görsel tema dosyasına bağlandı. Bu ilk kapsam, bütün alt rehber makalelerinin ve şehir sayfalarının tek tek görsel denetiminin tamamlandığı anlamına gelmez.
- KPSS Tercih Simülasyonu açıklaması, geçmiş puanların yerleşme olasılığı göstermediğini daha açık ifade edecek şekilde düzeltildi.

PR #32 öncesindeki hızlı tarama, kaynak kataloğu düzeltmelerinden sonra 97 etkin kaynağı kontrol etti: 24 erişim hatası, 0 yeni aday. Bu sayıya hızlı tarama ortamında eksik olan curl-cffi bağımlılığı da dahildi; PR #32 bu eksikliği giderdi. Önceki bakım dalı taramasında bulunan Bursa zabıta ilanı zaten yönetici paneline aktarılmıştı; sonraki kontrolde yeni ilan tekrarı üretilmedi.

## İlan durumu ve arşiv doğruluğu

PR #80 ile aktif, tarihi belirsiz ve arşiv kayıtları birbirinden ayrıldı. Son kontrol edilen `ilanlar.json` verisinde 956 kayıt vardı: 186'sı son tarihi bilinen açık ilan, 145'i son tarihi belirsiz, 625'i arşiv durumunda. Arşiv kayıtları dosyada korunur; varsayılan aktif listede gösterilmez. Tarihi belirsiz ilanlar ayrı sayaç ve filtreyle gösterilir.

## AdSense hazırlık notu

- `ads.txt` dosyasında yayıncı kaydı mevcut.
- Ana sayfada ve `cerez.js` içinde AdSense reklam yükleme kodu bulunmuyor; gizlilik bildirimi şu anda reklam/analiz çerezi yüklenmediğini söylüyor.
- Bu nedenle reklam gösterimi henüz etkin değil. AdSense hesabının site onayı doğrulanmadan reklam script'i eklenmemeli. Onay sonrası reklam kodu, içerik güvenliği politikası (CSP), çerez/gizlilik metni ve gerekli rıza yönetimi birlikte güncellenmeli.

## Yönetim paneli yenilemesi

Cloudflare Worker içindeki yönetici giriş ekranı ve yönetim paneli için ayrı bir taslak PR hazırlandı: https://github.com/kamuhavuzu/kamuhavuzu-motor/pull/15
- Lacivert ağırlıklı panel, açık ve mobil uyumlu arayüze taşındı; sistem koyu tema tercihini de destekliyor.
- Trafik, ilanlar/kurumlar ve yeni duyurular sekmeleri; grafikler, dönem seçici ve duyuru durum butonları görsel olarak yenilendi.
- Oturum doğrulaması, HMAC çerezi, D1/KV sorguları ve push endpoint'leri değiştirilmedi.
- Worker sözdizimi ve panel CSS bütünlüğü kontrolleri başarılı.
- PR taslak; canlı Worker'a deploy edilmedi.

## Üretim ilan motoru için ayrı bakım bulgusu

27.12.2026 kontrolünde genel site deposundaki son başarılı `Ilan guncelleme` çalışması 18:30 UTC civarındaydı; daha sonraki çalıştırmalar, ilan toplamaya başlamadan önce `calistir.sh` içindeki eski İŞKUR test HTML'i nedeniyle doğrulamada duruyordu. `ilanlar.json` ve `ilanlar-site.json` için görülen son veri commit'i 18:53 UTC'dir.

Özel motor deposundaki bakım PR'ı birleştirildi: https://github.com/kamuhavuzu/kamuhavuzu-motor/pull/14
- İŞKUR smoke test örneği güncel ayrıştırıcı biçimine uyarlandı; eski URL beklentisi düzeltildi.
- CI tam `requirements.txt` bağımlılıklarını kuruyor.
- Hızlı tarama kaynak hata nedenlerini sonuç dosyasına ve Actions loguna kaydediyor.
- Doğrulanmış kaynak URL'leri güncellendi; yinelenen/uygun olmayan iki kaynak pasife alındı.
- İstihdam destek ve finansman programlarının personel ilanı gibi bildirilmesini engelleyen filtre eklendi.
- 40 Python testi ve motor CI kontrolleri başarılı; ana motor commit'i: `0b0b82b96ff08e45ae9afea0f98fc98ac696c1de`.

Ek kaynak katalog PR'ı #16 da birleştirildi: https://github.com/kamuhavuzu/kamuhavuzu-motor/pull/16
- Resmî Gazete'nin güncel `/ilanlar/` adresi kullanılıyor ve anahtar kelimeler personel alımına daraltıldı.
- TPAO'nun ihale/satın alma sayfası personel ilanı kaynağı olmaktan çıkarıldı.

Bakım dalındaki sessiz kaynak taraması 98 etkin kaynağı denetledi: 26 erişim hatası ve 1 gerçek yeni personel ilanı adayı buldu (Bursa Büyükşehir Belediyesi 90 zabıta memuru ilanı). KOSGEB destek programları sahte aday olarak ayıklandı. Üretim ana dalındaki hızlı tarama ve ilan güncelleme çalışmaları yeniden başlatıldı; güncelleme çalışmasının sonucu henüz bekleniyor.

## AdSense hazırlık değerlendirmesi

Bu çalışma AdSense kodu eklemez ve reklamları etkinleştirmez. Mevcut gizlilik metnindeki “şu anda AdSense reklamı yayınlanmaz” açıklaması, reklamlar gerçekten etkinleştirilene kadar korunmalı.

Google'ın yayımladığı site hazırlık ölçütleri; özgün ve ilgi çekici içerik, açık gezinme ve iyi kullanıcı deneyimi istiyor. Derlenmiş ilanlar tek başına özgün içerik sayılmayabileceği için her ilan detayında KamuHavuzu'nun sağladığı ayrı değer (doğrulanmış özet, son tarih, şartların sade açıklaması, resmî başvuru bağlantısı ve güncelleme durumu) belirgin olmalı. Kategori/şehir sayfaları gerçek ilan içeriği taşımıyorsa boş veya birbirinin kopyası sayfalar olarak indekslenmemeli.

Reklam açılmadan önce:
- Gizlilik ve çerez metni, gerçek AdSense işleyişi ve reklam teknolojisi sağlayıcılarıyla tutarlı biçimde güncellenmeli.
- EEA/UK/İsviçre ziyaretçilerine kişiselleştirilmiş reklam sunulacaksa Google sertifikalı ve IAB TCF entegre CMP kullanılmalı; Google Privacy & Messaging veya uygun sertifikalı sağlayıcı değerlendirilmeli.
- Reklamlar ilan başvuru düğmelerinden, menüden, filtrelerden ve kullanıcı etkileşim kontrollerinden görsel olarak ayrılmalı; yanıltıcı yerleşim yapılmamalı.
- `ads.txt` yalnızca AdSense hesabından gerçek yayıncı kimliği alındıktan sonra eklenmeli.
- Reklam yerleşimi önce sınırlı sayıda sayfada test edilmeli; mobil hız ve kullanıcı deneyimi ölçülmeli.
- AdSense onayı garanti değildir; son değerlendirme Google'a aittir.

Resmî Google kaynakları:
- Eligibility: https://support.google.com/adsense/answer/9724
- Site pages ready: https://support.google.com/adsense/answer/7299563
- Site approval / connection: https://support.google.com/adsense/answer/7584263
- CMP requirements: https://support.google.com/adsense/answer/13554116
- Cookie disclosure: https://support.google.com/adsense/answer/7549925

## Yayın kapısı

Aşağıdakiler tamamlanmadan yeni sürüm `main` dalına birleştirilmemeli:

- Mobil ve masaüstü ekran kontrolü.
- JavaScript sözdizimi ve HTML/CSS kontrolü.
- İlan arama/filtreleme, eşleştirme, başvuru takibi, favori, hesap ve bildirim regresyon testleri.
- Tercih Simülasyonu, rehber, keşfet ve doğrudan URL kontrolleri.
- PWA/service worker cache kontrolü.
- AdSense ve gizlilik metinlerinin tutarlılık kontrolü.
- Canlıya geçiş öncesi D1/Worker ve dosya yedeklerinin doğrulanması.
- Geri dönüş prosedürünün test edilmesi.

## Geri dönüş

Bu yenilemenin başlangıç noktası commit'i:

`b961222fb70a36697526e9892159ffe8c0af2133`

İlk sürüm geri dönüş dalı:

`backup/pre-redesign-2026-12-27`

Yalnızca aktif/arşiv ayrımını geri almak gerekirse `backup/pre-archive-clarity-2026-12-27` dalı kullanılabilir.

Her önemli aşama ayrı commit/PR olarak tutulacak. Geri dönüşte yalnızca kod değil, varsa veri şeması ve servis değişiklikleri de geriye uyumlu şekilde ele alınacak.

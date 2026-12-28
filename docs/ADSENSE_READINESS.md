# AdSense hazırlık kontrolü

**Durum: Reklamlar henüz etkinleştirilmemeli.** Bu dosya teknik hazırlık notudur; hukuki veya mali danışmanlık değildir.

## 28 Aralık 2026 teknik denetimi

- `ads.txt` içinde Google yayıncı kaydı bulunuyor.
- Ana sayfada AdSense reklam kodu (`adsbygoogle`, `pagead2.googlesyndication.com` veya `ca-pub-`) bulunmuyor.
- `bilgi.html`, reklamların şu anda etkin olmadığını ve reklam kodu yüklenmediğini açıklıyor.
- Gizlilik sayfası reklamlar açılmadan önce çerez tercihleri ve onay/ret mekanizmasının devreye alınacağını belirtiyor.
- Bu nedenle `ads.txt` kaydının varlığı, reklamların yayında olduğu şeklinde sunulmamalı.

## Yayına almadan önce zorunlu kontrol listesi

### Hesap, alan adı ve mali süreç
- [ ] AdSense hesabının gerçek hak sahibi ve ödeme profili doğrulansın.
- [ ] Alan adı sahipliği ve AdSense site incelemesi tamamlanmış olsun.
- [ ] Yayıncı kimliği `ads.txt` kaydıyla birebir eşleşsin.
- [ ] Türkiye'deki vergi ve faturalandırma yükümlülükleri mali müşavirle netleştirilsin.

### Gizlilik, çerez ve onay
- [ ] Google'ın hedeflediği bölgeler için güncel sertifikalı CMP gereklilikleri kontrol edilsin.
- [ ] Türkiye'deki KVKK aydınlatması ve gerekiyorsa açık rıza mekanizması gerçek veri akışına göre güncellensin.
- [ ] Kullanıcı tercih vermeden reklam/kişiselleştirme kodu yüklenmesin; reddetme ve tercih değiştirme yolu eşit derecede erişilebilir olsun.
- [ ] Google ve diğer reklam sağlayıcılarının kullandığı veri türleri, amaçları, saklama süreleri ve üçüncü taraf aktarımı açıklansın.
- [ ] Reklamlar açılmadan önce `bilgi.html` ve çerez arayüzü fiilî davranışla eşleştirilsin.

### İçerik kalitesi ve kullanıcı güveni
- [ ] Her ilan için kurum, unvan, öğrenim, KPSS, başvuru tarihleri ve resmî başvuru bağlantısı mümkün olduğunca doğrulansın.
- [ ] İkincil kaynaklar açıkça etiketlensin; otomatik alan adı rozeti ilanın güncelliğini garanti ediyor gibi sunulmasın.
- [ ] Süresi dolmuş ilanlar arşivde kalsın; aktif başvuru çağrısı gibi gösterilmesin.
- [ ] Sayfalar yalnızca başka sitelerin metnini kopyalayan ince içeriklerden oluşmasın; filtre, uygunluk açıklaması, kaynak doğrulaması ve özgün rehber değeri korunsun.
- [ ] Yanıltıcı reklam yerleşimi, reklamı içerik/buton gibi gösterme veya yanlışlıkla tıklamaya yönlendirme yapılmasın.

### Teknik kalite
- [ ] Mobilde reklam yerleşimi içerik kaymasına (CLS) ve başvuru butonlarının yanlış tıklanmasına yol açmasın.
- [ ] Reklam kodu performans, erişilebilirlik ve hata izleme testlerinden geçsin.
- [ ] Reklam entegrasyonu ayrı bir PR/dağıtım aşamasında yapılsın; mevcut site sürümüne geri dönüş mümkün olsun.

## Yayın kapısı

Yukarıdaki kontrol maddeleri tamamlanmadan AdSense kodu eklenmemeli. Reklam entegrasyonu ayrı dalda hazırlanmalı, önce test edilmeli ve canlıya ancak hesap/izinler ile hukuki metinler hazır olduğunda alınmalı.

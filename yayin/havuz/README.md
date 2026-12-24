# KamuHavuzu ortak Instagram gönderi havuzu

ChatGPT görsel ve açıklamayı hazırlar, mevcut "Otomatik paylasim" iş akışı yayınlar. Sistem kendi görselini üretmez.

## Gönderi ekleme

Her gönderi için `main` dalına ayrı bir PR açılır. **PR'ı site sahibinin birleştirmesi onaydır.** PR yalnızca iki dosya içerir:

- `gorseller/<id>.jpg`: 1080×1350 JPEG, en fazla 8 MB
- `bekleyen/<id>.json`: alanlar `sablon.json` ile aynı

Kurallar: `id` yalnız harf, rakam, `-` `_`; `source_url` resmî HTTPS adresi; `source_verified` yalnız kaynak kontrol edildiyse `true`;
`institution` resmî kurum adı; `kadro` sayı (bilinmiyorsa 0); en fazla 5 etiket. Reels yok.

## Yayın

09:00–22:00 (TR), günde en fazla 5, gönderiler arasında 120–200 dakika. Dosya adı sırasıyla paylaşılır.

## Sonuç

- `yayinlanan/`: paylaşıldı
- `bekleyen/`: sırada
- `hatali/`: reddedildi veya yayınlanamadı; nedeni `hata` alanında. Kendiliğinden yeniden denenmez.
  Düzelttikten sonra `status: "beklemede"` yapıp `bekleyen/` klasörüne geri taşıyın.
  "Sonucu belirsiz" hatasında önce Instagram'ı kontrol edin.

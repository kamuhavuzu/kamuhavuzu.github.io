# KamuHavuzu ortak Instagram gönderi havuzu

Bu klasör, ChatGPT'nin hazırladığı görsel ve açıklamaların mevcut KamuHavuzu yayın motoru tarafından paylaşılabilmesi için kullanılır. Ayrı bir yayın sistemi değildir; mevcut Instagram/Facebook yayın akışı korunur.

## Akış

1. Hazır görsel `gorseller/` klasörüne eklenir.
2. Aynı gönderinin JSON dosyası `bekleyen/` klasörüne eklenir.
3. Mevcut `Otomatik paylasim` iş akışı çalıştığında bekleyen havuzu önce kontrol eder.
4. Görsel 1080×1350 JPEG biçimine dönüştürülür ve mevcut Meta yayın motoruna verilir.
5. Instagram paylaşımı başarılı olursa JSON `yayinlanan/` klasörüne taşınır. Başarısız olursa bekleyen klasöründe kalır; otomatik olarak kaybolmaz.

## Dosya yerleşimi

```
yayin/havuz/
  README.md
  sablon.json
  gorseller/
    <id>.jpg
  bekleyen/
    <id>.json
  yayinlanan/
    <id>.json
```

## Gönderi ekleme

- Görseli `gorseller/<id>.jpg` yoluna koy. JPG/JPEG, PNG ve WEBP kabul edilir; en fazla 8 MB.
- JSON'u `bekleyen/<id>.json` yoluna koy.
- `id` benzersiz ve dosya adlarıyla uyumlu olmalı.
- `source_url` resmî duyuru/başvuru sayfasının HTTPS adresi olmalı.
- `source_verified` yalnızca kaynak gerçekten kontrol edildiyse `true` olmalı. Bu alan olmadan gönderi yayın kuyruğuna alınmaz.
- Açıklama, kurum ve tarih bilgileri kaynakla karşılaştırılmalı; belirsiz kontenjan veya şart yazılmamalı.
- Reels otomatik üretilmez. Bu havuz fotoğraf gönderileri içindir.

## Güvenlik ve yayın davranışı

- Havuz yalnızca `status: "beklemede"` kayıtlarını işler.
- Kaynak bağlantısı, görsel yolu, dosya türü ve dosya boyutu kontrol edilir.
- Instagram yayını başarılı olmadan kayıt `yayinlanan/` klasörüne taşınmaz.
- `workflow_dispatch` deneme modu açıkken gerçek paylaşım yapılmaz.
- Bu entegrasyon ana sitedeki ilan toplama koduna dokunmaz.

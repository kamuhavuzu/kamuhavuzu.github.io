# KamuHavuzu anonim ilan istatistikleri

Bu Worker yalnızca ilan bazında toplu sayaç saklar. Kullanıcı adı, e-posta, tam KPSS puanı, profil alanları veya kalıcı kullanıcı kimliği saklamaz. KPSS puanı istemcide 5 puanlık aralığa dönüştürülür; sunucuya yalnızca aralık kodu gider. Bir puan aralığı 5 katılımcının altındaysa API yanıtında gösterilmez.

## Uç noktalar
- GET /stats/{ilanId}
- POST /event/{ilanId} — JSON: type=favorite|score, delta=1|-1, bucket=70 (score için)

Favori sayısı, tarayıcının yerel favori durumundaki değişikliklerden hesaplanan yaklaşık aktif sayaçtır; benzersiz kişi sayısı garantisi değildir. Tarayıcı verileri silinirse eski sayaç hareketleri geri alınamayabilir. Kötüye kullanım/otomatik istekler de sayacı etkileyebilir. Bu yüzden sonuçlar resmî veya kesin sayı olarak sunulmamalıdır.

## Dağıtım
Bu kaynak, Cloudflare Worker + SQLite-backed Durable Object gerektirir. Bu sohbetten Cloudflare hesabına erişim olmadığı için Worker otomatik dağıtılamadı.

1. Cloudflare hesabında Workers & Pages bölümünden bu klasörü Worker projesi olarak dağıt veya Wrangler ile bu klasörden wrangler deploy çalıştır.
2. Durable Object binding adı STATS_COUNTER, class adı StatsCounter olmalı. wrangler.toml içindeki v1 migration ilk dağıtımda uygulanmalı.
3. Worker adı kamuhavuzu-istatistik ve workers.dev alan adı etkin olmalı. Hesap alt alan adın farklıysa app.js içindeki KH_STATS_API adresini güncelle.
4. Dağıtımdan sonra https://kamuhavuzu.github.io/ adresinden CORS ve GET /stats/test kontrolü yap.

## Gizlilik notu
Kod, kullanıcı IP adresini, çerezini veya hesabını uygulama verisi olarak kaydetmez. Ancak Cloudflare, hizmetin çalışması ve güvenliği kapsamında bağlantı/IP gibi teknik verileri kendi altyapısında işleyebilir. Bu nedenle hiçbir teknik veri işlenmez vaadi verilmemelidir.
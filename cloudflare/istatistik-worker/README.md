# KamuHavuzu ilan bazlı toplu sayaç prototipi

Bu klasör, ilan başına favori hareketlerini ve 5 puanlık KPSS aralıklarını toplu sayaç olarak göstermek için hazırlanmış bir Cloudflare Worker + Durable Object prototipidir.

**Mevcut durum:** Worker Cloudflare hesabında dağıtılı değil ve ana sitenin ön yüzü bu prototipe istek göndermiyor. İlan bazlı sayaç özelliği şu anda kapalıdır. Gizlilik sayfası da bu durumu açıkça belirtir.

## Uç noktalar (prototip)
- `GET /stats/{ilanId}`
- `POST /event/{ilanId}` — JSON: `type=favorite|score`, `delta=1|-1`, `bucket=70` (score için)

## Yeniden etkinleştirme ön koşulları
1. İlan detayına açık ve anlaşılır bir katılım kontrolü ekle.
2. Kullanıcı onayı, favori/puan katkılarının eklenmesi ve geri alınması için yerel durum yönetimini test et.
3. Worker'ı `wrangler.toml` içindeki `STATS_COUNTER` Durable Object binding'i ve `v1` migration ile dağıt.
4. API'yi gerçek cihazlarda, CORS, kötüye kullanım sınırı ve veri silme senaryolarıyla test et.
5. Gizlilik metnini ve arayüzdeki açıklamayı tekrar gözden geçir.

Bu prototip yeniden etkinleştirilene kadar kullanıcı favorileri veya KPSS puan aralıkları bu servise gönderilmez. Ziyaret ve ilan görüntüleme istatistikleri, ayrı olarak `kamuhavuzu-push` Worker'ının D1 tabanlı anonimleştirilmiş günlük istatistik uç noktalarında tutulur.

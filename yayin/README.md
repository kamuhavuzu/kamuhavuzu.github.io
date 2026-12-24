# KamuHavuzu yayın motoru — fotoğraf lisans politikası

Yayın motoru yalnızca Onaylı fotoğraf havuzundan (yayin/fotograf_havuzu.json) kategoriye uygun yerel fotoğraflar kullanılır. Havuz şu anda boştur; kullanıcı onayı gelene kadar tasarım fotoğraf eklemeden üretilir.

Dry denemeler Instagram/Facebook'a gönderilmez ve ana dala yazılmaz. Yalnızca o çalıştırmada yeni üretilen JPG, GitHub Actions artifact'ı olarak 7 gün saklanır; eski görseller ve son.json artifact'a eklenmez.

Facebook sayfa yayını isteğe bağlıdır. Bunun için GitHub Secrets'a FB_PAGE_ID ve FB_PAGE_ACCESS_TOKEN eklenmelidir. Mevcut IG_TOKEN, IG_USER_ID ve NTFY_TOPIC değerlerine dokunulmaz.

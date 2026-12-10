# KamuHavuzu Android

Bu klasor, mevcut https://kamuhavuzu.github.io/ sitesini Android uygulamasina donusturmek icin kullanilir. Uygulama Trusted Web Activity (TWA) olarak hazirlanir; mevcut web sitesi tek kaynak olarak kalir.

## Gereksinimler

- Windows 10/11
- Node.js 18 veya uzeri (LTS onerilir)
- Ilk kurulumda Android SDK ve JDK icin internet baglantisi ve yeterli bos disk alani

## Ilk kurulum

1. Bu klasoru bilgisayarina indir.
2. PowerShell'i bu klasorde ac.
3. Su komutu calistir:

   \`powershell -ExecutionPolicy Bypass -File .\\kurulum.ps1\`

4. Bubblewrap sorularinda uygulama adini **KamuHavuzu**, paket kimligini **io.github.kamuhavuzu** olarak birak/ayarla.
5. Imzalama anahtari icin guclu bir sifre belirle. Sifreyi ve olusan \`android.keystore\` dosyasini guvenli, yedekli bir yerde sakla. Bu dosyayi GitHub'a, sohbete veya herkese acik bir yere yukleme.
6. Android SDK/JDK otomatik kurulumunu kabul et.

## APK ve AAB olusturma

Kurulum tamamlandiktan sonra PowerShell'de bu klasore gec ve calistir:

\`\`\`powershell
cd android
bubblewrap build
\`\`\`

Bubblewrap, imzali test APK'si ve App Bundle olusturur. Resmi Bubblewrap belgesine gore ciktlar \`app-release-signed.apk\` ve \`app-release-bundle.aab\` dosyalaridir.

## Alan adi dogrulamasi (TWA tam ekran)

Uygulamanin Chrome arayuzu olmadan guvenilir TWA olarak acilmasi icin imzalama sertifikasinin SHA-256 parmak izi gerekir. Bu parmak izi olusturulduktan sonra web sitesinde \`.well-known/assetlinks.json\` dosyasi yayinlanir. Parmak izi henuz olusmadigi icin bu dosya bilerek eklenmedi.

## Guvenlik

- \`android.keystore\` ve sifreleri asla repoya ekleme.
- Imzalama anahtarini kaybedersen ayni uygulamaya guncelleme yayinlamak sorun olur.
- Uygulama kimligi \`io.github.kamuhavuzu\` olarak secildi; yayinlamadan once degistirilmesi gerekirse paket kimligi ilk surumden once netlestirilmelidir.
- Bu klasordeki islem mevcut web sitesinin ilan, bildirim veya arayuz kodunu degistirmez.

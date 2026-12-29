$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "KamuHavuzu Android uygulama projesi hazirlaniyor..." -ForegroundColor Cyan

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    throw "Node.js bulunamadi. Once https://nodejs.org/ adresinden LTS surumunu kur, sonra bu dosyayi yeniden calistir."
}

$nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) {
    throw "Bubblewrap icin Node.js 18 veya ustu gerekli. Node.js LTS surumunu guncelle."
}

Write-Host "Bubblewrap kuruluyor..."
npm install --global @bubblewrap/cli
if ($LASTEXITCODE -ne 0) { throw "Bubblewrap kurulumu basarisiz oldu." }

Write-Host ""
Write-Host "Simdi Bubblewrap sorular soracak." -ForegroundColor Yellow
Write-Host "Uygulama adi: KamuHavuzu"
Write-Host "Paket kimligi (package ID): io.github.kamuhavuzu.twa"
Write-Host "Baslangic adresi: https://kamuhavuzu.github.io/"
Write-Host "Imzalama anahtari dosyasi: android.keystore"
Write-Host ""
Write-Host "Imzalama sifresini kendin belirle ve guvenli bir yere kaydet. Bize veya GitHub'a gonderme."
Write-Host "Android SDK/JDK kurulumu sorulursa otomatik kuruluma izin ver."
Write-Host ""

bubblewrap init --manifest "https://kamuhavuzu.github.io/manifest.webmanifest" --directory $PSScriptRoot
if ($LASTEXITCODE -ne 0) { throw "Android proje olusturma adimi tamamlanamadi. Hata mesajini paylas." }

Write-Host ""
Write-Host "Proje hazir. Sonraki adim: android klasorunde 'bubblewrap build' komutunu calistir." -ForegroundColor Green
Write-Host "Olusacak dosyalar: app-release-signed.apk ve app-release-bundle.aab"

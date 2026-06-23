# GaniLand / GANI Archive

GaniLand için hazırlanmış premium GANI Archive marka platformu, seçili işler portfolyosu ve Instagram DM randevu sitesi.

## Yerelde çalıştırma

```bash
npm run dev
```

Varsayılan adres: `http://127.0.0.1:8000`

## Doğrulama

```bash
npm run build
```

Bu komut JSON/JSON-LD sözdizimini, JavaScript'i, yerel bağlantıları, sayfa içi hedefleri, canonical adresleri, görsel niteliklerini, Vercel ayarlarını ve UTF-8 BOM sorunlarını kontrol eder.

## Instagram senkronizasyonu

Resmi Instagram API erişimi olan bir token ile son gönderileri yerel asset olarak indirmek için:

```bash
$env:IG_ACCESS_TOKEN="..."
$env:IG_USER_ID="..." # Business/Creator Graph API kullanılıyorsa önerilir
npm run sync:instagram
```

Komut `assets/images-tattoo/instagram/` altına görselleri ve `feed.json` dosyasını yazar. Token olmadan scraping yapılmaz; site mevcut küratörlü arşiv ve Instagram profil bağlantısıyla çalışmaya devam eder.

## İçerik

- `index.html`: GANI Archive hero, marka sistemi, küratörlü portfolyo ve Instagram DM randevu akışı
- `styles.css`: Premium koyu grid, arşiv kartları ve responsive arayüz
- `script.js`: Menü, filtre, brief kopyalama ve Instagram feed render akışı
- `assets/images-tattoo/archive/`: Temiz isimlendirilmiş seçili gerçek portfolyo görselleri
- `assets/images-tattoo/instagram/feed.json`: API senkronizasyonu sonrası otomatik Instagram bölümü verisi
- `ASSET-NOTES.md`: Görsel üretim ve kullanım notları

Instagram randevu bağlantısı: `https://www.instagram.com/gani_coo/`.

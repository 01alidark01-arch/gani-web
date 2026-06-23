# Asset Notes

Bu şablondaki yerel görseller, GaniLand marka arşivi için bu projede hazırlanmış raster assetlerdir.

## Görseller

- `assets/images-tattoo/studio-hero.png`: İlk dövme odağı için hero atmosfer görseli.
- `assets/images-tattoo/design-desk.png`: Tasarım ve hazırlık masası bölüm görseli.
- `assets/images-tattoo/archive/`: Gani görsel havuzundan seçilmiş, temiz isimlendirilmiş portfolyo arşiv fotoğrafları.
- `assets/images-tattoo/instagram/`: Resmi Instagram API senkronizasyonu ile oluşan otomatik feed assetleri.

## Üretim Notu

İlk iki atmosfer görseli `imagegen` becerisiyle, yazısız/logosuz, hijyenik ve premium dövme odağı hedeflenerek üretildi. Arşiv fotoğrafları ise `Gani Görsel/` kaynak klasöründen seçilerek temiz dosya adlarıyla site assetlerine kopyalandı. Kaynak klasör deploy edilmez; canlı sitede yalnızca `assets/images-tattoo/archive/` altındaki seçki kullanılır.

Instagram feed otomasyonu scraping kullanmaz. `scripts/sync-instagram.mjs`, gerekli API token ortam değişkenleri sağlandığında medya dosyalarını yerel asset olarak indirir ve `feed.json` dosyasını günceller.

# Runki backend barindirma secenekleri (2026-12-10)

Kapsam: Docker'li Node 20 API + PostgreSQL 15, dusuk trafik, alan adi YOK (saglayicinin verdigi alt alan adinda otomatik HTTPS), magaza incelemesi sirasinda sunucu hep acik olmali. Fiyatlar USD/EUR, vergi haric, resmi sayfalardan 2026-12-10'da okundu; deger degisebilir (TL karsiligi icin guncel kur kullanin, kur burada UYDURULMADI). "Yorum" = benim degerlendirmem. Dogrulanamayan: "DOGRULANAMADI".

## 1. Ozet

- **Bu kodun barindirma icin 3 somut kosulu var:** (1) SMTP: kod varsayilan `smtp.gmail.com:465` kullaniyor (`backend/src/config/env.js`); birçok platform SMTP portlarini engelliyor (asagida tablo). **587'ye gecmek** (`SMTP_PORT=587`, nodemailer STARTTLS) birkac saglayicida isi cozer; `mailService.js` yalniz 465'te `secure:true` yapiyor, 587'de STARTTLS'e birakiyor. (2) Rate limiter, geocode onbellegi ve deneme sinirlayici **bellek ici** (`geocodeService.js`, `attemptLimiter.js`) => tek instance calistir. (3) Kalici silme (14 gun) bir zamanlanmis is ister; "uyuyan" platformlarda surec ici cron guvenilmez, **dis tetikleyici** (platform cron'u / GitHub Actions) kullan.
- **Ucretli en basit:** Render (Frankfurt) ~ $13/ay (API $7 + Postgres $6). **Ucretli en ucuz:** Fly.io ~ $8/ay. **Sifir TL:** Google Cloud Run (AB bolgesi) + Neon Free (+ dis zamanlayici), ikinci yol Oracle Always Free VM. Ayrintilar asagida.
- Ucretsiz katmanlarin cogu inceleme icin "hep acik" sartini saglamiyor (uyku/soguk baslangic). Cozum: soguk baslangici saniyelerle sinirla + inceleme haftasinda bilincli olarak sicak tut.
- Turkiye'de barindirma KVKK icin zorunlu degil (asagida 5); ama Google SMTP/Maps/Nominatim zaten yurt disi alici, bu yuzden TR sunucu "yurt disi aktarim" analizini ortadan kaldirmaz.

## 2. UCRETSIZ secenekler (once bunlar)

### 2.1 Hesaplama (API) - ucretsiz

| Saglayici | Ucretsiz katman (kaynakli) | Uyku / soguk baslangic | Kart sarti | SMTP | Docker | Alt alan adi HTTPS | Yorum |
|---|---|---|---|---|---|---|---|
| **Render Free web service** | $0, 512 MB; 750 instance-saat/ay; tek instance; kalici disk yok ([docs](https://render.com/docs/free)) | **15 dk trafiksiz sonra uyur, uyanma ~1 dk**; "uretimde kullanmayin" | Sayfada belirtilmiyor (DOGRULANAMADI) | **25/465/587 giden trafik ENGELLI** (free) ([changelog](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports)) | Evet ([pricing](https://render.com/pricing)) | `onrender.com` (varsayilan alt alan adi; fiyat sayfasi dogrudan yazmiyor, yaygin bilgi: DOGRULANAMADI) | E-posta kodu gonderemez => kayit/dogrulama calismaz. Incelemeye uygun degil. |
| **Render Free Postgres** | 1 GB, **30 gun sonra expire**, +14 gun sonra silinir; yedek yok ([docs](https://render.com/docs/free)) | - | - | - | - | - | Kullanilamaz (sureli). |
| **Fly.io** | Yeni hesap: $1 kredi, kart yok; kart eklenince **ayda $5 kullanim kredisi**; Free plan en fazla 3 machine ([pricing](https://docs.fly.io/about/pricing)). Machine: shared-cpu-1x 256 MB $2.19/ay, 512 MB $3.69/ay, volume $0.15/GB | `auto_stop_machines` ile uyur; `min_machines_running=1` ile hep acik tutulur ([docs](https://fly.io/docs/launch/autostop-autostart)) | Kredi icin kart gerekli | Fly yetkilisi 25/587/2525 acik diyor; paylasimli IP itibari sorunlu olabilir ([community](https://community.fly.io/t/does-fly-io-allow-outgoing-emails-from-its-servers/22592)) | Evet (Dockerfile ile `fly launch`) | Evet, `*.fly.dev` (sayfada acik yazmiyor; DOGRULANAMADI) | 512 MB machine $3.69 < $5 kredi => **fiilen ~$0** (kredi kosulunu fiyat sayfasindan dogrula). Postgres yine ayri gerekir (Neon Free). |
| **Koyeb** | 1 ucretsiz instance, 512 MB / 0.1 vCPU / 2 GB SSD; **1 saat trafiksiz sonra uyur** (ikincil kaynaklar) ([blog](https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026)) | Soguk baslangic var | Kaynaklar celisiyor | - | Evet | `koyeb.app` | Mistral AI satin alma (Sub 2026) ve yeni kayitlarin kisitlandigi bildirimi var; belirsiz => **riskli, onermem**. Dogrulanamadi: [koyeb.com/pricing](https://koyeb.com/pricing). |
| **Oracle Cloud Always Free** | Always Free VM'ler + Arm A1 ([docs](https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm)). Docs 4 OCPU/24 GB diyor; InfoQ 2026-07'de **2 OCPU/12 GB'a dusuruldugunu** bildiriyor, resmi duyuru bulunamadi ([InfoQ](https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/)) | **Uyku yok** (tam VM). Ama "idle" (7 gunde CPU %95'lik < %20) instance geri alinabilir | Kart dogrulamasi genelde istenir (bu aramada DOGRULANAMADI) | 25 genelde kapali; 587 icin DOGRULANAMADI | Evet (kendin docker compose) | Alt alan adi YOK: IP + sslip.io/DuckDNS gibi ucretsiz DNS + Caddy/Let's Encrypt (yorum, bilgi birikimi; DOGRULANAMADI) | Tek gercek "hep acik + DB ayni makinede + AB bolgesi" 0 TL yolu; kurulum en zor, hesap/kapasite sorunlari bildirilir. |
| **Google Cloud Run** | Istek tabanli: 2 M istek, 360 bin GB-sn, 180 bin vCPU-sn / ay; 1 GB giden trafik (Kuzey Amerika) ([docs](https://docs.cloud.google.com/free/docs/free-cloud-features)) | **Sifira olcekler**, soguk baslangic birkac sn (yorum) | **Kart gerekli** (gecici $0-1 provizyon); $300 deneme 90 gun | Giden 587 genelde acik (DOGRULANAMADI) | Evet, container | `*.run.app` otomatik HTTPS (yorum, yaygin bilgi) | AB bolgesi secilebilir (ucretsiz katmanin bolge sarti DOGRULANAMADI). Docker'li API icin en rahat 0 TL secenek. |
| **GCE e2-micro (Always Free)** | 1 VM, **yalniz ABD bolgeleri** (Oregon, Iowa, S. Carolina), 30 GB disk, 1 GB giden trafik ([docs](https://docs.cloud.google.com/free/docs/free-cloud-features)) | Uyku yok | Kart gerekli | - | Evet | Alt alan adi yok | ABD'de ve 1 GB egress: Turkiye'den yavas + KVKK acisindan ABD aktarimi. Onermem. |
| **AWS Free Tier** | Yeni hesap $100 kredi + $100 gorevle; plan **6 ay veya kredi bitene kadar** ([AWS](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan)) | - | Kart | - | Evet | Alt alan adi icin ek is | Suresiz degil; yalniz inceleme donemi icin kisa vadeli. EC2/RDS uygunlugu DOGRULANAMADI. |

### 2.2 Yonetilen Postgres - ucretsiz

| Saglayici | Limitler (kaynakli) | Uyku | Yedek | Kart | Yorum |
|---|---|---|---|---|---|
| **Neon Free** | 1 GB/proje, **100 CU-saat/ay** (bitince compute durur), 5 dk bosta **scale-to-zero** (kapatilamaz), uyanma tipik birkac yuz ms; **yalniz 6 saat gecmis**, anlik geri yukleme yok ([pricing](https://neon.com/pricing)) | Evet, 5 dk | Gercek yedek YOK (6 sa gecmis) | **Yok** | En uygun ucretsiz DB. Bolge (Frankfurt) sayfada yazmiyor, dogrula. Ek: `pg_advisory_xact_lock` kullaniliyor (`dbLock.js`); islem icinde oldugu icin pooler ile de calisir ama Sequelize bosta kalan baglantilar icin `pool.idle`/retry ayari gerekir, migration'lar dogrudan (pooler'siz) baglantiyla calistirilmali. |
| **Supabase Free** | 500 MB, 2 aktif proje, **1 hafta hareketsizlikte pause**, otomatik yedek yok ([pricing](https://supabase.com/pricing)) | Pause | Yok | - | Dusuk trafikli review doneminde pause riski yuksek; Neon'dan zayif. |
| **Render Free Postgres** | 30 gun + 14 gun, 1 GB | - | Yok | - | Kullanma. |
| **Koyeb Postgres (free)** | ~1 GB, 5 saat/ay hesap (ikincil kaynak) | 5 dk | ? | ? | Cok kisitli, onermem. |
| Fly Developer MPG | $4/ay, 5 GB'a kadar, gunluk yedek, bosta uyur ([pricing](https://docs.fly.io/about/pricing), [mpg](https://fly.io/docs/mpg)) | Evet | Gunluk tam yedek (PITR yok, kaynaklar celisiyor) | Kart | Ucretli ama cok ucuz |

### 2.3 "0 TL ile en iyi kombinasyon" onerisi

**Kombinasyon A (oneri): Google Cloud Run (AB bolgesi) + Neon Free (Frankfurt/AB) + dis zamanlayici + GitHub Actions yedek**
- Maliyet: **$0** (kart gerekli: GCP; Neon kartsiz).
- Neden: Dockerfile'li API aynen calisir, HTTPS alt alan adi otomatik, yonetilen Postgres, Mac/sunucu bakimi yok.
- Kurulum (is paketleri, kodlama beni degil yeni ekibe):
  1. Cloud Run'da `--max-instances=1`; kuyruk/rate limit bellek ici oldugu icin tek instance.
  2. Soguk baslangic icin Cloud Scheduler (veya GitHub Actions cron) 5 dk'da bir `GET /` (DB'ye dokunmaz; `app.js` `/` JSON doner) ile isinmayi dene. **DB'yi uyanik tutma**: Neon'un 100 CU-saat siniri 7/24 uyanik compute'a yetmez (yorum: 0.25 CU x 730 sa ~ 182 sa).
  3. Kalici silme (14 gun) isi: gunluk Scheduler/Actions tetikli, korumali bir script/endpoint (kod isi).
  4. Gunluk `pg_dump` -> GitHub Actions secret'li baglanti, sifreli artifact/private repo (Neon'da yedek yok).
  5. `SMTP_PORT=587`; Gmail icin uygulama sifresi.
  6. Inceleme haftasinda Cloud Run `min-instances=1` ac (kucuk ucret cikabilir; sonra kapat) veya isitma tetikleyicisini sikilastir.
- Riskler: ilk istek ~birkac sn (Cloud Run) + Neon uyanma; mobil istemci zaman asimi bunu kaldirmali (yorum, kodda dogrulanmadi). Ucretsiz katman kosullari 30 gun onceden bildirimle degisebilir (Google'in kendi notu). Neon: 1 GB tavan, 100 CU-saat tavani; limit asilirsa yazma/compute durur. Kart gereksinimi ve hesap acma sorunlari. Neon'da gercek yedek olmamasi.

**Kombinasyon B (yedek yol): Oracle Always Free VM (AB bolgesi) + docker compose (API + Postgres + Caddy)**
- $0; tam "hep acik"; DB ayni makinede (Postgres'i kendin yonetirsin: yedek, guncelleme); uzaktan erisim guvenligi senin sorumlulugunda.
- Riskler: A1 kotasi azaltildi bildirimi, idle geri alma, kapasite yok hatalari, hesap acma/kart sorunlari, en yuksek kurulum eforu, alt alan adi cozumu (ucretsiz DNS/sslip.io) uretim icin zayif; alan adi alinirsa temizlenir. 587 giden SMTP dogrulanmadi.

**Kombinasyon C (kismi ucretsiz): Fly.io 512 MB machine (~$3.69, kart eklenince aylik $5 kredi icinde) + Neon Free**
- Fly tarafinda `min_machines_running=1` ile hep acik (soguk baslangic yok); effektif $0 ama kredi kosulu dogrulanmali. Tek ortak risk: Neon uyku/limit. Kart gerekli.
- Yorum: Review icin A'dan daha guvenilir (API hep acik); Fly'in kredi/ucretsiz plani degisebilir.

Genel 0 TL riskleri: ucretsiz katmanlar SLA'siz; kosullar degisir; yedek stratejisi zayif; magaza incelemesi sirasinda uyku => "uygulama acilmiyor" retleri. 2 hafta inceleme penceresinde ucretli ucuz opsiyona gecmek (Fly ~$8 veya Render ~$13) toplamda ~$10-15 yapar; bunu "sigorta" olarak dusunun.

## 3. UCRETLI secenekler (baslangic, dusuk trafik)

Ortak varsayim: 1 kucuk API instance + en kucuk Postgres.

| Saglayici | API + Postgres (aylik) | Docker | Yonetilen PG + yedek | Alt alan adi HTTPS | Bolge | Uyku | Kurulum | SMTP |
|---|---|---|---|---|---|---|---|---|
| **Render** | Web 512 MB **$7** + Postgres 256 MB **$6** = **~$13**; depolama $0.30/GB ([pricing](https://render.com/pricing)) | Evet | PITR 3 gun (Hobby), 7 gun (Pro $25/ay workspace); mantiksal export ([pricing](https://render.com/pricing)) | `onrender.com` (varsayilan; sayfada acik degil) | **Frankfurt var**, Oregon/Ohio/Virginia/Singapore ([regions](https://render.com/docs/regions)) | Ucretli instance uyumaz | **Kolay** (GitHub bagla, Dockerfile) | Ucretlide 465/587 acik, 25 kapali (ikincil: [render.com/articles](https://render.com/articles/can-i-send-email-over-smtp-from-render)) |
| **Railway** | Hobby $5/ay (icinde $5 kullanim) + kullanim: vCPU $20/ay, RAM $10/GB-ay, volume $0.15/GB-ay ([plans](https://docs.railway.com/reference/pricing/plans)); kucuk API+PG tahmini **~$5-12** (hesaplama, kesin degil) | Evet | Yonetilen degil: Postgres sablonu + volume; yedek ayri | `up.railway.app` (yaygin, DOGRULANAMADI) | Sayfada bolge yok (DOGRULANAMADI) | Yok | Kolay | **Hobby'de SMTP KAPALI**; Pro $20 ya da HTTPS e-posta API'si gerekir ([docs](https://docs.railway.com/reference/outbound-networking)) |
| **Fly.io** | Machine 512 MB **$3.69** + Developer MPG **$4** = **~$7.7**; Basic MPG $38 + $0.28/GB ([pricing](https://docs.fly.io/about/pricing)) | Evet | MPG: Developer gunluk yedek, PITR Basic'te (kaynaklar celisiyor) ([mpg](https://fly.io/docs/mpg)) | `fly.dev` | **fra (Frankfurt)** MPG'de var | `min_machines_running=1` ile uyumaz | Orta (flyctl, fly.toml) | 25/587/2525 acik (staff), IP itibari riski |
| **DigitalOcean App Platform** | Container **$5** (0.5 GB) / $10 (1 GB) + Dev DB **$7** (yedeksiz, app silinince silinir) = **~$12**; Managed PG tek node **$15** (1 GB) => ~**$20-25** ([app](https://docs.digitalocean.com/products/app-platform/details/pricing/), [pg](https://docs.digitalocean.com/products/databases/postgresql/details/pricing/)) | Evet (Dockerfile) | Managed PG: yedek suresi sayfada yok (DOGRULANAMADI); Dev DB yedeksiz | `ondigitalocean.app` otomatik HTTPS ([docs](https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/)) | Frankfurt (eski blog; guncel liste DOGRULANAMADI) | Yok | Kolay | App Platform icin SMTP durumu DOGRULANAMADI; **Droplet'lerde SMTP varsayilan engelli** ([docs](https://docs.digitalocean.com/support/why-is-smtp-blocked/)) |
| **DigitalOcean Droplet** | ~$6 civari (1 GB) + PG ayni makinede (fiyat sayfasi okunmadi: DOGRULANAMADI) | Evet (kendin) | Yok, kendin yedekle | Alt alan adi yok; IP + ucretsiz DNS/Caddy | Frankfurt vb. | Yok | Zor (VPS) | SMTP engelli |
| **Hetzner Cloud (VPS)** | CX23 (2 vCPU/4 GB/40 GB) **EUR 5.99** + Postgres ayni makinede; 15 Haz 2026 fiyat artisi sonrasi; **sayfada "su an siparis edilemiyor" yaziyordu** ([cloud](https://www.hetzner.com/cloud/cost-optimized); fiyat artisi ikincil: [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1)) | Evet (kendin) | Yonetilen DB yok; yedek ayri (Hetzner sunucu yedegi eklenebilir; fiyat dogrulanamadi) | Alt alan adi yok (IP + sslip.io vb.) | Nuremberg, Falkenstein, Helsinki (AB) | Yok | **Zor** (OS, guvenlik, TLS, yedek hep sende) | **587 acik; 25/465 varsayilan kapali** ([FAQ](https://docs.hetzner.com/cloud/servers/faq/)) => `SMTP_PORT=587` zorunlu |

Notlar:
- Railway/Fly/DO fiyatlari "kullanima gore"; tahminler benim hesabim.
- "Alan adi almayacagiz" kisiti: Render/Fly/DO/Cloud Run otomatik HTTPS alt alan adi verir (kismi dogrulanamadi); VPS'lerde (Hetzner/DO Droplet/Oracle) hazir alt alan adi yok, ucretsiz DNS gerekir => zayif nokta. Magaza politikasi alt alan adini engellemez ama kurumsal gorunum icin ileride alan adi dusunulmeli.

## 4. Turkiye'de barindirma

- Turk VPS saglayicilari (Istanbul veri merkezi) ornekler: Hosting Turkiye (2 CPU/2 GB/30 GB ~ $2.71/ay'dan; vendor sayfasi, tarih belirsiz), 1GBits (~$12.89/ay'dan), Ownhost (Kuzey Veri Merkezi Istanbul veya Frankfurt secimi), Rabisu (Istanbul/Bursa) ([hostadvice](https://hostadvice.com/vps/istanbul/), [1gbits](https://1gbits.com/turkey-vps/), [ownhost](https://www.ownhost.net/en/vps-server), [hostingturkiye](https://hostingturkiye.com.tr/en/category/virtual-server)). Hepsi **VPS**: yonetilen Postgres/yedek yok, otomatik alt alan adi HTTPS yok, kurulum **zor**. Fiyatlar vendor listesi; dogrulanamadi.
- KVKK: Bazi saglayicilar "veri Turkiye'de tutulmak zorunda" diyor; daha temkinli bir rehber "KVKK genel olarak yerel depolama sart kosmaz, yurt disi aktarimi duzenler" diyor ([ozet](https://www.hostadvice.com/vps/turkey/)). Birincil kaynak: [KVKK Yurt Disina Aktarim](https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim). **Yorum:** Turkiye'de barindirma hosting kaynakli aktarimi ortadan kaldirir; ancak Google SMTP/Giris/Haritalar ve Nominatim zaten yurt disi alici, yani aktarim analizi (standart sozlesme vb.) yine gerekir. 7499 sonrasi mekanizma icin: [KVKK standart sozlesme bildirim duyurusu](https://www.kvkk.gov.tr/Icerik/8043/Standart-Sozlesme-Bildirim-Modulu-Hakkinda-Kamuoyu-Duyurusu) (imzadan sonra 5 is gunu icinde Kurum'a bildirim, ikincil ozet).
- Sonuc: Bu asamada TR sunucu **onerilmez**: kurulum/bakim yuku yuksek, yonetilen hizmet yok, KVKK'da zorunlu degil. AB (Frankfurt) yeterli; yurt disi aktarimi politikada beyan edilir.

## 5. Net oneri

1. **Sifir butce: Kombinasyon A (Cloud Run AB + Neon Free + Scheduler + Actions yedegi)**, $0/ay. Inceleme haftasinda isitma/min-instance ile soguk baslangici kapat. Yedek: **Kombinasyon B (Oracle VM)** (ayni $0, zor kurulum, hep acik) ya da C (Fly + Neon).
2. **Kucuk butce (onerim, inceleme guvenligi icin):** yayin penceresinde **Render Frankfurt** (~$13/ay, en kolay, hep acik, PITR, 587) veya **Fly.io fra** (~$8/ay, Dockerfile + MPG Developer). Ikinci secenek: Fly (ucuz) / Render (kolay).
3. Tahmini aylik maliyet: 0 TL (sifir butce yolu) ya da ~$8-13 (yaklasik 350-550 TL civari, kur guncel degil: kendi kurunuzla hesaplayin).
4. Her durumda: `SMTP_PORT=587`, tek instance, dis cron ile kalici silme, gunluk `pg_dump`, uretimde `NODE_ENV=production` + SMTP kimlik bilgisi (yoksa kod hata verir: `mailService.js`).

## 6. Magaza disi ucretsiz dagitim yollari (kisa) ve Apple ucret muafiyeti

| Yol | Durum / sartlar (kaynakli) | Runki icin uygunluk |
|---|---|---|
| **APK dogrudan dagitim** | Ucretsiz. Ancak Android gelistirici dogrulamasi: **30 Eyl 2026'da yalniz Brezilya/Endonezya/Singapur/Tayland'da** baslayan korumalar, **2027'de kuresel**; Play disi dagitim icin Android Developer Console hesabi gerekir; ogrenci/hobi icin **50 cihaza kadar "limited distribution" hesabi ucretsiz ve resmi kimliksiz** ([Android](https://developer.android.com/developer-verification)). EAS "internal distribution" (APK baglantisi) ucretsiz katmanda olabilir (bu aramada okunmadi: DOGRULANAMADI). | **Uygun** (beta/arkadas dagitimi). Google Sign-In icin APK'yi imzalayan anahtarin SHA-1'ini OAuth client'a ekle; Maps API anahtarini paket+SHA-1 ile kisitla. 2027 sonrasi genel kullanici dagitimi icin dogrulama gerekecek. |
| **Samsung Galaxy Store** | Kayit/yillik ucret yok, ancak "commercial seller" durumu gerekir (ucretsiz uygulamada da) ([Samsung](https://developer.samsung.com/galaxy-store/prepare.html)). Bireysel kisi icin guncel sartlar DOGRULANAMADI (D-U-N-S tartismalari sirket icin). | Samsung cihazlarda Google Play Hizmetleri var => Maps/Sign-In calisir. Dusuk trafik, ek is: **opsiyonel**. |
| **Huawei AppGallery** | Gelistirici kaydi + kimlik dogrulama (bireysel: kimlik fotografi) ([Huawei](https://developer.huawei.com/consumer/en/doc/start/policycenter-0000001053129900)); ucret ve Turkiye uygunlugu DOGRULANAMADI. | **Uygun degil**: yeni Huawei cihazlarda Google Hizmetleri yok (yorum, genel bilgi) => Google Maps ve Google Sign-In calismaz; HMS Map Kit vb. gerekir. |
| **F-Droid** | Ozgur yazilim sarti; Google Maps "Non-Free Dependencies" anti-ozelligi, Play Hizmetleri/Firebase/Crashlytics izlemeyi yasak sayar; Play Services'e bagli build reddedilir ([Inclusion Policy](https://www.f-droid.org/en/docs/Inclusion_Policy/), [Anti-Features](https://f-droid.org/zh/docs/Anti-Features)) | **Uygun degil** (kapali kaynak + Google Maps/Sign-In). Ancak OSM harita + sadece e-posta girisi flavor'u yazilirsa teorik. |
| **Apple ucret muafiyeti** | Yalniz yasal kurulus olan **kar amaci gutmeyen, akredite egitim kurumu veya kamu kurumu**; **bireyler/serbest/tek kisilik isletme dislanir**; Paid Applications Agreement imzalanmamis olmali, dijital urun satilmamali ([Apple](https://developer.apple.com/support/fee-waiver)). Turkiye kapsami sayfada yok (DOGRULANAMADI). | **Bireysel gelistirici icin gecerli degil.** iOS'ta resmi dagitim icin $99/yil gerekir. Ucretsiz Apple ID ile yalniz kendi cihazina Xcode kurulumu (Mac gerekir, kisa sureli imza; bilgi birikimi, DOGRULANAMADI). |

**Yorum / yol haritasi onerisi:** En ucuz resmi yol Android icin Play ($25 bir kerelik; onceki rapor). iOS icin ucretsiz yol yok; butce olusana kadar yalniz Android + APK beta ile ilerlemek makul. Play kisisel hesap sartlari (12 test kullanicisi, 14 gun) icin APK degil Play kapali test gerekir (onceki rapor 2.5).

## 7. Kaynaklar
- https://render.com/pricing , https://render.com/docs/free , https://render.com/docs/regions , https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports , https://render.com/articles/can-i-send-email-over-smtp-from-render
- https://docs.railway.com/reference/pricing/plans , https://docs.railway.com/reference/outbound-networking
- https://docs.fly.io/about/pricing , https://fly.io/docs/launch/autostop-autostart , https://fly.io/docs/mpg , https://community.fly.io/t/does-fly-io-allow-outgoing-emails-from-its-servers/22592
- https://docs.digitalocean.com/products/app-platform/details/pricing/ , https://docs.digitalocean.com/products/databases/postgresql/details/pricing/ , https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/ , https://docs.digitalocean.com/support/why-is-smtp-blocked/
- https://www.hetzner.com/cloud/cost-optimized , https://docs.hetzner.com/cloud/servers/faq/ , https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1
- https://neon.com/pricing , https://supabase.com/pricing , https://www.koyeb.com/blog/top-postgresql-database-free-tiers-in-2026
- https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm , https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/
- https://docs.cloud.google.com/free/docs/free-cloud-features , https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan
- https://hostadvice.com/vps/istanbul/ , https://1gbits.com/turkey-vps/ , https://www.ownhost.net/en/vps-server , https://hostingturkiye.com.tr/en/category/virtual-server
- https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim , https://www.kvkk.gov.tr/Icerik/8043/Standart-Sozlesme-Bildirim-Modulu-Hakkinda-Kamuoyu-Duyurusu
- https://developer.android.com/developer-verification , https://developer.samsung.com/galaxy-store/prepare.html , https://developer.huawei.com/consumer/en/doc/start/policycenter-0000001053129900 , https://www.f-droid.org/en/docs/Inclusion_Policy/ , https://f-droid.org/zh/docs/Anti-Features , https://developer.apple.com/support/fee-waiver

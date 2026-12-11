# Runki - App Store + Google Play ilk yayin gereklilikleri (2026-12-10)

Kapsam: Sadece arastirma; kod degistirilmedi. Olgusal iddialar kaynakli; kaynagi dogrulanamayanlar "DOGRULANAMADI" ve yorumlarim "Yorum" diye isaretli. Hukuki konularda (KVKK) avukat gorusu gerekir.

## 1. Kisa ozet

- **Sign in with Apple:** Google girisi + kendi e-posta/sifre sistemi birlikte oldugu icin 4.8 muafiyeti ("exclusively uses your company's own account setup") UYGULANMAZ. Google girisini tutacaksak Sign in with Apple (veya 4.8 sartlarini saglayan esdeger bir giris) zorunlu. En ucuz yol: iOS surumunde Google girisini kapatmak (yalniz e-posta/sifre) -> 4.8 devre disi. Bu bir KARAR noktasi.
- **Hesap silme:** Mevcut soft delete (pasiflestirme) Apple icin YETERSIZ: Apple "only offering to temporarily deactivate or disable an account is insufficient" diyor. Google da hesapla iliskili verinin silinmesini ve ayrica web uzerinden silme talebi linkini sart kosuyor. Kalici silme (en fazla kisa bir bekleme suresiyle) + web silme sayfasi gerekli.
- **Arka plan konum:** Play'de izin beyan formu + prominent disclosure + demo video + foreground service type beyani gerekli. Mevcut kodda arka plan oncesi bir "primer" ekrani var (`backgroundPrimer`), ancak Play'in zorunlu metin kriterlerine gore denetlenmeli. ACCESS_BACKGROUND_LOCATION'in gercekten gerekli olup olmadigi sorgulanmali (asagida).
- **Gizlilik:** Her iki magazada gizlilik politikasi URL'si zorunlu (uygulama ici link dahil); Apple privacy labels + Play Data safety doldurulmali. Gizlilik politikasi ve silme sayfasi icin barindirilan bir web sayfasi gerekiyor (henuz sunucu/alan adi yok).
- **Hesaplar:** Apple $99/yil; Play $25 tek sefer. Yeni KISISEL Play hesabi icin uretime cikmadan once kapali test: en az 12 test kullanicisi, 14 ardisik gun. Windows'tan iOS build + submit EAS ile mumkun (Mac sart degil).
- **Teknik:** Play icin target API 36 (31 Agu 2026'dan beri); Expo SDK 54 zaten API 36 hedefliyor. Apple icin Xcode 26 zorunlu (28 Nis 2026'dan beri); EAS SDK 54 icin varsayilan Xcode 26. Google Sign-In icin Play App Signing SHA-1'i ve iOS client ID gerekli; app.json'da yer tutucular var.
- **Guvenlik notu (kod okumasindan):** `mobile/app.json` icinde gercek bir Android Google Maps API anahtari commit'li gorunuyor. Anahtar kisitlama (package + SHA-1) yapilmali ve env/EAS secret'a tasinmali. iOS anahtari ise yer tutucu ("...BURAYA_YAPISTIR") - yayindan once ya doldurulmali ya da Apple Maps kullanilmali.

## 2. Sorulara ayrintili yanitlar

### 2.1 App Store 4.8 - Login Services
- **Kural:** Birincil hesabi kurmak/dogrulamak icin ucuncu taraf giris (Google Sign-In dahil acikca sayiliyor) kullaniliyorsa, su ozelliklere sahip "equivalent option" de sunulmali: (1) veri toplamayi ad ve e-posta ile sinirlar, (2) e-postayi gizli tutmaya izin verir, (3) rizasiz reklam amacli etkilesim toplamaz. Muafiyetler: uygulama YALNIZCA sirketin kendi hesap/giris sistemini kullaniyorsa; alternatif pazar yeri; egitim/kurumsal hesap; devlet e-kimligi; belirli ucuncu taraf servisin istemcisi. Kaynak: https://developer.apple.com/app-store/review/guidelines/ (4.8)
- **Runki durumu:** Google girisi VAR, Apple girisi YOK. Kendi e-posta/sifre sisteminin varligi muafiyet saglamiyor, cunku muafiyet "exclusively" (yalnizca) kendi sistemi icin. Bu ifadeden yorumum: Google secenegi oldugu surece muaf degiliz. (Apple'in e-posta/sifre'yi "esdeger secenek" sayip saymadigina dair resmi aciklama bulamadim: DOGRULANAMADI. Metin esdeger secenegin yukaridaki 3 ozelligi tasimasini istiyor; kendi e-posta/sifre sistemimiz e-postayi "gizleme" ozelligini saglamaz.)
- **Yapilacak (secenekler):**
  - A) iOS'ta Google girisini gizle, yalniz e-posta/sifre -> 4.8 uygulanmaz (en ucuz, Apple girisi gerekmez; dogrudan metne dayali muafiyet). Yorum: Sign in with Apple entegrasyonu + backend token dogrulamasi + silmede token iptali isi cikmaz.
  - B) Sign in with Apple ekle (expo-apple-authentication; Apple Developer hesabi gerekli; backend'de Apple identity token dogrulamasi; hesap silmede Apple REST API ile token revoke - Apple hesap silme sayfasi bunu oneriyor).
- **Kaynak (revoke):** https://developer.apple.com/support/offering-account-deletion-in-your-app/

### 2.2 Hesap silme
- **Apple 5.1.1(v):** Hesap olusturma destekleniyorsa uygulama ICINDE hesap silme sunulmali. Apple destek sayfasi: silme secenegi kolay bulunmali (tipik: hesap ayarlari); "entire account record, along with associated personal data" silinmeli; yalniz gecici deaktivasyon/devre disi birakma YETERSIZ; kimlik/niyet dogrulama adimlari (e-postayla kod vb.) kabul, ama gereksiz zorlastirma reddedilir; ticari olarak yuksek duzenlemeli olmayan uygulamalar telefon/e-posta/sohbet destek akisi ZORUNLU TUTAMAZ; islem manuel ise veya makul sure aliyorsa kabul, ancak ne kadar suracagi kullaniciya soylenmeli ve bitince onay verilmeli; yasal saklama varsa hangi bilginin saklanacagi bildirilmeli. Kaynaklar: https://developer.apple.com/app-store/review/guidelines/ (5.1.1(v)); https://developer.apple.com/support/offering-account-deletion-in-your-app/
- **Google Play:** Hesap olusturma sunan uygulama (a) uygulama icinde silme talebi baslatma yolu ve (b) calisan, ilgili, Play'deki uygulama/gelistirici adini iceren bir WEB linki sunmali. Hesap silinince hesapla iliskili kullanici verisi de silinmeli; guvenlik/dolandiricilik/yasal nedenlerle saklanan veri acikca (ornegin gizlilik politikasinda) belirtilmeli; talepler "makul surede" tamamlanmali. Data safety formunda "data deletion" sorulari doldurulmali. Kaynak: https://support.google.com/googleplay/android-developer/answer/13327111
- **Bekleme suresi (ornegin 30 gun):** Apple metni "reasonable time" ve sureyi bildirme sartini koyuyor; Play "reasonably quick period" diyor. Belirli bir gun sayisi (30 gun vb.) iki resmi kaynakta da gecmiyor -> bir esik DOGRULANAMADI. Yorum: Hesabin HEMEN pasif olmasi + 30 gun icinde kalici silinecegini acikca bildirme + geri alma penceresi savunulabilir; ama "destekle geri acilir, veri saklanir" modeli (suresiz) kabul edilmez. Daha guvenli: 7-14 gun gibi kisa pencere, kullaniciya acik bilgi.
- **Runki durumu:** `backend/src/services/userService.js` `deleteAccount` yalnizca `deactivated_at` set ediyor, oturumlari iptal ediyor; veri kalici silinmiyor -> UYUMSUZ. Mobilde Profil ekraninda silme butonu var (iyi).
- **Yapilacak:** (backend) zamanlanmis kalici silme isi (kullanici, rotalar, kosular, token'lar, e-posta kodlari; yedeklerdeki saklama suresi de belirtilmeli); (backend/web) gizlilik politikasinda silme/saklama aciklamasi; (urun sahibi) herkese acik "hesabi sil" web sayfasi (ornegin giris yapip silme veya e-posta ile dogrulamali talep formu; Apple uygulama icinde silmeyi zorunlu kildigi icin ikisi birlikte olmali); (frontend) silme onay metninde sure ve ne silinecegi.

### 2.3 Arka plan konum
**Apple**
- 2.5.4: arka plan servisleri yalnizca amacina uygun (konum dahil) kullanilabilir. 5.1.5: konum yalnizca dogrudan ilgili ozelliklerde; toplama oncesi bilgi + riza. 5.1.1(ii): amac metinleri (purpose strings) acik ve eksiksiz olmali. Kaynak: https://developer.apple.com/app-store/review/guidelines/
- Expo: `isIosBackgroundLocationEnabled` UIBackgroundModes'a `location` ekler; `NSLocationWhenInUse...` ve `NSLocationAlwaysAndWhenInUseUsageDescription` metinleri plugin ile verilir. Kaynak: https://docs.expo.dev/versions/v54.0.0/sdk/location/
- Runki durumu: `app.json` hem `ios.infoPlist.UIBackgroundModes: ["location"]` hem plugin'de `isIosBackgroundLocationEnabled: true` iceriyor (tekrar; zararsiz ama sadelestirilebilir). Amac metinleri mevcut ve makul; "run tracking" amacini daha acik yazmak iyi olur (Yorum).
- Inceleme notlari (Yorum, resmi kaynak bulunamadi - DOGRULANAMADI): App Review notuna "Kosu baslatinca arka planda konum kullaniyoruz; test icin Kosu > Basla" yazilmali, mumkunse kisa video eklenmeli. Inceleyici gercekten konum simule edebilmeli (demo hesabin rota/kosusu olmasi faydali).
**Google Play**
- Konum izinleri politikasi: Izin Beyan Formu (Play Console > App content > Sensitive app permissions > Location permissions); tek bir ozellik beyan edilir ve cekirdek amaca bagli olmali; prominent disclosure runtime izninden ONCE gosterilmeli, normal kullanimda (menu arkasinda degil), yalnizca gizlilik politikasinda olamaz; "konum" ve arka plan kullanimini ("uygulama kapaliyken") ve her ozelligi icermeli; demo video <=30 sn, ozelligin arka planda tetiklenmesi + disclosure + runtime prompt gosterilmeli; YouTube tercih edilir. Kaynak: https://support.google.com/googleplay/android-developer/answer/9799150
- Foreground service (location): Play Console App content'te servis turu beyani: islevi acikla, kesinti etkisini acikla, tetikleme adimlarini gosteren video linki ver. Resmi onceden tanimli kullanim senaryolari "user-initiated location sharing", "navigation", "geofencing"; kosu takibi listede yok -> "Other" ile kendi senaryomuzu yazmak gerekecek (Yorum; liste sayfa metninden). Kaynak: https://support.google.com/googleplay/android-developer/answer/13392821
- Expo: yeni bir build foreground service/arka plan konum izinlerini acarsa Play, incelemeye gonderip izin erisimi talep etmeyi gerektirir. Kaynak: https://docs.expo.dev/versions/v54.0.0/sdk/location/
- **Onemli karar:** Play politikasi "FGS konum kullanimi arka plan konumuna esdegerse arka plan gereksinimleri gecerli" diyor ve olabildigince on plan erisimi tercih ediyor. Runki'de kosu bir kullanici eylemiyle (Basla) baslayan foreground service ile izlenir. Yorum: Android'de on planda baslatilan, bildirimli FGS ile `ACCESS_BACKGROUND_LOCATION` olmadan da izleme calisabilir; bu durumda izin beyan formunun agir sureci ve "Allow all the time" surtusmesi azalir. Bunu fiziksel Android cihazda (ekran kapali, 30+ dk) test etmek ve kararı ona gore vermek gerekir. Bu teknik iddiayi Android dokumaninda dogrudan teyit eden bir sayfa bulamadim: DOGRULANAMADI (denemeyle dogrulanmali). Mevcut kod: `useLocationPermissions` arka plan reddedilirse kosuya izin veriyor ("screen must stay on") - bu, politika acisindan olumlu (izin reddi kullanimi engellemiyor; Apple 5.1.1(iv), 5.1.2(i)).
- Kaynak (Android arka plan izin davranisi): https://developer.android.com/develop/sensors-and-location/location/permissions/background

### 2.4 Gizlilik
- **Apple App Privacy (nutrition labels):** Yeni uygulama/guncelleme oncesi App Store Connect'te veri toplama beyani zorunlu; ucuncu taraf SDK'lar dahil. "Privacy Policy URL" zorunlu. Toplanan veri turleri (Runki icin tahmini, Yorum): Precise Location (kosu rotasi), Contact Info (e-posta, ad), Identifiers (kullanici ID), User Content (rota/kosu kayitlari), Health & Fitness (kosu mesafe/tempo; Apple bu kategoriyi listeliyor), Diagnostics (varsa). Hepsi "linked to user", amac "App Functionality"; reklam/izleme yoksa "tracking: hayir". Kaynak: https://developer.apple.com/app-store/app-privacy-details/
- **Apple 5.1.1(i):** Gizlilik politikasi linki hem App Store Connect'te hem uygulama icinde kolay erisilir olmali; ne topladigini, nasil, ne icin; ucuncu taraflari; saklama/silme politikasini; rizayi geri cekme/silme talebini anlatmali. Kaynak: guidelines.
- **Privacy manifest (PrivacyInfo.xcprivacy):** Expo'da `expo.ios.privacyManifests` alanindan (app.json) yonetilir; Expo SDK paketleri kendi PrivacyInfo dosyalarini icerir; ancak Apple statik CocoaPods bagimliliklarinin bazi PrivacyInfo'larini dogru ayristirmaz, bu durumda gerekceleri kendimiz eklemeliyiz; eksik varsa Apple gonderimden sonra e-posta atar; TestFlight/external review ile denenebilir. 1 Mayis 2024'ten beri yuklemelerde "required reason API" gerekceleri sart. Kaynaklar: https://docs.expo.dev/guides/apple-privacy/ ; https://developer.apple.com/support/upcoming-requirements/ . Runki durumu: `app.json`'da `privacyManifests` yok -> ilk TestFlight yuklemesinden once `npx expo install --fix` ve uyari e-postalari kontrol edilmeli; Google Sign-In ve react-native-maps'in manifestleri `node_modules/<paket>/ios` altinda kontrol edilmeli (Expo dokumani onerir).
- **Play Data safety:** Closed/open/production kanalindaki her uygulama icin zorunlu (yalniz internal test muaf); gizlilik politikasi linki zorunlu; toplama = cihaz disina aktarilan veri (SDK'lar dahil); kesin konum (<3 km2) ayri belirtilir; sifreleme (transit) ve silme talebi alani doldurulur. Kaynak: https://support.google.com/googleplay/android-developer/answer/10787469
- **Play gizlilik politikasi:** aktif URL (PDF degil), duzenlenemez, magaza sayfasi ve uygulama icinde linkli. Kaynak: https://support.google.com/googleplay/android-developer/answer/9799150
- **KVKK (Yorum + kismi kaynak, avukata danisilmali):** Arama sonuclarina gore 7499 sayili degisiklik 12 Mart 2024'te yayimlandi; yurt disi aktarimda standart sozlesme/BCR vb. uygun guvenceler getirildi; acik riza yurt disi aktarimda genel dayanak olmaktan cikti; Kurum rehberi duzenli akis icindeki aktarimlarin "arizi" sayilmayacagini belirtiyor; Kurul'un 18.02.2026 ilke karari acik riza ve aydinlatma metinlerinin ayri duzenlenmesini istiyor (ikincil kaynak, birincil kaynak DOGRULANAMADI). Kaynaklar: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim ; https://www.erdem-erdem.av.tr/bilgi-bankasi/kisisel-verilerin-korunmasi-kanununda-degisiklik ; https://www.erdem-erdem.av.tr/bilgi-bankasi/kabahatlerin-zaman-bakimindan-uygulanmasi-hakkinda-bilgi-notu
  - Konum verisinin "ozel nitelikli" olup olmadigi ve acik rizanin sart olup olmadigi: DOGRULANAMADI (aramada kesin kaynak cikmadi). Yorum: Konum, kisiyi dolayli tanimlayan kisisel veridir; ozel nitelikli veri listesinde sayilmaz (genel bilgim, dogrulanmadi). Hizmetin sunulmasi icin gerekli olan isleme "sozlesmenin ifasi" sebebine dayanabilir; yine de aydinlatma metni (6698 m.10), isletim sistemi izin ekrani ve uygulama ici primer fiilen riza/bilgilendirme akisi saglar. Aydinlatma metni ile acik riza ayri belgeler olmali.
  - Yurt disi aktarim: Gmail SMTP (Google), Nominatim (OSM), Google Maps/Sign-In, ve sunucu barindirma yeri yurt disindaysa yurt disina aktarim sayilir -> uygun guvence + aydinlatmada belirtme. Veri sorumlusu siciline (VERBİS) kayit esigi icin kaynak bulunamadi: DOGRULANAMADI.
  - Gerekli belgeler (Yorum): Gizlilik politikasi + KVKK aydinlatma metni (Turkce + Ingilizce), saklama/imha politikasi, veri sahibi basvuru kanali (e-posta/form), silme talebi sayfasi.

### 2.5 Hesaplar ve maliyet
- **Apple Developer Program:** $99/yil (bolgeye gore yerel para). Bireysel kayit: yasal ad satici adi olarak gorunur; 2FA'li Apple hesabi; adres/telefon dogrulamasi. Kurumsal: D-U-N-S, alan adli e-posta, herkese acik web sitesi gerekir. Turkiye'de kayit durumu sayfada yok: DOGRULANAMADI (kayit akisinda kontrol edilmeli). Kaynak: https://developer.apple.com/programs/enroll/
- **Google Play Console:** Bir kerelik $25; 18+; kisisel veya kurumsal hesap; Google yasal adla duzenlenmis resmi kimlik ve kredi karti isteyebilir (onceden ödenmis kart kabul edilmez); kisisel hesaplar yayin oncesi test sartlarini saglamali ve Play Console mobil uygulamasiyla bir Android cihaza erisimi dogrulamali. Kaynak: https://support.google.com/googleplay/android-developer/answer/6112435
- **Kapali test (kisisel hesaplar, 13 Kas 2023 sonrasi):** Uretim erisimi basvurusunda en az 12 test kullanicisi opt-in olmali ve 14 gun ARDISIK kalmali; sonra Dashboard'dan "Apply for production"; inceleme genelde 7 gun veya daha kisa. Kaynak: https://support.google.com/googleplay/android-developer/answer/14151465 . Yorum: Bu yuzden Play Console hesabi ve kapali test MIMKUN OLDUGUNCA ERKEN baslatilmali; tum yayin takviminin kritik yolu bu (en az 14 gun + inceleme). Kurumsal hesapta bu sart yok (kaynak sayfasi kisisel hesaplar icin yaziyor; kurumsal muafiyeti ayrica teyit edilmedi: DOGRULANAMADI).
- **Android developer verification (2026):** Play'den dagitan gelistiriciler otomatik kayitli sayilir; Eylul 2026'da yalnizca Brezilya, Endonezya, Singapur, Tayland'da baslayan koruma 2027'de kuresel olacak; Play disi dagitim icin ayri Android Developer Console hesabi var. Bizi dogrudan etkilemez (yalniz Play), bilgi icin. Kaynak: arama ozeti, https://developer.android.com/developer-verification (sayfa dogrudan okunmadi, ikincil: DOGRULANAMADI).
- **Expo EAS:** Ucretsiz plan: 15 Android + 15 iOS build (sifirlanma periyodu sayfada belirtilmiyor), dusuk oncelikli kuyruk (yoğun saatte 90+ dk), 45 dk zaman asimi; Starter $19/ay (45$ build kredisi, yuksek oncelik); Production $199/ay. Kaynak: https://expo.dev/pricing (guncel fiyat sayfasi, deger degisebilir).
- **Windows'tan iOS:** iOS build'ler Expo'nun macOS bulutunda calisir; EAS Submit "macOS, Linux ve Windows'ta calisir, iOS gondermek icin Mac gerekmez"; ucretli Apple Developer hesabi sart; ascAppId + App Store Connect API key. Mac ve Xcode yalnizca manuel yedek yol icin gerekli. Kaynaklar: https://docs.expo.dev/build/introduction/ ; https://docs.expo.dev/submit/ios/ . Not: Gercek cihaz test (ad hoc) icin cihaz UDID kaydi gerekir; TestFlight daha kolay (Yorum).

### 2.6 Teknik
- **Android imzalama:** AAB'yi upload key ile imzalayip yukleriz; Play App Signing uygulama imza anahtarini yonetir; yeni uygulamalarda Play App Signing zorunlu. Upload key kaybedilirse Console'dan sifirlanabilir. Kaynak: https://developer.android.com/studio/publish/app-signing . EAS imza anahtarini yonetir (eas credentials); EAS Submit icin Google Service Account key gerekir ve ilk surum icin manuel yukleme sart degil, varsayilan internal test kanalina olusturur. Kaynak: https://docs.expo.dev/submit/android/
- **Google Sign-In SHA-1'leri (Android):** (1) EAS/upload key sertifikasi SHA-1 (Play Console > Release > Setup > App integrity > Upload key certificate), (2) Play'den indirilen uretim uygulamasi icin App signing key certificate SHA-1 (ikisi de OAuth Android client'a eklenir; ayrica gelistirme dev-client icin debug/EAS development SHA-1). Kaynaklar: https://docs.expo.dev/guides/google-authentication/ ; https://developer.android.com/studio/publish/app-signing . Yorum: Play'e uygulama yuklenmeden uretim SHA-1 bilinmez -> ilk kapali test AAB'sini yukledikten sonra eklemek gerekir; yoksa Play'den kurulan surumde giris basarisiz olur ("DEVELOPER_ERROR").
- **Google Sign-In iOS:** iOS tipinde OAuth client ID olustur; ters cevrilmis client ID `com.googleusercontent.apps.<...>` URL scheme olarak Info.plist'e (CFBundleURLSchemes) ve `GIDClientID` eklenir. Runki'de plugin'de `iosUrlScheme` yer tutucusu duruyor ("REPLACE_WITH_IOS_CLIENT_ID") -> gercek deger sart (yer tutucu ile iOS build'i yayinlanamaz/giris calismaz). Kaynaklar: https://developers.google.com/identity/sign-in/ios/start-integrating ; https://react-native-google-signin.github.io/docs/setting-up/expo . Yorum: iOS'ta Google girisi tutulmazsa (secenek A) bu is tamamen kalkar.
- **iOS harita saglayicisi:** react-native-maps iOS'ta Apple Maps veya Google kullanabilir; Google icin `provider={PROVIDER_GOOGLE}`, Google Cloud'da "Maps SDK for iOS" acik, API key iOS uygulama kisitli (bundle id), anahtar `react-native-maps` plugin'inde `iosGoogleMapsApiKey` ile verilir; binary yeniden build edilir. Kaynak: https://docs.expo.dev/versions/v54.0.0/sdk/map-view/ . Runki'de `ios.config.googleMapsApiKey` yer tutucusu var (Expo Maps dokumaninin onerdigi plugin yoluyla ayni sey olmayabilir; dogrulanamadi). Yorum: En sade/ucuz yol iOS'ta Apple Maps (anahtar gerekmez); ama gorunum Android'den farkli olur. Eger iOS'ta Google tercih edilirse anahtar sart. Mevcut kod `PROVIDER_GOOGLE` kullaniyorsa iOS'ta anahtar zorunlu hale gelir - kod incelenmeli.
- **Target API (Play):** API 35 31 Agu 2025; API 36 icin yeni uygulamalar ve guncellemeler 31 Agu 2026'dan itibaren (uzatma 1 Kas 2026'ya kadar talep edilebiliyordu). Kaynak: https://support.google.com/googleplay/android-developer/answer/11926878 . Expo SDK 54 API 36 hedefler ve edge-to-edge'i zorunlu kilar. Kaynak: https://expo.dev/changelog/sdk-54 . Runki: SDK 54 -> uyumlu. Android 17 (API 37) icin konum dugmesi kurali 27 Oca 2027'de baslar (hedefleme sonrasi; bugun gecerli degil). Kaynak: https://support.google.com/googleplay/android-developer/answer/9799150
- **Apple SDK:** 28 Nis 2026'dan beri Xcode 26 / iOS 26 SDK ile build zorunlu; 9 Eyl 2026'dan beri iOS 13+ hedef; EAS SDK 54 icin Xcode 26 varsayilan. Kaynaklar: https://developer.apple.com/support/upcoming-requirements/ ; https://expo.dev/changelog/sdk-54
- **Surumleme:** `version` "1.0.0" (kullaniciya gorunen). Android icin `versionCode`, iOS icin `buildNumber` her yuklemede artmali; EAS `appVersionSource: remote` + `autoIncrement` onerilir (Yorum; Expo sayfasi okunmadi: DOGRULANAMADI). Su an `eas.json` projede YOK (Glob yalniz package.json/app.json dondurdu) -> olusturulmali (development/preview/production profilleri).
- **Diger kod bulgulari:** `android.blockedPermissions` ve `allowBackup:false` iyi. `FOREGROUND_SERVICE_LOCATION` mevcut (Android 14+ icin gerekli). `androidForegroundServiceIcon` ayarlanmamis (beyaz 96x96 PNG onerilir).

### 2.7 Magaza sayfasi
- **Apple ekran goruntuleri:** iPhone icin en az 1 (Dynamic Island orta ekran: 1179x2556 veya 1206x2622 px kabul), uygulama iPad'de calisiyorsa 13" iPad icin 1 (2064x2752 veya 2048x2732); boyut basina en fazla 10; JPEG/PNG, alfa yok. Runki'de `supportsTablet: true` -> iPad ekran goruntusu GEREKIR; gerekmesin istenirse `supportsTablet:false` (karar). Kaynak: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- **Apple yas derecesi:** Soru formu doldurulur (4+/9+/13+/16+/18+); 31 Oca 2026'dan itibaren yeni sisteme gore sorular cevaplanmis olmali. Yorum: Konum paylasimi (diger kullanicilarla) ve UGC yok -> muhtemelen 4+. Kaynaklar: https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions ; https://developer.apple.com/support/upcoming-requirements/
- **Apple destek URL'si + iletisim:** 1.5: uygulama ve Support URL kolay iletisim yolu icermeli; gizlilik politikasi URL'si zorunlu. Kaynak: guidelines.
- **Apple demo hesap:** 2.1(a): giris varsa demo hesap bilgisi gonderilmeli (ve arka sunucu ACIK olmali!); yasal/guvenlik nedeniyle mumkun degilse onceden onayla demo mod. Kaynak: guidelines. KRITIK: Backend su an gelistirici bilgisayarinda; inceleme sirasinda erisilebilir bir sunucu SART. E-posta kodu dogrulamasi inceleyiciyi bloklar -> demo hesap onceden dogrulanmis olmali ve kod gerektirmeden girilebilmeli (Yorum).
- **Google Play grafikleri:** Uygulama ikonu 512x512 PNG (<=1024 KB); feature graphic 1024x500; telefon ekran goruntusu 2-8 adet (kenar 320-3840 px, 9:16 veya 16:9); kisa aciklama 80 karakter. Kaynak: https://support.google.com/googleplay/android-developer/answer/9866151
- **Google Play ek formlari (App content):** Gizlilik politikasi, App access (giris gerektiren uygulamada inceleyici icin kimlik bilgisi), reklamlar, content rating (IARC anketi), target audience, Data safety, hesap silme, konum/foreground service beyanlari. Bu listenin ayrintisi icin resmi sayfa okunamadi (fetch kesildi): DOGRULANAMADI; Play Console panosu adimlari gosterir. Genel kaynak: https://support.google.com/googleplay/android-developer/answer/9859152 (sayfa dashboard'a yonlendiriyor).

## 3. Kontrol listesi

### 3.1 Yayindan ONCE ZORUNLU

| # | Madde | Sahip | Magaza |
|---|---|---|---|
| 1 | Apple Developer ($99) ve Play Console ($25) hesaplarini ac; Play kimlik/kart dogrulamasi | Urun sahibi | Ikisi |
| 2 | Play kapali test: 12 test kullanicisi, 14 ardisik gun, sonra "Apply for production" (ERKEN BASLA) | Urun sahibi | Play |
| 3 | Karar: iOS'ta Sign in with Apple ekle VEYA iOS'ta Google girisini kapat (4.8) | Urun sahibi + Frontend | Apple |
| 4 | Soft delete -> kalici silme (zamanlanmis is, kisa bekleme, kullaniciya bildirim, iliskili tum veri) | Backend | Ikisi |
| 5 | Herkese acik web sayfalari: gizlilik politikasi, hesap silme talebi, destek/iletisim (URL'ler) | Urun sahibi + Backend/web | Ikisi |
| 6 | Uygulama ici linkler: gizlilik politikasi (+ hesap silme yolu zaten Profil'de) | Frontend | Ikisi |
| 7 | Uretim backend'i: alan adi, HTTPS, calisan sunucu + DB, SMTP (Gmail SMTP uretim icin sinirli, transactional servis dusun) ve inceleme suresince 7/24 acik | Backend/Urun sahibi | Ikisi |
| 8 | Demo hesap (e-posta kodu gerektirmeyen, onceden dogrulanmis) ve App Review / Play App access notlari | Urun sahibi + Backend | Ikisi |
| 9 | Arka plan konum: prominent disclosure metni Play kriterlerine gore (konum + arka plan + ozellik), Permissions Declaration, FGS tur beyani, demo video | Urun sahibi + Frontend | Play |
| 10 | Apple: purpose strings netlestir, review notu, UIBackgroundModes gerekcesi | Frontend + Urun sahibi | Apple |
| 11 | Privacy labels (App Store Connect) + Data safety formu | Urun sahibi | Ikisi |
| 12 | Privacy manifest (`ios.privacyManifests`), TestFlight yuklemesi sonrasi Apple e-postalarini kontrol | Frontend | Apple |
| 13 | `eas.json` olustur, EAS Build (production AAB + iOS), versionCode/buildNumber yonetimi | Frontend | Ikisi |
| 14 | Google Sign-In: Android OAuth client (upload + Play app signing SHA-1) ve iOS client ID + URL scheme (iOS'ta kullanilacaksa) | Frontend/Urun sahibi | Ikisi |
| 15 | Harita: iOS saglayici karari; anahtar yer tutucusunu gercekle degistir veya Apple Maps; Android anahtarini kisitla ve repodan cikar (env/EAS secret) | Frontend + Urun sahibi | Ikisi |
| 16 | Magaza varliklari: ikon, ekran goruntuleri (iPhone 6.3"/6.9" + varsa iPad 13", Play 2-8 telefon), feature graphic 1024x500, kisa/uzun aciklama | Urun sahibi | Ikisi |
| 17 | Yas derecesi (Apple anketi) + IARC (Play), hedef kitle, reklam beyani | Urun sahibi | Ikisi |
| 18 | KVKK: aydinlatma metni, veri saklama/imha, basvuru kanali, yurt disi aktarim degerlendirmesi (avukat) | Urun sahibi | Hukuki |

### 3.2 ONERILEN

| Madde | Sahip |
|---|---|
| Android'de ACCESS_BACKGROUND_LOCATION'siz (yalniz on planda baslayan FGS) takibi cihazda dene; calisirsa izni kaldir (beyan yukunu azaltir) | Frontend |
| `androidForegroundServiceIcon` (beyaz 96x96) | Frontend |
| `UIBackgroundModes` tekrarini sadelestir (infoPlist + plugin) | Frontend |
| Hata izleme (Sentry vb.) eklenirse privacy label/Data safety'ye isle | Frontend/Urun sahibi |
| Backend: silme sonrasi yedek saklama suresi dokumani; log'larda konum minimizasyonu | Backend |
| Transactional e-posta servisi (Gmail SMTP kota/guvenilirlik riski) | Backend |
| TestFlight dahili test turu + Play dahili test; inceleme oncesi gercek cihazda tam kosu testi (ekran kapali) | Frontend |
| EAS Starter plan gerekirse (kuyruk/limit) | Urun sahibi |

## 4. Karar gerektiren noktalar

1. **iOS giris stratejisi:** (A) iOS'ta yalniz e-posta/sifre (Google gizli) vs (B) Sign in with Apple ekle. Etki: is yuku, kullanici surtusmesi.
2. **Silme modeli:** Anlik kalici silme mi, yoksa N gunluk geri alma penceresi mi (oneri: 7-14 gun, acik bilgilendirme)? Saklanacak veri var mi (yasal)?
3. **Arka plan konum izni:** ACCESS_BACKGROUND_LOCATION tutulsun mu (agir Play incelemesi, riski reddedilme) yoksa yalniz on plan FGS mi?
4. **iOS harita saglayicisi:** Apple Maps (anahtarsiz) vs Google (tutarli gorunum, anahtar + kisitlama).
5. **iPad destegi:** `supportsTablet` kapatip iPad ekran goruntusu isinden kacinmak?
6. **Hesap turu:** Bireysel (Play'de 12/14 test sarti, Apple'da yasal adin satici adi olarak gorunmesi) vs kurumsal (D-U-N-S, sirket gerektirir).
7. **Barindirma ve KVKK:** Sunucu konumu (Turkiye/AB/ABD) -> yurt disi aktarim yukumlulukleri.
8. **Yayin sirasi:** Play kapali test 14+ gun surdugu icin Android once (kapali test) + iOS paralel TestFlight onerilir.

## 5. Dogrulanamayanlar (ozet)
- 4.8'de e-posta/sifrenin "equivalent option" sayilip sayilmadigina dair Apple aciklamasi.
- Hesap silme icin kesin bekleme gun sayisi (iki magazada da belirtilmemis).
- Apple inceleme notlari/arka plan konum gerekce metni icin resmi rehber.
- FGS ile arka plan izni olmadan takibin Play/Android resmi teyidi.
- Konumun KVKK'da ozel nitelikli sayilmasi, VERBİS esigi, birincil KVKK kaynagi.
- Turkiye'den Apple Developer kaydi, Play kurumsal hesabin kapali test muafiyeti.
- EAS `autoIncrement`/`appVersionSource` ayrintilari, Play App content form listesi.

## 6. Kaynaklar
- https://developer.apple.com/app-store/review/guidelines/
- https://developer.apple.com/support/offering-account-deletion-in-your-app/
- https://developer.apple.com/app-store/app-privacy-details/
- https://developer.apple.com/support/upcoming-requirements/
- https://developer.apple.com/programs/enroll/
- https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions
- https://support.google.com/googleplay/android-developer/answer/13327111
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://support.google.com/googleplay/android-developer/answer/9799150
- https://support.google.com/googleplay/android-developer/answer/13392821
- https://support.google.com/googleplay/android-developer/answer/10787469
- https://support.google.com/googleplay/android-developer/answer/9866151
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/9859152
- https://developer.android.com/studio/publish/app-signing
- https://developer.android.com/develop/sensors-and-location/location/permissions/background
- https://developer.android.com/developer-verification
- https://docs.expo.dev/versions/v54.0.0/sdk/location/
- https://docs.expo.dev/versions/v54.0.0/sdk/map-view/
- https://docs.expo.dev/guides/apple-privacy/
- https://docs.expo.dev/guides/google-authentication/
- https://docs.expo.dev/submit/introduction/ , https://docs.expo.dev/submit/ios/ , https://docs.expo.dev/submit/android/
- https://docs.expo.dev/build/introduction/
- https://expo.dev/pricing , https://expo.dev/changelog/sdk-54
- https://developers.google.com/identity/sign-in/ios/start-integrating
- https://react-native-google-signin.github.io/docs/setting-up/expo
- https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim
- https://www.erdem-erdem.av.tr/bilgi-bankasi/kisisel-verilerin-korunmasi-kanununda-degisiklik

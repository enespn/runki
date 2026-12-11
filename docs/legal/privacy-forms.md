<!-- TASLAK - yayindan once hukuki inceleme onerilir. Formlari doldurmadan once bu dosyadaki "kod dayanagi" sutunlarini son koda gore tekrar dogrula. -->
# Apple App Privacy ve Google Play Data safety - cevaplar (kodla gerekceli)

Kaynaklar: Apple https://developer.apple.com/app-store/app-privacy-details/ ; Play https://support.google.com/googleplay/android-developer/answer/10787469 . Tanimlar: iki formda da "toplama" = verinin cihaz DISINA aktarilmasi (ucuncu taraf SDK'lar dahil). Sadece cihazda islenen veri "toplanmis" sayilmaz.

## 0. Kodda dogrulanan olgular (cevaplarin dayanagi)

| Olgu | Kanit |
|---|---|
| Sunucuya giden kosu verisi yalniz `distance, duration, started_at, ended_at, client_id` | `mobile/src/types/run.ts` (`CreateRunInput`), `backend/src/validators/runValidator.js`, `backend/src/models/Run.js` (koordinat kolonu YOK) |
| GPS noktalari (`GpsFix`) yalniz cihazda; kosu oturumu `AsyncStorage`'da, son pozisyon/anchor dahil | `mobile/src/features/run/logic/types.ts`, `storage/activeRun.ts` |
| Rota: ad, etiketler, baslangic/bitis lat-lng, sanal konum, mesafeler SUNUCUDA | `backend/src/models/Path.js` |
| Kullanici: e-posta, ad, avatar URL (Google), bcrypt sifre ozeti, google_sub, e-posta dogrulama durumu, rol | `backend/src/models/User.js`, `services/passwordAuthService.js` (bcryptjs) |
| Oturum: refresh token SHA-256 ozeti + `user_agent` (<=512) | `backend/src/models/RefreshToken.js` |
| E-posta kodu: HMAC ozeti, amac, deneme sayisi | `backend/src/models/EmailCode.js`; e-posta Gmail SMTP: `services/mailService.js` (varsayilan `smtp.gmail.com:465`) |
| Yer arama metni / secilen koordinat -> backend -> Nominatim; 24 sa bellek onbellegi; hesap bilgisi gitmez, UA sabit | `backend/src/services/geocodeService.js`, `controllers/geocodeController.js`; rota `requireAuth` arkasinda |
| Reklam/izleme/analitik/crash SDK YOK | `mobile/package.json` bagimliliklari (Sentry, Firebase, Crashlytics, Amplitude, Mixpanel, AdMob, PostHog, Segment aranip bulunmadi); backend'de yalniz dev'de calisan `requestLogger` (URL/durum/sure, IP yok) |
| Harita: Android Google Maps (`PROVIDER_GOOGLE`), iOS saglayici `undefined` = Apple Maps | `mobile/src/hooks/useMapAppearance.ts` (not: `app.json` iOS'ta Google anahtari yer tutucusu duruyor; iOS kodu kullanmiyor) |
| Giris: Google (sunucuda ID token dogrulamasi) + e-posta/sifre. iOS'ta Google gizlenecek (karar) | `backend/src/services/googleVerifier.js`, `authService.js` |
| Hesap silme: bugunku kod yalniz `deactivated_at` koyuyor; **kalici silme isi henuz YOK** (karar: 14 gun, `ACCOUNT_DELETION_GRACE_DAYS` ortam degiskeni tanimli) | `services/userService.js`, `config/env.js` |

**YAYIN ONCESI UYARI:** Formlarda "silme talebi sunuyoruz / 14 gunde siliniyor" beyan edeceksiniz; kalici silme isi yazilip test edilmeden bu beyan dogru olmaz.

## 1. Apple App Privacy (App Store Connect > App Privacy)

### 1.1 Ust duzey sorular
| Soru | Cevap | Gerekce |
|---|---|---|
| Do you or your third-party partners collect data from this app? | **Yes** | Hesap/rota/kosu sunucuya gidiyor |
| Privacy Policy URL | `[PRIVACY URL]` = backend `/privacy` | |
| Does any data type below track users (ATT)? | **No** | Reklam/veri brokeri/izleme yok. ATT izni gerekmez, `NSUserTrackingUsageDescription` EKLENMEZ |

### 1.2 Veri turleri (hepsi: Linked to the user = Yes; Used for tracking = No)

| Apple kategorisi > tur | Toplaniyor mu | Amac | Kod dayanagi |
|---|---|---|---|
| Contact Info > Email Address | Evet | App Functionality | `users.email` |
| Contact Info > Name | Evet | App Functionality | `users.name` (iOS'ta kullanicinin yazdigi ad) |
| Identifiers > User ID | Evet | App Functionality | `users.id` (UUID) |
| Health & Fitness > Fitness | Evet | App Functionality | `runs.distance/duration/started_at/ended_at` |
| User Content > Other User Content | Evet | App Functionality | Rota adi/etiketleri/noktalari (`paths`) |
| Search History | **Muhafazakar oneri: Evet, "not linked to user"**, App Functionality | Yer arama metni sunucuya gelir ve <=24 sa bellekte onbelleklenir; hesaba baglanmaz ve DB'ye yazilmaz | `geocodeService.js` |
| Location (Precise/Coarse) | **Hayir (onerilen)** | Cihaz konumu (GPS) cihazdan cikmaz. Kullanicinin haritada sectigi rota noktalari "kullanici icerigi"dir, cihaz konumu degil. | Kosu istegi koordinat tasimaz (`CreateRunInput`) |
| Sensitive Info, Contacts, Financial Info, Purchases, Browsing History, Usage Data, Diagnostics, Photos/Videos, Audio, Gameplay Content, Customer Support, Surroundings, Body, Other Data | **Hayir** | Kod bu verileri toplamiyor | SDK taramasi (yukarida) |

Yargi notlari:
1. **Location:** Karar "toplanmiyor". Risk: inceleyici, rota baslangic noktasi ev olabilir diye soru sorabilir; muhafazakar alternatif "Coarse Location - linked - App Functionality" isaretlemektir (asiri beyan, reddedilme riski dusuk). Karar urun sahibi/avukat.
2. **Diagnostics / IP:** SDK yok; ancak barindirma saglayicisi erisim loglarinda IP tutabilir. Apple'a gore gercek zamanli isleyip tutulmayan veri "toplama" sayilmaz; sagliyici log tutuyorsa `Other Data` + diagnostics degerlendirilebilir (barindirma secildikten sonra dogrula).
3. **Sifre:** Apple listesinde ayri tur degil; hesap bilgisi (email) kapsaminda.
4. **Google profil foto URL'si:** Yalniz Android Google girisinde; iOS'ta Google gizlenecegi icin iOS formuna girmez. (iOS'ta Google kalirsa: User Content > Photos or Videos degil, "Other User Content" altinda degerlendirin; Sign in with Apple da zorunlu olur.)
5. **Harita:** iOS'ta Apple Maps; ek beyan gerekmez.

## 2. Google Play Data safety (Play Console > App content > Data safety)

### 2.1 Ust duzey sorular
| Soru | Cevap | Gerekce |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes** | |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (yalniz uretimde HTTPS API kullanilacaksa) | Barindirma alt alan adinda otomatik HTTPS; `http://` API URL'si kalmamali |
| Do you provide a way for users to request that their data be deleted? | **Yes** | Uygulama ici (Profile > Delete account) + web `/account-deletion`; "kalici silme 14 gun" beyani kod hazir olunca gecerli |
| Delete-account URL | `[backend]/account-deletion` | |
| Independent security review / Families policy | No / No | |
| Data shared with third parties | **No** (onerilen) | Hosting ve Gmail SMTP "service provider/processor" (Play: sizin adiniza isleyen hizmet saglayiciya aktarim "paylasim" degildir). Nominatim da sunucumuzun cagirdigi bir yer-arama hizmeti olarak degerlendirildi; bu yorum belirsiz, politika notuna bakin. |

### 2.2 Veri turleri (Collected = Yes, Shared = No; Ephemeral = No; zorunlu mu: Required)

| Play kategorisi > tur | Toplaniyor | Amac | Kod dayanagi |
|---|---|---|---|
| Personal info > Name | Evet | App functionality, Account management | `users.name` |
| Personal info > Email address | Evet | App functionality, Account management | `users.email`; SMTP ile kod |
| Personal info > User IDs | Evet | App functionality, Account management | `users.id`, `google_sub` |
| Personal info > Other info (profil foto URL'si) | Evet (yalniz Google girisi) | Account management | `users.avatar_url`; Play'in bu veriyi hangi turde istedigi belirsiz, "Photos" yerine bu secenek onerildi |
| Health and fitness > Fitness info | Evet | App functionality | Kosu mesafe/sure/zaman |
| App activity > Other user-generated content | Evet | App functionality | Rota ad/etiketleri/noktalari |
| App activity > In-app search history | Evet (muhafazakar) | App functionality | Yer arama metni (hesaba bagli degil, bellekte <=24 sa) |
| Location > Approximate / Precise location | **Hayir (onerilen)** | -- | GPS cihazdan cikmaz; yargi notu Apple 1.2 ile ayni |
| Device or other IDs | **Hayir** (kendi kodumuz); Google Maps SDK icin bakiniz asagi | -- | |
| App info and performance (crash logs, diagnostics) | Hayir | -- | Crash/analitik SDK yok |
| Financial, Messages, Photos & videos, Audio, Files, Calendar, Contacts, Web browsing | Hayir | -- | |

SDK uyarisi: Android'de Google Maps SDK ve Google Sign-In kendi verisini toplayabilir. Play, SDK'larin topladigi veriyi de sizin beyaninizda ister. Maps SDK ve Google Sign-In icin Google'in "Google Play SDK Index"/Maps veri guvenligi rehberinde yayimladigi beyani kontrol edip (ornegin IP adresi/cihaz kimligi) forma ekleyin. Bu rehberin guncel icerigini dogrulamadim: DOGRULANAMADI.

### 2.3 Diger Play "App content" cevaplari (ilgili olanlar)
- Ads: **No, my app does not contain ads.**
- App access: giris gerekli; demo hesap = `[DEMO EMAIL]` / `[DEMO PASSWORD]` (onceden dogrulanmis; e-posta kodu istemez).
- Location permissions / Foreground service: `store-listing.md` bolum 7-8.
- Health apps: tibbi iddia yok; "fitness/activity" sec.
- Target audience: 13+ (cocuk degil); bkz. `store-listing.md` bolum 5.
- Data deletion: yukaridaki URL.

## 3. Tutarlilik kontrol listesi (form <-> politika <-> kod)
- [ ] Gizlilik sayfasi "GPS izi gonderilmez" diyor; kod bunu dogruluyor (`runValidator.js` koordinat kabul etmiyor). Ileride kosu rotasi/harita izi yuklenirse formlar, politika ve izin metinleri GUNCELLENMELI.
- [ ] Crash raporlama (Sentry vb.) eklenirse: Apple Diagnostics > Crash Data, Play App info and performance > Crash logs + politika guncellemesi.
- [ ] Gmail yerine baska SMTP/transactional servis secilirse politikadaki alicilar guncellenir.
- [ ] Barindirma saglayicisi/bolgesi secilince politikadaki `[HOSTING PROVIDER / REGION]` ve yedek suresi doldurulur.
- [ ] Kalici silme isi (14 gun) yazildiktan ve test edildikten sonra form beyanlari gecerli olur.
- [ ] iOS: `NSUserTrackingUsageDescription` yok; Google giris gizlendi veya Sign in with Apple var.

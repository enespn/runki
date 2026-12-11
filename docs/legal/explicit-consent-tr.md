<!-- TASLAK - yayindan once hukuki inceleme onerilir. -->
# Runki - Açık Rıza Metni (TASLAK, KOŞULLU)

## Açık rıza gerekli mi? Değerlendirme (hukuki görüş değildir)

| Konu | Değerlendirme |
|---|---|
| Çekirdek hizmet (hesap, rota, koşu mesafesi/süresi, giriş, e-posta kodu) | KVKK m.5/2-c (sözleşmenin ifası) ve m.5/2-f (meşru menfaat, güvenlik) yeterli görünüyor. Açık rıza **gerekmez**; hatta hizmetin ön koşulu olarak istenen "rıza" geçerli (özgür irade) sayılmaz, bu yüzden **kullanmamak** daha güvenli. |
| Konum | Konum, KVKK m.6 özel nitelikli veri listesinde yok (m.6/1 listesi: ırk, etnik köken, siyasi düşünce, felsefi inanç, din/mezhep, kılık-kıyafet, dernek/vakıf/sendika üyeliği, **sağlık**, cinsel hayat, ceza mahkûmiyeti/güvenlik tedbirleri, biyometrik ve genetik veri). Ayrıca konum yalnızca cihazda işleniyor, sunucuya gitmiyor. İşletim sistemi izin penceresi + uygulama içi bilgilendirme (primer) yeterli ek şeffaflığı sağlar. |
| Koşu mesafesi/süre/tempo ("spor/fitness verisi") | **Gri alan.** Mesafe/süre kendiliğinden "sağlık verisi" sayılmayabilir, ancak bazı hukukçular/Kurul uygulaması fitness verisini sağlık verisiyle ilişkilendirebilir. Böyle sınıflandırılırsa m.6 gereği **açık rıza** (veya m.6/3 sınırlı hâller) gerekir. Avukata sorulmalı. Konservatif seçenek: aşağıdaki Bölüm A. |
| Yurt dışına aktarım (barındırma, Google SMTP/Giriş/Haritalar, Nominatim) | 7499 sayılı Kanun (m.9 değişikliği) sonrası açık rıza yurt dışı aktarım için sürdürülebilir bir genel dayanak **değil**; yalnızca arızi aktarımlarda kalır. Düzenli aktarım için yeterlilik kararı veya uygun güvence (standart sözleşme/BCR) gerekir. Standart sözleşmeler imzalandıktan sonra 5 iş günü içinde Kurum'a bildirilmelidir (kaynak: KVKK duyuruları, https://www.kvkk.gov.tr/Icerik/8043/Standart-Sozlesme-Bildirim-Modulu-Hakkinda-Kamuoyu-Duyurusu ; https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim ). Büyük platformlar (Google, hosting) kendi veri işleme/aktarım şartlarını sunar; bunların KVKK standart sözleşmesi yerine geçip geçmediği hukukçu tarafından teyit edilmeli. Bu nedenle bu metin yurt dışı aktarım için "tek dayanak" olarak **önerilmez**. |
| Aydınlatma ile ayrı | Kurul, aydınlatma metni ile açık rızanın ayrı belgeler olmasını ister (ikincil kaynak: erdem-erdem.av.tr; birincil kaynak doğrulanamadı). Bu nedenle bu metin gizlilik sayfasına gömülmez, ayrı gösterilir. |

**Sonuç (öneri):** Varsayılan yol: açık rıza istemeden yayın (çekirdek hizmet m.5/2-c). Avukat "fitness verisi = sağlık verisi" derse veya konservatif davranılmak istenirse Bölüm A kullanılır. Bölüm B (yurt dışı aktarım) yalnızca avukat arızi aktarım için ayrıca isterse eklenir.

## Uygulamada nerede gösterilmeli (Bölüm A kullanılırsa)

1. **Kayıt ekranı (e-posta/şifre) ve ilk Google girişi**: hesap oluşturulmadan hemen önce, gizlilik/aydınlatma linkinden **ayrı**, işaretsiz (varsayılan boş) bir onay kutusu. Gizlilik politikasını kabul ile açık rıza **tek kutuda birleştirilmemeli**.
2. Rıza zorunlu hale getirilecekse hizmetten faydalanmanın şartı olarak sunulmamalı (özgür irade). Fitness verisi gerçekten açık rıza gerektiriyorsa, reddeden kullanıcıya koşu istatistiği olmadan kullanım seçeneği veya açık gerekçe düşünülmeli; bu tasarım kararı avukatla verilmeli.
3. **Profil ekranı**: "Rızayı geri çek" bağlantısı (geri çekme, verme kadar kolay olmalı). Geri çekmek hesap silme akışına veya ilgili özelliğin kapatılmasına yönlendirebilir.
4. Rıza kaydı: rıza metninin sürümü, zaman damgası, kullanıcı kimliği sunucuda tutulmalı (şu an backend'de bu alan **yok**; gerekirse ayrı iş: `consents` tablosu).
5. Konum izni öncesi mevcut "primer" ekranı rıza değil bilgilendirmedir; ayrı kalmalı.

## Bölüm A - Spor/Koşu verilerinin işlenmesine açık rıza (taslak)

> **Runki Açık Rıza Metni**
>
> Veri sorumlusu [DEVELOPER NAME] tarafından, Kişisel Verilerin Korunması Aydınlatma Metni'nde belirtilen çerçevede, koşu mesafem, koşu sürem, başlangıç/bitiş zamanım, koşu geçmişim, istatistiklerim ve tempo bilgilerim gibi spor ve fiziksel aktivite verilerimin; yalnızca rotalarımdaki ilerlemeyi hesaplamak, geçmiş ve istatistiklerimi göstermek amaçlarıyla işlenmesine ve [HOSTING PROVIDER / REGION] sunucularında saklanmasına, aydınlatma metnini okuyup anladığımı belirterek **açık rıza veriyorum.**
>
> Rızamı dilediğim zaman Profil > "Rızayı geri çek" veya [SUPPORT EMAIL] üzerinden geri çekebileceğimi, geri çekmenin önceki işlemlerin hukuka uygunluğunu etkilemeyeceğini biliyorum.
>
> [ ] Yukarıdaki metni okudum, açık rıza veriyorum.

(Aydınlatma metni: /privacy/tr. Kutu işaretsiz başlar.)

## Bölüm B - Yurt dışına aktarım (YALNIZCA avukat isterse; sürdürülebilir dayanak değildir)

> Kişisel verilerimin (e-posta adresi; Google ile girişte Google'ın ilettiği profil bilgileri; yer arama metni) hizmetin sunulması için [HOSTING PROVIDER / REGION], Google (e-posta gönderimi, giriş ve harita hizmetleri) ve OpenStreetMap Vakfı (yer arama) tarafından yurt dışında işlenmesine ve bu amaçlarla yurt dışına aktarılmasına, aydınlatma metnini okuyup anlayarak açık rıza veriyorum.
>
> [ ] Okudum, açık rıza veriyorum.

Not: Bu rıza tek başına m.9'un uygun güvence şartını sağlamaz; standart sözleşme/BCR veya yeterlilik kararı süreci ayrıca yürütülmelidir.

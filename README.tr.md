# X Cleaner

[English](README.md) · **Türkçe** · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md)

Brave'de X sayfasının sağ üstüne küçük bir panel ekler. Açık sohbeti arşivler, arşivlenen mesajların yanına işaret koyar, mesajlarını ve gönderilerini siler. Hiçbir yere veri göndermez; ekrandaki düğmelere senin yerine basar.

**Dil:** panel başlığının yanındaki menüden TR, EN, DE, ES ya da FR seç; sayfa yenilenir. Yalnız programın yazıları değişir; X’in arayüzü Türkçe ya da İngilizce olmalı.

## Bilmen gerekenler

- **Silme geri alınamaz.** Önce arşivle.
- **Karşı tarafın mesajları onun hesabından silinemez.** "Herkes için sil" yalnız kendi mesajlarında vardır (yöneticisi olduğun gruplar hariç). Karşı tarafınkileri yalnız kendi ekranından kaldırabilirsin.
- **X, site üzerinde otomasyonu kurallarında yasaklıyor.** Hesabın kısıtlanabilir ya da askıya alınabilir; rastgele bekleme ve mola bu riski kaldırmaz. Bekleme süresini düşürme.
- Sohbet taranarak silme gerçek X'te denendi. **Arşivden silme** ve **ikili doğrulama** henüz yalnız yapay sohbette sınandı: ilk seferde "En fazla" **1** ile başla.

## Kurulum (bir kez)

1. Adres çubuğuna `brave://extensions` yaz.
2. Sağ üstten **Geliştirici modu**nu aç.
3. **Paketlenmemiş öğe yükle** → bu klasörün içindeki `x-cleaner` klasörünü seç.
4. Eklentide **Ayrıntılar** → **Gizli pencerede izin ver**'i aç.
5. Gizli pencerede x.com'u aç (açıksa F5). Panel sağ üstte görünür.

## Eklentiyi güncelledikten sonra

`brave://extensions` → X Cleaner'de **↻** (yeniden yükle) → X sekmesine dön → **F5**. Panel başlığında sürüm numarası (0.17.0) görünür.

Silme işi sürerken güncelleme yapma ve sayfayı yenileme; iş biter ya da durdurursan güncelle.

## Arşiv (hiçbir şey silmez)

Sohbeti aç → **Arşivle** → ikisinden birini seç:

- **Eski arşive yalnız yenileri ekle:** eski `X-Archive_…html` dosyasını seçersin. Eklenti aşağıdan yukarı okur, arşivde olan 30 mesajı art arda görünce durur ve **yeni bir dosya** indirir (eski mesajlar + yeniler). Eski dosya olduğu gibi durur.
- **Baştan hepsini arşivle:** sohbetin tamamını okur.

Eski arşivinde mesaj kimliği yoksa (eski sürümle indirildiyse) program söyler; bir kez baştan arşivle.

Dosya çift tıklayınca sohbet görünümünde açılır. **Özel mesajlarını şifresiz içerir.** Video ve sesli mesajlar alınmaz. Geç yüklenen bir görsel arşive girmemiş olabilir; önemli görselleri gözle kontrol et.

## Mesajların yanındaki işaretler

Arşivlenen sohbeti açtığında her mesajın yanında işaret çıkar, taramaya gerek yoktur:

- **✓ a1b2c3** — arşivde.
- **● yok a1b2c3** — arşivde yok (yeni ya da atlanmış).

Sondaki kısa kod, arşiv dosyasında aynı mesajın altında da yazar. Eşleştirme kısa kodla değil, X'in mesaja verdiği tam kimlikle yapılır; iki mesajın karışması beklenmez.

İşaretler için eklenti **yalnız mesaj kimliklerini** (yazı yok) bu bilgisayarda saklar. Gizli pencereyi kapatsan da kalır. Silmek için: **Gelişmiş → Bu sohbetin arşiv kaydını unut**.

**Tüm sohbeti kontrol et:** sohbeti baştan sona okur, arşivde olmayanları sayar. Eksik varsa **Eksikleri arşive ekle** çıkar; arşiv dosyasını seçince eksikler doğru yerlerine konur.

## Mesaj silme

**Mesajları sil** bölümünü aç. Ya **kendi mesajların (herkesten)** ya da **karşı tarafınkiler (yalnız benden)** silinir; ikisi aynı işte yapılmaz.

### "Sadece ben"e basılmaması için

X'te kendi mesajında **Sil**, aynı menüde üstte **Sadece ben**, altında kırmızı **Herkes** satırını açar; **Herkes** ikinci bir uyarı olmadan siler. Program yalnız iki satıra basar: **Sil**, sonra **Herkes**.

1. Mesaj, sayfadaki iki ayrı işarete göre de senin olmalı. Biri farklıysa atlanır.
2. Satırın yazısı tam **Herkes** olmalı, tek olmalı ve **kırmızı** olmalı. Yoksa hiçbir şeye basılmaz; kırmızı değilse, iki tane varsa ya da fazladan bir pencere çıkarsa silme tümden durur.
3. İş boyunca **Sadece ben** / **Benim için** yazan satıra giden her tıklama engellenir ve silme durur.
4. İş bitince kayıtta programın gerçekten bastığı satırlar sayılır (ör. `"sil" ×10, "herkes" ×10`).

Program hangi satıra bastığını güvenceye alır; bastıktan sonra silmeyi X yapar, onu buradan doğrulayamaz.

### İlk silme

1. Arşivle.
2. Sohbete `deneme` yaz.
3. **Prova (silmez)**: en alttakileri sildiysen program yukarı çıkıp kalan son mesajını bulur. Program menüyü açar, basacağı satırı sarı çerçeveyle gösterir ve silmeden kapatır. Çerçeve **Herkes**'teyse **Evet**.
4. "En fazla" **1** iken **Sil**'e iki kez bas; `deneme` gitmeli.
5. Sorun yoksa 10 yaz, sonra boş bırak (hepsi).

**Prova (silmez)** düğmesi **Mesajları sil** bölümünde hep durur; istediğin zaman basabilirsin. Her yeni sekmede ve her güncellemeden sonra bir kez yapmadan **Sil** açılmaz. Prova "tanınmadı" ya da "kırmızı değil" diye durursa **Gelişmiş → İncele** raporunu bir GitHub issue'suna ekle.

### Nereden başlasın

- **Son mesajdan geriye** / **İlk mesajdan ileriye:** sohbetin bir ucundan.
- **Ekrandaki yerden geriye / ileriye:** sohbeti istediğin yere kaydır; program oradan devam eder, başa dönmez.
- **Şu koddan başla:** mesajın yanındaki (`✓ a1b2c3`) ya da arşiv dosyasındaki 6 haneli kodu yaz. Yön, listedeki seçime göre (geriye / ileriye). Program kodu en alttan yukarı tarayarak bulur.
- **Kaldığım yerden:** bir silmeden sonra kendiliğinden seçilir. Kalınan yer sayfayı kapatsan da hatırlanır.

X'te bir mesaja doğrudan atlanamıyor; sohbet kaydırdıkça yükleniyor. Program bu yüzden kaydırır ama artık sabit beklemeden.

**"Herkes" olmayan mesajlar** bir kez denenir, sonra hatırlanıp menüsü açılmadan geçilir. Yeniden denetmek için: **Gelişmiş → Kalınan yeri ve atlananları unut** (program güncellenince de yeniden denenir).

## Arşivden koda göre silme

Program mesajları sohbette arayıp bulmaz; neyi sileceğini arşiv dosyandan bilir.

1. **Mesajları sil** → sıradan **Arşivden: koddan eskiye (yukarı)** ya da **koddan yeniye (aşağı)** seç.
2. **Arşiv dosyasını seç** → `X-Archive_…html`.
3. Kutuya başlangıç kodunu yaz (boşsa en yeniden eskiye / en eskiden yeniye).
4. "En fazla"ya sayıyı yaz (ör. 1000). **Say** dosyadan kaç mesaj olduğunu gösterir, sohbete dokunmaz.
5. **Sil**'e iki kez bas.

Ne yapar:

- Arşivde koddan itibaren senin mesajlarını sıraya dizer ve **yalnız o listedeki** mesajlara dokunur. Arşivden sonra yazdıklarına dokunmaz.
- X'te bir mesaja doğrudan atlanamadığı için oraya kaydırarak gider; eski mesajlar yüklenirken bu zaman alır. X'in silme sınırı (15 dakikada 500) aynen geçerlidir, yani silme X'te hızlanmaz; kazanç, mesajları yeniden aramamaktır.
- Sohbette artık olmayanları (önceden silinmiş) geçer ve sayısını yazar.
- İş bitince **yeni bir arşiv dosyası** iner: silinenlerin altında **Bu mesaj silindi** yazar, üstü çizilidir. Eski dosya olduğu gibi durur. Panel bu yeni listeyle devam eder.
- Aynı kodla yeniden başlatırsan silinenleri atlayıp kalanlardan sürer.

"Silindi" kaydı yalnız bu eklentinin (0.16.0 ve sonrası) sildikleri için tutulur. Daha önce sildiklerin işaretlenmez. Brave "birden çok dosya indirilsin mi" diye sorarsa izin ver.

## İkili doğrulama (hiçbir şey silmez)

**Arşiv** bölümü → **İkili doğrulama** → arşiv dosyasını seç. Listedeki her mesaj sohbette aranır (✓), sonra sohbet bir kez daha taranır (✓✓). Silinenler **⌫ Bu mesaj silindi** diye görünür ve sorun sayılmaz. "Silindi" denip sohbette hâlâ duran mesaj kırmızı çıkar. Sonucu **⬇ Sonucu indir** ile kaydedebilirsin. Uzun sohbette dakikalar sürer; sekmeyi önde tut.

### Yanlış mesajı silmemek için

- Program yalnız başladığı yerden itibaren, gidiş yönünde ve **sırayla** siler. İş sürerken sohbeti kaydırırsan önce kaldığı yere döner; dönemezse durur.
- "Son mesajdan geriye" iken iş sürerken senin yeni gönderdiğin mesaja dokunmaz.
- **Durdur**'a basınca ya da **başka sohbete geçince** menüsü açık olan mesaj da silinmez. (**Herkes**'e basılmışsa o mesaj gitmiştir.)
- Onay yazısı nereden başlayacağını da söyler (`Emin misin? 1 adet silinecek · son mesajdan geriye`). Okumadan ikinci kez basma.
- Ulaşamadığı mesajı geçerse kayda kodunu yazar.

Bu kurallar `test\safety.html` ile yapay sohbette sınanır; gerçek X'e gidilmez.


### Tarih aralığı

İki uç da dahil; boş taraf sınırsız. Tarih gün başlıklarından okunur; önce **Say**'a basıp kontrol et. Tarihi okunamayan mesaja dokunulmaz. Yalnız "Son mesajdan" ve "İlk mesajdan" ile kullanılır.

## Gönderi silme

1. **Gönderiler** sekmesinde bir tarih seç.
2. **Bu tarihten eskileri aramada aç**'a bas.
3. Sayfa yenilenince tarihi tekrar seç, "En fazla" **1**, **Sil**'e iki kez bas. "Kullanıcı adın" boş kalırsa elle yaz.
4. Kayıttaki **aç** bağlantısı "Bu sayfa mevcut değil" demeli.

Profil akışı yalnız son ~3200 gönderiyi gösterir; daha eskiler için arama yolunu kullan.

## Bekleme ve mola (mesaj ve gönderi)

- **Bekleme 2 – 2.5 sn:** her silmeden sonra bu iki sayı arasında rastgele beklenir.
- **Arada mola ver:** isteğe bağlı. "Her 40 silmede 5 dk" gibi; sayıyı ve süreyi sen seçersin.
- **X "bekle" derse:** mola kapalı olsa da program bekler (kutudaki süre, yazılmadıysa 5 dk), sonra kaldığı yerden sürer. Üst üste olursa süre uzar; üç moladan sonra hâlâ izin yoksa durur. Mola açıksa art arda 3 hata da aynı sayılır.
- Molayı **Durdur** ile kesebilirsin. Mola boyunca sekme açık ve önde kalmalı.

### X'in sayacı

X her silme isteğine kendi sayacını yazıyor. Gönderide gerçek X'te görülen: **bir dönemde 50 silme**, ardından yazdığı saate kadar ret (24.12.2026). Eklenti bunu **Sil** düğmesinin altında gösterir: `X sayacı (deleteTweetMutation): 37 / 50 kaldı, sıfırlanma 14:32.`

- **Sayaç dolunca program o saate kadar kendisi bekler**, sonra devam eder. Bunun için "Arada mola ver"i açman gerekmez; **Durdur** ile kesebilirsin. Sekme açık ve önde kalmalı, bilgisayar uykuya geçmemeli.
- **X reddederse "Silinmedi" yazar** ve o gönderiyi sayıya katmaz. X gönderiyi ekrandan kaldırmış gibi gösterebilir; yenileyince geri gelir, programı yeniden çalıştır.
- 0.14.0'dan önce X reddettiği halde "Silindi" yazmış olabilir. Sayfayı yenileyip kalanları yeniden sil.
- "X bu istekte sayaç göndermiyor" yazarsa o işlemde (ör. repost ya da mesaj) sayı yok demektir; o zaman mola ayarların ve "bekle" uyarısı geçerlidir.
- Mesaj silmede sayaç gelip gelmediği henüz görülmedi.

Eklenti bunun için yalnız silme isteklerinin yanıt başlıklarına bakar; istek göndermez, çerez ve içerik okumaz.

## Bir şey çalışmazsa

**Gelişmiş → İncele (silmez)** → çıkan raporu bir GitHub issue'suna ekle. Mesaj metni, kullanıcı adı ve kimlik numarası konmaz.

Çalışırken X sekmesini önde tut ve pencereyi başka pencereyle tamamen kapatma: çizilmeyen sayfada tarama bekler.

## Lisans

Telif © 2026 ANdATIon. [GNU AGPL-3.0](LICENSE): kullanabilir, değiştirebilir ve dağıtabilirsin; dağıtır ya da ağ üzerinden hizmet olarak sunarsan kaynak kodunu aynı lisansla açman gerekir.

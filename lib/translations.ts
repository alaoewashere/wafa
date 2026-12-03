export type Locale = "ar" | "en" | "tr";
export const translations: Record<string, { en: string; tr: string }> = {
  اليوم: { en: "Today", tr: "Bugün" },
  "تم تسجيل الزيارة": { en: "Visit recorded", tr: "Ziyaret kaydedildi" },
  "اكتملت العملية": { en: "Completed", tr: "Tamamlandı" },
  الزبون: { en: "Customer", tr: "Müşteri" },
  "اختر الزبون": { en: "Select customer", tr: "Müşteri seçin" },
  "تسجيل زيارة اليوم": {
    en: "Record today’s visit",
    tr: "Bugünün ziyaretini kaydet",
  },
  "إضافة زيارة فائتة": { en: "Add a missed visit", tr: "Eksik ziyaret ekle" },
  "ختم زبائن هذا اليوم": {
    en: "Stamp customers for this day",
    tr: "Bu günün müşterilerine damga ekle",
  },
  "سيتم تخطي المختومين وفترة الانتظار والمكافآت الجاهزة.": {
    en: "Already stamped visits, cooldowns and ready rewards will be skipped.",
    tr: "Damgalanmış ziyaretler, bekleme süresi ve hazır ödüller atlanır.",
  },
  "جارٍ التنفيذ…": { en: "Processing…", tr: "İşleniyor…" },
  "تأكيد الختم": { en: "Confirm stamps", tr: "Damgaları onayla" },
  "تم الختم": { en: "Stamped", tr: "Damgalandı" },
  "تم التخطي": { en: "Skipped", tr: "Atlandı" },
  "زيارات الزبائن": { en: "Customer visits", tr: "Müşteri ziyaretleri" },
  الشهر: { en: "Month", tr: "Ay" },
  "الشهر السابق": { en: "Previous month", tr: "Önceki ay" },
  "الشهر التالي": { en: "Next month", tr: "Sonraki ay" },
  زيارة: { en: "visits", tr: "ziyaret" },
  "حسب المنطقة الزمنية للمحل. الزيارة لا تضيف ختماً تلقائياً.": {
    en: "Dates use the shop’s time zone. Recording a visit does not automatically add a stamp.",
    tr: "Tarihler işletmenin saat dilimine göredir. Ziyaret kaydı otomatik damga eklemez.",
  },
  "بانتظار الختم": { en: "Awaiting stamp", tr: "Damga bekliyor" },
  "لا توجد زيارات لهذا اليوم": {
    en: "No visits on this day",
    tr: "Bu gün ziyaret yok",
  },

  "نظرة عامة": { en: "Overview", tr: "Genel bakış" },
  الزبائن: { en: "Customers", tr: "Müşteriler" },
  المكافآت: { en: "Rewards", tr: "Ödüller" },
  "رمز المحل": { en: "Shop QR", tr: "İşletme QR kodu" },
  "التقارير والسجل": { en: "Reports and activity", tr: "Raporlar ve işlemler" },
  "إعدادات المحل": { en: "Shop settings", tr: "İşletme ayarları" },
  "مساحة العمل": { en: "Workspace", tr: "Çalışma alanı" },
  اختيار: { en: "Select", tr: "Seç" },
  "تسجيل الخروج": { en: "Sign out", tr: "Çıkış yap" },
  "لا توجد عمليات بعد. تبدأ الحكاية مع أول زيارة.": {
    en: "No activity yet. It starts with the first visit.",
    tr: "Henüz işlem yok. İlk ziyaretle başlar.",
  },
  "رمز QR": { en: "QR code", tr: "QR kodu" },
  "بطاقة الولاء": { en: "Loyalty card", tr: "Sadakat kartı" },
  "٥ حلاقات، والسادسة هدية": {
    en: "Five haircuts, the sixth is free",
    tr: "Beş saç kesimi, altıncısı hediye",
  },
  "انضم للولاء": {
    en: "Joined the loyalty program",
    tr: "Sadakat programına katıldı",
  },
  "انضاف ختم حلاقة": {
    en: "Haircut stamp added",
    tr: "Saç kesimi damgası eklendi",
  },
  "انضاف ختم مع تجاوز الانتظار": {
    en: "Stamp added with cooldown override",
    tr: "Bekleme süresi atlanarak damga eklendi",
  },
  "تم التراجع عن ختم": { en: "Stamp undone", tr: "Damga geri alındı" },
  "استلم حلاقة مجانية": {
    en: "Free haircut redeemed",
    tr: "Ücretsiz saç kesimi kullanıldı",
  },
  زبون: { en: "Customer", tr: "Müşteri" },
  "الزبائن المشتركين": { en: "Enrolled customers", tr: "Kayıtlı müşteriler" },
  "أختام اليوم": { en: "Today's stamps", tr: "Bugünün damgaları" },
  "مكافآت جاهزة": { en: "Ready rewards", tr: "Hazır ödüller" },
  "مكافآت استُخدمت": { en: "Redeemed rewards", tr: "Kullanılan ödüller" },
  "برنامج ولاء": { en: "Loyalty program", tr: "Sadakat programı" },
  "كل زيارة تقرّبهم": {
    en: "Every visit brings them",
    tr: "Her ziyaret onları",
  },
  "من الهدية.": { en: "closer to a reward.", tr: "ödüle yaklaştırır." },
  "ختم للحلاقة اليوم، وسبب يخلي زبونك يرجع باچر.": {
    en: "A stamp today, a reason to return tomorrow.",
    tr: "Bugün bir damga, yarın dönmek için bir neden.",
  },
  "رمز انضمام المحل": { en: "Shop join QR", tr: "Katılım QR kodu" },
  "بطاقات الزبائن": { en: "Customer cards", tr: "Müşteri kartları" },
  "قط وفا الأسود": { en: "Wafa black cat", tr: "Wafa siyah kedisi" },
  "آخر العمليات": { en: "Recent activity", tr: "Son işlemler" },
  "الزيارات والأختام والمكافآت": {
    en: "Visits, stamps and rewards",
    tr: "Ziyaretler, damgalar ve ödüller",
  },
  "عرض السجل": { en: "View activity", tr: "İşlemleri görüntüle" },
  "بطاقة الزبون": { en: "Customer card", tr: "Müşteri kartı" },
  "هنا يبين تقدّم الزبون نحو الحلاقة المجانية.": {
    en: "Track progress toward a free haircut.",
    tr: "Ücretsiz saç kesimine ilerlemeyi takip edin.",
  },
  "افتح بطاقة الزبون": { en: "Open customer card", tr: "Müşteri kartını aç" },
  "ستظهر بطاقة أول زبون هنا.": {
    en: "Your first customer's card will appear here.",
    tr: "İlk müşterinizin kartı burada görünecek.",
  },
  "لكل زبون بطاقة ورمز خاص بيه.": {
    en: "Every customer has a personal card and QR.",
    tr: "Her müşterinin kişisel kartı ve QR kodu vardır.",
  },
  "ابحث بالاسم أو رقم الهاتف": {
    en: "Search by name or phone",
    tr: "Ad veya telefonla ara",
  },
  بحث: { en: "Search", tr: "Ara" },
  الكل: { en: "All", tr: "Tümü" },
  "بطاقة ولاء رقمية": {
    en: "Digital loyalty card",
    tr: "Dijital sadakat kartı",
  },
  "مكافأة جاهزة": { en: "Reward ready", tr: "Ödül hazır" },
  "لا توجد نتائج مطابقة.": {
    en: "No matching results.",
    tr: "Eşleşen sonuç yok.",
  },
  "لا يوجد زبائن بعد. شارك رمز المحل للبدء.": {
    en: "No customers yet. Share your shop QR to get started.",
    tr: "Henüz müşteri yok. Başlamak için işletme QR kodunu paylaşın.",
  },
  "بطاقة الزبون وسجل الولاء": {
    en: "Customer card and loyalty history",
    tr: "Müşteri kartı ve sadakat geçmişi",
  },
  "كل الزبائن": { en: "All customers", tr: "Tüm müşteriler" },
  "عضو ببرنامج الولاء": {
    en: "Loyalty program member",
    tr: "Sadakat programı üyesi",
  },
  "المكافأة جاهزة": { en: "Reward ready", tr: "Ödül hazır" },
  "بعد ٥ أختام، الحلاقة السادسة هدية.": {
    en: "After five stamps, the sixth haircut is free.",
    tr: "Beş damgadan sonra altıncı saç kesimi ücretsizdir.",
  },
  "سجل الزبون": { en: "Customer history", tr: "Müşteri geçmişi" },
  "رمز الزبون الشخصي · للمسح عند الحلاق": {
    en: "Personal customer QR · Scan at the barber",
    tr: "Kişisel müşteri QR kodu · Berberde okutun",
  },
  "خمس حلاقات مدفوعة، والحلاقة السادسة هدية.": {
    en: "Five paid haircuts, the sixth is free.",
    tr: "Beş ücretli saç kesimi, altıncısı ücretsiz.",
  },
  "جاهزة للاستبدال": { en: "Ready to redeem", tr: "Kullanıma hazır" },
  "جمّع كل الأختام": { en: "All stamps collected", tr: "Tüm damgalar toplandı" },
  "المكافآت الجاهزة ستظهر هنا.": {
    en: "Ready rewards will appear here.",
    tr: "Hazır ödüller burada görünecek.",
  },
  "حلاقة على حساب المحل": {
    en: "A haircut on the house",
    tr: "İşletmeden hediye saç kesimi",
  },
  "بعد الاستبدال نحفظ العملية، والبطاقة تبدي من الصفر.": {
    en: "Redemption is recorded and the card starts again at zero.",
    tr: "Ödül kullanımı kaydedilir ve kart sıfırdan başlar.",
  },
  "هذا الرمز ثابت للانضمام. مو نفس رمز الزبون اللي ينمسح لإضافة الأختام.": {
    en: "This permanent QR is for joining. Use the customer's personal QR to add stamps.",
    tr: "Bu kalıcı QR katılım içindir. Damga eklemek için müşterinin kişisel QR kodunu kullanın.",
  },
  "امسح الرمز وانضم لبرنامج الولاء.": {
    en: "Scan to join the loyalty program.",
    tr: "Sadakat programına katılmak için okutun.",
  },
  "خلّه يم المرآة أو الكاشير": {
    en: "Place it by the mirror or checkout",
    tr: "Aynanın veya kasanın yanına koyun",
  },
  "الزبون يمسح الرمز، يكتب اسمه، وتطلع بطاقته.": {
    en: "Customers scan, enter their name, and receive their card.",
    tr: "Müşteriler kodu okutur, adını girer ve kartını alır.",
  },
  "تابع زيارات الزبائن والأختام والمكافآت بمكان واحد.": {
    en: "Track visits, stamps and rewards in one place.",
    tr: "Ziyaretleri, damgaları ve ödülleri tek yerden takip edin.",
  },
  "سجل العمليات": { en: "Activity history", tr: "İşlem geçmişi" },
  "الأحدث أولاً ·": { en: "Newest first ·", tr: "En yeni önce ·" },
  "الأختام بالأسبوع": { en: "Weekly stamps", tr: "Haftalık damgalar" },
  "عدد الحلاقات المسجلة في آخر ٧ أيام": {
    en: "Haircuts recorded over the last seven days",
    tr: "Son yedi günde kaydedilen saç kesimleri",
  },
  "غيّر بيانات المحل اللي يراها الزبون واضبط ختم الزيارات.": {
    en: "Update your shop details and visit stamp settings.",
    tr: "İşletme bilgilerinizi ve ziyaret damgası ayarlarını güncelleyin.",
  },
  "بيانات المحل": { en: "Shop details", tr: "İşletme bilgileri" },
  "برنامج الولاء": { en: "Loyalty program", tr: "Sadakat programı" },
  "خمس زيارات مدفوعة، والحلاقة السادسة مجانية.": {
    en: "Five paid visits, the sixth haircut is free.",
    tr: "Beş ücretli ziyaret, altıncı saç kesimi ücretsiz.",
  },
  "رابط ورمز انضمام المحل": {
    en: "Shop join link and QR",
    tr: "İşletme katılım bağlantısı ve QR",
  },
  "هذا الحقل مطلوب": { en: "This field is required", tr: "Bu alan zorunludur" },
  "تحقق من القيمة المدخلة": {
    en: "Check the entered value",
    tr: "Girilen değeri kontrol edin",
  },
  "تعذّر التحقق من الرابط. اطلب رسالة جديدة.": {
    en: "Unable to verify this link. Request a new email.",
    tr: "Bağlantı doğrulanamadı. Yeni bir e-posta isteyin.",
  },
  "المدة بين الأختام (ساعة)": {
    en: "Time between stamps (hours)",
    tr: "Damgalar arası süre (saat)",
  },
  "اكتب مدة الانتظار": {
    en: "Enter the cooldown period",
    tr: "Bekleme süresini girin",
  },
  "الافتراضي ٤٨ ساعة. يمكن تجاوز الانتظار مع تسجيل السبب.": {
    en: "Default: 48 hours. Overrides require a recorded reason.",
    tr: "Varsayılan: 48 saat. Süreyi atlamak için neden kaydedilmelidir.",
  },
  "احفظ التعديلات": { en: "Save changes", tr: "Değişiklikleri kaydet" },
  "تعديل الإعدادات متاح للمالك فقط.": {
    en: "Only the owner can change settings.",
    tr: "Ayarları yalnızca işletme sahibi değiştirebilir.",
  },
  اسمك: { en: "Your name", tr: "Adınız" },
  "اكتب اسمك": { en: "Enter your name", tr: "Adınızı girin" },
  "رقم الهاتف (اختياري)": {
    en: "Phone number (optional)",
    tr: "Telefon numarası (isteğe bağlı)",
  },
  "جارٍ إنشاء البطاقة…": {
    en: "Creating your card…",
    tr: "Kartınız oluşturuluyor…",
  },
  "احصل على بطاقتك": { en: "Get your card", tr: "Kartınızı alın" },
  "إضافة زبون": { en: "Add customer", tr: "Müşteri ekle" },
  "إضافة زبون +": { en: "Add customer +", tr: "Müşteri ekle +" },
  "اسم الزبون": { en: "Customer name", tr: "Müşteri adı" },
  "اكتب اسم الزبون": {
    en: "Enter the customer's name",
    tr: "Müşterinin adını girin",
  },
  "إضافة الزبون": { en: "Add customer", tr: "Müşteri ekle" },
  "راجع التفاصيل قبل التأكيد.": {
    en: "Review the details before confirming.",
    tr: "Onaylamadan önce bilgileri kontrol edin.",
  },
  إغلاق: { en: "Close", tr: "Kapat" },
  "الختم التالي:": { en: "Next stamp:", tr: "Sonraki damga:" },
  "تأكيد استبدال المكافأة": {
    en: "Confirm redemption",
    tr: "Ödül kullanımını onayla",
  },
  "استبدال المكافأة": { en: "Redeem reward", tr: "Ödülü kullan" },
  "هل استلم الزبون الحلاقة المجانية؟ ستبدأ البطاقة من الصفر.": {
    en: "Has the customer received the free haircut? The card will reset to zero.",
    tr: "Müşteri ücretsiz saç kesimini aldı mı? Kart sıfırlanacak.",
  },
  "تأكيد الاستبدال": { en: "Confirm redemption", tr: "Kullanımı onayla" },
  "أضف ختم حلاقة +": {
    en: "Add haircut stamp +",
    tr: "Saç kesimi damgası ekle +",
  },
  "تجاوز مدة الانتظار": {
    en: "Override cooldown",
    tr: "Bekleme süresini atla",
  },
  "تجاوز الانتظار": { en: "Override cooldown", tr: "Beklemeyi atla" },
  "تأكيد التجاوز": { en: "Confirm override", tr: "Atlamayı onayla" },
  "تراجع عن آخر ختم (٦٠ ثانية)": {
    en: "Undo last stamp (60 seconds)",
    tr: "Son damgayı geri al (60 saniye)",
  },
  "سبب التجاوز": { en: "Override reason", tr: "Atlama nedeni" },
  "اكتب سبب التجاوز": {
    en: "Enter the override reason",
    tr: "Atlama nedenini girin",
  },
  "اكتب ٣ أحرف على الأقل": {
    en: "Enter at least 3 characters",
    tr: "En az 3 karakter girin",
  },
  "جارٍ الحفظ…": { en: "Saving…", tr: "Kaydediliyor…" },
  "تم نسخ الرابط": { en: "Link copied", tr: "Bağlantı kopyalandı" },
  "انسخ رابط الانضمام": {
    en: "Copy join link",
    tr: "Katılım bağlantısını kopyala",
  },
  "اطبع الرمز": { en: "Print QR", tr: "QR kodunu yazdır" },
  "جرّب صفحة الانضمام": { en: "Open join page", tr: "Katılım sayfasını aç" },
  "تم حفظ التعديلات": { en: "Changes saved", tr: "Değişiklikler kaydedildi" },
  "تم التراجع عن الختم": { en: "Stamp undone", tr: "Damga geri alındı" },
  "تم استبدال المكافأة": { en: "Reward redeemed", tr: "Ödül kullanıldı" },
  "تمت إضافة الختم": { en: "Stamp added", tr: "Damga eklendi" },
  "لم تنتهِ مدة الانتظار بعد.": {
    en: "The cooldown period has not ended.",
    tr: "Bekleme süresi henüz bitmedi.",
  },
  "المكافأة جاهزة. أكّد الاستبدال قبل إضافة ختم جديد.": {
    en: "Reward ready. Confirm redemption before adding another stamp.",
    tr: "Ödül hazır. Yeni damgadan önce ödül kullanımını onaylayın.",
  },
  "المكافأة غير جاهزة للاستبدال.": {
    en: "The reward is not ready to redeem.",
    tr: "Ödül henüz kullanıma hazır değil.",
  },
  "انتهت مهلة التراجع أو تغيّرت البطاقة.": {
    en: "The undo window expired or the card changed.",
    tr: "Geri alma süresi doldu veya kart değişti.",
  },
  "تغيّرت البطاقة. حدّث الصفحة قبل المحاولة.": {
    en: "The card changed. Refresh before trying again.",
    tr: "Kart değişti. Tekrar denemeden önce sayfayı yenileyin.",
  },
  "لا تملك صلاحية لهذا الزبون.": {
    en: "You do not have access to this customer.",
    tr: "Bu müşteri için yetkiniz yok.",
  },
  "اكتب سبب تجاوز الانتظار.": {
    en: "Enter a reason for overriding the cooldown.",
    tr: "Bekleme süresini atlama nedenini girin.",
  },
  "طلب غير صالح.": { en: "Invalid request.", tr: "Geçersiz istek." },
  "تعذّرت العملية. حدّث الصفحة وحاول مجدداً.": {
    en: "Unable to complete the action. Refresh and try again.",
    tr: "İşlem tamamlanamadı. Yenileyip tekrar deneyin.",
  },
  "أكمل الحقول الأربعة واختر منطقة زمنية صالحة.": {
    en: "Complete all four fields and select a valid time zone.",
    tr: "Dört alanı doldurun ve geçerli bir saat dilimi seçin.",
  },
  "تعذّر إنشاء مساحة العمل. تحقق من إعداد قاعدة البيانات وحاول مجدداً.": {
    en: "Unable to create the workspace. Please try again.",
    tr: "Çalışma alanı oluşturulamadı. Lütfen tekrar deneyin.",
  },
  "تحقق من الحقول والمنطقة الزمنية.": {
    en: "Check the fields and time zone.",
    tr: "Alanları ve saat dilimini kontrol edin.",
  },
  "تعذّر الحفظ. تعديل الإعدادات متاح للمالك فقط.": {
    en: "Unable to save. Only the owner can change settings.",
    tr: "Kaydedilemedi. Ayarları yalnızca işletme sahibi değiştirebilir.",
  },
  "تحقق من اسم الزبون ورقم الهاتف.": {
    en: "Check the customer name and phone number.",
    tr: "Müşteri adını ve telefon numarasını kontrol edin.",
  },
  "تعذّرت إضافة الزبون.": {
    en: "Unable to add customer.",
    tr: "Müşteri eklenemedi.",
  },
  "تحقق من البريد وكلمة المرور (٦ أحرف على الأقل). / Check your email and password.":
    {
      en: "Check your email and password (at least 6 characters).",
      tr: "E-posta ve şifrenizi kontrol edin (en az 6 karakter).",
    },
  "يجب تفعيل تأكيد البريد في إعدادات المصادقة. / Email confirmation must be enabled.":
    {
      en: "Email confirmation must be enabled.",
      tr: "E-posta doğrulaması etkinleştirilmelidir.",
    },
  "إذا كانت البيانات مناسبة، ستصلك رسالة تحقق. إن كان لديك حساب، تحقق من كلمة المرور. / Check your inbox to verify a new account, or check your existing password.":
    {
      en: "Check your inbox to verify a new account, or check your existing password.",
      tr: "Yeni hesabı doğrulamak için gelen kutunuzu veya mevcut şifrenizi kontrol edin.",
    },
};
export const translate = (lang: Locale, text: string) =>
  lang === "ar" ? text : (translations[text]?.[lang] ?? text);

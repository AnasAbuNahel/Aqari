export type Lang = "ar" | "en";

const en = {
  brand: "Aqari",
  tagline: "Homes across Saudi Arabia & the UAE",
  nav: { buy: "Buy", rent: "Rent", map: "Map", saved: "Saved", broker: "Broker area", moderation: "Moderation", signIn: "Sign in", signOut: "Sign out" },
  home: {
    title: "Find a home that fits your family",
    lead: "Verified brokers, REGA-licensed listings and honest prices per m² in Riyadh, Jeddah, the Eastern Province, Dubai and Abu Dhabi.",
    where: "City", what: "Property type", any: "Any", search: "Search",
    featured: "Featured listings", cities: "Browse by city", listings: "listings", market: "Market index",
    marketLead: "Average asking price per m² of published listings (land excluded).", perM2: "/ m²",
    brokerCta: "Are you a licensed broker?", brokerLead: "List properties, receive WhatsApp-ready leads and track every deal in one pipeline.", brokerBtn: "Open a broker account",
  },
  purpose: { sale: "For sale", rent: "For rent" },
  kinds: { apartment: "Apartment", villa: "Villa", townhouse: "Townhouse", land: "Land", office: "Office", shop: "Shop" },
  period: { yearly: "/ year", monthly: "/ month" },
  search: {
    results: "{n} properties", filters: "Filters", price: "Price", min: "Min", max: "Max", beds: "Bedrooms",
    area: "Area (m²)", furnished: "Furnished only", sort: "Sort", newest: "Newest", cheapest: "Lowest price",
    priciest: "Highest price", biggest: "Largest", list: "List", map: "Map", clear: "Clear filters",
    empty: "No properties match these filters.", district: "District", searchArea: "Results update as you move the map.", keyword: "Keyword",
  },
  card: { beds: "bd", baths: "ba", verified: "Verified broker", featured: "Featured" },
  detail: {
    overview: "Overview", description: "Description", amenities: "Amenities", location: "Location", pricePerM2: "Price per m²",
    views: "views", bedrooms: "Bedrooms", bathrooms: "Bathrooms", area: "Area", type: "Type", furnished: "Furnished", yes: "Yes", no: "No",
    adLicense: "REGA ad licence", fal: "FAL licence", call: "Call", whatsapp: "WhatsApp", similar: "Similar properties",
    save: "Save", saved: "Saved", contact: "Contact the broker", name: "Your name", phone: "Mobile number", email: "Email (optional)",
    message: "Message", channel: "Preferred contact", send: "Send inquiry", sent: "Sent! The broker will contact you soon.",
    defaultMessage: "Hello, I'm interested in this property. Is it still available?", mortgage: "Mortgage estimate",
    downPayment: "Down payment", years: "Term (years)", rate: "Profit rate (%)", monthly: "Monthly payment", loan: "Financing amount",
    mortgageNote: "Indicative only. Saudi first-home buyers can finance up to 90%; banks set the actual rate.",
    signInToSave: "Sign in to save properties",
  },
  amenities: {
    parking: "Parking", pool: "Pool", gym: "Gym", elevator: "Elevator", security: "24/7 security", maid_room: "Maid's room",
    driver_room: "Driver's room", garden: "Garden", balcony: "Balcony", central_ac: "Central A/C", kitchen: "Fitted kitchen",
    majlis: "Majlis", roof: "Private roof", basement: "Basement", sea_view: "Sea view", smart_home: "Smart home",
  },
  channels: { call: "Phone call", whatsapp: "WhatsApp", email: "Email" },
  auth: {
    signIn: "Sign in", signUp: "Create account", email: "Email", password: "Password", name: "Full name",
    noAccount: "New to Aqari?", haveAccount: "Already have an account?", demoBuyer: "Demo buyer", demoBroker: "Demo broker", demoAdmin: "Demo moderator",
    lead: "Save favourites, contact brokers and manage your listings.",
  },
  saved: { title: "Saved properties", empty: "You haven't saved any properties yet." },
  broker: {
    dashboard: "Overview", listings: "My listings", leads: "Leads", profile: "Broker profile", newListing: "New listing",
    setupTitle: "Set up your broker profile", setupLead: "Buyers see these details on every listing. Your FAL licence is checked by our team before you get the verified badge.",
    display_name: "Display name", agency_name: "Agency", fal_license: "REGA FAL licence number", falHint: "10 digits",
    phone: "Phone", whatsapp: "WhatsApp number", whatsappHint: "International format without +, e.g. 966501234567", bio: "Short bio",
    saved: "Profile saved", views: "Listing views", newLeads: "New leads this week", winRate: "Win rate", live: "Live listings",
    pendingReview: "Awaiting review", top: "Top listings", inquiries: "inquiries",
    status: { draft: "Draft", pending: "In review", published: "Live", rejected: "Needs changes", closed: "Sold / rented" },
    stages: { new: "New", contacted: "Contacted", viewing: "Viewing", negotiation: "Negotiation", won: "Won", lost: "Lost" },
    submit: "Submit for review", close: "Mark sold / rented", edit: "Edit", view: "View", submitted: "Sent for review", closed: "Listing closed",
    empty: "No listings yet. Create your first one.", leadsEmpty: "No leads in this stage.", notes: "Notes", addNote: "Add note", moveTo: "Move to",
    openWhatsapp: "Reply on WhatsApp", received: "Received", rejectedBecause: "Reviewer's note",
  },
  editor: {
    title: "Listing details", basics: "Basics", titleEn: "Title (English)", titleAr: "Title (Arabic)", descEn: "Description (English)", descAr: "Description (Arabic)",
    price: "Price", rentPeriod: "Rent period", city: "City", district: "District", pin: "Pin the location", pinHint: "Click the map to move the pin.",
    photos: "Photos", photosHint: "JPEG, PNG or WebP up to 8 MB. We remove location data from your photos.", upload: "Add photos", cover: "Cover",
    makeCover: "Make cover", adLicense: "REGA advertising licence number", adHint: "Required for listings in Saudi Arabia", save: "Save", saved: "Listing saved",
    saveFirst: "Save the listing first to add photos.", reviewNote: "Saving changes to a live listing sends it back for review.",
  },
  mod: { title: "Listings awaiting review", empty: "Nothing to review. 🎉", approve: "Approve", reject: "Reject", reason: "What should the broker fix?", approved: "Listing published", rejected: "Sent back to the broker", broker: "Broker" },
  common: { save: "Save", cancel: "Cancel", loading: "Loading…", error: "Something went wrong", lang: "العربية", theme: "Theme", back: "Back", delete: "Delete", m2: "m²", more: "Load more", close: "Close" },
};

type Dict = typeof en;

const ar: Dict = {
  brand: "عقاري",
  tagline: "عقارات السعودية والإمارات",
  nav: { buy: "شراء", rent: "إيجار", map: "الخريطة", saved: "المحفوظة", broker: "منطقة الوسيط", moderation: "المراجعة", signIn: "تسجيل الدخول", signOut: "تسجيل الخروج" },
  home: {
    title: "ابحث عن بيت يناسب عائلتك",
    lead: "وسطاء موثّقون، وإعلانات مرخّصة من الهيئة العامة للعقار، وأسعار واضحة للمتر في الرياض وجدة والشرقية ودبي وأبوظبي.",
    where: "المدينة", what: "نوع العقار", any: "الكل", search: "بحث",
    featured: "عقارات مميزة", cities: "تصفّح حسب المدينة", listings: "عقار", market: "مؤشر السوق",
    marketLead: "متوسط السعر المطلوب للمتر المربع في الإعلانات المنشورة (باستثناء الأراضي).", perM2: "/ م²",
    brokerCta: "هل أنت وسيط عقاري مرخّص؟", brokerLead: "أضف عقاراتك، واستقبل طلبات العملاء جاهزة للتواصل عبر واتساب، وتابع كل صفقة في مكان واحد.", brokerBtn: "افتح حساب وسيط",
  },
  purpose: { sale: "للبيع", rent: "للإيجار" },
  kinds: { apartment: "شقة", villa: "فيلا", townhouse: "تاون هاوس", land: "أرض", office: "مكتب", shop: "محل" },
  period: { yearly: "/ سنوياً", monthly: "/ شهرياً" },
  search: {
    results: "{n} عقار", filters: "الفلاتر", price: "السعر", min: "من", max: "إلى", beds: "غرف النوم",
    area: "المساحة (م²)", furnished: "مفروش فقط", sort: "الترتيب", newest: "الأحدث", cheapest: "الأقل سعراً",
    priciest: "الأعلى سعراً", biggest: "الأكبر مساحة", list: "قائمة", map: "خريطة", clear: "مسح الفلاتر",
    empty: "لا توجد عقارات مطابقة لهذه الفلاتر.", district: "الحي", searchArea: "تتحدّث النتائج عند تحريك الخريطة.", keyword: "كلمة بحث",
  },
  card: { beds: "غرف", baths: "حمام", verified: "وسيط موثّق", featured: "مميز" },
  detail: {
    overview: "نظرة عامة", description: "الوصف", amenities: "المزايا", location: "الموقع", pricePerM2: "سعر المتر",
    views: "مشاهدة", bedrooms: "غرف النوم", bathrooms: "دورات المياه", area: "المساحة", type: "النوع", furnished: "مفروش", yes: "نعم", no: "لا",
    adLicense: "رخصة الإعلان العقاري", fal: "رخصة فال", call: "اتصال", whatsapp: "واتساب", similar: "عقارات مشابهة",
    save: "حفظ", saved: "محفوظ", contact: "تواصل مع الوسيط", name: "الاسم", phone: "رقم الجوال", email: "البريد (اختياري)",
    message: "الرسالة", channel: "طريقة التواصل المفضلة", send: "إرسال الطلب", sent: "تم الإرسال! سيتواصل معك الوسيط قريباً.",
    defaultMessage: "السلام عليكم، أرغب في الاستفسار عن هذا العقار. هل ما زال متاحاً؟", mortgage: "حاسبة التمويل العقاري",
    downPayment: "الدفعة الأولى", years: "المدة (سنوات)", rate: "نسبة الربح (%)", monthly: "القسط الشهري", loan: "مبلغ التمويل",
    mortgageNote: "تقديرية فقط. يمكن تمويل حتى 90% للمسكن الأول في السعودية، والبنك يحدد النسبة الفعلية.",
    signInToSave: "سجّل الدخول لحفظ العقارات",
  },
  amenities: {
    parking: "موقف سيارات", pool: "مسبح", gym: "نادي رياضي", elevator: "مصعد", security: "حراسة على مدار الساعة", maid_room: "غرفة خادمة",
    driver_room: "غرفة سائق", garden: "حديقة", balcony: "شرفة", central_ac: "تكييف مركزي", kitchen: "مطبخ راكب",
    majlis: "مجلس", roof: "سطح خاص", basement: "قبو", sea_view: "إطلالة بحرية", smart_home: "منزل ذكي",
  },
  channels: { call: "اتصال هاتفي", whatsapp: "واتساب", email: "بريد إلكتروني" },
  auth: {
    signIn: "تسجيل الدخول", signUp: "إنشاء حساب", email: "البريد الإلكتروني", password: "كلمة المرور", name: "الاسم الكامل",
    noAccount: "جديد على عقاري؟", haveAccount: "لديك حساب؟", demoBuyer: "مشتري تجريبي", demoBroker: "وسيط تجريبي", demoAdmin: "مراجع تجريبي",
    lead: "احفظ العقارات المفضلة، وتواصل مع الوسطاء، وأدر إعلاناتك.",
  },
  saved: { title: "العقارات المحفوظة", empty: "لم تحفظ أي عقار بعد." },
  broker: {
    dashboard: "نظرة عامة", listings: "إعلاناتي", leads: "العملاء المحتملون", profile: "ملف الوسيط", newListing: "إعلان جديد",
    setupTitle: "إعداد ملف الوسيط", setupLead: "يرى المشترون هذه البيانات في كل إعلان. يتحقق فريقنا من رخصة فال قبل منحك شارة التوثيق.",
    display_name: "الاسم الظاهر", agency_name: "المكتب العقاري", fal_license: "رقم رخصة فال", falHint: "10 أرقام",
    phone: "الجوال", whatsapp: "رقم واتساب", whatsappHint: "بالصيغة الدولية دون +، مثل 966501234567", bio: "نبذة قصيرة",
    saved: "تم حفظ الملف", views: "مشاهدات الإعلانات", newLeads: "عملاء جدد هذا الأسبوع", winRate: "نسبة الإغلاق", live: "إعلانات منشورة",
    pendingReview: "بانتظار المراجعة", top: "أفضل الإعلانات", inquiries: "طلب",
    status: { draft: "مسودة", pending: "قيد المراجعة", published: "منشور", rejected: "يحتاج تعديل", closed: "مباع / مؤجر" },
    stages: { new: "جديد", contacted: "تم التواصل", viewing: "معاينة", negotiation: "تفاوض", won: "تم الإغلاق", lost: "لم يتم" },
    submit: "إرسال للمراجعة", close: "تحديد كمباع / مؤجر", edit: "تعديل", view: "عرض", submitted: "أُرسل للمراجعة", closed: "تم إغلاق الإعلان",
    empty: "لا توجد إعلانات بعد. أنشئ إعلانك الأول.", leadsEmpty: "لا يوجد عملاء في هذه المرحلة.", notes: "الملاحظات", addNote: "إضافة ملاحظة", moveTo: "نقل إلى",
    openWhatsapp: "الرد عبر واتساب", received: "تاريخ الطلب", rejectedBecause: "ملاحظة المراجع",
  },
  editor: {
    title: "بيانات الإعلان", basics: "الأساسيات", titleEn: "العنوان (إنجليزي)", titleAr: "العنوان (عربي)", descEn: "الوصف (إنجليزي)", descAr: "الوصف (عربي)",
    price: "السعر", rentPeriod: "دورية الإيجار", city: "المدينة", district: "الحي", pin: "حدّد الموقع", pinHint: "انقر على الخريطة لتحريك الدبوس.",
    photos: "الصور", photosHint: "JPEG أو PNG أو WebP حتى 8 ميجابايت. نزيل بيانات الموقع من صورك تلقائياً.", upload: "إضافة صور", cover: "الغلاف",
    makeCover: "اجعلها الغلاف", adLicense: "رقم رخصة الإعلان العقاري", adHint: "إلزامي للعقارات داخل السعودية", save: "حفظ", saved: "تم حفظ الإعلان",
    saveFirst: "احفظ الإعلان أولاً لإضافة الصور.", reviewNote: "حفظ التعديلات على إعلان منشور يعيده للمراجعة.",
  },
  mod: { title: "إعلانات بانتظار المراجعة", empty: "لا يوجد ما يُراجع. 🎉", approve: "اعتماد", reject: "رفض", reason: "ما الذي يجب على الوسيط تعديله؟", approved: "تم نشر الإعلان", rejected: "أُعيد الإعلان للوسيط", broker: "الوسيط" },
  common: { save: "حفظ", cancel: "إلغاء", loading: "جارٍ التحميل…", error: "حدث خطأ ما", lang: "English", theme: "المظهر", back: "رجوع", delete: "حذف", m2: "م²", more: "عرض المزيد", close: "إغلاق" },
};

export const dictionaries: Record<Lang, Dict> = { en, ar };
export type { Dict };

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

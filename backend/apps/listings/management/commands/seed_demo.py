"""python manage.py seed_demo — Gulf cities, brokers, ~50 listings with photos, and leads."""

import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.listings.models import (
    AgentProfile,
    City,
    District,
    Inquiry,
    LeadNote,
    Listing,
    ListingImage,
)

from .artwork import render

PASSWORD = "DemoPass123!"
PHOTOS_PER_LISTING = 3
LISTINGS = 54
JITTER = 0.012

CITIES = {
    ("Riyadh", "الرياض", "SA", 24.7136, 46.6753): [
        ("Al Malqa", "الملقا", 24.812, 46.612),
        ("Hittin", "حطين", 24.765, 46.602),
        ("Al Narjis", "النرجس", 24.834, 46.668),
        ("Al Olaya", "العليا", 24.694, 46.685),
        ("Al Yasmin", "الياسمين", 24.823, 46.642),
        ("Qurtubah", "قرطبة", 24.803, 46.752),
    ],
    ("Jeddah", "جدة", "SA", 21.5433, 39.1728): [
        ("Al Shati", "الشاطئ", 21.602, 39.109),
        ("Al Rawdah", "الروضة", 21.561, 39.153),
        ("Obhur", "أبحر", 21.735, 39.102),
        ("Al Zahra", "الزهراء", 21.585, 39.131),
    ],
    ("Dammam", "الدمام", "SA", 26.4207, 50.0888): [
        ("Al Shati Al Gharbi", "الشاطئ الغربي", 26.462, 50.112),
        ("Al Faisaliyah", "الفيصلية", 26.401, 50.052),
    ],
    ("Al Khobar", "الخبر", "SA", 26.2172, 50.1971): [
        ("Al Rakah", "الراكة", 26.352, 50.196),
        ("Al Hamra", "الحمراء", 26.301, 50.214),
    ],
    ("Dubai", "دبي", "AE", 25.2048, 55.2708): [
        ("Dubai Marina", "دبي مارينا", 25.080, 55.140),
        ("Downtown Dubai", "وسط مدينة دبي", 25.194, 55.274),
        ("Jumeirah Village Circle", "قرية جميرا الدائرية", 25.060, 55.208),
        ("Arabian Ranches", "المرابع العربية", 25.054, 55.268),
    ],
    ("Abu Dhabi", "أبوظبي", "AE", 24.4539, 54.3773): [
        ("Al Reem Island", "جزيرة الريم", 24.499, 54.404),
        ("Saadiyat Island", "جزيرة السعديات", 24.540, 54.434),
        ("Khalifa City", "مدينة خليفة", 24.420, 54.578),
    ],
}

# kind -> (sale price per m2 SA, AE), yearly rent per m2 (SA, AE), area range, beds range
ECON = {
    "apartment": ((5200, 15500), (420, 1150), (90, 220), (1, 4)),
    "villa": ((5600, 13500), (300, 900), (280, 650), (4, 7)),
    "townhouse": ((5000, 12500), (330, 950), (200, 320), (3, 4)),
    "office": ((7000, 16000), (650, 1400), (80, 600), (0, 0)),
    "shop": ((8000, 18000), (900, 2200), (40, 200), (0, 0)),
    "land": ((2600, 4500), (0, 0), (400, 1500), (0, 0)),
}
KIND_TITLES = {
    "apartment": ("{beds}-bedroom apartment in {district}", "شقة {beds} غرف نوم في {district_ar}"),
    "villa": (
        "Modern {beds}-bedroom villa in {district}",
        "فيلا حديثة {beds} غرف نوم في {district_ar}",
    ),
    "townhouse": ("Corner townhouse in {district}", "تاون هاوس على زاوية في {district_ar}"),
    "office": ("Grade-A office space in {district}", "مكتب إداري فاخر في {district_ar}"),
    "shop": ("Street-front retail shop in {district}", "محل تجاري على شارع رئيسي في {district_ar}"),
    "land": ("Residential plot in {district}", "أرض سكنية في {district_ar}"),
}
AMENITY_SETS = {
    "apartment": [
        "elevator",
        "parking",
        "central_ac",
        "security",
        "gym",
        "pool",
        "balcony",
        "kitchen",
    ],
    "villa": [
        "parking",
        "maid_room",
        "driver_room",
        "garden",
        "majlis",
        "roof",
        "pool",
        "central_ac",
        "smart_home",
    ],
    "townhouse": ["parking", "garden", "maid_room", "central_ac", "roof", "security"],
    "office": ["elevator", "parking", "security", "central_ac"],
    "shop": ["parking", "central_ac"],
    "land": [],
}
BROKERS = [
    (
        "agent@aqari.dev",
        "Faisal Al-Harbi",
        "Al Bayt Real Estate",
        "1100012345",
        "966501234567",
        True,
    ),
    (
        "noura@aqari.dev",
        "Noura Al-Qahtani",
        "Nakheel Properties",
        "1100067890",
        "966559876543",
        True,
    ),
    ("omar@aqari.dev", "Omar Haddad", "Marina Homes", "2200011122", "971501112233", False),
]
LEADS = [
    (
        "Abdullah S.",
        "966551112222",
        "Is the price negotiable? I'd like to visit this weekend.",
        "viewing",
    ),
    ("Sara M.", "966563334444", "Is it available for a family? Please send more photos.", "new"),
    ("Khalid R.", "966575556666", "Can I pay the rent in two instalments?", "contacted"),
    ("Mona A.", "966587778888", "Interested. What are the service charges?", "negotiation"),
    ("Yousef T.", "971502223344", "Ready to book. Please call me.", "won"),
    ("Hind K.", "966599990000", "", "lost"),
    ("Majed F.", "966541231231", "Does the villa have a private pool?", "new"),
]


class Command(BaseCommand):
    help = "Seed Gulf cities, demo brokers, listings with photos and leads."

    @transaction.atomic
    def handle(self, *args, **options):
        if City.objects.exists():
            self.stdout.write("Demo data already exists.")
            return
        rng = random.Random(11)  # noqa: S311 - deterministic demo data
        User = get_user_model()
        staff = User.objects.create_user(
            email="admin@aqari.dev", password=PASSWORD, full_name="Aqari Moderator", is_staff=True
        )
        staff.save()
        User.objects.create_user(email="buyer@aqari.dev", password=PASSWORD, full_name="Demo Buyer")

        districts = []
        for (en, ar, country, lat, lng), ds in CITIES.items():
            city = City.objects.create(name_en=en, name_ar=ar, country=country, lat=lat, lng=lng)
            districts += [
                District.objects.create(city=city, name_en=d[0], name_ar=d[1]) for d in ds
            ]
        coords = {(d[0]): (d[2], d[3]) for ds in CITIES.values() for d in ds}

        agents = []
        for email, name, agency, fal, phone, verified in BROKERS:
            user = User.objects.create_user(email=email, password=PASSWORD, full_name=name)
            agents.append(
                AgentProfile.objects.create(
                    user=user,
                    display_name=name,
                    agency_name=agency,
                    fal_license=fal,
                    phone=f"+{phone}",
                    whatsapp=phone,
                    verified=verified,
                    bio="Licensed broker helping families and investors find the right home.",
                )
            )

        now = timezone.now()
        listings = []
        for i in range(LISTINGS):
            district = rng.choice(districts)
            city = district.city
            ae = city.country == "AE"
            agent = agents[2] if ae else agents[i % 2]
            kind = rng.choices(list(ECON), weights=[34, 26, 12, 10, 8, 10])[0]
            sale_ppm, rent_ppm, area_rng, beds_rng = ECON[kind]
            purpose = "sale" if kind == "land" or rng.random() < 0.55 else "rent"
            area = rng.randint(*area_rng)
            beds = rng.randint(*beds_rng)
            ppm = (sale_ppm if purpose == "sale" else rent_ppm)[1 if ae else 0] * rng.uniform(
                0.85, 1.2
            )
            step = 1000 if purpose == "rent" else 10000
            price = Decimal(max(step, round(area * ppm / step) * step))
            title_en, title_ar = KIND_TITLES[kind]
            lat, lng = coords[district.name_en]
            status = "pending" if i % 13 == 7 else "published"
            listing = Listing.objects.create(
                agent=agent,
                purpose=purpose,
                kind=kind,
                city=city,
                district=district,
                area_m2=area,
                title_en=title_en.format(beds=beds, district=district.name_en),
                title_ar=title_ar.format(beds=beds, district_ar=district.name_ar),
                description_en=(
                    f"Bright {kind} of {area} m² in {district.name_en}, {city.name_en}. Close to schools, "
                    "mosques and shopping, with quick access to main roads. Viewing by appointment."
                ),
                description_ar=(
                    f"عقار مميز بمساحة {area} م² في حي {district.name_ar}، {city.name_ar}. قريب من المدارس "
                    "والمساجد والمراكز التجارية، مع سهولة الوصول إلى الطرق الرئيسية. المعاينة بموعد مسبق."
                ),
                price=price,
                rent_period="yearly" if purpose == "rent" else "",
                bedrooms=beds,
                bathrooms=max(1, beds) if beds else (1 if kind in ("office", "shop") else 0),
                furnished=kind == "apartment" and rng.random() < 0.3,
                amenities=sorted(
                    rng.sample(
                        AMENITY_SETS[kind], k=min(len(AMENITY_SETS[kind]), rng.randint(2, 6))
                    )
                ),
                ad_license="" if ae else str(7_100_000_000 + i * 7919),
                lat=lat + rng.uniform(-JITTER, JITTER),
                lng=lng + rng.uniform(-JITTER, JITTER),
                status=status,
                featured=i % 9 == 0 and status == "published",
                views=rng.randint(15, 900),
                published_at=now - timedelta(days=rng.randint(0, 60), hours=rng.randint(0, 23))
                if status == "published"
                else None,
            )
            for v in range(PHOTOS_PER_LISTING):
                img = ListingImage(listing=listing, width=1200, height=800, position=v)
                img.image.save("p.webp", ContentFile(render(kind, i, v)), save=True)
            listings.append(listing)

        mine = [x for x in listings if x.agent == agents[0] and x.status == "published"]
        for j, (name, phone, msg, stage) in enumerate(LEADS * 2):
            inq = Inquiry.objects.create(
                listing=mine[j % len(mine)],
                agent=agents[0],
                name=name,
                phone=f"+{phone}",
                message=msg,
                stage=stage,
                preferred_channel="whatsapp" if j % 3 else "call",
            )
            Inquiry.objects.filter(pk=inq.pk).update(
                created_at=now - timedelta(days=j, hours=j * 3)
            )
            if stage in ("viewing", "negotiation", "won"):
                LeadNote.objects.create(
                    inquiry=inq, text="Called the client, viewing on Saturday 5 pm."
                )
        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(listings)} listings. Broker: agent@aqari.dev, moderator: admin@aqari.dev, "
                f"buyer: buyer@aqari.dev (password {PASSWORD})"
            )
        )

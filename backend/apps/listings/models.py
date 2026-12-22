from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.utils.crypto import get_random_string
from django.utils.text import slugify

FAL_LICENSE = RegexValidator(r"^\d{10}$", "A REGA FAL licence number has 10 digits.")
AD_LICENSE = RegexValidator(r"^\d{8,12}$", "The advertising licence number has 8 to 12 digits.")
PHONE = RegexValidator(r"^\+?[0-9]{8,15}$", "Use digits only, with an optional leading +.")
SLUG_SUFFIX = 6


class Country(models.TextChoices):
    SA = "SA", "Saudi Arabia"
    AE = "AE", "United Arab Emirates"


CURRENCY = {Country.SA: "SAR", Country.AE: "AED"}


class City(models.Model):
    name_en = models.CharField(max_length=80)
    name_ar = models.CharField(max_length=80)
    country = models.CharField(max_length=2, choices=Country.choices)
    lat = models.FloatField()
    lng = models.FloatField()

    class Meta:
        ordering = ("country", "name_en")
        verbose_name_plural = "cities"

    def __str__(self) -> str:
        return self.name_en

    @property
    def currency(self) -> str:
        return CURRENCY[Country(self.country)]


class District(models.Model):
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name="districts")
    name_en = models.CharField(max_length=80)
    name_ar = models.CharField(max_length=80)

    class Meta:
        ordering = ("name_en",)
        unique_together = ("city", "name_en")


class AgentProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="agent"
    )
    display_name = models.CharField(max_length=120)
    agency_name = models.CharField(max_length=120, blank=True)
    fal_license = models.CharField("REGA FAL licence", max_length=10, validators=[FAL_LICENSE])
    phone = models.CharField(max_length=16, validators=[PHONE])
    whatsapp = models.CharField(max_length=16, blank=True, validators=[PHONE])
    bio = models.CharField(max_length=500, blank=True)
    verified = models.BooleanField(default=False)  # set by staff after checking the licence
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.display_name


class Listing(models.Model):
    class Purpose(models.TextChoices):
        SALE = "sale", "For sale"
        RENT = "rent", "For rent"

    class Kind(models.TextChoices):
        APARTMENT = "apartment", "Apartment"
        VILLA = "villa", "Villa"
        TOWNHOUSE = "townhouse", "Townhouse"
        LAND = "land", "Land"
        OFFICE = "office", "Office"
        SHOP = "shop", "Shop"

    class RentPeriod(models.TextChoices):
        YEARLY = "yearly", "Yearly"
        MONTHLY = "monthly", "Monthly"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING = "pending", "Pending review"
        PUBLISHED = "published", "Published"
        REJECTED = "rejected", "Rejected"
        CLOSED = "closed", "Sold / rented"

    agent = models.ForeignKey(AgentProfile, on_delete=models.CASCADE, related_name="listings")
    slug = models.SlugField(max_length=90, unique=True, editable=False)
    purpose = models.CharField(max_length=4, choices=Purpose.choices)
    kind = models.CharField(max_length=10, choices=Kind.choices)
    title_en = models.CharField(max_length=140)
    title_ar = models.CharField(max_length=140)
    description_en = models.TextField(max_length=4000, blank=True)
    description_ar = models.TextField(max_length=4000, blank=True)
    price = models.DecimalField(
        max_digits=12, decimal_places=0, validators=[MinValueValidator(Decimal("1"))]
    )
    rent_period = models.CharField(max_length=7, choices=RentPeriod.choices, blank=True)
    city = models.ForeignKey(City, on_delete=models.PROTECT, related_name="listings")
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="listings")
    lat = models.FloatField(validators=[MinValueValidator(-90), MaxValueValidator(90)])
    lng = models.FloatField(validators=[MinValueValidator(-180), MaxValueValidator(180)])
    bedrooms = models.PositiveSmallIntegerField(default=0, validators=[MaxValueValidator(30)])
    bathrooms = models.PositiveSmallIntegerField(default=0, validators=[MaxValueValidator(30)])
    area_m2 = models.PositiveIntegerField(
        validators=[MinValueValidator(10), MaxValueValidator(1_000_000)]
    )
    furnished = models.BooleanField(default=False)
    amenities = models.JSONField(default=list, blank=True)
    ad_license = models.CharField(
        "REGA advertising licence", max_length=12, blank=True, validators=[AD_LICENSE]
    )
    status = models.CharField(max_length=9, choices=Status.choices, default=Status.DRAFT)
    rejection_reason = models.CharField(max_length=255, blank=True)
    featured = models.BooleanField(default=False)
    views = models.PositiveIntegerField(default=0)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-published_at", "-created_at")
        indexes = [
            models.Index(fields=["status", "purpose", "city", "price"]),
            models.Index(fields=["status", "lat", "lng"]),
        ]

    def __str__(self) -> str:
        return self.title_en

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title_en)[: 90 - SLUG_SUFFIX - 1] or "listing"
            self.slug = f"{base}-{get_random_string(SLUG_SUFFIX).lower()}"
        super().save(*args, **kwargs)

    @property
    def price_per_m2(self) -> int:
        return round(self.price / self.area_m2)


def photo_path(instance: "ListingImage", filename: str) -> str:
    return f"listings/{instance.listing_id}/{get_random_string(16)}.webp"


class ListingImage(models.Model):
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to=photo_path)
    width = models.PositiveIntegerField(default=0)
    height = models.PositiveIntegerField(default=0)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("position", "id")


class Favorite(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites"
    )
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "listing"], name="unique_favorite")]
        ordering = ("-created_at",)


class Inquiry(models.Model):
    class Stage(models.TextChoices):
        NEW = "new", "New"
        CONTACTED = "contacted", "Contacted"
        VIEWING = "viewing", "Viewing booked"
        NEGOTIATION = "negotiation", "Negotiation"
        WON = "won", "Won"
        LOST = "lost", "Lost"

    class Channel(models.TextChoices):
        CALL = "call", "Phone call"
        WHATSAPP = "whatsapp", "WhatsApp"
        EMAIL = "email", "Email"

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="inquiries")
    agent = models.ForeignKey(AgentProfile, on_delete=models.CASCADE, related_name="inquiries")
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=16, validators=[PHONE])
    email = models.EmailField(blank=True)
    message = models.CharField(max_length=1000, blank=True)
    preferred_channel = models.CharField(
        max_length=8, choices=Channel.choices, default=Channel.WHATSAPP
    )
    stage = models.CharField(max_length=11, choices=Stage.choices, default=Stage.NEW)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["agent", "stage"])]


class LeadNote(models.Model):
    inquiry = models.ForeignKey(Inquiry, on_delete=models.CASCADE, related_name="notes")
    text = models.CharField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)

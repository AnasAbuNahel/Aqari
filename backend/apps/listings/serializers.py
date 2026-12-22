from django.conf import settings
from rest_framework import serializers

from .models import AgentProfile, City, District, Inquiry, LeadNote, Listing, ListingImage

AMENITIES = {
    "parking",
    "pool",
    "gym",
    "elevator",
    "security",
    "maid_room",
    "driver_room",
    "garden",
    "balcony",
    "central_ac",
    "kitchen",
    "majlis",
    "roof",
    "basement",
    "sea_view",
    "smart_home",
}


class DistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = District
        fields = ("id", "name_en", "name_ar")


class CitySerializer(serializers.ModelSerializer):
    districts = DistrictSerializer(many=True, read_only=True)
    currency = serializers.CharField(read_only=True)
    listings_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = City
        fields = (
            "id",
            "name_en",
            "name_ar",
            "country",
            "currency",
            "lat",
            "lng",
            "listings_count",
            "districts",
        )


class AgentPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentProfile
        fields = (
            "id",
            "display_name",
            "agency_name",
            "fal_license",
            "phone",
            "whatsapp",
            "bio",
            "verified",
        )


class AgentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentProfile
        fields = (
            "display_name",
            "agency_name",
            "fal_license",
            "phone",
            "whatsapp",
            "bio",
            "verified",
        )
        read_only_fields = ("verified",)


class ImageSerializer(serializers.ModelSerializer):
    # Relative URL: the SPA and /media/ are served from the same origin (nginx / Vite proxy).
    image = serializers.SerializerMethodField()

    def get_image(self, obj: ListingImage) -> str:
        return obj.image.url

    class Meta:
        model = ListingImage
        fields = ("id", "image", "width", "height", "position")


class ListingCardSerializer(serializers.ModelSerializer):
    city_name_en = serializers.CharField(source="city.name_en", read_only=True)
    city_name_ar = serializers.CharField(source="city.name_ar", read_only=True)
    district_name_en = serializers.CharField(source="district.name_en", read_only=True)
    district_name_ar = serializers.CharField(source="district.name_ar", read_only=True)
    currency = serializers.CharField(source="city.currency", read_only=True)
    cover = serializers.SerializerMethodField()
    agent_verified = serializers.BooleanField(source="agent.verified", read_only=True)

    class Meta:
        model = Listing
        fields = (
            "id",
            "slug",
            "purpose",
            "kind",
            "title_en",
            "title_ar",
            "price",
            "currency",
            "rent_period",
            "city",
            "city_name_en",
            "city_name_ar",
            "district",
            "district_name_en",
            "district_name_ar",
            "lat",
            "lng",
            "bedrooms",
            "bathrooms",
            "area_m2",
            "furnished",
            "featured",
            "cover",
            "agent_verified",
            "published_at",
        )

    def get_cover(self, obj: Listing) -> str | None:
        images = list(obj.images.all())  # prefetched
        if not images:
            return None
        return images[0].image.url


class ListingDetailSerializer(ListingCardSerializer):
    images = ImageSerializer(many=True, read_only=True)
    agent = AgentPublicSerializer(read_only=True)
    price_per_m2 = serializers.IntegerField(read_only=True)
    is_favorite = serializers.SerializerMethodField()

    class Meta(ListingCardSerializer.Meta):
        fields = (
            *ListingCardSerializer.Meta.fields,
            "description_en",
            "description_ar",
            "amenities",
            "ad_license",
            "images",
            "agent",
            "price_per_m2",
            "views",
            "is_favorite",
        )

    def get_is_favorite(self, obj: Listing) -> bool:
        user = self.context["request"].user
        return user.is_authenticated and obj.favorited_by.filter(user=user).exists()


class AgentListingSerializer(serializers.ModelSerializer):
    images = ImageSerializer(many=True, read_only=True)
    currency = serializers.CharField(source="city.currency", read_only=True)
    inquiries_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Listing
        fields = (
            "id",
            "slug",
            "purpose",
            "kind",
            "title_en",
            "title_ar",
            "description_en",
            "description_ar",
            "price",
            "currency",
            "rent_period",
            "city",
            "district",
            "lat",
            "lng",
            "bedrooms",
            "bathrooms",
            "area_m2",
            "furnished",
            "amenities",
            "ad_license",
            "status",
            "rejection_reason",
            "views",
            "images",
            "inquiries_count",
            "published_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("slug", "status", "rejection_reason", "views", "published_at")

    def validate_amenities(self, value):
        if not isinstance(value, list) or not set(value) <= AMENITIES:
            raise serializers.ValidationError("Unknown amenity.")
        return sorted(set(value))

    def validate(self, attrs):
        purpose = attrs.get("purpose", getattr(self.instance, "purpose", None))
        kind = attrs.get("kind", getattr(self.instance, "kind", None))
        city = attrs.get("city", getattr(self.instance, "city", None))
        district = attrs.get("district", getattr(self.instance, "district", None))
        if district and city and district.city_id != city.id:
            raise serializers.ValidationError(
                {"district": "This district isn't in the selected city."}
            )
        if purpose == Listing.Purpose.RENT and not attrs.get(
            "rent_period", getattr(self.instance, "rent_period", "")
        ):
            raise serializers.ValidationError({"rent_period": "Choose yearly or monthly rent."})
        if purpose == Listing.Purpose.SALE:
            attrs["rent_period"] = ""
        if kind == Listing.Kind.LAND:
            attrs["bedrooms"] = attrs["bathrooms"] = 0
        return attrs


class InquiryCreateSerializer(serializers.ModelSerializer):
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)  # honeypot

    class Meta:
        model = Inquiry
        fields = ("name", "phone", "email", "message", "preferred_channel", "website")

    def to_internal_value(self, data):
        if isinstance(data.get("phone"), str):  # accept "+966 55 111 2222" and "055-111-2222"
            data = {**data, "phone": data["phone"].replace(" ", "").replace("-", "")}
        return super().to_internal_value(data)


class LeadNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadNote
        fields = ("id", "text", "created_at")


class InquirySerializer(serializers.ModelSerializer):
    listing_title_en = serializers.CharField(source="listing.title_en", read_only=True)
    listing_title_ar = serializers.CharField(source="listing.title_ar", read_only=True)
    listing_slug = serializers.CharField(source="listing.slug", read_only=True)
    notes = LeadNoteSerializer(many=True, read_only=True)

    class Meta:
        model = Inquiry
        fields = (
            "id",
            "listing",
            "listing_slug",
            "listing_title_en",
            "listing_title_ar",
            "name",
            "phone",
            "email",
            "message",
            "preferred_channel",
            "stage",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("listing", "name", "phone", "email", "message", "preferred_channel")


class UploadSerializer(serializers.Serializer):
    image = serializers.FileField()

    def validate_image(self, value):
        if value.size > settings.MAX_UPLOAD_BYTES:
            raise serializers.ValidationError("Photos must be 8 MB or smaller.")
        return value

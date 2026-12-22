import django_filters
from rest_framework.exceptions import ValidationError

from .models import Listing

BBOX_PARTS = 4


class ListingFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    min_beds = django_filters.NumberFilter(field_name="bedrooms", lookup_expr="gte")
    min_area = django_filters.NumberFilter(field_name="area_m2", lookup_expr="gte")
    max_area = django_filters.NumberFilter(field_name="area_m2", lookup_expr="lte")
    kind = django_filters.MultipleChoiceFilter(choices=Listing.Kind.choices)
    bbox = django_filters.CharFilter(method="filter_bbox")
    amenity = django_filters.CharFilter(method="filter_amenity")

    class Meta:
        model = Listing
        fields = ("purpose", "city", "district", "furnished", "rent_period", "featured")

    def filter_bbox(self, qs, _name, value):
        """bbox=minLng,minLat,maxLng,maxLat — what the map currently shows."""
        try:
            min_lng, min_lat, max_lng, max_lat = (float(v) for v in value.split(","))
        except ValueError as exc:
            raise ValidationError({"bbox": "Use minLng,minLat,maxLng,maxLat."}) from exc
        return qs.filter(lng__gte=min_lng, lng__lte=max_lng, lat__gte=min_lat, lat__lte=max_lat)

    def filter_amenity(self, qs, _name, value):
        for code in value.split(","):
            qs = qs.filter(amenities__icontains=f'"{code.strip()}"')
        return qs

import hashlib
from datetime import timedelta

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import Avg, Count, F, FloatField, Prefetch, Q
from django.db.models.functions import Cast
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from .filters import ListingFilter
from .images import process_upload
from .models import AgentProfile, City, Favorite, Inquiry, Listing, ListingImage
from .serializers import (
    AgentListingSerializer,
    AgentProfileSerializer,
    CitySerializer,
    ImageSerializer,
    InquiryCreateSerializer,
    InquirySerializer,
    LeadNoteSerializer,
    ListingCardSerializer,
    ListingDetailSerializer,
    UploadSerializer,
)

VIEW_DEDUPE_SECONDS = 6 * 60 * 60
SIMILAR_COUNT = 4
PUBLIC = Q(status=Listing.Status.PUBLISHED)


def published():
    return (
        Listing.objects.filter(PUBLIC)
        .select_related("city", "district", "agent")
        .prefetch_related(
            Prefetch("images", queryset=ListingImage.objects.order_by("position", "id"))
        )
    )


def client_fingerprint(request) -> str:
    ip = BaseThrottle().get_ident(request)  # honours NUM_PROXIES, same as the rate limiter
    raw = f"{ip}|{request.META.get('HTTP_USER_AGENT', '')}"
    return hashlib.sha256(raw.encode()).hexdigest()[:24]  # never store the raw IP


class CityListView(generics.ListAPIView):
    serializer_class = CitySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return City.objects.prefetch_related("districts").annotate(
            listings_count=Count("listings", filter=Q(listings__status="published"))
        )


class ListingViewSet(viewsets.ReadOnlyModelViewSet):
    """Public search and detail. Only published listings are visible."""

    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"
    throttle_scope = None  # only the inquire action is scoped
    filterset_class = ListingFilter
    search_fields = (
        "title_en",
        "title_ar",
        "district__name_en",
        "district__name_ar",
        "description_en",
        "description_ar",
    )
    ordering_fields = ("price", "published_at", "area_m2")

    def get_queryset(self):
        return published()

    def get_serializer_class(self):
        return ListingDetailSerializer if self.action == "retrieve" else ListingCardSerializer

    def retrieve(self, request, *args, **kwargs):
        listing = self.get_object()
        key = f"view:{listing.pk}:{client_fingerprint(request)}"
        if cache.add(key, 1, VIEW_DEDUPE_SECONDS):  # one view per visitor per 6 hours
            Listing.objects.filter(pk=listing.pk).update(views=F("views") + 1)
        return Response(self.get_serializer(listing).data)

    @action(detail=True)
    def similar(self, request, slug=None):
        listing = self.get_object()
        qs = (
            published()
            .filter(city=listing.city, purpose=listing.purpose)
            .exclude(pk=listing.pk)[:50]
        )
        same_kind = [x for x in qs if x.kind == listing.kind][:SIMILAR_COUNT]
        rest = [x for x in qs if x.kind != listing.kind][: SIMILAR_COUNT - len(same_kind)]
        return Response(
            ListingCardSerializer(same_kind + rest, many=True, context={"request": request}).data
        )

    @action(
        detail=True,
        methods=["post"],
        permission_classes=[permissions.AllowAny],
        throttle_scope="inquiry",
    )
    def inquire(self, request, slug=None):
        listing = self.get_object()
        body = InquiryCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        if body.validated_data.pop("website", ""):
            return Response(
                status=status.HTTP_201_CREATED
            )  # bot filled the honeypot: pretend success
        Inquiry.objects.create(listing=listing, agent=listing.agent, **body.validated_data)
        return Response({"detail": "Sent"}, status=status.HTTP_201_CREATED)

    @action(
        detail=True, methods=["post", "delete"], permission_classes=[permissions.IsAuthenticated]
    )
    def favorite(self, request, slug=None):
        listing = self.get_object()
        if request.method == "POST":
            Favorite.objects.get_or_create(user=request.user, listing=listing)
            return Response({"is_favorite": True})
        Favorite.objects.filter(user=request.user, listing=listing).delete()
        return Response({"is_favorite": False})


class FavoriteListView(generics.ListAPIView):
    serializer_class = ListingCardSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            published()
            .filter(favorited_by__user=self.request.user)
            .order_by("-favorited_by__created_at")
        )


class MarketView(APIView):
    """Average asking price per m² by city and purpose — a simple market index."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        rows = (
            Listing.objects.filter(PUBLIC)
            .exclude(kind=Listing.Kind.LAND)
            .values("city", "city__name_en", "city__name_ar", "city__country", "purpose")
            .annotate(avg_ppm=Avg(Cast("price", FloatField()) / F("area_m2")), count=Count("id"))
            .order_by("city__name_en", "purpose")
        )
        return Response(
            [
                {
                    "city": r["city"],
                    "name_en": r["city__name_en"],
                    "name_ar": r["city__name_ar"],
                    "currency": "AED" if r["city__country"] == "AE" else "SAR",
                    "purpose": r["purpose"],
                    "avg_price_per_m2": round(r["avg_ppm"] or 0),
                    "count": r["count"],
                }
                for r in rows
            ]
        )


# --- Agent area ---------------------------------------------------------------------------------


def agent_of(request) -> AgentProfile:
    agent = AgentProfile.objects.filter(user=request.user).first()
    if agent is None:
        raise PermissionDenied("Create your broker profile first.")
    return agent


class AgentProfileView(generics.GenericAPIView):
    serializer_class = AgentProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        agent = AgentProfile.objects.filter(user=request.user).first()
        if agent is None:
            raise NotFound("No broker profile yet.")
        return Response(self.get_serializer(agent).data)

    def put(self, request):
        agent = AgentProfile.objects.filter(user=request.user).first()
        serializer = self.get_serializer(agent, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(
            serializer.data, status=status.HTTP_200_OK if agent else status.HTTP_201_CREATED
        )


class AgentListingViewSet(viewsets.ModelViewSet):
    serializer_class = AgentListingSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ("status", "purpose")
    search_fields = ("title_en", "title_ar")

    def get_queryset(self):
        return (
            Listing.objects.filter(agent=agent_of(self.request))
            .select_related("city")
            .prefetch_related("images")
            .annotate(inquiries_count=Count("inquiries"))
            .order_by("-updated_at")
        )

    def perform_create(self, serializer):
        serializer.save(agent=agent_of(self.request))

    def perform_update(self, serializer):
        listing = serializer.instance
        if listing.status == Listing.Status.CLOSED:
            raise ValidationError({"detail": "Closed listings can't be edited."})
        # Editing a live listing sends it back for review: no swapping content after approval.
        new_status = (
            Listing.Status.PENDING if listing.status == Listing.Status.PUBLISHED else listing.status
        )
        serializer.save(status=new_status)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        listing = self.get_object()
        if listing.status not in (Listing.Status.DRAFT, Listing.Status.REJECTED):
            raise ValidationError({"detail": "Only drafts and rejected listings can be submitted."})
        if not listing.images.exists():
            raise ValidationError({"detail": "Add at least one photo before submitting."})
        if listing.city.country == "SA" and not listing.ad_license:
            raise ValidationError(
                {"ad_license": "Listings in Saudi Arabia need a REGA advertising licence number."}
            )
        listing.status, listing.rejection_reason = Listing.Status.PENDING, ""
        listing.save(update_fields=["status", "rejection_reason", "updated_at"])
        return Response(self.get_serializer(self.get_queryset().get(pk=listing.pk)).data)

    @action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        listing = self.get_object()
        if listing.status != Listing.Status.PUBLISHED:
            raise ValidationError({"detail": "Only published listings can be closed."})
        listing.status = Listing.Status.CLOSED
        listing.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(self.get_queryset().get(pk=listing.pk)).data)

    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser])
    def images(self, request, pk=None):
        listing = self.get_object()
        upload = UploadSerializer(data=request.data)
        upload.is_valid(raise_exception=True)
        with transaction.atomic():
            Listing.objects.select_for_update().get(pk=listing.pk)  # serialise concurrent uploads
            count = listing.images.count()
            if count >= settings.MAX_IMAGES_PER_LISTING:
                raise ValidationError(
                    {"image": f"At most {settings.MAX_IMAGES_PER_LISTING} photos per listing."}
                )
            content, width, height = process_upload(upload.validated_data["image"])
            image = ListingImage(listing=listing, width=width, height=height, position=count)
            image.image.save(content.name, content, save=True)
        return Response(
            ImageSerializer(image, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>\d+)")
    def delete_image(self, request, pk=None, image_id=None):
        listing = self.get_object()
        image = get_object_or_404(ListingImage, pk=image_id, listing=listing)
        image.image.delete(save=False)
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path=r"images/(?P<image_id>\d+)/cover")
    def cover(self, request, pk=None, image_id=None):
        listing = self.get_object()
        target = get_object_or_404(ListingImage, pk=image_id, listing=listing)
        ordered = [target, *[i for i in listing.images.all() if i.pk != target.pk]]
        for pos, img in enumerate(ordered):
            ListingImage.objects.filter(pk=img.pk).update(position=pos)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AgentInquiryViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = InquirySerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ("stage", "listing")
    search_fields = ("name", "phone", "email")

    def get_queryset(self):
        return (
            Inquiry.objects.filter(agent=agent_of(self.request))
            .select_related("listing")
            .prefetch_related("notes")
        )

    @action(detail=True, methods=["post"])
    def notes(self, request, pk=None):
        inquiry = self.get_object()
        body = LeadNoteSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        body.save(inquiry=inquiry)
        Inquiry.objects.filter(pk=inquiry.pk).update(updated_at=timezone.now())
        return Response(body.data, status=status.HTTP_201_CREATED)


class AgentDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        agent = agent_of(request)
        listings = Listing.objects.filter(agent=agent)
        leads = Inquiry.objects.filter(agent=agent)
        by_stage = dict(leads.values_list("stage").annotate(n=Count("id")))
        closed = by_stage.get("won", 0) + by_stage.get("lost", 0)
        top = (
            listings.filter(status="published")
            .annotate(n=Count("inquiries"))
            .order_by("-views")[:5]
        )
        return Response(
            {
                "listings": dict(listings.values_list("status").annotate(n=Count("id"))),
                "views": sum(listings.values_list("views", flat=True)),
                "leads": {stage: by_stage.get(stage, 0) for stage in Inquiry.Stage.values},
                "new_this_week": leads.filter(
                    created_at__gte=timezone.now() - timedelta(days=7)
                ).count(),
                "win_rate": round(100 * by_stage.get("won", 0) / closed) if closed else None,
                "top_listings": [
                    {
                        "id": x.id,
                        "slug": x.slug,
                        "title_en": x.title_en,
                        "title_ar": x.title_ar,
                        "views": x.views,
                        "inquiries": x.n,
                    }
                    for x in top
                ],
            }
        )


# --- Moderation (staff) -------------------------------------------------------------------------


class ModerationViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = AgentListingSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        return (
            Listing.objects.filter(status=Listing.Status.PENDING)
            .select_related("city", "agent")
            .prefetch_related("images")
            .order_by("updated_at")
        )

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        listing = self.get_object()
        listing.status = Listing.Status.PUBLISHED
        listing.published_at = listing.published_at or timezone.now()
        listing.save(update_fields=["status", "published_at", "updated_at"])
        return Response({"status": listing.status})

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        listing = self.get_object()
        reason = str(request.data.get("reason", "")).strip()[:255]
        if not reason:
            raise ValidationError({"reason": "Tell the broker what to fix."})
        listing.status, listing.rejection_reason = Listing.Status.REJECTED, reason
        listing.save(update_fields=["status", "rejection_reason", "updated_at"])
        return Response({"status": listing.status})

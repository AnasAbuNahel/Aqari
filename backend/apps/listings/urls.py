from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.include_format_suffixes = False
router.register("listings", views.ListingViewSet, basename="listing")
router.register("agent/listings", views.AgentListingViewSet, basename="agent-listing")
router.register("agent/inquiries", views.AgentInquiryViewSet, basename="agent-inquiry")
router.register("moderation", views.ModerationViewSet, basename="moderation")

urlpatterns = [
    path("cities/", views.CityListView.as_view(), name="cities"),
    path("favorites/", views.FavoriteListView.as_view(), name="favorites"),
    path("market/", views.MarketView.as_view(), name="market"),
    path("agent/profile/", views.AgentProfileView.as_view(), name="agent-profile"),
    path("agent/dashboard/", views.AgentDashboardView.as_view(), name="agent-dashboard"),
    *router.urls,
]

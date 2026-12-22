from django.contrib import admin

from .models import AgentProfile, City, District, Inquiry, Listing, ListingImage


class ImageInline(admin.TabularInline):
    model = ListingImage
    extra = 0


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = ("title_en", "purpose", "kind", "city", "price", "status", "featured", "views")
    list_filter = ("status", "purpose", "kind", "city", "featured")
    search_fields = ("title_en", "title_ar", "ad_license")
    inlines = [ImageInline]


@admin.register(AgentProfile)
class AgentAdmin(admin.ModelAdmin):
    list_display = ("display_name", "agency_name", "fal_license", "verified")
    list_filter = ("verified",)


admin.site.register(City)
admin.site.register(District)
admin.site.register(Inquiry)

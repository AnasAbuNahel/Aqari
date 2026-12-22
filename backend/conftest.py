import io
from decimal import Decimal

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.listings.models import AgentProfile, City, District, Listing, ListingImage

PASSWORD = "Str0ng-pass!"


@pytest.fixture(autouse=True)
def _isolate(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def riyadh():
    city = City.objects.create(
        name_en="Riyadh", name_ar="الرياض", country="SA", lat=24.71, lng=46.67
    )
    District.objects.create(city=city, name_en="Al Malqa", name_ar="الملقا")
    return city


@pytest.fixture
def dubai():
    city = City.objects.create(name_en="Dubai", name_ar="دبي", country="AE", lat=25.2, lng=55.27)
    District.objects.create(city=city, name_en="Dubai Marina", name_ar="دبي مارينا")
    return city


@pytest.fixture
def agent_user(django_user_model):
    return django_user_model.objects.create_user(email="agent@example.com", password=PASSWORD)


@pytest.fixture
def agent(agent_user):
    return AgentProfile.objects.create(
        user=agent_user,
        display_name="Faisal",
        fal_license="1100012345",
        phone="+966501234567",
        whatsapp="966501234567",
    )


@pytest.fixture
def agent_api(api, agent_user, agent):
    api.force_authenticate(agent_user)
    return api


def png_bytes(size=(64, 48), fmt="PNG", **save_kwargs) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, (200, 120, 60)).save(buf, fmt, **save_kwargs)
    return buf.getvalue()


@pytest.fixture
def upload():
    return lambda name="p.png", data=None: SimpleUploadedFile(
        name, data or png_bytes(), content_type="image/png"
    )


@pytest.fixture
def make_listing(agent, riyadh):
    def _make(**kw):
        defaults = dict(
            agent=agent,
            purpose="sale",
            kind="villa",
            title_en="Villa in Al Malqa",
            title_ar="فيلا",
            price=Decimal("2500000"),
            city=riyadh,
            district=riyadh.districts.first(),
            lat=24.81,
            lng=46.61,
            bedrooms=5,
            bathrooms=5,
            area_m2=400,
            status="published",
            ad_license="7100000001",
        )
        defaults.update(kw)
        listing = Listing.objects.create(**defaults)
        ListingImage.objects.create(listing=listing, image="listings/x.webp", width=10, height=10)
        return listing

    return _make
